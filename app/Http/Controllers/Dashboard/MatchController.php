<?php

namespace App\Http\Controllers\Dashboard;

use App\Contracts\MatchingScorerInterface;
use App\Http\Controllers\Controller;
use App\Models\ConnectionRequest;
use App\Models\ProfileView;
use App\Models\Registration;
use App\Services\PhotoPrivacyService;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class MatchController extends Controller
{
    public function __construct(
        private MatchingScorerInterface $scorer,
        private PhotoPrivacyService $photoPrivacy,
    ) {}

    public function index(Request $request): Response
    {
        /** @var Registration $user */
        $user = Auth::user();
        $biodata = $user->biodata;

        // Same filter field set as SearchController, minus `sort` (matches are
        // always ranked by compatibility).
        $filters = $request->only([
            'age_min', 'age_max', 'height_cm_min', 'height_cm_max',
            'division', 'district', 'residing_country',
            'marital_status', 'education', 'occupation_category',
            'income_min', 'income_max', 'keyword',
        ]);

        if (!$biodata) {
            return Inertia::render('Dashboard/Matches', [
                'matches'        => [],
                'hasBiodata'     => false,
                'membershipTier' => $user->hasActiveMembership() ? 'premium' : 'free',
                'filters'        => $filters,
            ]);
        }

        $limit = $user->hasActiveMembership() ? 50 : 10;
        // Score the whole candidate pool (topMatches scores every candidate
        // regardless of the limit arg), apply the listing filters, then cap to
        // the membership limit — so filtering runs across all matches, not just
        // the top N.
        $matches = $this->applyFilters(
            $this->scorer->topMatches($biodata, PHP_INT_MAX),
            $filters,
        )->take($limit)->values();

        $candidateIds = $matches->map(fn($item) => $item['biodata']->registration_id)->all();
        $sentInterestIds = ConnectionRequest::where('sender_id', $user->registration_id)
                ->whereIn('receiver_id', $candidateIds)
                ->pluck('reminder_count', 'receiver_id')
                ->all();
        $shortlistedIds = array_flip(
            DB::table('shortlists')
                ->where('user_id', $user->registration_id)
                ->whereIn('shortlisted_id', $candidateIds)
                ->pluck('shortlisted_id')
                ->all()
        );
        // Profiles this user has already opened before — single query, no N+1.
        $viewedIds = array_flip(
            ProfileView::where('viewer_id', $user->registration_id)
                ->whereIn('profile_id', $candidateIds)
                ->pluck('profile_id')
                ->all()
        );

        // Transform into ProfileCard-shaped objects
        $contactedIds = \App\Services\ContactState::forViewer($user->registration_id, $candidateIds);
        $cooldowns = InterestController::reminderCooldowns($user->registration_id, $candidateIds);
        $messageStates = \App\Services\MessageStatus::states($user->registration_id, $candidateIds);
        $transformed = $matches->map(function (array $item) use ($user, $cooldowns, $messageStates, $sentInterestIds, $shortlistedIds, $viewedIds, $contactedIds) {
            $candidate = $item['biodata'];
            $reg       = $candidate->registration;
            $photos    = $candidate->photos ?? [];

            $photoUrl = !empty($photos)
                ? $this->photoPrivacy->photoUrl($candidate->registration_id, 0, $user->registration_id)
                : null;

            return [
                'registration_id'       => $candidate->registration_id,
                'name'                  => $reg?->name ?? '',
                'gender'                => $reg?->gender ?? 'male',
                'age'                   => $candidate->birth_date ? (int) $candidate->birth_date->diffInYears(now()) : null,
                'marital_status'        => $candidate->marital_status,
                'religion'              => $candidate->religion ?? 'Islam',
                'sect'                  => $candidate->sect,
                'highest_qualification' => $candidate->highest_qualification,
                'occupation'            => $candidate->occupation,
                'occupation_category'   => $candidate->occupation_category,
                'district'              => $candidate->district,
                'division'              => $candidate->division,
                'residing_country'      => $candidate->residing_country ?? 'Bangladesh',
                'height_cm'             => $candidate->height_cm,
                'is_featured'           => (bool) $candidate->is_featured,
                'is_verified'           => $reg?->identity_verification_status === 'verified',
                'is_premium'            => $reg?->hasActiveMembership() ?? false,
                'premium_tier'          => $reg?->membershipTier(),
                'is_boosted'            => false,
                'platform_mode'         => $reg?->platform_mode ?? 'general',
                'photo_visibility'      => $reg?->photo_visibility ?? 'members_only',
                'has_photo'             => !empty($photos),
                'photo_url'             => $photoUrl,
                'blurred'               => $reg ? $this->photoPrivacy->shouldBlur($reg, $user) : true,
                'completeness_score'    => $candidate->completeness_score ?? 0,
                'last_active_at'        => ($candidate->last_active_at ?? $candidate->registration?->last_login_at ?? $candidate->updated_at)?->toISOString(),
                'match_score'           => $item['total_score'],
                'score_breakdown'       => $item['score_breakdown'],
                'interest_sent'         => isset($sentInterestIds[$candidate->registration_id]),
                'interest_reminders'    => (int) ($sentInterestIds[$candidate->registration_id] ?? 0),
                'interest_cooldown'     => $cooldowns[$candidate->registration_id] ?? null,
                'message_state'         => $messageStates[$candidate->registration_id] ?? null,
                'contacted'             => isset($contactedIds[$candidate->registration_id]),
                'plan_name'             => $reg?->hasActiveMembership() ? $reg->membership_plan_name : null,
                'is_shortlisted'        => isset($shortlistedIds[$candidate->registration_id]),
                'is_viewed_by_me'       => isset($viewedIds[$candidate->registration_id]),
            ];
        });

        return Inertia::render('Dashboard/Matches', [
            'matches'        => $transformed->values(),
            'hasBiodata'     => true,
            'membershipTier' => $user->hasActiveMembership() ? 'premium' : 'free',
            'filters'        => $filters,
        ]);
    }

    /**
     * Filter the scored match collection by the listing filters. Mirrors the
     * field set SearchController applies, so both listings behave consistently.
     *
     * @param  Collection<int, array{biodata: \App\Models\Biodata, total_score: int, score_breakdown: array}>  $scored
     * @return Collection<int, array{biodata: \App\Models\Biodata, total_score: int, score_breakdown: array}>
     */
    private function applyFilters(Collection $scored, array $filters): Collection
    {
        return $scored->filter(function (array $item) use ($filters): bool {
            $bio = $item['biodata'];

            $age = $bio->birth_date ? (int) $bio->birth_date->diffInYears(now()) : null;
            if (!empty($filters['age_min']) && ($age === null || $age < (int) $filters['age_min'])) return false;
            if (!empty($filters['age_max']) && ($age === null || $age > (int) $filters['age_max'])) return false;

            if (!empty($filters['height_cm_min']) && (int) $bio->height_cm < (int) $filters['height_cm_min']) return false;
            if (!empty($filters['height_cm_max']) && (int) $bio->height_cm > (int) $filters['height_cm_max']) return false;

            if (!empty($filters['division']) && $bio->division !== $filters['division']) return false;
            if (!empty($filters['district']) && $bio->district !== $filters['district']) return false;
            if (!empty($filters['residing_country']) && $bio->residing_country !== $filters['residing_country']) return false;
            if (!empty($filters['marital_status']) && $bio->marital_status !== $filters['marital_status']) return false;
            if (!empty($filters['occupation_category']) && $bio->occupation_category !== $filters['occupation_category']) return false;
            if (!empty($filters['education']) && $bio->highest_qualification !== $filters['education']) return false;

            if (!empty($filters['income_min']) && (int) $bio->monthly_income < (int) $filters['income_min']) return false;
            if (!empty($filters['income_max']) && (int) $bio->monthly_income > (int) $filters['income_max']) return false;

            if (!empty($filters['keyword'])) {
                $kw = (string) $filters['keyword'];
                if (stripos((string) $bio->registration_id, $kw) === false
                    && stripos((string) ($bio->registration?->name ?? ''), $kw) === false) {
                    return false;
                }
            }

            return true;
        });
    }

    public function score(string $targetId): \Illuminate\Http\JsonResponse
    {
        /** @var Registration $user */
        $user = Auth::user();
        $myBiodata     = $user->biodata;
        $targetBiodata = Registration::where('registration_id', $targetId)->first()?->biodata;

        if (!$myBiodata || !$targetBiodata) {
            return response()->json(['score' => null, 'breakdown' => []], 404);
        }

        $result = $this->scorer->score($myBiodata, $targetBiodata);

        return response()->json($result);
    }
}
