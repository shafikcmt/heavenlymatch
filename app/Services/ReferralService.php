<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\PaymentTransaction;
use App\Models\ReferralCommission;
use App\Models\Registration;
use App\Models\SystemSetting;

/** Referral programme: a member earns a % of the first paid membership of everyone who signs up with their code/link. */
class ReferralService
{
    public const SESSION_KEY = 'referral_code';

    public static function percent(): float
    {
        return max(0, min(100, (float) SystemSetting::get('referral.percent', 10)));
    }

    public static function enabled(): bool
    {
        return SystemSetting::bool('referral.enabled', true);
    }

    /** A valid, active referrer code (registration id) or null. */
    public static function resolve(?string $code): ?string
    {
        $code = strtoupper(trim((string) $code));
        if ($code === '' || ! self::enabled()) {
            return null;
        }

        return Registration::where('registration_id', $code)->where('account_status', 'active')->value('registration_id');
    }

    /** Credit the referrer when a referred member's membership payment is activated. */
    public function recordCommission(Registration $buyer, PaymentTransaction $txn): void
    {
        if (! $buyer->referred_by || ! self::enabled() || (float) $txn->amount <= 0) {
            return;
        }
        $percent = self::percent();
        ReferralCommission::firstOrCreate(
            ['payment_transaction_id' => $txn->id],
            [
                'referrer_id'    => $buyer->referred_by,
                'referred_id'    => $buyer->registration_id,
                'plan_name'      => $txn->plan_name,
                'payment_amount' => $txn->amount,
                'percent'        => $percent,
                'commission'     => round((float) $txn->amount * $percent / 100, 2),
            ],
        );
    }
}
