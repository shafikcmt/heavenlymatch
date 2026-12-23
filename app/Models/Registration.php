<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Registration extends Authenticatable implements MustVerifyEmail
{
    use HasFactory, Notifiable, HasApiTokens, SoftDeletes;

    /**
     * Send a notification, but never let a delivery failure (e.g. SMTP not
     * configured / provider down) break the action that triggered it — approving
     * a biodata or sending an interest must succeed even if the e-mail can't go out.
     * The failure is logged so it stays visible.
     */
    public function notify($instance): void
    {
        try {
            app(\Illuminate\Contracts\Notifications\Dispatcher::class)->send($this, $instance);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('Notification delivery failed', [
                'notification' => $instance::class,
                'to'           => $this->registration_id ?? $this->getKey(),
                'error'        => mb_substr($e->getMessage(), 0, 300),
            ]);
        }
    }

    protected $fillable = [
        // ── Core identity ─────────────────────────────────────────────────────
        'registration_id',
        'referred_by',
        'referred_at',
        'name',
        'gender',
        'profile_created_for',          // was missing — breaks registration create()
        'looking_for',                  // was missing — breaks registration create()
        'google_id',                    // added by 2026_05_21 migration
        'provider_name',                // social provider (google / facebook)
        'provider_id',                  // social provider's user ID
        'avatar_url',                   // avatar URL from provider

        // ── Platform & language ───────────────────────────────────────────────
        'platform_mode',                // was missing — breaks registration create()
        'preferred_language',

        // ── Email auth ────────────────────────────────────────────────────────
        'email',
        'email_verification_code',
        'email_verification_token',
        'email_verification_sent_at',
        'is_email_verified',

        // ── Mobile auth ───────────────────────────────────────────────────────
        'country_code',
        'mobile_number',
        'mobile_verification_code',
        'is_mobile_verified',
        'mobile_verified_at',

        // ── Password & session ────────────────────────────────────────────────
        'password',
        'terms_accepted_at',
        'last_login_at',

        // ── Photo privacy ─────────────────────────────────────────────────────
        'photo_visibility',             // was missing — breaks registration create()

        // ── Membership ────────────────────────────────────────────────────────
        'membership_plan_id',
        'membership_plan_name',         // added by 2026_05_21 migration
        'membership_status',
        'membership_started_at',
        'membership_expires_at',

        // ── Boost ─────────────────────────────────────────────────────────────
        'is_boosted',
        'boost_expires_at',
        'profile_views_count',

        // ── Blocking ─────────────────────────────────────────────────────────
        'blocked_at',
        'blocked_reason',

        // ── Identity verification (written by admin only) ─────────────────────
        'nid_number',
        'nid_image_front',
        'nid_image_back',
        'passport_number',
        'passport_image',
        'identity_verification_status', // was missing — breaks AdminUserController verify()
        'identity_verified_at',         // was missing — breaks AdminUserController verify()
        'identity_verified_by',         // was missing — breaks AdminUserController verify()
        'identity_rejection_reason',

        // ── 2FA ───────────────────────────────────────────────────────────────
        'two_factor_enabled',
        'two_factor_secret',

        // ── Account lifecycle ─────────────────────────────────────────────────
        'deactivated_at',
        'deletion_requested_at',

        // ── INTENTIONALLY OMITTED (never mass-assignable) ─────────────────────
        // 'role'           — must use dedicated setRole() or direct DB update by trusted code
        // 'is_admin'       — must use dedicated promoteToAdmin() or seeder only
        // 'account_status' — must use ban()/suspend()/activate() methods only
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'email_verification_code',
        'mobile_verification_code',
    ];

    protected $casts = [
        // Booleans
        'is_email_verified'   => 'boolean',
        'is_mobile_verified'  => 'boolean',
        'is_admin'            => 'boolean',
        'is_boosted'          => 'boolean',
        'two_factor_enabled'  => 'boolean',

        // Integers
        'profile_views_count' => 'integer',
        'contact_bonus'       => 'integer',
        'carryover_contacts'  => 'integer',

        // Datetimes
        'carryover_expired_at'       => 'datetime',
        'email_verified_at'          => 'datetime',
        'email_verification_sent_at' => 'datetime',
        'mobile_verified_at'         => 'datetime',
        'terms_accepted_at'          => 'datetime',
        'last_login_at'              => 'datetime',
        'blocked_at'                 => 'datetime',
        'membership_started_at'      => 'datetime',
        'membership_expires_at'      => 'datetime',
        'boost_expires_at'           => 'datetime',
        'identity_verified_at'       => 'datetime',
        'deactivated_at'             => 'datetime',
        'deletion_requested_at'      => 'datetime',
    ];

    public function biodata()
    {
        return $this->hasOne(Biodata::class, 'registration_id', 'registration_id');
    }

    public function payments()
    {
        // Third arg = local key on registrations (HM000001 string, not the integer PK)
        return $this->hasMany(PaymentTransaction::class, 'registration_id', 'registration_id');
    }

    public function activePayment()
    {
        return $this->hasOne(PaymentTransaction::class, 'registration_id', 'registration_id')
            ->where('status', 'paid')
            ->latestOfMany();
    }

    // ── MustVerifyEmail overrides ────────────────────────────────────────────
    // The schema uses is_email_verified (boolean) as the authoritative flag,
    // plus email_verified_at for timestamp. Both are set together on verify.

    public function hasVerifiedEmail(): bool
    {
        return $this->is_email_verified === true;
    }

    public function markEmailAsVerified(): bool
    {
        return $this->forceFill([
            'is_email_verified' => true,
            'email_verified_at' => now(),
        ])->save();
    }

    public function getEmailForVerification(): string
    {
        return $this->email;
    }

    /** gold | diamond | platinum for an active member (unknown plan names count as gold), else null. */
    public function membershipTier(): ?string
    {
        if (! $this->hasActiveMembership()) {
            return null;
        }
        $n = strtolower((string) $this->membership_plan_name);

        return str_contains($n, 'platinum') ? 'platinum' : (str_contains($n, 'diamond') ? 'diamond' : 'gold');
    }

    public function hasActiveMembership(): bool
    {
        return ($this->membership_status === 'active')
            && $this->membership_expires_at
            && $this->membership_expires_at->isFuture();
    }

    public function isAdmin(): bool
    {
        return (bool) ($this->is_admin ?? false) || (($this->role ?? 'user') === 'admin');
    }

    // ── Trusted action methods (use forceFill so non-fillable status fields ──────
    // ── can be updated by admin/system code without opening mass-assignment). ─────

    public function ban(string $reason = ''): void
    {
        $this->forceFill([
            'account_status' => 'banned',
            'blocked_at'     => now(),
            'blocked_reason' => $reason ?: null,
        ])->save();
    }

    public function suspend(string $reason = ''): void
    {
        $this->forceFill([
            'account_status' => 'suspended',
            'blocked_at'     => now(),
            'blocked_reason' => $reason ?: null,
        ])->save();
    }

    public function activate(): void
    {
        $this->forceFill([
            'account_status' => 'active',
            'blocked_at'     => null,
            'blocked_reason' => null,
        ])->save();
    }

    /**
     * Account deletion: soft-delete the row but release every unique identifier so the
     * same email / phone / social account can register again, and drop personal contact data.
     */
    public function anonymizeForDeletion(): void
    {
        $this->forceFill([
            'account_status'           => 'inactive',
            'deactivated_at'           => now(),
            'email'                    => 'deleted+' . $this->id . '.' . substr(md5((string) microtime(true)), 0, 8) . '@deleted.invalid',
            'mobile_number'            => null,
            'google_id'                => null,
            'provider_id'              => null,
            'email_verification_token' => null,
        ])->save();
    }

    public function setRole(string $role): void
    {
        $this->forceFill(['role' => $role])->save();
    }

    public function promoteToAdmin(): void
    {
        $this->forceFill(['is_admin' => true, 'role' => 'admin'])->save();
    }

    /** True for admins / super-admins — used to protect them from admin actions. */
    public function isProtectedAccount(): bool
    {
        return $this->isAdmin();
    }

    /** Admin-driven email verification toggle (no OTP). */
    public function markEmailVerified(bool $verified = true): void
    {
        $this->forceFill([
            'is_email_verified' => $verified,
            'email_verified_at' => $verified ? ($this->email_verified_at ?? now()) : null,
        ])->save();
    }

    /** Admin-driven phone verification toggle (no OTP). */
    public function markPhoneVerified(bool $verified = true): void
    {
        $this->forceFill([
            'is_mobile_verified' => $verified,
            'mobile_verified_at' => $verified ? ($this->mobile_verified_at ?? now()) : null,
        ])->save();
    }

    /**
     * Assign a membership. Pass a MembershipPlan for premium, or null/'free'
     * to reset to the free tier. Uses forceFill (membership fields are sensitive).
     */
    public function setMembership(MembershipPlan|string|null $plan): void
    {
        if ($plan instanceof MembershipPlan) {
            $this->forceFill([
                'membership_plan_id'    => $plan->id,
                'membership_plan_name'  => $plan->name,
                'membership_status'     => 'active',
                'membership_started_at' => now(),
                'membership_expires_at' => $plan->validity_days && $plan->validity_days > 0
                    ? now()->addDays((int) $plan->validity_days)
                    : null,
            ])->save();

            return;
        }

        // Reset to free.
        $this->forceFill([
            'membership_plan_id'    => null,
            'membership_plan_name'  => null,
            'membership_status'     => 'free',
            'membership_started_at' => null,
            'membership_expires_at' => null,
        ])->save();
    }

    protected static function boot(): void
    {
        parent::boot();

        // Attach the referrer from a referral link/code remembered in the session (covers every signup path).
        static::creating(function (self $model): void {
            if (empty($model->referred_by) && app()->bound('session') && session()->has(\App\Services\ReferralService::SESSION_KEY)) {
                $ref = \App\Services\ReferralService::resolve((string) session(\App\Services\ReferralService::SESSION_KEY));
                if ($ref) {
                    $model->referred_by = $ref;
                    $model->referred_at = now();
                }
            }
        });

        static::creating(function (self $model): void {
            if (! empty($model->registration_id)) {
                return;
            }

            // MAX(id)+1 — must include soft-deleted rows (withTrashed), otherwise the ID of a
            // deleted highest-numbered account is handed out again and collides with the
            // unique registration_id (500 on signup). Loop guards any remaining clash.
            $next = (static::withTrashed()->max('id') ?? 0) + 1;
            do {
                $candidate = 'HM' . str_pad((string) $next++, 6, '0', STR_PAD_LEFT);
            } while (static::withTrashed()->where('registration_id', $candidate)->exists());
            $model->registration_id = $candidate;
        });
    }
}
