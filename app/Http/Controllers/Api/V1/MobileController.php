<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Biodata\BiodataWizardController;
use App\Http\Controllers\Biodata\PhotoUploadController;
use App\Http\Requests\UploadPhotoRequest;
use App\Http\Controllers\Dashboard\ContactController;
use App\Http\Controllers\Dashboard\ContactHistoryController;
use App\Http\Controllers\Dashboard\ContactRequestController;
use App\Http\Controllers\Dashboard\InboxController;
use App\Http\Controllers\Dashboard\InterestController;
use App\Http\Controllers\Dashboard\NotificationController;
use App\Http\Controllers\Dashboard\SearchController;
use App\Http\Controllers\Dashboard\ShortlistController;
use App\Http\Controllers\ProfileViewController;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\Registration;
use App\Services\MessageStatus;
use App\Services\PhotoPrivacyService;
use Illuminate\Http\RedirectResponse;
use Inertia\Response as InertiaResponse;

/**
 * JSON API for the Flutter app. It reuses the website's controllers (same
 * filters, privacy and visibility rules) and returns the Inertia props as JSON,
 * so the app can never see more than the website would show the same member.
 */
class MobileController extends Controller
{
    /** Run a website controller action as the token's user and return its Inertia props. */
    private function props(Request $request, callable $action): array
    {
        Auth::shouldUse('sanctum');
        $request->headers->set('X-Inertia', 'true');
        $response = $action();
        if (! $response instanceof InertiaResponse) {
            abort(404);
        }
        $page = $response->toResponse($request)->getData(true);

        if (str_starts_with((string) ($page['component'] ?? ''), 'Errors/')) {
            abort((int) ($page['props']['status'] ?? 404));
        }

        return $page['props'] ?? [];
    }

    /** GET /api/v1/browse/{list}  — list: all | general | islamic | premium (same filters as the website). */
    public function browse(Request $request, string $list): JsonResponse
    {
        abort_unless(in_array($list, ['all', 'general', 'islamic', 'premium', 'matches', 'nearby'], true), 404);
        if ($list === 'nearby') {
            // Members whose permanent or present address is in the viewer's district (shown first) or division.
            $bio = $request->user()?->biodata;
            $request->merge([
                'nearby_district' => implode(',', array_filter([$bio?->district, $bio?->current_district])),
                'nearby_division' => implode(',', array_filter([$bio?->division, $bio?->current_division])),
            ]);
        }
        $c = app(SearchController::class);
        $p = $this->props($request, fn () => match ($list) {
            // Compatibility-ranked list from the member's own partner preferences (same as the website's Matches page).
            'matches' => app(\App\Http\Controllers\Dashboard\MatchController::class)->index($request),
            'general' => $c->general($request),
            'islamic' => $c->islamic($request),
            'premium' => $c->premium($request),
            default   => $c->index($request),   // all + nearby
        });

        $r = $p['results'] ?? [];
        if ($list === 'matches') {
            $r = ['data' => $p['matches'] ?? [], 'current_page' => 1, 'last_page' => 1, 'total' => count($p['matches'] ?? [])];
        }
        $rows = $r['data'] ?? [];
        // Heart state for the cards (same table the website's favourite button writes).
        $ids = array_values(array_filter(array_map(fn ($x) => is_array($x) ? ($x['registration_id'] ?? null) : null, $rows)));
        $favs = $ids ? \Illuminate\Support\Facades\DB::table('favorites')->where('user_id', $request->user()->registration_id)->whereIn('favorite_id', $ids)->pluck('favorite_id')->flip()->all() : [];
        foreach ($rows as &$row) {
            if (is_array($row)) {
                $row['is_favorite'] = isset($favs[$row['registration_id'] ?? '']);
            }
        }
        unset($row);

        return response()->json([
            'data' => $rows,
            'meta' => [
                'current_page' => $r['current_page'] ?? 1,
                'last_page'    => $r['last_page'] ?? 1,
                'total'        => $r['total'] ?? 0,
            ],
            'tier' => $p['membershipTier'] ?? 'free',
        ]);
    }

    /** GET /api/v1/profile/{registrationId} — full profile as the website would show it to this member. */
    public function profile(Request $request, string $registrationId): JsonResponse
    {
        $c = app(ProfileViewController::class);
        $p = $this->props($request, fn () => $c->show($registrationId));
        $p['premium_tier'] = Registration::where('registration_id', $registrationId)->first()?->membershipTier();
        // Moderation-only fields must never reach a member's phone.
        if (is_array($p['biodata'] ?? null)) {
            unset($p['biodata']['admin_note'], $p['biodata']['approved_by'], $p['biodata']['approved_at'],
                $p['biodata']['rejected_by'], $p['biodata']['rejected_at'], $p['biodata']['rejection_reason'],
                $p['biodata']['featured_at'], $p['biodata']['profile_score']);
        }

        // Same "already in contact" rule the list cards use (contact viewed or interest accepted).
        $me = $request->user()?->registration_id;
        $p['contacted'] = $me && $me !== $registrationId && isset(\App\Services\ContactState::forViewer($me, [$registrationId])[$registrationId]);

        return response()->json($p);
    }

