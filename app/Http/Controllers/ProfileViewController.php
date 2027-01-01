<?php

namespace App\Http\Controllers;

use App\Models\Biodata;
use App\Models\ConnectionRequest;
use App\Models\Conversation;
use App\Models\PhotoAccessRequest;
use App\Models\ProfileView;
use App\Models\Registration;
use App\Services\BiodataFieldService;
use App\Services\PhotoPrivacyService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class ProfileViewController extends Controller
{
    public function __construct(
        private PhotoPrivacyService $photoPrivacy,
        private BiodataFieldService $fields,
    ) {}

    public function show(string $registrationId): Response
    {
        $profile = Registration::with('biodata')
            ->where('registration_id', $registrationId)
            ->where(fn ($q) => $q->where('account_status', 'active')
                ->orWhere('registration_id', Auth::user()?->registration_id ?? '-'))
            ->firstOrFail();

        $biodata  = $profile->biodata;

        /** @var Registration|null $viewer */
        $viewer   = Auth::user();
        $viewerId = $viewer?->registration_id;

        // Blocked in either direction → profile is unavailable.
        if ($viewerId && $viewerId !== $registrationId
            && \App\Models\ProfileBlock::blockedBetween($viewerId, $registrationId)) {
            abort(404);
        }

        if ($viewerId && $viewerId !== $registrationId) {
            // One "viewed" record per (viewer, profile); repeat visits just bump
            // viewed_at instead of inserting duplicate rows. Guests never reach here.
            ProfileView::updateOrCreate(
                ['profile_id' => $registrationId, 'viewer_id' => $viewerId],
                ['viewed_at' => now()]
            );
        }

        // ── Social state ──────────────────────────────────────────────────────
        $interestSent      = false;
        $interestReminders = 0;
        $interestCooldown  = null;
        $interestReceived  = false;
        $isConnected       = false;
        $isShortlisted     = false;
        $isAlreadyReported = false;
        $conversationId    = null;

        if ($viewerId) {
            $myInterest = ConnectionRequest::where('sender_id', $viewerId)
                ->where('receiver_id', $registrationId)->first(['status', 'reminder_count', 'last_reminded_at']);
            $interestSent = $myInterest !== null;
            if ($myInterest) {
                $interestReminders = (int) $myInterest->reminder_count;
                $cd = $myInterest->last_reminded_at?->copy()->addHours(\App\Http\Controllers\Dashboard\InterestController::REMINDER_COOLDOWN_HOURS);
                $interestCooldown = ($cd && $cd->isFuture()) ? $cd->toIso8601String() : null;
            }

            $interestReceived = ConnectionRequest::where('sender_id', $registrationId)
                ->where('receiver_id', $viewerId)->pending()->exists();

            $isConnected = ConnectionRequest::where('status', 'accepted')
                ->where(fn ($q) => $q->where('sender_id', $viewerId)->where('receiver_id', $registrationId))
                ->orWhere(fn ($q) => $q->where('sender_id', $registrationId)->where('receiver_id', $viewerId)->where('status', 'accepted'))
                ->exists();

            if ($isConnected) {
                $conversationId = Conversation::where(function ($q) use ($viewerId, $registrationId) {
                    $q->where('user_a_id', $viewerId)->where('user_b_id', $registrationId);
                })->orWhere(function ($q) use ($viewerId, $registrationId) {
                    $q->where('user_a_id', $registrationId)->where('user_b_id', $viewerId);
                })->value('id');
            }

            $isShortlisted = \Illuminate\Support\Facades\DB::table('shortlists')
                ->where('user_id', $viewerId)
                ->where('shortlisted_id', $registrationId)
                ->exists();

            $isAlreadyReported = \Illuminate\Support\Facades\DB::table('profile_reports')
                ->where('reporter_id', $viewerId)
                ->where('reported_id', $registrationId)
                ->exists();
        }

        // ── Sanitize biodata ─────────────────────────────────────────────────
        // Strip private contact fields for viewers who are not connected and
        // not viewing their own profile. Guardian contact is shown only via
        // the Dashboard/Profile page (own view) or after connection.
        $biodataData = null;
        if ($biodata) {
            $biodataData = $biodata->toArray();
            $biodataData['birth_date'] = $biodata->birth_date?->format('Y-m-d');

            $isOwner = $viewerId === $registrationId;
            if (! $isOwner) {
                // Moderation-only columns are never meant for other members.
                unset(
                    $biodataData['admin_note'], $biodataData['approved_by'], $biodataData['approved_at'],
                    $biodataData['rejected_by'], $biodataData['rejected_at'], $biodataData['rejection_reason'],
                    $biodataData['featured_at'], $biodataData['profile_score'],
                );
            }
            if (! $isOwner && ! $isConnected) {
                unset(
                    $biodataData['guardian_mobile'],
                    $biodataData['guardian_email'],
                    $biodataData['guardian_relationship'],
                    $biodataData['guardian_name'],
                    $biodataData['guardian_whatsapp'],
                    $biodataData['contact_person_name'],
                    $biodataData['whatsapp_number'],
                    $biodataData['permanent_address'],
                    $biodataData['present_address'],
                );

                // Honour the user's income-privacy choice for non-connected viewers.
                if (($biodataData['income_privacy'] ?? null) === 'private') {
                    unset($biodataData['monthly_income']);
                }
            }
        }

        // ── Photos via signed serving URLs (no raw storage paths) ────────────
        $photos = collect($biodata?->photos ?? [])
            ->values()
            ->map(function ($photo, int $index) use ($profile, $viewer, $viewerId) {
                return [
                    'url'        => $this->photoPrivacy->photoUrl($profile->registration_id, $index, $viewerId),
                    'is_primary' => (bool) ($photo['is_primary'] ?? ($index === 0)),
                    'blurred'    => $this->photoPrivacy->shouldBlur($profile, $viewer),
                ];
            })
            ->all();

        // ── Photo access request status (Islamic mode only) ─────────────────
        $photoAccessStatus = null;
        if ($viewerId && $viewerId !== $registrationId && $profile->platform_mode === 'islamic') {
            $accessRequest = PhotoAccessRequest::where('requester_id', $viewerId)
                ->where('profile_id', $registrationId)
                ->first();
            $photoAccessStatus = $accessRequest?->status;
        }

        return Inertia::render('Profile/Show', [
            'profile' => [
                'registration_id' => $profile->registration_id,
                'name'            => $profile->name,
                'gender'          => $profile->gender,
                'platform_mode'   => $profile->platform_mode,
                'profile_created_for' => $profile->profile_created_for,
            ],
            'biodata'            => $biodataData,
            // Admin-defined custom fields (Phase E3), respecting privacy/visibility.
            'customFields'       => $this->fields->customProfileFields(
                $biodata,
                viewerIsOwnerOrAdmin: ($viewerId === $registrationId) || $isConnected,
            ),
            'photos'             => $photos,
            'interestSent'       => $interestSent,
            'interestReminders'  => $interestReminders,
            'interestCooldown'   => $interestCooldown,
            'interestReceived'   => $interestReceived,
            'isConnected'        => $isConnected,
            'conversationId'     => $conversationId,
            // My last message to this member (read? reaction?) and theirs to me.
            'messageStatus'      => $viewerId && $viewerId !== $registrationId
                ? \App\Services\MessageStatus::between($viewerId, $registrationId)
                : null,
            'isShortlisted'      => $isShortlisted,
            'isOwnProfile'       => $viewerId === $registrationId,
            'isAlreadyReported'  => $isAlreadyReported,
            'photoAccessStatus'  => $photoAccessStatus,
            'contactViewed'      => $viewerId && $viewerId !== $registrationId
                && \Illuminate\Support\Facades\DB::table('contact_views')->where('viewer_id', $viewerId)->where('profile_id', $registrationId)->exists(),
            'contactQuota'       => \App\Http\Controllers\Dashboard\ContactController::quota($viewer),
            'profileTrust'       => [
                'isEmailVerified'    => $profile->is_email_verified,
                'isIdentityVerified' => $profile->identity_verification_status === 'verified',
                'biodataApproved'    => $biodata?->status === 'approved',
                'isPremium'          => $profile->hasActiveMembership(),
            ],
        ]);
    }

    public function myProfile(): Response
    {
        /** @var Registration $user */
        $user    = Auth::user();
        $biodata = $user->biodata;

        $biodataData = null;
        if ($biodata) {
            $biodataData = $biodata->toArray();
            $biodataData['birth_date'] = $biodata->birth_date?->format('Y-m-d');
        }

        $photos = collect($biodata?->photos ?? [])
            ->values()
            ->map(function ($photo, int $index) use ($user) {
                return [
                    'url'        => $this->photoPrivacy->photoUrl($user->registration_id, $index, $user->registration_id),
                    'is_primary' => (bool) ($photo['is_primary'] ?? ($index === 0)),
                    'blurred'    => false,
                ];
            })
            ->all();

        return Inertia::render('Dashboard/Profile', [
            'biodata' => $biodataData,
            'photos'  => $photos,
            'user'    => [
                'name'                         => $user->name,
                'gender'                       => $user->gender,
                'platform_mode'                => $user->platform_mode,
                'registration_id'              => $user->registration_id,
                'account_status'               => $user->account_status,
                'is_email_verified'            => $user->is_email_verified,
                'identity_verification_status' => $user->identity_verification_status,
            ],
            'trust' => [
                'isEmailVerified'    => $user->is_email_verified,
                'isIdentityVerified' => $user->identity_verification_status === 'verified',
                'biodataApproved'    => $biodata?->status === 'approved',
                'isPremium'          => $user->hasActiveMembership(),
            ],
        ]);
    }

    public function whoViewed(): Response
    {
        /** @var Registration $user */
        $user = Auth::user();

        $isPremium = $user->hasActiveMembership();

        $viewers = ProfileView::where('profile_id', $user->registration_id)
            ->with('viewer.biodata')
            ->latest('viewed_at')
            ->when(!$isPremium, fn($q) => $q->limit(5))
            ->paginate($isPremium ? 20 : 5);

        return Inertia::render('Profile/WhoViewed', [
            'viewers'    => $viewers,
            'isPremium'  => $isPremium,
            'totalViews' => ProfileView::where('profile_id', $user->registration_id)->count(),
        ]);
    }
}
