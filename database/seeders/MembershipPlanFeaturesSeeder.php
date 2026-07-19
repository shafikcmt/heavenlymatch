<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\MembershipPlan;
use Illuminate\Database\Seeder;

/**
 * Seeds sample marketing `features` onto the existing membership plans
 * (which are created column-only by the 2026_06_01_000002 migration).
 *
 * Idempotent — re-running simply re-applies the same lists. Features are
 * keyed by tier name, so every duration variant of a tier shares them.
 * These are free-text marketing bullets surfaced on /pricing and /upgrade;
 * admins can override them per-plan from Admin → Membership Plans.
 */
class MembershipPlanFeaturesSeeder extends Seeder
{
    public function run(): void
    {
        $featuresByTier = [
            'Gold' => [
                'Browse unlimited profiles',
                'View contact details of your matches',
                'Direct messaging with matches',
                'See who viewed your profile',
                'Verified members only',
            ],
            'Diamond' => [
                'Everything in Gold',
                'Priority placement in search results',
                'Profile boost to get noticed faster',
                'Family & guardian messaging support',
                'Advanced compatibility matching',
                'Priority customer support',
            ],
            'Platinum' => [
                'Everything in Diamond',
                'Unlimited contact views & messaging',
                'Maximum profile boost hours',
                'Dedicated relationship manager',
                'Featured profile badge',
                '24/7 premium support',
            ],
        ];

        foreach ($featuresByTier as $name => $features) {
            MembershipPlan::where('name', $name)->get()->each(
                fn (MembershipPlan $plan) => $plan->update(['features' => $features]),
            );
        }
    }
}