    /**
     * Run a website action that answers with a redirect + flash message and turn
     * it into JSON: {ok, level, message}. Validation errors still surface as 422.
     */
    private function flashed(Request $request, callable $action): JsonResponse
    {
        Auth::shouldUse('sanctum');
        $res = $action();
        if (! $res instanceof RedirectResponse) {
            return $res instanceof JsonResponse ? $res : response()->json(['ok' => true]);
        }
        $store = app('session.store');
        $bag = $store->get('errors');
        if ($bag instanceof \Illuminate\Support\ViewErrorBag && $bag->any()) {
            $store->forget('errors');
            $first = (string) $bag->getBag('default')->first();

            return response()->json(['ok' => false, 'level' => 'error', 'message' => $first], 422);
        }
        foreach (['error', 'warning', 'success', 'info'] as $level) {
            if ($store->has($level)) {
                $msg = (string) $store->get($level);
                $store->forget($level);

                return response()->json([
                    'ok'      => in_array($level, ['success', 'info'], true),
                    'level'   => $level,
                    'message' => $msg,
                ], $level === 'error' ? 422 : 200);
            }
        }

        return response()->json(['ok' => true, 'level' => 'success', 'message' => '']);
    }

    /** GET /api/v1/interests/{received|sent}?status=pending|accepted|declined */
    public function interests(Request $request, string $box): JsonResponse
    {
        abort_unless(in_array($box, ['received', 'sent'], true), 404);
        $c = app(InterestController::class);
        $p = $this->props($request, fn () => $box === 'received' ? $c->received($request) : $c->sent($request));
        $i = $p['interests'] ?? [];
        $viewer = $request->user();
        $photos = app(PhotoPrivacyService::class);

        // Whitelist only: the website's props carry the full Registration/Biodata models.
        $side = $box === 'received' ? 'sender' : 'receiver';
        $ids = collect($i['data'] ?? [])->pluck($side . '.registration_id')->filter()->values()->all();
        $states = MessageStatus::states($viewer->registration_id, $ids);
        $rows = collect($i['data'] ?? [])->map(function (array $row) use ($side, $viewer, $photos, $states) {
            $other = $row[$side] ?? [];
            $bio   = $other['biodata'] ?? [];
            $rid   = $other['registration_id'] ?? null;
            $reg   = $rid ? Registration::with('biodata')->where('registration_id', $rid)->first() : null;

            return [
                'id'              => $row['id'],
                'status'          => $row['status'],
                'reminder_count'  => $row['reminder_count'] ?? 0,
                'last_reminded_at'=> $row['last_reminded_at'] ?? null,
                'initial_message' => $row['initial_message'] ?? null,
                'responded_at'    => $row['responded_at'] ?? null,
                'created_at'      => $row['created_at'] ?? null,
                'conversation_id' => $row['conversation']['id'] ?? null,
                'person'          => [
                    'registration_id'       => $rid,
                    'name'                  => $other['name'] ?? '',
                    'gender'                => $other['gender'] ?? null,
                    'platform_mode'         => $other['platform_mode'] ?? 'general',
                    'is_verified'           => ($other['identity_verification_status'] ?? null) === 'verified',
                    'age'                   => ! empty($bio['birth_date']) ? (int) \Carbon\Carbon::parse($bio['birth_date'])->diffInYears(now()) : null,
                    'marital_status'        => $bio['marital_status'] ?? null,
                    'district'              => $bio['district'] ?? null,
                    'division'              => $bio['division'] ?? null,
                    'occupation'            => $bio['occupation'] ?? null,
                    'height_cm'             => $bio['height_cm'] ?? null,
                    'highest_qualification' => $bio['highest_qualification'] ?? null,
                    'residing_country'      => $bio['residing_country'] ?? 'Bangladesh',
                    'photo_url'             => ! empty($bio['photos']) && $rid ? $photos->photoUrl($rid, 0, $viewer->registration_id) : null,
                    'blurred'               => $reg ? $photos->shouldBlur($reg, $viewer) : true,
                    'last_active_at'        => $reg?->biodata?->last_active_at?->toISOString(),
                    'message_state'         => $states[$rid] ?? null,
                ],
            ];
        })->values()->all();

        return response()->json([
            'data'   => $rows,
            'meta'   => ['current_page' => $i['current_page'] ?? 1, 'last_page' => $i['last_page'] ?? 1, 'total' => $i['total'] ?? 0],
            'counts' => $p['counts'] ?? [],
            'status' => $p['currentStatus'] ?? 'pending',
        ]);
    }

    /** POST /api/v1/interests  {receiver_id, note?} */
    public function sendInterest(Request $request): JsonResponse
    {
        return $this->flashed($request, fn () => app(InterestController::class)->store($request));
    }

    /** POST /api/v1/interests/{id}/respond  {action: accept|reject} */
    public function respondInterest(Request $request, int $id): JsonResponse
    {
        return $this->flashed($request, fn () => app(InterestController::class)->respond($request, $id));
    }

