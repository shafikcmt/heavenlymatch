<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\ReferralCommission;
use App\Models\Registration;
use App\Services\ReferralService;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class ReferralController extends Controller
{
    public function index(): Response
    {
        /** @var Registration $user */
        $user = Auth::user();
        $id   = $user->registration_id;

        $commissions = ReferralCommission::where('referrer_id', $id)->get()->groupBy('referred_id');

        $members = Registration::where('referred_by', $id)
            ->orderByDesc('referred_at')
            ->get(['registration_id', 'name', 'referred_at', 'membership_status', 'membership_expires_at'])
            ->map(function ($r) use ($commissions) {
                $c = $commissions->get($r->registration_id, collect());
                return [
                    'registration_id' => $r->registration_id,
                    'name'            => $r->name,
                    'joined_at'       => $r->referred_at?->toDateString(),
                    'is_member'       => $c->isNotEmpty() || $r->hasActiveMembership(),
                    'commission'      => (float) $c->sum('commission'),
                ];
            })->values();

        return Inertia::render('Referral/Index', [
            'code'    => $id,
            'enabled' => ReferralService::enabled(),
            'percent' => ReferralService::percent(),
            'link'    => url('/register?ref=' . $id),
            'totals'  => [
                'referred' => $members->count(),
                'members'  => $members->where('is_member', true)->count(),
                'earned'   => (float) ReferralCommission::where('referrer_id', $id)->sum('commission'),
                'paid'     => (float) ReferralCommission::where('referrer_id', $id)->where('status', 'paid')->sum('commission'),
            ],
            'members' => $members,
        ]);
    }
}
