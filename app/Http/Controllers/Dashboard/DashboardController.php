<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\ConnectionRequest;
use App\Models\Conversation;
use App\Models\MatchScore;
use App\Models\Message;
use App\Models\ProfileView;
use App\Models\Registration;
use App\Models\UserNotification;
use App\Services\MatchingEngine;
use App\Services\PhotoPrivacyService;
use App\Services\UserAccessService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private readonly MatchingEngine $engine,
        private readonly PhotoPrivacyService $photoService,
    ) {}

    public function index(Request $request): Response
    {
        /** @var Registration $user */
        $user = $request->user();
        $regId = $user->registration_id;

        $access = UserAccessService::compute($user);

        // ── Onboarding / non-approved users ───────────────────────────────────
        // Skip all matching queries (stats, daily picks, visitors) — these
        // features are locked until the biodata is approved. The frontend
        // renders a focused completion/status dashboard from `access`.
        if (! $access['can_access_matches']) {
            return Inertia::render('Dashboard/Index', [
                'stats'                => $this->emptyStats(),
                'daily_picks'          => [],
                'biodata_completeness' => $access['completion_percentage'],
                'biodata_status'       => $access['biodata_status'],
                'rejection_reason'     => $access['biodata_status'] === 'rejected'
                    ? $user->biodata?->admin_note
                    : null,
                'recent_visitors'      => [],
                'is_verified'          => $user->identity_verification_status === 'verified',
            ]);
        }

        // ── Stats (cached 15 min) ─────────────────────────────────────────────
        $stats = Cache::remember("dashboard_stats:{$regId}", 900, function () use ($regId) {
            return [
                'matches_today'      => MatchScore::where('user_id', $regId)
                    ->where('computed_at', '>=', now()->startOfDay())->count(),
                'interests_received' => ConnectionRequest::where('receiver_id', $regId)
                    ->where('status', 'pending')->count(),
                'interests_sent'     => ConnectionRequest::where('sender_id', $regId)
                    ->where('status', 'pending')->count(),
                'profile_views'      => \App\Models\ProfileView::where('profile_id', $regId)
                    ->where('viewed_at', '>=', now()->subDays(7))->count(),
                'messages_unread'    => \App\Models\Message::whereHas('conversation', fn ($q) =>
                        $q->where('user_a_id', $regId)->orWhere('user_b_id', $regId)
                    )
                    ->where('sender_id', '!=', $regId)
                    ->whereNull('read_at')
                    ->count(),
                'shortlisted_count'  => \Illuminate\Support\Facades\DB::table('shortlists')
                    ->where('user_id', $regId)->count(),
            ];
        });

        // ── Daily picks (5 best AI matches, cached until midnight) ───────────
        $dailyPicks = Cache::remember(
            "daily_picks:{$regId}:" . now()->toDateString(),
            (int) now()->diffInSeconds(now()->endOfDay()),
            function () use ($user, $regId) {
                $bio = $user->biodata;
                if (! $bio) return [];

                $precomputed = MatchScore::where('user_id', $regId)
                    ->orderByDesc('total_score')
                    ->limit(5)
                    ->with('candidate.biodata')
                    ->get();

                if ($precomputed->isNotEmpty()) {
                    return $precomputed->map(fn ($ms) => $this->formatProfile($ms->candidate, $ms->total_score, $ms->score_breakdown, $user))->filter()->values()->all();
                }

                return $this->engine->topMatchesForUser($user, 5)
                    ->map(fn ($m) => $this->formatProfile($m['biodata']->registration, $m['total_score'], $m['score_breakdown'], $user))
                    ->filter()->values()->all();
            }
        );

        // ── Mode-split daily picks (Islamic vs General carousels) ─────────────
        // Same scored pool as $dailyPicks above, partitioned by the candidate's
        // platform_mode so the dashboard can render one carousel per mode. The
        // General carousel doubles as the opposite-mode preview for Islamic users
        // (and vice-versa) — mirroring the explicit SearchController@opposite view.
        $modePicks = Cache::remember(
            "daily_picks_by_mode_v2:{$regId}:" . now()->toDateString(),
            (int) now()->diffInSeconds(now()->endOfDay()),
            function () use ($user) {
                $bio = $user->biodata;
                if (! $bio) return ['islamic' => [], 'general' => []];

                $split = ['islamic' => [], 'general' => []];
                // Query each mode separately: a single mixed top-N pool let the larger
                // mode crowd the other one out, leaving its carousel empty.
                foreach (['islamic', 'general'] as $mode) {
                    foreach ($this->engine->topMatches($bio, 5, $mode) as $m) {
                        $reg = $m['biodata']->registration;
                        if (! $reg) continue;
                        $card = $this->formatProfile($reg, $m['total_score'], $m['score_breakdown'], $user);
                        if ($card) $split[$mode][] = $card;
                    }
                }

                return $split;
            }
        );

        // ── Premium members (any active plan; Islamic or General) ─────────────
        $premiumMembers = Cache::remember("premium_members:{$regId}", 300, function () use ($user, $regId) {
            $gender = match ($user->looking_for ?? 'any') { 'bride' => 'female', 'groom' => 'male', default => null };
            $regs = Registration::query()
                ->where('membership_status', 'active')->where('membership_expires_at', '>', now())
                ->where('account_status', 'active')->where('registration_id', '!=', $regId)
                ->whereNotIn('registration_id', \App\Models\ProfileBlock::hiddenFor($regId))
                ->when($gender, fn ($q) => $q->where('gender', $gender))
                ->whereHas('biodata', fn ($q) => $q->where('status', 'approved')->where('is_completed', true))
                ->with('biodata')->orderByDesc('membership_started_at')->limit(10)->get();
            return $regs->map(function ($r) use ($user) {
                $card = $this->formatProfile($r, 0, null, $user);
                if ($card) $card['match_score'] = null;
                return $card;
            })->filter()->values()->all();
        });

        // ── Recent visitors (premium sees names, free sees blurred count) ─────
        $recentVisitors = \App\Models\ProfileView::where('profile_id', $regId)
            ->whereNotNull('viewer_id')
            ->where('viewer_id', '!=', $regId)
            ->where('viewed_at', '>=', now()->subDays(30))
            ->selectRaw('viewer_id, MAX(viewed_at) as last_view')
            ->groupBy('viewer_id')
            ->orderByDesc('last_view')
            ->limit($user->hasActiveMembership() ? 10 : 3)
            ->pluck('viewer_id')
            ->mapWithKeys(fn ($id) => [$id => Registration::where('registration_id', $id)->select('registration_id', 'name', 'gender')->first()])
            ->filter()
            ->values()
            ->map(fn ($r) => [
                'registration_id' => $r->registration_id,
                'name'            => $r->name,
                'gender'          => $r->gender,
                'photo_url'       => null,
                'has_photo'       => false,
            ])
            ->all();

        // ── Biodata completeness ──────────────────────────────────────────────
        $completeness = $user->biodata?->completeness_score ?? 0;

        return Inertia::render('Dashboard/Index', [
            'stats'               => $stats,
            'daily_picks'         => $dailyPicks,
            'daily_picks_islamic' => $modePicks['islamic'],
            'daily_picks_general' => $modePicks['general'],
            'premium_members'     => $premiumMembers,
            'biodata_completeness'=> $completeness,
            'biodata_status'      => $user->biodata?->status,
            'rejection_reason'    => $user->biodata?->status === 'rejected' ? $user->biodata?->admin_note : null,
            'recent_visitors'     => $recentVisitors,
            'is_verified'         => $user->identity_verification_status === 'verified',
            // ── Bento widgets ────────────────────────────────────────────────
            'my_id'               => $regId,
            'membership'          => [
                'plan_name'  => $user->membership_plan_name,
                'status'     => $user->membership_status,
                'is_active'  => $user->hasActiveMembership(),
                'expires_at' => $user->membership_expires_at?->toISOString(),
                'started_at' => $user->membership_started_at?->toISOString(),
                'contacts'   => $user->hasActiveMembership() ? ContactController::quota($user) : null,
            ],
            'recent_conversations'=> $this->recentConversations($regId),
            'recent_shortlist'    => $this->recentShortlist($regId),
            'views_by_day'        => $this->viewsByDay($regId),
            'recent_activity'     => UserNotification::where('user_id', $regId)
                ->where('type', '!=', 'daily_match')
                ->latest()
                ->limit(6)
                ->get(['type', 'title', 'body', 'read_at', 'created_at'])
                ->map(fn ($n) => [
                    'type'       => $n->type,
                    'title'      => $n->title,
                    'body'       => $n->body,
                    'is_read'    => $n->read_at !== null,
                    'created_at' => $n->created_at?->toISOString(),
                ])->all(),
        ]);
    }

    /** Per-day profile-view counts for the last 7 days (oldest → newest). */
    private function viewsByDay(string $regId): array
    {
        $counts = ProfileView::where('profile_id', $regId)
            ->where('viewed_at', '>=', now()->subDays(6)->startOfDay())
            ->selectRaw('DATE(viewed_at) as d, COUNT(*) as c')
            ->groupBy('d')
            ->pluck('c', 'd');

        $out = [];
        for ($i = 6; $i >= 0; $i--) {
            $day = now()->subDays($i);
            $out[] = [
                'label' => $day->format('D'),
                'count' => (int) ($counts[$day->toDateString()] ?? 0),
            ];
        }

        return $out;
    }

    /** Most recently shortlisted people (for the avatar stack). */
    private function recentShortlist(string $regId): array
    {
        return DB::table('shortlists')
            ->join('registrations', 'shortlists.shortlisted_id', '=', 'registrations.registration_id')
            ->where('shortlists.user_id', $regId)
            ->orderByDesc('shortlists.created_at')
            ->limit(5)
            ->get(['registrations.registration_id', 'registrations.name', 'registrations.gender'])
            ->map(fn ($r) => [
                'registration_id' => $r->registration_id,
                'name'            => $r->name,
                'gender'          => $r->gender,
            ])
            ->all();
    }

    /** Last 3 conversations for the Messages widget. */
    private function recentConversations(string $regId): array
    {
        return Conversation::where(function ($q) use ($regId) {
                $q->where('user_a_id', $regId)->orWhere('user_b_id', $regId);
            })
            ->with([
                'latestMessage',
                'userA:registration_id,name,gender',
                'userB:registration_id,name,gender',
            ])
            ->orderByDesc('updated_at')
            ->limit(3)
            ->get()
            ->map(function ($c) use ($regId) {
                $other  = $c->user_a_id === $regId ? $c->userB : $c->userA;
                $latest = $c->latestMessage;

                return [
                    'id'             => $c->id,
                    'other'          => $other ? [
                        'registration_id' => $other->registration_id,
                        'name'            => $other->name,
                        'gender'          => $other->gender,
                    ] : null,
                    'latest_message' => $latest ? [
                        'body'       => $latest->body,
                        'sender_id'  => $latest->sender_id,
                        'created_at' => $latest->created_at,
                    ] : null,
                    'unread_count'   => Message::where('conversation_id', $c->id)
                        ->where('sender_id', '!=', $regId)
                        ->whereNull('read_at')
                        ->count(),
                ];
            })
            ->all();
    }

    /** Zeroed stat block for users who don't yet have matching access. */
    private function emptyStats(): array
    {
        return [
            'matches_today'      => 0,
            'interests_received' => 0,
            'interests_sent'     => 0,
            'profile_views'      => 0,
            'messages_unread'    => 0,
            'shortlisted_count'  => 0,
        ];
    }

    private function formatProfile(Registration $reg, int $score, ?array $breakdown, Registration $viewer): ?array
    {
        $bio = $reg->biodata;
        if (! $bio) return null;

        return [
            'registration_id'       => $reg->registration_id,
            'name'                  => $reg->name,
            'gender'                => $reg->gender,
            'age'                   => $bio->birth_date ? (int) $bio->birth_date->diffInYears(now()) : null,
            'marital_status'        => $bio->marital_status,
            'religion'              => $bio->religion,
            'sect'                  => $bio->sect,
            'highest_qualification' => $bio->highest_qualification,
            'occupation'            => $bio->occupation,
            'occupation_category'   => $bio->occupation_category,
            'district'              => $bio->district,
            'division'              => $bio->division,
            'residing_country'      => $bio->residing_country ?? 'Bangladesh',
            'height_cm'             => $bio->height_cm,
            'is_featured'           => $bio->is_featured,
            'is_verified'           => $reg->identity_verification_status === 'verified',
            'is_premium'            => $reg->hasActiveMembership(),
            'is_boosted'            => $reg->is_boosted,
            'platform_mode'         => $reg->platform_mode,
            'photo_visibility'      => $reg->photo_visibility,
            'has_photo'             => ! empty($bio->photos),
            'photo_url'             => null,
            'blurred'               => $this->photoService->shouldBlur($reg, $viewer),
            'completeness_score'    => $bio->completeness_score,
            'last_active_at'        => $bio->last_active_at?->toISOString(),
            'match_score'           => $score,
            'score_breakdown'       => $breakdown,
        ];
    }
}