    /** DELETE /api/v1/interests/{id} */
    public function withdrawInterest(Request $request, int $id): JsonResponse
    {
        return $this->flashed($request, fn () => app(InterestController::class)->withdraw($id));
    }

    /** POST /api/v1/interests/remind  {receiver_id} */
    public function remindInterest(Request $request): JsonResponse
    {
        return $this->flashed($request, fn () => app(InterestController::class)->remind($request));
    }

    /** GET /api/v1/shortlist */
    public function shortlist(Request $request): JsonResponse
    {
        $c = app(ShortlistController::class);
        $p = $this->props($request, fn () => $c->index());
        $s = $p['shortlisted'] ?? [];
        $s['data'] = $this->withMessageStates($request, collect($s['data'] ?? [])->map(fn ($r) => (array) $r)->all());

        return response()->json([
            'data' => $s['data'],
            'meta' => ['current_page' => $s['current_page'] ?? 1, 'last_page' => $s['last_page'] ?? 1, 'total' => $s['total'] ?? 0],
        ]);
    }

    /**
     * GET /api/v1/people/{kind} — kind: favorites (my hearts) | shortlisted-me (who shortlisted me).
     * Same row shape as /shortlist so the app can reuse one card.
     */
    public function people(Request $request, string $kind): JsonResponse
    {
        abort_unless(in_array($kind, ['favorites', 'shortlisted-me'], true), 404);
        Auth::shouldUse('sanctum');
        $me = $request->user()->registration_id;
        $photos = app(PhotoPrivacyService::class);

        $q = \Illuminate\Support\Facades\DB::table($kind === 'favorites' ? 'favorites' : 'shortlists');
        $col = $kind === 'favorites' ? ['favorites.user_id', 'favorites.favorite_id', 'favorites.created_at'] : ['shortlists.shortlisted_id', 'shortlists.user_id', 'shortlists.created_at'];
        $rows = $q->join('registrations', 'registrations.registration_id', '=', $col[1])
            ->leftJoin('biodatas', 'biodatas.registration_id', '=', 'registrations.registration_id')
            ->where($col[0], $me)
            ->select([
                'registrations.registration_id', 'registrations.name', 'registrations.gender', 'registrations.platform_mode',
                'registrations.photo_visibility', 'registrations.identity_verification_status',
                'biodatas.district', 'biodatas.division', 'biodatas.occupation', 'biodatas.height_cm', 'biodatas.birth_date',
                'biodatas.marital_status', 'biodatas.photos', 'biodatas.highest_qualification', 'biodatas.last_active_at',
            ])
            ->orderByDesc($col[2])
            ->limit(100)
            ->get()
            ->map(function ($row) use ($photos, $me) {
                $decoded = is_string($row->photos) ? json_decode($row->photos, true) : $row->photos;
                $list = is_array($decoded) ? $decoded : [];
                $row->has_photo = ! empty($list);
                $row->photo_url = $row->has_photo ? $photos->photoUrl($row->registration_id, 0, $me) : null;
                unset($row->photos);

                return $row;
            });

        return response()->json([
            'data' => $this->withMessageStates($request, $rows->map(fn ($r) => (array) $r)->all()),
            'meta' => ['current_page' => 1, 'last_page' => 1, 'total' => $rows->count()],
        ]);
    }

    /** Adds the state of my last message to each card row. */
    private function withMessageStates(Request $request, array $rows): array
    {
        $states = MessageStatus::states($request->user()->registration_id, array_column($rows, 'registration_id'));

        return array_map(fn (array $r) => $r + ['message_state' => $states[$r['registration_id'] ?? ''] ?? null], $rows);
    }

    /**
     * GET /api/v1/pay/options — everything the in-app purchase sheet needs (gateways with their
     * instructions, coupon prices, contact packs). New gateway types plug in via `type`.
     */
    public function payOptions(Request $request): JsonResponse
    {
        return response()->json([
            'enabled'  => \App\Models\SystemSetting::bool('system.enable_membership_payment', true),
            'gateways' => \App\Models\PaymentGateway::where('is_active', true)->orderBy('sort_order')->get(['id', 'name', 'slug', 'type', 'merchant_id', 'instructions']),
            'coupons'  => ['chat' => \App\Services\CouponService::chatPrice(), 'contact' => \App\Services\CouponService::contactPrice()],
            'packs'    => \App\Models\ContactPack::where('is_active', true)->orderBy('sort_order')->orderBy('profile_count')->get(['id', 'name', 'profile_count', 'price', 'currency', 'description', 'is_popular']),
        ]);
    }

    /**
     * POST /api/v1/pay/checkout  {plan_id | pack_id | coupon(+target_id), gateway_id}
     * Creates the pending transaction exactly like the website and returns it for the proof step.
     */
    public function payCheckout(Request $request): JsonResponse
    {
        Auth::shouldUse('sanctum');
        $res = app(\App\Http\Controllers\Payment\PaymentController::class)->checkout($request);
        $url = $res instanceof RedirectResponse ? $res->getTargetUrl() : '';
        if (! preg_match('#/upgrade/manual/([A-Za-z0-9]+)#', $url, $m)) {
            $store = app('session.store');
            $msg = $store->pull('error') ?? __('common.error');
            $store->forget('info');

            return response()->json(['message' => $msg], 422);
        }
        $txn = \App\Models\PaymentTransaction::with('gateway')->where('transaction_no', $m[1])->where('registration_id', $request->user()->registration_id)->firstOrFail();

        return response()->json($this->txnPayload($txn));
    }

