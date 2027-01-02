<?php

namespace App\Http\Controllers\Dashboard;

use App\Contracts\MatchingScorerInterface;
use App\Http\Controllers\Controller;
use App\Models\Biodata;
use App\Models\ConnectionRequest;
use App\Models\ProfileView;
use App\Models\Registration;
use App\Services\PhotoPrivacyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class SearchController extends Controller
{
    /**
     * A profile counts as "just joined" for this many days after registration.
     * NOTE: no prior time window existed — "Just Joined" was only a sort order —
     * so this constant introduces the window rather than matching an old value.
     */
    private const NEW_BADGE_WINDOW_DAYS = 7;

    public function __construct(
        private PhotoPrivacyService $photoPrivacy,
        private MatchingScorerInterface $scorer,
    ) {}

    public function index(Request $request): Response
    {
        return $this->renderListing($request);
    }

    /** The Search tab: a focused page with just "Search by ID" and "Keyword search". */
    public function find(): Response
    {
        return Inertia::render('Dashboard/SearchFind');
    }

    /** Category tabs: every member can browse either category explicitly. */
    public function general(Request $request): Response
    {
        return $this->renderListing($request, 'general');
    }

    public function islamic(Request $request): Response
    {
        return $this->renderListing($request, 'islamic');
    }

    /** Premium members of either category (cards are tagged Islamic / General). */
    public function premium(Request $request): Response
    {
        return $this->renderListing($request, null, true);
    }

    /**
     * Opposite-mode browse — an explicit, opt-in listing of profiles in the mode
     * OPPOSITE to the current user's (general ⇄ islamic). This is the ONLY entry
     * point that bypasses the Islamic-only discovery guard applied by
     * renderListing(); default Search / Matches / command palette stay mode-scoped.
     */
    public function opposite(Request $request)
    {
        /** @var Registration $user */
        $user = Auth::user();

        // Legacy URL — now simply the other category tab.
        return redirect()->route(
            $user->platform_mode === 'islamic' ? 'search.general' : 'search.islamic',
            $request->query(),
        );
    }

    /** Live "how many profiles match" for the filter sheet (same rules as the listing). */
    public function count(Request $request): JsonResponse
    {
        /** @var Registration $user */
        $user = Auth::user();
        $mode = (string) $request->input('list_mode', '');
        [$query] = $this->listingQuery(
            $request, $user,
            in_array($mode, ['general', 'islamic'], true) ? $mode : null,
            $mode === 'premium',
        );

        return response()->json(['count' => $query->count()]);
    }

    /** Shared filter query for the listing page and the live result counter. */
    /** Islamic-profile filters the apps may send: request key => [biodata column, bool|enum]. */
    private const ISLAMIC_FILTERS = [
        'is_practicing'           => ['is_practicing', 'bool'],
        'is_islamically_educated' => ['is_islamically_educated', 'bool'],
        'prayers_info'            => ['prayers_info', 'enum'],
        'quran_recitation'        => ['quran_recitation', 'enum'],
    ];

    /** Spelling-insensitive key for a place name: Jhalakathi / Jhalokati / Jhalakati, Comilla / Cumilla … share one key. */
    private function placeKey(string $n): string
    {
        $n = strtolower(preg_replace('/\s*[\[(].*$/', '', trim($n)));
        $n = preg_replace('/[^a-z]/', '', $n);
        $aliases = ['dacca' => 'dhaka', 'chittagong' => 'chattogram', 'bogra' => 'bogura', 'barisal' => 'barishal', 'jessore' => 'jashore', 'comilla' => 'cumilla', 'chattagram' => 'chattogram', 'noakhali' => 'noakhali'];
        $n = $aliases[$n] ?? $n;
        $n = str_replace(['chh', 'ch', 'sh', 'th', 'dh', 'jh', 'gh', 'kh', 'bh', 'ph'], ['c', 'c', 's', 't', 'd', 'j', 'g', 'k', 'b', 'f'], $n);
        $n = preg_replace('/[aeiouy]/', 'a', $n);

        return preg_replace('/(.)\1+/', '$1', $n);
    }

    /** Every stored spelling (lower-case) of the given place names, found by comparing placeKey() with what is in the table. */
    private function placeVariants(array $names): array
    {
        if (! $names) {
            return [];
        }
        $keys = array_map(fn ($n) => $this->placeKey($n), $names);
        $stored = collect(['district', 'current_district', 'division', 'current_division'])
            ->flatMap(fn ($c) => Biodata::query()->whereNotNull($c)->distinct()->pluck($c))
            ->unique()
            ->filter(fn ($v) => in_array($this->placeKey((string) $v), $keys, true))
            ->map(fn ($v) => strtolower(trim((string) $v)))
            ->all();

        return array_values(array_unique(array_merge(array_map(fn ($n) => strtolower(trim($n)), $names), $stored)));
    }

    private function listingQuery(Request $request, Registration $user, ?string $forceMode, bool $premiumOnly): array
    {
        $filters = $request->only([
            'age_min', 'age_max', 'height_cm_min', 'height_cm_max',
            'division', 'district', 'residing_country',
            'marital_status', 'education', 'occupation_category',
            'religion', 'sect', 'is_practicing',
            'complexion', 'family_type', 'platform_mode',
            'income_min', 'income_max', 'keyword', 'id', 'sort',
            'mother_tongue', 'family_financial_status', 'hide_contacted', 'with_photo',
            ...array_keys(self::ISLAMIC_FILTERS),
            'nearby_district', 'nearby_division',
        ]);
        // Multi-select values arrive comma-separated ("Dhaka,Gazipur").
        $many = fn (?string $v): array => array_values(array_filter(array_map('trim', explode(',', (string) $v)), fn ($x) => $x !== ''));

        $looking_for = $user->looking_for ?? 'any';
        $genderFilter = match ($looking_for) {
            'bride'  => 'female',
            'groom'  => 'male',
            default  => null,
        };

        $query = Biodata::with('registration')
            ->where('status', 'approved')
            ->where('is_completed', true)
            ->where('registration_id', '!=', $user->registration_id)
            ->whereHas('registration', fn($q) => $q->where('account_status', 'active'))
            ->whereNotIn('registration_id', \App\Models\ProfileBlock::hiddenFor($user->registration_id));

        if ($genderFilter) {
            $query->whereHas('registration', fn($q) => $q->where('gender', $genderFilter));
        }

        // Mode scoping. $forceMode (opposite-mode browse) explicitly overrides the
        // default guard; otherwise Islamic-mode users stay locked to Islamic
        // profiles and General-mode users see all modes (existing behaviour).
        if ($premiumOnly) {
            $query->whereHas('registration', fn($q) => $q->where('membership_status', 'active')->where('membership_expires_at', '>', now()));
        } elseif ($forceMode !== null) {
            $query->whereHas('registration', fn($q) => $q->where('platform_mode', $forceMode));
        } elseif ($user->platform_mode === 'islamic') {
            $query->whereHas('registration', fn($q) => $q->where('platform_mode', 'islamic'));
        }

        // Age filter via birth_date
        if (!empty($filters['age_min'])) {
            $query->where('birth_date', '<=', now()->subYears((int)$filters['age_min'])->format('Y-m-d'));
        }
        if (!empty($filters['age_max'])) {
            $query->where('birth_date', '>=', now()->subYears((int)$filters['age_max'])->format('Y-m-d'));
        }

        if (!empty($filters['height_cm_min'])) {
            $query->where('height_cm', '>=', $filters['height_cm_min']);
        }
        if (!empty($filters['height_cm_max'])) {
            $query->where('height_cm', '<=', $filters['height_cm_max']);
        }

        foreach (['division', 'district', 'residing_country', 'marital_status', 'complexion', 'family_type', 'family_financial_status'] as $f) {
            if (!empty($filters[$f]) && ($vals = $many($filters[$f]))) {
                $query->whereIn($f, $vals);
            }
        }

        if (!empty($filters['occupation_category']) && ($vals = $many($filters['occupation_category']))) {
            $query->whereIn('occupation_category', $vals);
        }

        if (!empty($filters['education']) && ($vals = $many($filters['education']))) {
            $query->whereIn('highest_qualification', $vals);
        }

        // General / Islamic category chosen in the filter sheet (Islamic members stay locked to Islamic above).
        if (in_array($filters['platform_mode'] ?? null, ['general', 'islamic'], true)
            && $forceMode === null && ! $premiumOnly && $user->platform_mode !== 'islamic') {
            $query->whereHas('registration', fn ($q) => $q->where('platform_mode', $filters['platform_mode']));
        }

        if (! empty($filters['with_photo'])) {
            $query->whereNotNull('photos')->where('photos', '!=', '[]')->where('photos', '!=', 'null');
        }

        // Hide people this member has already contacted (contact details opened, or interest accepted).
        if (! empty($filters['hide_contacted'])) {
            $contacted = \App\Services\ContactState::allFor($user->registration_id);
            if ($contacted) {
                $query->whereNotIn('biodatas.registration_id', $contacted);
            }
        }

        // Religion filter (previously read into $filters but not applied). Sect
        // is intentionally left unfiltered here.
        if (!empty($filters['religion']) && ($vals = $many($filters['religion']))) {
            $query->whereIn('religion', $this->religionValues($vals));
        }

        // Deeni filters: one whitelist (ISLAMIC_FILTERS) → column + type. Add a line there to add a filter.
        foreach (self::ISLAMIC_FILTERS as $key => [$col, $type]) {
            if (! isset($filters[$key]) || $filters[$key] === '') {
                continue;
            }
            $vals = $many($filters[$key]);
            if ($type === 'bool') {
                // "1" / "0"; both selected means no restriction.
                if (count(array_unique($vals)) === 1) {
                    $query->where($col, $vals[0] === '1' ? 1 : 0);
                }
            } elseif ($vals) {
                $query->whereIn($col, $vals);
            }
        }

        if (!empty($filters['mother_tongue'])) {
            $query->where('mother_tongue', $filters['mother_tongue']);
        }

        if (!empty($filters['income_min'])) {
            $query->where('monthly_income', '>=', $filters['income_min']);
        }
        if (!empty($filters['income_max'])) {
            $query->where('monthly_income', '<=', $filters['income_max']);
        }

        // Search by profile ID (registration_id, e.g. "HM000014"); partial LIKE so
        // "14" or "HM0000" both resolve to "HM000014".
        if (!empty($filters['id'])) {
            $rawId  = strtoupper(trim($filters['id']));
            $digits = preg_replace('/\D/', '', $rawId);
            $query->where(function ($w) use ($rawId, $digits) {
                $w->where('biodatas.registration_id', 'like', '%' . addcslashes($rawId, '%_\\') . '%');
                if ($digits !== '') {
                    // "HM14" or "14" should find HM000014 (IDs are zero-padded to 6 digits).
                    $w->orWhere('biodatas.registration_id', 'HM' . str_pad($digits, 6, '0', STR_PAD_LEFT))
                      ->orWhere('biodatas.registration_id', 'like', '%' . $digits . '%');
                }
            });
        }

        // Keyword search: name, occupation, education or place (any word part).
        if (!empty($filters['keyword'])) {
            $kw = '%' . addcslashes(trim($filters['keyword']), '%_\\') . '%';
            $query->where(function ($w) use ($kw) {
                $w->where('biodatas.registration_id', 'like', $kw)
                  ->orWhere('biodatas.occupation', 'like', $kw)
                  ->orWhere('biodatas.highest_qualification', 'like', $kw)
                  ->orWhere('biodatas.district', 'like', $kw)
                  ->orWhere('biodatas.current_district', 'like', $kw)
                  ->orWhere('biodatas.division', 'like', $kw)
                  ->orWhere('biodatas.residing_city', 'like', $kw)
                  ->orWhere('biodatas.residing_country', 'like', $kw)
                  ->orWhereHas('registration', fn ($r) => $r->where('name', 'like', $kw));
            });
        }

        // Command-palette handoff: boolean chip_* flags resolved against the
        // seeker's own biodata (e.g. chip_location = my division).
        if ($user->biodata) {
            $this->applyChips($request, $query, $user->biodata);
        }

        return [$query, $filters];
    }

    /**
     * Shared listing pipeline for both default search and opposite-mode browse.
     * When $forceMode is null the default mode scoping applies (Islamic users
     * locked to Islamic profiles); when set it filters to exactly that mode and
     * bypasses the guard — used only by opposite().
     */
    private function renderListing(Request $request, ?string $forceMode = null, bool $premiumOnly = false): Response
    {
        /** @var Registration $user */
        $user = Auth::user();
        [$query, $filters] = $this->listingQuery($request, $user, $forceMode, $premiumOnly);

        // Sorting
        // "Nearby": permanent OR present address in the viewer's district (listed first) or division.
        if (! empty($filters['nearby_district']) || ! empty($filters['nearby_division'])) {
            $split = fn (string $v): array => array_values(array_filter(array_map('trim', explode(',', $v)), fn ($x) => $x !== ''));
            $dist = $this->placeVariants($split((string) ($filters['nearby_district'] ?? '')));
            $div  = $this->placeVariants($split((string) ($filters['nearby_division'] ?? '')));
            $in   = fn (array $v) => implode(',', array_fill(0, count($v), '?'));
            $query->where(function ($w) use ($dist, $div) {
                foreach ([['district', $dist], ['current_district', $dist], ['division', $div], ['current_division', $div]] as [$col, $vals]) {
                    if ($vals) {
                        $w->orWhereIn(\DB::raw("LOWER(biodatas.$col)"), $vals);
                    }
                }
            });
            if ($dist) {
                $query->orderByRaw("(LOWER(biodatas.district) IN ({$in($dist)}) OR LOWER(biodatas.current_district) IN ({$in($dist)})) DESC", [...$dist, ...$dist]);
            }
        }

        $sort = $filters['sort'] ?? 'newest';
        match ($sort) {
            'last_active' => $query->orderByDesc('last_active_at'),
            'featured'    => $query->orderByDesc('is_featured')->orderByDesc('completeness_score'),
            'score'       => $query->orderByDesc('completeness_score'),
            default       => $query->orderByDesc('biodatas.created_at'),
        };

        $perPage = $user->hasActiveMembership() ? 24 : 12;
        $results = $query->paginate($perPage)->withQueryString();

        $pageIds = $results->getCollection()->pluck('registration_id')->all();
        $sentInterestIds = ConnectionRequest::where('sender_id', $user->registration_id)
                ->whereIn('receiver_id', $pageIds)
                ->pluck('reminder_count', 'receiver_id')
                ->all();
        $this->interestStatuses = ConnectionRequest::where('sender_id', $user->registration_id)->whereIn('receiver_id', $pageIds)->pluck('status', 'receiver_id')->all();
        $this->interestCooldowns = InterestController::reminderCooldowns($user->registration_id, $pageIds);
        $this->messageStates = \App\Services\MessageStatus::states($user->registration_id, $pageIds);
        $shortlistedIds = array_flip(
            DB::table('shortlists')
                ->where('user_id', $user->registration_id)
                ->whereIn('shortlisted_id', $pageIds)
                ->pluck('shortlisted_id')
                ->all()
        );

        // Which of the listed profiles the current user has already opened before.
        // Single query over the page ids (uses idx_pview_viewer_profile) — no N+1.
        $viewedIds = array_flip(
            ProfileView::where('viewer_id', $user->registration_id)
                ->whereIn('profile_id', $pageIds)
                ->pluck('profile_id')
                ->all()
        );

        // ── "New" badge (default listing only) ────────────────────────────
        // A profile shows the badge when it registered within the recent window
        // AND this user hasn't already been shown it. Opposite-mode browse
        // ($forceMode set) is left untouched — no badge, no dismissals recorded.
        $newIds = [];
        {
            $threshold = now()->subDays(self::NEW_BADGE_WINDOW_DAYS);
            $dismissedIds = array_flip(
                DB::table('new_badge_dismissals')
                    ->where('user_id', $user->registration_id)
                    ->whereIn('profile_id', $pageIds)
                    ->pluck('profile_id')
                    ->all()
            );

            foreach ($results->getCollection() as $biodata) {
                $joinedAt = $biodata->registration?->created_at;
                if ($joinedAt
                    && $joinedAt->greaterThanOrEqualTo($threshold)
                    && ! isset($dismissedIds[$biodata->registration_id])
                ) {
                    $newIds[$biodata->registration_id] = true;
                }
            }

            // Record dismissals for the profiles shown as "new" this render, so
            // the badge disappears for THIS user on subsequent views. Runs after
            // $newIds is built from the pre-insert state, so the badge still
            // shows on this first render. insertOrIgnore skips the unique pair.
            if (! empty($newIds)) {
                $now  = now();
                $rows = array_map(fn ($pid) => [
                    'user_id'      => $user->registration_id,
                    'profile_id'   => $pid,
                    'dismissed_at' => $now,
                ], array_keys($newIds));

                DB::table('new_badge_dismissals')->insertOrIgnore($rows);
                \Illuminate\Support\Facades\Cache::forget("new_counts:{$user->registration_id}");
            }
        }

        // Transform Biodata records into ProfileCard-shaped objects
        $contactedIds = \App\Services\ContactState::forViewer($user->registration_id, $pageIds);
        $results->through(fn (Biodata $biodata) => $this->toCard($biodata, $user, $sentInterestIds, $shortlistedIds, $newIds, $viewedIds, $contactedIds));

        return Inertia::render('Dashboard/Search', [
            'results'        => $results,
            'filters'        => $filters,
            'membershipTier' => $user->hasActiveMembership() ? 'premium' : 'free',
            'platformMode'   => $user->platform_mode,
            'listMode'       => $premiumOnly ? 'premium' : $forceMode, // null = default search; 'general'|'islamic' = category tab
        ]);
    }

    /**
     * Lightweight JSON endpoint powering the command-palette (cmd+K) search.
     *
     * When `q` is empty it returns three curated groups (top matches, new,
     * recently active); when a query is present it returns a single ranked
     * "results" group. Filter chips resolve against the seeker's own biodata
     * (e.g. "Location" = my division), so they need no explicit value.
     */
    public function quick(Request $request): JsonResponse
    {
        /** @var Registration $user */
        $user = Auth::user();
        $bio  = $user->biodata;

        if (! $bio) {
            return response()->json(['total' => null, 'cards' => [], 'groups' => []]);
        }

        $q = trim((string) $request->input('q', ''));
        $hasChips = collect(['chip_age', 'chip_religion', 'chip_education', 'chip_location', 'chip_marital'])
            ->contains(fn ($chip) => $request->boolean($chip));

        // Header search-panel value filters (single category + sub-value).
        $valueFilters = array_filter([
            'religion'            => $request->input('religion'),
            'education'           => $request->input('education'),
            'occupation_category' => $request->input('occupation_category'),
            'division'            => $request->input('division'),
        ], fn ($v) => $v !== null && $v !== '');

        // Value-filter mode powers the header panel: full profile cards plus a
        // real total count for the "X members match" line.
        if (! empty($valueFilters)) {
            $query = $this->applyChips($request, $this->paletteBase($user), $bio);
            $this->applyValueFilters($query, $valueFilters);
            if ($q !== '') {
                $this->applyKeyword($query, $q);
            }

            $total   = (clone $query)->count();
            $matches = $query->orderByDesc('completeness_score')->limit(24)->get();

            $pageIds = $matches->pluck('registration_id')->all();
            $sentInterestIds = ConnectionRequest::where('sender_id', $user->registration_id)
                    ->whereIn('receiver_id', $pageIds)->pluck('reminder_count', 'receiver_id')->all();
            $this->interestStatuses = ConnectionRequest::where('sender_id', $user->registration_id)->whereIn('receiver_id', $pageIds)->pluck('status', 'receiver_id')->all();
            $this->interestCooldowns = InterestController::reminderCooldowns($user->registration_id, $pageIds);
            $this->messageStates = \App\Services\MessageStatus::states($user->registration_id, $pageIds);
            $shortlistedIds = array_flip(
                DB::table('shortlists')->where('user_id', $user->registration_id)
                    ->whereIn('shortlisted_id', $pageIds)->pluck('shortlisted_id')->all()
            );

            $cards = $matches
                ->map(fn (Biodata $b) => $this->toCard($b, $user, $sentInterestIds, $shortlistedIds))
                ->values()->all();

            return response()->json(['total' => $total, 'cards' => $cards, 'groups' => []]);
        }

        $groups = [];

        // A keyword or any active chip collapses to one coherent filtered list;
        // a bare palette (no query, no chips) shows the three curated groups.
        if ($q !== '' || $hasChips) {
            $query = $this->applyChips($request, $this->paletteBase($user), $bio);
            if ($q !== '') {
                $this->applyKeyword($query, $q);
            }

            $items = $query->orderByDesc('completeness_score')->limit(10)->get();
            $groups[] = ['key' => 'results', 'items' => $this->paletteItems($items, $user, $bio)];
        } else {
            // Top matches — already scored by the matching engine.
            $top = $this->scorer->topMatches($bio, 5)
                ->map(fn (array $m) => $this->paletteItem($m['biodata'], $user, (int) $m['total_score']))
                ->all();
            $groups[] = ['key' => 'top', 'items' => $top];

            $new = $this->applyChips($request, $this->paletteBase($user), $bio)
                ->orderByDesc('biodatas.created_at')->limit(5)->get();
            $groups[] = ['key' => 'new', 'items' => $this->paletteItems($new, $user, $bio)];

            $recent = $this->applyChips($request, $this->paletteBase($user), $bio)
                ->whereNotNull('last_active_at')
                ->orderByDesc('last_active_at')->limit(5)->get();
            $groups[] = ['key' => 'recent', 'items' => $this->paletteItems($recent, $user, $bio)];
        }

        // Drop empty groups so the UI never renders a bare heading.
        $groups = array_values(array_filter($groups, fn ($g) => count($g['items']) > 0));

        return response()->json(['total' => null, 'cards' => [], 'groups' => $groups]);
    }

    /** Base eligibility query for palette candidates (gender + mode scoped). */
    private function paletteBase(Registration $user)
    {
        $genderFilter = match ($user->looking_for ?? 'any') {
            'bride' => 'female',
            'groom' => 'male',
            default => null,
        };

        $query = Biodata::with('registration')
            ->where('status', 'approved')
            ->where('is_completed', true)
            ->where('registration_id', '!=', $user->registration_id)
            ->whereHas('registration', fn ($r) => $r->where('account_status', 'active'))
            ->whereNotIn('registration_id', \App\Models\ProfileBlock::hiddenFor($user->registration_id));

        if ($genderFilter) {
            $query->whereHas('registration', fn ($r) => $r->where('gender', $genderFilter));
        }
        if ($user->platform_mode === 'islamic') {
            $query->whereHas('registration', fn ($r) => $r->where('platform_mode', 'islamic'));
        }

        return $query;
    }

    /** Apply the palette's boolean filter chips, resolved from the seeker's biodata. */
    private function applyChips(Request $request, $query, Biodata $bio)
    {
        if ($request->boolean('chip_location') && $bio->division) {
            $query->where('division', $bio->division);
        }
        if ($request->boolean('chip_religion') && $bio->religion) {
            $query->where('religion', $bio->religion);
        }
        if ($request->boolean('chip_education') && $bio->highest_qualification) {
            $query->where('highest_qualification', $bio->highest_qualification);
        }
        if ($request->boolean('chip_marital')) {
            $query->where('marital_status', 'never_married');
        }
        if ($request->boolean('chip_age')) {
            if ($bio->partner_age_min) {
                $query->where('birth_date', '<=', now()->subYears((int) $bio->partner_age_min)->format('Y-m-d'));
            }
            if ($bio->partner_age_max) {
                $query->where('birth_date', '>=', now()->subYears((int) $bio->partner_age_max)->format('Y-m-d'));
            }
        }

        return $query;
    }

    /** @param Collection<int, Biodata> $candidates */
    private function paletteItems(Collection $candidates, Registration $user, Biodata $seekerBio): array
    {
        return $candidates->map(function (Biodata $candidate) use ($user, $seekerBio) {
            $score = (int) ($this->scorer->score($seekerBio, $candidate)['total_score'] ?? 0);

            return $this->paletteItem($candidate, $user, $score);
        })->all();
    }

    private function paletteItem(Biodata $candidate, Registration $user, int $score): array
    {
        $reg    = $candidate->registration;
        $photos = $candidate->photos ?? [];

        $photoUrl = ! empty($photos)
            ? $this->photoPrivacy->photoUrl($candidate->registration_id, 0, $user->registration_id)
            : null;

        return [
            'registration_id'       => $candidate->registration_id,
            'name'                  => $reg?->name ?? '',
            'gender'                => $reg?->gender ?? 'male',
            'age'                   => $candidate->birth_date ? (int) $candidate->birth_date->diffInYears(now()) : null,
            'district'              => $candidate->district,
            'division'              => $candidate->division,
            'highest_qualification' => $candidate->highest_qualification,
            'occupation'            => $candidate->occupation,
            'is_verified'           => $reg?->identity_verification_status === 'verified',
            'has_photo'             => ! empty($photos),
            'photo_url'             => $photoUrl,
            'blurred'               => $reg ? $this->photoPrivacy->shouldBlur($reg, $user) : true,
            'match_score'           => $score,
        ];
    }

    /** Keyword search across name + a few biodata columns. */
    private function applyKeyword($query, string $q): void
    {
        $kw = '%' . $q . '%';
        $query->where(function ($sub) use ($kw) {
            $sub->whereHas('registration', fn ($r) => $r->where('name', 'like', $kw))
                ->orWhere('occupation', 'like', $kw)
                ->orWhere('district', 'like', $kw)
                ->orWhere('division', 'like', $kw)
                ->orWhere('highest_qualification', 'like', $kw);
        });
    }

    /**
     * Apply the header-panel value filters. Field set mirrors the full search
     * page (religion / education / profession / division).
     *
     * @param  array<string,string>  $filters
     */
    /** Several religions at once; "Hindu" (filter bar) and "Hinduism" (wizard) are the same value. */
    private function religionValues(array $vals): array
    {
        $out = [];
        foreach ($vals as $v) {
            $out[] = $v;
            if (in_array($v, ['Hindu', 'Hinduism'], true)) {
                array_push($out, 'Hindu', 'Hinduism');
            }
        }

        return array_values(array_unique($out));
    }

    private function applyValueFilters($query, array $filters): void
    {
        if (! empty($filters['religion'])) {
            $query->whereIn('religion', $this->religionValues(array_values(array_filter(array_map('trim', explode(',', (string) $filters['religion']))))));
        }
        if (! empty($filters['education'])) {
            $query->where('highest_qualification', $filters['education']);
        }
        if (! empty($filters['occupation_category'])) {
            $query->where('occupation_category', $filters['occupation_category']);
        }
        if (! empty($filters['division'])) {
            $query->where('division', $filters['division']);
        }
    }

    /**
     * Transform a Biodata record into the ProfileCard shape used by the listing
     * cards. Shared by the full search page and the header search panel.
     *
     * @param  array<string,bool>  $sentInterestIds
     * @param  array<string,bool>  $shortlistedIds
     * @param  array<string,bool>  $newIds
     * @param  array<string,bool>  $viewedIds
     * @return array<string,mixed>
     */
    /** @var array<string,string> receiver id => interest status for the cards being built */
    private array $interestStatuses = [];

    /** @var array<string,string> receiver id => when the next reminder is allowed */
    private array $interestCooldowns = [];

    /** @var array<string,string> member id => state of my last message to them */
    private array $messageStates = [];

    private function toCard(Biodata $biodata, Registration $user, array $sentInterestIds, array $shortlistedIds, array $newIds = [], array $viewedIds = [], array $contactedIds = []): array
    {
        $reg    = $biodata->registration;
        $photos = $biodata->photos ?? [];

        $photoUrl = !empty($photos)
            ? $this->photoPrivacy->photoUrl($biodata->registration_id, 0, $user->registration_id)
            : null;

        return [
            'registration_id'       => $biodata->registration_id,
            'name'                  => $reg?->name ?? '',
            'gender'                => $reg?->gender ?? 'male',
            'age'                   => $biodata->birth_date ? (int) $biodata->birth_date->diffInYears(now()) : null,
            'marital_status'        => $biodata->marital_status,
            'religion'              => $biodata->religion ?? 'Islam',
            'sect'                  => $biodata->sect,
            'highest_qualification' => $biodata->highest_qualification,
            'occupation'            => $biodata->occupation,
            'occupation_category'   => $biodata->occupation_category,
            'district'              => $biodata->district,
            'division'              => $biodata->division,
            'residing_country'      => $biodata->residing_country ?? 'Bangladesh',
            'height_cm'             => $biodata->height_cm,
            'is_featured'           => (bool) $biodata->is_featured,
            'is_verified'           => $reg?->identity_verification_status === 'verified',
            'is_premium'            => $reg?->hasActiveMembership() ?? false,
            'premium_tier'          => $reg?->membershipTier(),
            'is_boosted'            => false,
            'platform_mode'         => $reg?->platform_mode ?? 'general',
            'photo_visibility'      => $reg?->photo_visibility ?? 'members_only',
            'has_photo'             => !empty($photos),
            'photo_url'             => $photoUrl,
            'blurred'               => $reg ? $this->photoPrivacy->shouldBlur($reg, $user) : true,
            'completeness_score'    => $biodata->completeness_score ?? 0,
            'last_active_at'        => ($biodata->last_active_at ?? $biodata->registration?->last_login_at ?? $biodata->updated_at)?->toISOString(),
            'match_score'           => null,
            'score_breakdown'       => null,
            'interest_sent'         => isset($sentInterestIds[$biodata->registration_id]),
            'interest_status'       => $this->interestStatuses[$biodata->registration_id] ?? null,
            'interest_reminders'    => (int) ($sentInterestIds[$biodata->registration_id] ?? 0),
            'interest_cooldown'     => $this->interestCooldowns[$biodata->registration_id] ?? null,
            'message_state'         => $this->messageStates[$biodata->registration_id] ?? null,
            'contacted'             => isset($contactedIds[$biodata->registration_id]),
            'plan_name'             => $biodata->registration?->hasActiveMembership() ? $biodata->registration->membership_plan_name : null,
            'is_shortlisted'        => isset($shortlistedIds[$biodata->registration_id]),
            'is_new'                => isset($newIds[$biodata->registration_id]),
            'is_viewed_by_me'       => isset($viewedIds[$biodata->registration_id]),
        ];
    }
}
