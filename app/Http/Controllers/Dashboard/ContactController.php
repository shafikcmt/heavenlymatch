<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\Biodata;
use App\Models\ContactCredit;
use App\Models\ContactRequest;
use App\Models\UserNotification;
use App\Models\MembershipPlan;
use App\Models\ProfileBlock;
use App\Models\Registration;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

/** "Contact details" — a paid feature limited by the plan's contact_view_limit (0 = unlimited). */
class ContactController extends Controller
{
    /** @return array{limit:int,used:int,remaining:int|null,unlimited:bool} */
    public static function quota(Registration $user): array
    {
        $plan  = $user->membership_plan_id ? MembershipPlan::find($user->membership_plan_id) : null;
        $limit = (int) ($plan?->contact_view_limit ?? 0);
        if ($limit > 0) {
            $limit += (int) $user->contact_bonus; // views carried over from the previous plan
        }
        $used  = DB::table('contact_views')->where('viewer_id', $user->registration_id)->where('source', 'plan')
            ->when($user->membership_started_at, fn ($q, $d) => $q->where('created_at', '>=', $d))
            ->count();

        return [
            'credits'   => ContactCredit::remaining($user->registration_id),
            'limit'     => $limit,
            'used'      => $used,
            'unlimited' => $limit === 0 && ($plan !== null || $user->hasActiveMembership()),
            'remaining' => ($limit === 0 && ($plan !== null || $user->hasActiveMembership())) ? null : max(0, $limit - $used),
        ];
    }