    /** POST /api/v1/pay/{txn}/submit  {sender_number, external_transaction_id} */
    public function paySubmit(Request $request, string $txn): JsonResponse
    {
        Auth::shouldUse('sanctum');
        $res = app(\App\Http\Controllers\Payment\PaymentController::class)->manualSubmit($request, $txn);
        // Duplicate TrxID comes back as a redirect with errors in the session.
        $store = app('session.store');
        $errors = $store->get('errors');
        if ($errors instanceof \Illuminate\Support\ViewErrorBag && $errors->any()) {
            $store->forget('errors');

            return response()->json(['message' => (string) $errors->getBag('default')->first(), 'errors' => $errors->getBag('default')->getMessages()], 422);
        }
        $store->forget('success');
        $store->forget('info');

        return response()->json(['ok' => true, 'message' => __('pricing.payment_pending')]);
    }

    private function txnPayload(\App\Models\PaymentTransaction $t): array
    {
        return [
            'transaction_no'  => $t->transaction_no,
            'plan_name'       => $t->plan_name,
            'amount'          => (float) $t->amount,
            'gateway_name'    => $t->gateway_name,
            'gateway_type'    => $t->gateway?->type ?? 'manual',
            'merchant_number' => $t->gateway?->merchant_id ?? \App\Models\SystemSetting::get('payment.merchant_number', ''),
            'instructions'    => $t->gateway?->instructions ?? '',
            'submitted'       => (bool) $t->external_transaction_id,
        ];
    }

    /** POST /api/v1/gifts/{gift}/purchase — same manual-proof purchase as the website. */
    public function giftPurchase(Request $request, \App\Models\Gift $gift): JsonResponse
    {
        Auth::shouldUse('sanctum');

        return app(\App\Http\Controllers\Dashboard\ComposeController::class)->purchase($request, $gift);
    }

    /** POST /api/v1/report/{registrationId}  {reason, description?} */
    public function reportProfile(Request $request, string $registrationId): JsonResponse
    {
        return $this->flashed($request, fn () => app(\App\Http\Controllers\ReportController::class)->store($request, $registrationId));
    }

    /** GET /api/v1/showcase — the moving pictures on the home screen, managed in Admin → Moving pictures. */
    public function showcase(): JsonResponse
    {
        $items = array_filter(\App\Http\Controllers\Admin\AdminShowcaseController::items(), fn (array $i) => $i['active']);

        return response()->json(['data' => array_values(array_map(fn (array $i) => [
            'url' => \App\Http\Controllers\Admin\AdminShowcaseController::url($i), 'title_bn' => $i['title_bn'], 'title_en' => $i['title_en'],
        ], $items))]);
    }

    /** GET /api/v1/gifts — catalogue + what the member owns (buying stays on the website). */
    public function gifts(Request $request): JsonResponse
    {
        Auth::shouldUse('sanctum');

        return app(\App\Http\Controllers\Dashboard\ComposeController::class)->gifts();
    }

    /** POST /api/v1/compose/send  {target_id, body?, gift_id?} */
    public function composeSend(Request $request): JsonResponse
    {
        Auth::shouldUse('sanctum');

        return app(\App\Http\Controllers\Dashboard\ComposeController::class)->send($request);
    }

    /** GET /api/v1/compose/status/{target} — my last message to that member and whether they have read it. */
    public function composeStatus(Request $request, string $target): JsonResponse
    {
        Auth::shouldUse('sanctum');

        return app(\App\Http\Controllers\Dashboard\ComposeController::class)->status($target);
    }

    /** GET /api/v1/who-viewed — same list (and free-plan limit) as the website page. */
    public function whoViewed(Request $request): JsonResponse
    {
        $p = $this->props($request, fn () => app(ProfileViewController::class)->whoViewed());
        $rows = collect($p['viewers']['data'] ?? [])->map(function ($v) {
            $v = (array) $v;
            $u = (array) ($v['viewer'] ?? []);
            $b = (array) ($u['biodata'] ?? []);

            return [
                'registration_id' => $u['registration_id'] ?? null,
                'name'            => $u['name'] ?? '',
                'gender'          => $u['gender'] ?? null,
                'birth_date'      => $b['birth_date'] ?? null,
                'district'        => $b['district'] ?? null,
                'occupation'      => $b['occupation'] ?? null,
                'viewed_at'       => $v['viewed_at'] ?? null,
            ];
        })->filter(fn ($r) => $r['registration_id'])->values();

        return response()->json([
            'data'       => $rows,
            'is_premium' => (bool) ($p['isPremium'] ?? false),
            'total'      => (int) ($p['totalViews'] ?? 0),
        ]);
    }

