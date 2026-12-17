<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\Registration;
use App\Services\PhotoPrivacyService;
use App\Services\ProfileCompletionService;
use App\Services\UserAccessService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Lang;
use Inertia\Middleware;
use Tighten\Ziggy\Ziggy;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    /** Translation namespaces to share with the frontend. */
    private const NAMESPACES = [
        'common',
        'auth',
        'biodata',
        'dashboard',
        'admin',
        'pricing',
        'marketing',
        'notifications',
        'validation',
        'interests',
        'inbox',
        'settings',
        'verification',
        'seo',
        'islamic',
    ];

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Global data shared with every Inertia page component.
     * Keep this lean — it is sent on every request.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        /** @var Registration|null $user */
        $user = $request->user();

        $locale = App::getLocale();

        return array_merge(parent::share($request), [
            'auth' => [
                'user' => $user ? [
                    'registration_id'   => $user->registration_id,
                    'name'              => $user->name,
                    'gender'            => $user->gender,
                    'platform_mode'     => $user->platform_mode,
                    'photo_visibility'  => $user->photo_visibility,
                    'account_status'    => $user->account_status,
                    'role'              => $user->role,
                    'is_admin'          => $user->is_admin,
                    'membership_status' => $user->membership_status,
                    'membership_plan'   => $user->membership_plan_name,
                    'membership_expires'=> $user->membership_expires_at?->toDateTimeString(),
                    'is_email_verified' => $user->is_email_verified,
                    'biodata_status'    => $user->biodata?->status,
                    'biodata_complete'  => (bool) $user->biodata?->is_completed,
                    // Own primary photo (for the mobile bottom-nav Profile tab).
                    // Null when no photo is uploaded — the frontend falls back to
                    // a gender avatar.
                    'photo_url'         => $this->ownPrimaryPhotoUrl($user),
                ] : null,
            ],
            'branding' => fn () => [
                'logo_url' => (function () {
                    try {
                        $path = (string) \App\Models\SystemSetting::get('branding.logo_path', '');
                        return $path ? \Illuminate\Support\Facades\Storage::disk('public')->url($path) : null;
                    } catch (\Throwable) {
                        return null;
                    }
                })(),
            ],
            'favoriteIds' => fn () => $user
                ? \Illuminate\Support\Facades\DB::table('favorites')->where('user_id', $user->registration_id)->pluck('favorite_id')
                : [],
            'completion' => fn () => $user
                ? ProfileCompletionService::compute($user)
                : null,
            'access' => fn () => $user
                ? UserAccessService::compute($user)
                : null,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error'   => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
                'info'    => fn () => $request->session()->get('info'),
                'track'   => fn () => $request->session()->get('track'),
            ],
            'ziggy' => fn () => [
                ...(new Ziggy)->toArray(),
                'location' => $request->url(),
            ],
            'unread_notifications' => fn () => $user
                ? \App\Models\UserNotification::where('user_id', $user->registration_id)
                    ->where('type', '!=', 'daily_match')
                    ->whereNull('read_at')
                    ->count()
                : 0,
            // Unseen new members per category tab (General / Islamic) for the tab badges.
            'new_profile_counts' => fn () => $user ? $this->newProfileCounts($user) : null,
            // Admin-only pending queue counts for the dashboard header bell.
            // Returns null (no queries) for non-admins.
            'admin_pending' => fn () => ($user && $user->is_admin) ? [
                'payments' => \App\Models\PaymentTransaction::where('status', 'pending')
                    ->whereNotNull('external_transaction_id')->count(),
                'biodatas' => \App\Models\Biodata::where('status', 'pending')->count(),
                'reports'  => \App\Models\ProfileReport::whereIn('status', ['open', 'reviewing'])->count(),
            ] : null,
            'locale'        => $locale,
            'translations'  => fn () => $this->loadTranslations($locale),
            'googleEnabled'   => $this->isSocialEnabled('google'),
            'facebookEnabled' => $this->isSocialEnabled('facebook'),
        ]);
    }

    /** Registered in the last 7 days, approved, and not yet shown to this user. */
    private function newProfileCounts(Registration $user): array
    {
        return \Illuminate\Support\Facades\Cache::remember("new_counts:{$user->registration_id}", 60, function () use ($user) {
            $gender = match ($user->looking_for ?? 'any') { 'bride' => 'female', 'groom' => 'male', default => null };
            $base = fn (string $mode) => \App\Models\Biodata::query()
                ->where('status', 'approved')->where('is_completed', true)
                ->where('registration_id', '!=', $user->registration_id)
                ->whereNotIn('registration_id', \App\Models\ProfileBlock::hiddenFor($user->registration_id))
                ->whereNotIn('registration_id', \Illuminate\Support\Facades\DB::table('new_badge_dismissals')
                    ->where('user_id', $user->registration_id)->select('profile_id'))
                ->whereHas('registration', function ($q) use ($mode, $gender) {
                    $q->where('account_status', 'active')->where('platform_mode', $mode)
                      ->where('created_at', '>=', now()->subDays(7));
                    if ($gender) $q->where('gender', $gender);
                })->count();
            return ['general' => $base('general'), 'islamic' => $base('islamic')];
        });
    }

    /**
     * Resolve a serving URL for the authenticated user's own primary photo,
     * or null when they have no photos. Uses the same signed-token proxy the
     * profile page uses; the viewer is the owner, so no blur/privacy applies.
     */
    private function ownPrimaryPhotoUrl(Registration $user): ?string
    {
        $photos = $user->biodata?->photos ?? [];

        if (empty($photos)) {
            return null;
        }

        // Prefer the flagged primary photo; fall back to the first.
        $index = 0;
        foreach ($photos as $i => $photo) {
            if (! empty($photo['is_primary'])) {
                $index = $i;
                break;
            }
        }

        return app(PhotoPrivacyService::class)->photoUrl(
            $user->registration_id,
            $index,
            $user->registration_id,
        );
    }

    private function isSocialEnabled(string $provider): bool
    {
        if (! \App\Models\SystemSetting::bool("social.{$provider}_enabled", true)) {
            return false;
        }

        return match ($provider) {
            'google'   => filled(config('services.google.client_id'))
                       && filled(config('services.google.client_secret'))
                       && filled(config('services.google.redirect')),
            'facebook' => filled(config('services.facebook.client_id'))
                       && filled(config('services.facebook.client_secret'))
                       && filled(config('services.facebook.redirect')),
            default    => false,
        };
    }

    /**
     * Load all translation namespaces for the given locale.
     * Falls back to English for any key missing in the active locale.
     *
     * @return array<string, array<string, mixed>>
     */
    private function loadTranslations(string $locale): array
    {
        $translations = [];

        foreach (self::NAMESPACES as $namespace) {
            $lines = Lang::get($namespace, [], $locale);

            // If the file doesn't exist or returned the key itself, try English
            if (! is_array($lines)) {
                $lines = Lang::get($namespace, [], 'en');
            }

            $translations[$namespace] = is_array($lines) ? $lines : [];
        }

        return $translations;
    }
}

