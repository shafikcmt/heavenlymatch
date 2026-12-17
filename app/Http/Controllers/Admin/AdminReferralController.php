<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ReferralCommission;
use App\Models\Registration;
use App\Models\SystemSetting;
use App\Services\ReferralService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminReferralController extends Controller
{
    public function index(): Response
    {
        $comm = ReferralCommission::get();
        $byReferrer = $comm->groupBy('referrer_id');

        $referrerIds = Registration::whereNotNull('referred_by')->distinct()->pluck('referred_by');
        $names = Registration::whereIn('registration_id', $referrerIds)->pluck('name', 'registration_id');

        $referrers = Registration::whereNotNull('referred_by')
            ->selectRaw('referred_by, COUNT(*) as referred')
            ->groupBy('referred_by')->orderByDesc('referred')->get()
            ->map(function ($row) use ($byReferrer, $names) {
                $c = $byReferrer->get($row->referred_by, collect());
                return [
                    'referrer_id' => $row->referred_by,
                    'name'        => $names[$row->referred_by] ?? '—',
                    'referred'    => (int) $row->referred,
                    'members'     => $c->pluck('referred_id')->unique()->count(),
                    'earned'      => (float) $c->sum('commission'),
                    'pending'     => (float) $c->where('status', 'pending')->sum('commission'),
                ];
            })->values();

        $members = Registration::whereNotNull('referred_by')->orderByDesc('referred_at')->limit(300)
            ->get(['registration_id', 'name', 'referred_by', 'referred_at', 'membership_status', 'membership_expires_at'])
            ->map(function ($r) use ($comm, $names) {
                $mine = $comm->where('referred_id', $r->registration_id);
                return [
                    'registration_id' => $r->registration_id,
                    'name'            => $r->name,
                    'referrer_id'     => $r->referred_by,
                    'referrer_name'   => $names[$r->referred_by] ?? '—',
                    'joined_at'       => $r->referred_at?->toDateString(),
                    'is_member'       => $mine->isNotEmpty() || $r->hasActiveMembership(),
                    'commission'      => (float) $mine->sum('commission'),
                ];
            })->values();

        return Inertia::render('Admin/Referrals', [
            'settings'  => ['percent' => ReferralService::percent(), 'enabled' => ReferralService::enabled()],
            'totals'    => [
                'referred' => $members->count(),
                'earned'   => (float) $comm->sum('commission'),
                'pending'  => (float) $comm->where('status', 'pending')->sum('commission'),
            ],
            'referrers' => $referrers,
            'members'   => $members,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'percent' => ['required', 'numeric', 'min:0', 'max:100'],
            'enabled' => ['required', 'boolean'],
        ]);
        SystemSetting::setValue('referral.percent', (string) $data['percent'], 'string');
        SystemSetting::setValue('referral.enabled', $data['enabled'] ? '1' : '0', 'string');

        return back()->with('success', __('admin.settings_saved'));
    }

    /** Mark every pending commission of one referrer as paid out. */
    public function settle(Request $request): RedirectResponse
    {
        $data = $request->validate(['referrer_id' => ['required', 'string']]);
        ReferralCommission::where('referrer_id', $data['referrer_id'])->where('status', 'pending')
            ->update(['status' => 'paid', 'paid_at' => now()]);

        return back()->with('success', __('admin.settings_saved'));
    }
}