    /** POST /api/v1/favorites/toggle  {target_id} */
    public function toggleFavorite(Request $request): JsonResponse
    {
        $r = $this->flashed($request, fn () => app(\App\Http\Controllers\Dashboard\FavoriteController::class)->toggle($request));
        $now = \Illuminate\Support\Facades\DB::table('favorites')
            ->where('user_id', $request->user()->registration_id)
            ->where('favorite_id', (string) $request->input('target_id'))
            ->exists();

        return response()->json([...$r->getData(true), 'favorite' => $now], $r->getStatusCode());
    }

    /** POST /api/v1/shortlist/toggle  {target_id} */
    public function toggleShortlist(Request $request): JsonResponse
    {
        $r = $this->flashed($request, fn () => app(ShortlistController::class)->toggle($request));
        $now = \Illuminate\Support\Facades\DB::table('shortlists')
            ->where('user_id', $request->user()->registration_id)
            ->where('shortlisted_id', (string) $request->input('target_id'))
            ->exists();

        return response()->json([...$r->getData(true), 'shortlisted' => $now], $r->getStatusCode());
    }

    /** GET /api/v1/conversations */
    public function conversations(Request $request): JsonResponse
    {
        $c = app(InboxController::class);
        $p = $this->props($request, fn () => $c->index());
        $i = $p['conversations'] ?? [];

        $tiers = Registration::whereIn('registration_id', collect($i['data'] ?? [])->map(fn ($r) => $r['other_participant']['registration_id'] ?? null)->filter()->all())
            ->get()->mapWithKeys(fn ($u) => [$u->registration_id => $u->membershipTier()])->all();
        $rows = collect($i['data'] ?? [])->map(fn (array $r) => [
            'id'           => $r['id'],
            'other'        => isset($r['other_participant']) ? $r['other_participant'] + ['premium_tier' => $tiers[$r['other_participant']['registration_id'] ?? ''] ?? null] : null,
            'unread_count' => $r['unread_count'] ?? 0,
            'updated_at'   => $r['updated_at'] ?? null,
            'last_message' => isset($r['latest_message']) ? [
                'body'       => $r['latest_message']['body'] ?? '',
                'sender_id'  => $r['latest_message']['sender_id'] ?? null,
                'created_at' => $r['latest_message']['created_at'] ?? null,
                'read_at'    => $r['latest_message']['read_at'] ?? null,
                'delivered'  => (bool) ($r['latest_message']['delivered'] ?? false),
            ] : null,
        ])->values()->all();

        return response()->json([
            'data' => $rows,
            'meta' => ['current_page' => $i['current_page'] ?? 1, 'last_page' => $i['last_page'] ?? 1, 'total' => $i['total'] ?? 0],
            'my_id' => $p['myId'] ?? null,
        ]);
    }

    /** GET /api/v1/conversations/{id} — messages (marks the other side's as read). */
    public function thread(Request $request, int $id): JsonResponse
    {
        $c = app(InboxController::class);
        $p = $this->props($request, fn () => $c->show($id));
        $o = $p['other'] ?? [];
        $bio = $o['biodata'] ?? [];
        $viewer = $request->user();
        $photos = app(PhotoPrivacyService::class);
        $rid = $o['registration_id'] ?? null;
        $reg = $rid ? Registration::where('registration_id', $rid)->first() : null;

        return response()->json([
            'conversation_id' => $id,
            'my_id'           => $p['myId'] ?? $viewer->registration_id,
            'other'           => [
                'registration_id' => $rid,
                'name'            => $o['name'] ?? '',
                'gender'          => $o['gender'] ?? null,
                'platform_mode'   => $o['platform_mode'] ?? 'general',
                'premium_tier'    => $reg?->membershipTier(),
                'photo_url'       => ! empty($bio['photos']) && $rid ? $photos->photoUrl($rid, 0, $viewer->registration_id) : null,
                'blurred'         => $reg ? $photos->shouldBlur($reg, $viewer) : true,
            ],
            'messages'        => collect($p['messages'] ?? [])->map(fn ($m) => [
                'id' => $m['id'], 'sender_id' => $m['sender_id'], 'body' => $m['body'],
                'read_at' => $m['read_at'] ?? null, 'reaction' => $m['reaction'] ?? null, 'delivered' => (bool) ($m['delivered'] ?? false), 'created_at' => $m['created_at'] ?? null,
            ])->values()->all(),
            // Non-null when the member must use a chat coupon / upgrade before sending.
            'chat_offer'      => $p['chatOffer'] ?? null,
        ]);
    }

    /** POST /api/v1/conversations/{id}/messages  {body} — 402 + offer when a coupon is required. */
    public function sendMessage(Request $request, int $id): JsonResponse
    {
        Auth::shouldUse('sanctum');

        return app(InboxController::class)->send($request, $id);
    }

    /** GET /api/v1/conversations/{id}/poll/{afterId} — new messages from the other member. */
    public function pollMessages(Request $request, int $id, int $afterId): JsonResponse
    {
        Auth::shouldUse('sanctum');

        return app(InboxController::class)->poll($request, $id, $afterId);
    }