    public function reveal(string $registrationId): JsonResponse
    {
        /** @var Registration $user */
        $user = Auth::user();
        $me   = $user->registration_id;

        if ($registrationId === $me || ProfileBlock::blockedBetween($me, $registrationId)) {
            return response()->json(['message' => __('common.error')], 403);
        }

        $profile = Registration::where('registration_id', $registrationId)->firstOrFail();
        $bio     = Biodata::where('registration_id', $registrationId)->first();

        $already = DB::table('contact_views')->where('viewer_id', $me)->where('profile_id', $registrationId)->exists();
        $q = self::quota($user);

        // Private profiles: contact details are shown only after the owner approves a request.
        if (! $already && $bio?->contact_needs_approval) {
            $last = ContactRequest::where('requester_id', $me)->where('owner_id', $registrationId)->latest('id')->first();
            $status = null;
            if ($last?->status === 'pending') {
                $status = 'pending';
            } elseif ($last?->status === 'rejected' && $last->responded_at?->gt(now()->subDays((int) config('contact.retry_days', 7)))) {
                $status = 'rejected';
            } elseif ($last?->status !== 'approved') {
                ContactRequest::create(['requester_id' => $me, 'owner_id' => $registrationId, 'status' => 'pending']);
                $status = 'sent';
                $this->notifyOwner($user, $profile);
            }

            if ($status !== null) {
                return response()->json([
                    'request' => $status,
                    'notice'  => __('dashboard.contact_request_' . $status),
                    'name'    => $profile->name,
                    'groups'  => [],
                    'quota'   => $q,
                ]);
            }
        }

        if (!$already) {
            // A reveal is paid either from the membership quota or from a pay-per-profile pack credit.
            $member    = $user->hasActiveMembership();
            $planOk    = $member && ($q['unlimited'] || $q['remaining'] > 0);
            $source    = $planOk ? 'plan' : null;

            if (! $planOk) {
                $paid = DB::transaction(fn () => ContactCredit::consume($me));
                $source = $paid ? 'pack' : null;
            }

            if ($source === null) {
                // No membership and no credits → plans; member over limit → plans too.
                return response()->json(
                    $member ? ['limit_reached' => true, 'url' => route('upgrade.plans'), 'quota' => $q]
                            : [
                                'upgrade' => true, 'coupon' => 'contact',
                                'price'   => \App\Services\CouponService::contactPrice(),
                                'url'     => route('upgrade.coupon', ['kind' => 'contact', 'target' => $registrationId]),
                                'message' => __('dashboard.coupon_contact_msg', ['price' => \App\Services\CouponService::contactPrice()]),
                            ],
                    402,
                );
            }

            DB::table('contact_views')->insert(['viewer_id' => $me, 'profile_id' => $registrationId, 'source' => $source, 'created_at' => now(), 'updated_at' => now()]);
            $q = self::quota($user);
        }

        // The owner chooses whose contacts are visible: self / guardian / both. Contacts of
        // the other party are masked on the server so the real values never reach the browser.
        $with = $bio?->contact_with ?: 'guardian';
        $hasSelf     = $profile->mobile_number || $bio?->whatsapp_number || $profile->email;
        $hasGuardian = $bio?->guardian_mobile || $bio?->guardian_whatsapp;
        $showSelf     = in_array($with, ['self', 'both'], true);
        $showGuardian = in_array($with, ['guardian', 'both'], true);
        // Never show an empty popup: if the owner's chosen party has no numbers saved
        // (older biodata), fall back to whichever party does have contact details.
        if (($showSelf ? $hasSelf : false) === false && ($showGuardian ? $hasGuardian : false) === false) {
            $showSelf = (bool) $hasSelf;
            $showGuardian = (bool) $hasGuardian;
        }

        $mask = fn (string $v) => preg_replace('/[^@.\s+-]/u', '•', $v);
        $item = function (string $key, ?string $value, string $kind, bool $open) use ($mask) {
            if (! $value) {
                return null;
            }
            return ['key' => $key, 'value' => $open ? $value : $mask($value), 'kind' => $kind, 'locked' => ! $open];
        };

        $groups = [
            [
                'owner'    => 'self',
                'title'    => $bio?->contact_person_name ?: $profile->name,
                'subtitle' => null,
                'locked'   => ! $showSelf,
                'contacts' => array_values(array_filter([
                    $item('phone', $profile->mobile_number, 'phone', $showSelf),
                    $item('whatsapp', $bio?->whatsapp_number, 'whatsapp', $showSelf),
                    $item('email', $profile->email, 'email', $showSelf),
                ])),
            ],
            [
                'owner'    => 'guardian',
                'title'    => $bio?->guardian_name ?: null,
                'subtitle' => $bio?->guardian_relationship ?: null,
                'locked'   => ! $showGuardian,
                'contacts' => array_values(array_filter([
                    $item('guardian_phone', $bio?->guardian_mobile, 'phone', $showGuardian),
                    $item('guardian_whatsapp', $bio?->guardian_whatsapp, 'whatsapp', $showGuardian),
                ])),
            ],
        ];

        return response()->json([
            'name'     => $profile->name,
            // Only the boxes the owner allowed are sent at all (nothing masked/locked for the rest).
            'groups'   => array_values(array_filter($groups, fn ($g) => ! $g['locked'] && count($g['contacts']) > 0)),
            'quota'    => $q,
        ]);
    }

    /** Tell the profile owner who wants to contact them (name + profession) and where to answer. */
    private function notifyOwner(Registration $requester, Registration $owner): void
    {
        $lang = $owner->preferred_language ?? 'bn';
        $occ  = Biodata::where('registration_id', $requester->registration_id)->value('occupation');
        $job  = $occ ? self::label((string) $occ, $lang) : null;
        $key  = $job ? 'contact_request_body' : 'contact_request_body_nojob';

        UserNotification::send(
            $owner->registration_id,
            'contact_request',
            trans('notifications.contact_request_title', ['name' => $requester->name], $lang),
            trans('notifications.' . $key, ['name' => $requester->name, 'job' => $job], $lang),
            ['from' => $requester->registration_id, 'action_url' => '/contact-requests'],
        );
    }

    /** Human label for a stored option value (falls back to a prettified string). */
    public static function label(string $v, string $lang): string
    {
        foreach (['biodata', 'common'] as $ns) {
            $r = trans("$ns.$v", [], $lang);
            if ($r !== "$ns.$v") {
                return is_string($r) ? $r : $v;
            }
        }

        return str_replace('_', ' ', $v);
    }
}
