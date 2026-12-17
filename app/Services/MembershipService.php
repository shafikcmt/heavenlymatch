<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\MembershipPlan;
use App\Models\PaymentTransaction;
use App\Models\Registration;
use App\Models\SystemSetting;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class MembershipService
{
    /**
     * Activate membership for a user based on an approved transaction.
     * Uses forceFill because membership fields must never be mass-assignable.
     */
    public function activate(Registration $user, PaymentTransaction $txn): void
    {
        $expiresAt = Carbon::now()->addMonths((int) $txn->duration_months);

        // Unused contact views of the previous plan are added to the new one (admin-controlled).
        $newPlan = $txn->membership_plan_id ? MembershipPlan::find($txn->membership_plan_id) : null;
        $bonus   = 0;
        if (self::carryoverEnabled() && $newPlan && $newPlan->allow_carryover && (int) $newPlan->contact_view_limit > 0) {
            $bonus = $this->carryoverAvailable($user);
            $cap   = (int) SystemSetting::get('membership.carryover_cap', 0);
            if ($cap > 0) {
                $bonus = min($bonus, $cap);
            }
        }

        $user->forceFill([
            'contact_bonus'         => $bonus,
            'carryover_contacts'    => 0,
            'carryover_expired_at'  => null,
            'membership_plan_id'    => $txn->membership_plan_id,
            'membership_plan_name'  => $txn->plan_name,
            'membership_status'     => 'active',
            'membership_started_at' => now(),
            'membership_expires_at' => $expiresAt,
        ])->save();

        $txn->forceFill([
            'status'     => 'paid',
            'paid_at'    => now(),
            'expires_at' => $expiresAt,
        ])->save();

        app(ReferralService::class)->recordCommission($user, $txn);
    }

    /**
     * Expire a user's membership (called by a scheduled command).
     */
    public function expire(Registration $user): void
    {
        // Remember what was left so a renewal can add it to the next plan.
        $left = self::carryoverEnabled() ? $this->unusedContacts($user) : 0;

        $user->forceFill([
            'contact_bonus'         => 0,
            'carryover_contacts'    => $left,
            'carryover_expired_at'  => $left > 0 ? now() : null,
            'membership_status'     => 'expired',
            'membership_plan_id'    => null,
            'membership_plan_name'  => null,
            'membership_expires_at' => null,
        ])->save();
    }

    public static function carryoverEnabled(): bool
    {
        return SystemSetting::bool('membership.carryover_enabled', true);
    }

    /** Contact views still unused on the member's CURRENT plan (0 for unlimited / no plan). */
    public function unusedContacts(Registration $user): int
    {
        $plan  = $user->membership_plan_id ? MembershipPlan::find($user->membership_plan_id) : null;
        $limit = (int) ($plan?->contact_view_limit ?? 0);
        if ($limit <= 0) {
            return 0;
        }
        $used = DB::table('contact_views')->where('viewer_id', $user->registration_id)->where('source', 'plan')
            ->when($user->membership_started_at, fn ($q, $d) => $q->where('created_at', '>=', $d))
            ->count();

        return max(0, $limit + (int) $user->contact_bonus - $used);
    }

    /**
     * Views a renewal would carry over right now: the leftover of a still-running plan,
     * or the leftover saved at expiry (within the admin-set window, 0 = no limit).
     */
    public function carryoverAvailable(Registration $user): int
    {
        if (! self::carryoverEnabled()) {
            return 0;
        }
        if ($user->hasActiveMembership()) {
            return $this->unusedContacts($user);
        }
        $n = (int) $user->carryover_contacts;
        $window = (int) SystemSetting::get('membership.carryover_window_days', 0);
        if ($n > 0 && $window > 0 && $user->carryover_expired_at && $user->carryover_expired_at->lt(now()->subDays($window))) {
            return 0;
        }

        return $n;
    }
}