    /** POST /api/v1/messages/{id}/react  {reaction: key|null} */
    public function reactMessage(Request $request, int $id): JsonResponse
    {
        Auth::shouldUse('sanctum');

        return app(InboxController::class)->react($request, $id);
    }

    /** GET /api/v1/notifications */
    public function notifications(Request $request): JsonResponse
    {
        $c = app(NotificationController::class);
        $p = $this->props($request, fn () => $c->index());
        $n = $p['notifications'] ?? [];

        // `data` is free-form (from/id…); expose only what the app needs to deep-link.
        $rows = collect($n['data'] ?? [])->map(fn (array $r) => [
            'id'         => $r['id'],
            'type'       => $r['type'],
            'title'      => $r['title'],
            'body'       => $r['body'],
            'from'       => is_array($r['data'] ?? null) ? ($r['data']['from'] ?? null) : null,
            // Only same-site relative paths, so the app can deep-link without trusting free-form data.
            'action_url' => (is_array($r['data'] ?? null) && is_string($r['data']['action_url'] ?? null) && str_starts_with($r['data']['action_url'], '/') && ! str_starts_with($r['data']['action_url'], '//')) ? $r['data']['action_url'] : null,
            'read'       => ! empty($r['read_at']),
            'created_at' => $r['created_at'] ?? null,
        ])->values()->all();

        return response()->json([
            'data'         => $rows,
            'meta'         => ['current_page' => $n['current_page'] ?? 1, 'last_page' => $n['last_page'] ?? 1, 'total' => $n['total'] ?? 0],
            'unread_count' => $p['unreadCount'] ?? 0,
        ]);
    }

    /** POST /api/v1/notifications/{id}/read */
    public function readNotification(Request $request, int $id): JsonResponse
    {
        Auth::shouldUse('sanctum');
        app(NotificationController::class)->markRead((string) $id);

        return response()->json(['ok' => true]);
    }

    /** POST /api/v1/notifications/read-all */
    public function readAllNotifications(Request $request): JsonResponse
    {
        Auth::shouldUse('sanctum');
        app(NotificationController::class)->markAllRead();

        return response()->json(['ok' => true]);
    }

    /**
     * POST /api/v1/profile/{registrationId}/contact
     * Same rules/quota as the website: 200 {groups, quota} | {request: pending|sent|rejected, notice}
     * | 402 {upgrade|limit_reached, …}. A successful reveal is charged once.
     */
    public function revealContact(Request $request, string $registrationId)
    {
        Auth::shouldUse('sanctum');

        return app(ContactController::class)->reveal($registrationId);
    }

    /** GET /api/v1/contacts/{mine|viewers} — contact-view history. */
    public function contactHistory(Request $request, string $box): JsonResponse
    {
        abort_unless(in_array($box, ['mine', 'viewers'], true), 404);
        $c = app(ContactHistoryController::class);
        $p = $this->props($request, fn () => $box === 'mine' ? $c->mine() : $c->viewers());
        $i = $p['items'] ?? [];

        $rows = collect($i['data'] ?? [])->map(fn (array $r) => [
            'registration_id' => $r['registration_id'],
            'name'            => $r['name'],
            'gender'          => $r['gender'] ?? null,
            'age'             => ! empty($r['birth_date']) ? (int) \Carbon\Carbon::parse($r['birth_date'])->diffInYears(now()) : null,
            'district'        => $r['district'] ?? null,
            'occupation'      => $r['occupation'] ?? null,
            'height_cm'       => $r['height_cm'] ?? null,
            'photo_url'       => $r['photo_url'] ?? null,
            'viewed_at'       => $r['viewed_at'] ?? null,
        ])->values()->all();

        return response()->json([
            'data' => $rows,
            'meta' => ['current_page' => $i['current_page'] ?? 1, 'last_page' => $i['last_page'] ?? 1, 'total' => $i['total'] ?? 0],
        ]);
    }

    /** GET /api/v1/contact-requests — requests others made to see MY contact details. */
    public function contactRequests(Request $request): JsonResponse
    {
        $c = app(ContactRequestController::class);
        $p = $this->props($request, fn () => $c->index());

        return response()->json(['data' => $p['requests'] ?? []]);
    }

    /** POST /api/v1/contact-requests/{id}/respond {action: approve|reject} */
    public function respondContactRequest(Request $request, int $id): JsonResponse
    {
        return $this->flashed($request, fn () => app(ContactRequestController::class)->respond($request, $id));
    }

    /**
     * GET /api/v1/biodata/wizard/{step} — the member's OWN biodata + the step's admin field
     * overlay (visible/required/labels) and custom fields, exactly what the website wizard gets.
     */
    public function wizard(Request $request, int $step): JsonResponse
    {
        abort_unless($step >= 1 && $step <= 10, 404);
        $c = app(BiodataWizardController::class);
        $p = $this->props($request, fn () => $c->show($step));

        $bio = $p['biodata'] ?? [];
        // Moderation-only columns are not for the member's phone.
        unset($bio['admin_note'], $bio['approved_by'], $bio['approved_at'], $bio['rejected_by'], $bio['featured_at']);

        return response()->json([
            'step'          => $p['step'] ?? $step,
            'step_order'    => $p['stepOrder'] ?? [],
            'hidden_steps'  => $p['hiddenSteps'] ?? [],
            'biodata'       => $bio,
            'user'          => $p['user'] ?? null,
            'custom_fields' => $p['customFields'] ?? [],
            'field_control' => $p['fieldControl'] ?? [],
            'photo_urls'    => $p['photoUrls'] ?? [],
            'max_photos'    => $p['maxPhotos'] ?? null,
        ]);
    }

    /**
     * POST /api/v1/biodata/wizard/{step}  (same fields as the website form; save_draft=1 for a lenient save)
     * 200 {ok, next_step|null, submitted, completeness, status} | 422 {message, errors}.
     */
    public function saveWizard(Request $request, int $step): JsonResponse
    {
        abort_unless($step >= 1 && $step <= 10, 404);
        Auth::shouldUse('sanctum');

        $res = app(BiodataWizardController::class)->save($request, $step);
        $store = app('session.store');

        if ($store->has('error')) {
            $msg = (string) $store->get('error');
            $store->forget('error');
            // "complete_required_first": the redirect target is the first incomplete step.
            preg_match('~/biodata/wizard/(\d+)~', (string) ($res instanceof RedirectResponse ? $res->getTargetUrl() : ''), $mm);

            return response()->json(['ok' => false, 'message' => $msg, 'go_to_step' => isset($mm[1]) ? (int) $mm[1] : null], 422);
        }

        $target = $res instanceof RedirectResponse ? $res->getTargetUrl() : '';
        $next = preg_match('~/biodata/wizard/(\d+)~', $target, $m) ? (int) $m[1] : null;
        $bio = $request->user()->biodata()->first();

        return response()->json([
            'ok'           => true,
            'next_step'    => $request->boolean('save_draft') ? null : $next,
            'submitted'    => ! $request->boolean('save_draft') && $next === null,
            'completeness' => (int) ($bio?->completeness_score ?? 0),
            'status'       => $bio?->status,
            'message'      => (string) ($store->get('success') ?? ''),
        ]);
    }

    /** POST /api/v1/biodata/gender {gender} */
    public function wizardGender(Request $request): JsonResponse
    {
        return $this->flashed($request, fn () => app(BiodataWizardController::class)->changeGender($request));
    }

    /** POST /api/v1/biodata/mode {mode: general|islamic} */
    public function wizardMode(Request $request): JsonResponse
    {
        return $this->flashed($request, fn () => app(BiodataWizardController::class)->changeMode($request));
    }

    /** GET /api/v1/photos — my photos (signed URLs; raw storage paths never leave the server). */
    public function photos(Request $request): JsonResponse
    {
        $c = app(PhotoUploadController::class);
        $p = $this->props($request, fn () => $c->index());
        $photos = $p['photos'] ?? [];
        $urls = $p['photoUrls'] ?? [];

        return response()->json([
            'photos' => collect($photos)->map(fn ($ph, $i) => [
                'index'      => $i,
                'url'        => $urls[$i] ?? null,
                'is_primary' => (bool) ($ph['is_primary'] ?? false),
            ])->values()->all(),
            'visibility'  => $p['photoVisibility'] ?? null,
            'max'         => $p['maxPhotos'] ?? 6,
            'has_biodata' => (bool) ($p['hasBiodata'] ?? false),
            'requests'    => $p['incomingRequests'] ?? [],
        ]);
    }

    /** POST /api/v1/photos (multipart: photo | photos[]) */
    public function uploadPhoto(UploadPhotoRequest $request): JsonResponse
    {
        return $this->flashed($request, fn () => app(PhotoUploadController::class)->store($request));
    }

    /** DELETE /api/v1/photos/{index} */
    public function deletePhoto(Request $request, int $index): JsonResponse
    {
        return $this->flashed($request, fn () => app(PhotoUploadController::class)->destroy($index));
    }

    /** PUT /api/v1/photos/{index}/primary */
    public function primaryPhoto(Request $request, int $index): JsonResponse
    {
        return $this->flashed($request, fn () => app(PhotoUploadController::class)->setPrimary($index));
    }

    /** PUT /api/v1/photos/visibility {photo_visibility: public|members_only|blurred} */
    public function photoVisibility(Request $request): JsonResponse
    {
        return $this->flashed($request, fn () => app(PhotoUploadController::class)->updateVisibility($request));
    }

    /** POST /api/v1/photos/requests/{id}/respond {action: granted|denied} */
    public function respondPhotoRequest(Request $request, int $id): JsonResponse
    {
        return $this->flashed($request, fn () => app(PhotoUploadController::class)->respondRequest($request, $id));
    }

    /** GET /v1/membership — read-only plan/quota/payment status (purchases happen on the website). */
    public function membership(Request $request): JsonResponse
    {
        /** @var Registration $user */
        $user = $request->user();
        $plans = \App\Models\MembershipPlan::where('is_active', true)->orderBy('sort_order')->get([
            'id', 'name', 'duration_months', 'price', 'currency', 'features', 'badge', 'color_hex', 'is_popular',
            'contact_view_limit', 'message_limit', 'priority_placement', 'family_support', 'profile_boost_hours',
        ]);
        $latest = \App\Models\PaymentTransaction::where('registration_id', $user->registration_id)->latest()
            ->first(['transaction_no', 'plan_name', 'amount', 'status', 'created_at', 'external_transaction_id']);

        return response()->json([
            'current' => [
                'plan'    => $user->membership_plan_name,
                'plan_id' => $user->membership_plan_id,
                'status'  => $user->membership_status,
                'expires' => $user->membership_expires_at?->toDateString(),
                'active'  => (bool) $user->hasActiveMembership(),
            ],
            'contact_credits' => \App\Models\ContactCredit::remaining($user->registration_id),
            'latest_payment'  => $latest ? [
                'transaction_no' => $latest->transaction_no,
                'plan_name'      => $latest->plan_name,
                'amount'         => (float) $latest->amount,
                'status'         => $latest->status,
                'is_submitted'   => (bool) $latest->external_transaction_id,
                'created_at'     => $latest->created_at->toDateTimeString(),
            ] : null,
            'carryover' => [
                'enabled'   => \App\Services\MembershipService::carryoverEnabled(),
                'count'     => app(\App\Services\MembershipService::class)->carryoverAvailable($user),
                'is_active' => (bool) $user->hasActiveMembership(),
            ],
            'plans' => $plans,
        ]);
    }

    /** GET /v1/settings — account summary + blocked / ignored lists. */
    public function settings(Request $request): JsonResponse
    {
        /** @var Registration $user */
        $user = $request->user();
        $list = fn (string $type) => \App\Models\ProfileBlock::where('user_id', $user->registration_id)->where('type', $type)->latest()->get()
            ->map(fn ($b) => [
                'registration_id' => $b->target_id,
                'name'            => Registration::where('registration_id', $b->target_id)->value('name') ?? $b->target_id,
            ])->values();

        return response()->json([
            'user' => [
                'registration_id'    => $user->registration_id,
                'name'               => $user->name,
                'photo_visibility'   => $user->photo_visibility,
                'preferred_language' => $user->preferred_language ?? 'en',
                'hidden'             => $user->account_status === 'inactive',
                'account_status'     => $user->account_status,
            ],
            'blocked' => $list('block'),
            'ignored' => $list('ignore'),
        ]);
    }

    public function markProfile(Request $request, string $type): JsonResponse
    {
        abort_unless(in_array($type, ['block', 'ignore'], true), 404);
        $c = app(\App\Http\Controllers\Dashboard\SettingsController::class);

        return $this->flashed($request, fn () => $type === 'block' ? $c->block($request) : $c->ignore($request));
    }

    public function unmarkProfile(Request $request, string $targetId): JsonResponse
    {
        return $this->flashed($request, fn () => app(\App\Http\Controllers\Dashboard\SettingsController::class)->unmark($request, $targetId));
    }

    public function settingsVisibility(Request $request): JsonResponse
    {
        return $this->flashed($request, fn () => app(\App\Http\Controllers\Dashboard\SettingsController::class)->visibility($request));
    }

    public function settingsPassword(Request $request): JsonResponse
    {
        return $this->flashed($request, fn () => app(\App\Http\Controllers\Dashboard\SettingsController::class)->updatePassword($request));
    }

    /** DELETE /v1/settings/account — password-confirmed deletion (same effect as the website). */
    public function deleteAccount(Request $request): JsonResponse
    {
        /** @var Registration $user */
        $user = $request->user();
        $request->validate(['password' => ['required', 'string']]);
        if (! \Illuminate\Support\Facades\Hash::check($request->input('password'), $user->password)) {
            return response()->json(['ok' => false, 'level' => 'error', 'message' => __('settings.error_delete_password')], 422);
        }
        $user->tokens()->delete();
        $user->anonymizeForDeletion();
        $user->delete();

        return response()->json(['ok' => true, 'level' => 'success', 'message' => __('settings.account_deleted')]);
    }

    /** GET /v1/browse-count/{list} — live "N profiles match" for the filter sheet (same rules as the listing). */
    public function browseCount(Request $request, string $list): JsonResponse
    {
        abort_unless(in_array($list, ['all', 'general', 'islamic', 'premium'], true), 404);
        Auth::shouldUse('sanctum');
        $request->merge(['list_mode' => $list === 'all' ? '' : $list]);

        return app(SearchController::class)->count($request);
    }

    /** GET /v1/referral — referral code/link, totals and referred members (same data as the website page). */
    public function referral(Request $request): JsonResponse
    {
        $p = $this->props($request, fn () => app(\App\Http\Controllers\Dashboard\ReferralController::class)->index());

        return response()->json([
            'code'    => $p['code'] ?? '',
            'enabled' => (bool) ($p['enabled'] ?? false),
            'percent' => $p['percent'] ?? 0,
            'link'    => $p['link'] ?? '',
            'totals'  => $p['totals'] ?? [],
            'members' => $p['members'] ?? [],
        ]);
    }
}
