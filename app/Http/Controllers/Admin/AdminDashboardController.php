<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Biodata;
use App\Models\PaymentTransaction;
use App\Models\ProfileReport;
use App\Models\Registration;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class AdminDashboardController extends Controller
{
    public function index(): Response
    {
        $stats = [
            'total_users'      => Registration::count(),
            'active_users'     => Registration::where('account_status', 'active')->count(),
            'pending_biodatas' => Biodata::where('status', 'pending')->count(),
            'new_today'        => Registration::whereDate('created_at', today())->count(),
            'total_premium'    => Registration::where('membership_status', 'active')->count(),
            'pending_payments' => PaymentTransaction::where('status', 'pending')
                                    ->whereNotNull('external_transaction_id')
                                    ->count(),
            'open_reports'     => ProfileReport::whereIn('status', ['open', 'reviewing'])->count(),
            'total_revenue'    => (float) PaymentTransaction::where('status', 'paid')->sum('amount'),
        ];

        $recentUsers = Registration::latest()
            ->take(10)
            ->get(['registration_id', 'name', 'email', 'gender', 'account_status', 'membership_status', 'created_at']);

        $pendingBiodatas = Biodata::with('registration:registration_id,name,email,gender')
            ->where('status', 'pending')
            ->latest()
            ->take(5)
            ->get(['id', 'registration_id', 'status', 'updated_at']);

        $pendingPayments = PaymentTransaction::with('registration:registration_id,name,email')
            ->where('status', 'pending')
            ->whereNotNull('external_transaction_id')
            ->oldest()
            ->take(5)
            ->get(['id', 'registration_id', 'transaction_no', 'plan_name', 'amount', 'updated_at']);

        return Inertia::render('Admin/Dashboard', [
            'stats'           => $stats,
            'cards'           => $this->headlineCards($stats),
            'charts'          => $this->charts(),
            'recentUsers'     => $recentUsers,
            'pendingBiodatas' => $pendingBiodatas,
            'pendingPayments' => $pendingPayments,
        ]);
    }

    /**
     * Headline stat cards with a 7-day sparkline + period-over-period change.
     *
     * @param  array<string, mixed>  $stats
     * @return array<string, array{value: int|float, change: float, spark: array<int, int|float>}>
     */
    private function headlineCards(array $stats): array
    {
        $days = $this->lastDays(7);

        $newPerDay = $this->countByDay(Registration::query(), $days);
        $bioPerDay = $this->countByDay(Biodata::query(), $days);
        $revPerDay = $this->revenueByDay($days);

        // Total users: cumulative line ending at the current total.
        $newSum   = $newPerDay->sum();
        $base     = max(0, (int) $stats['total_users'] - $newSum);
        $running  = $base;
        $totalSpark = $newPerDay->map(function ($n) use (&$running) {
            $running += $n;
            return $running;
        })->all();

        return [
            'total_users' => [
                'value'  => (int) $stats['total_users'],
                'change' => $base > 0 ? round($newSum / $base * 100, 1) : 0.0,
                'spark'  => $totalSpark,
            ],
            'new_today' => [
                'value'  => (int) $stats['new_today'],
                'change' => $this->pctChange($newPerDay),
                'spark'  => $newPerDay->all(),
            ],
            'pending_approvals' => [
                'value'  => (int) $stats['pending_biodatas'],
                'change' => $this->pctChange($bioPerDay),
                'spark'  => $bioPerDay->all(),
            ],
            'revenue_today' => [
                'value'  => (float) $revPerDay->last(),
                'change' => $this->pctChange($revPerDay),
                'spark'  => $revPerDay->all(),
            ],
        ];
    }

    /**
     * Chart datasets: 30-day user growth, 6-month revenue, gender split,
     * top locations. Grouped in PHP to stay database-portable.
     *
     * @return array<string, mixed>
     */
    private function charts(): array
    {
        // ── User growth (last 30 days) ──
        $growthDays = $this->lastDays(30);
        $growthCounts = $this->countByDay(Registration::query(), $growthDays);
        $userGrowth = $growthDays->map(fn (Carbon $d, int $i) => [
            'date'  => $d->format('M j'),
            'count' => (int) $growthCounts[$i],
        ])->values();

        // ── Revenue (last 6 months) ──
        $monthKeys = collect(range(0, 5))->map(fn ($i) => now()->startOfMonth()->subMonths(5 - $i));
        $paidByMonth = PaymentTransaction::where('status', 'paid')
            ->get(['amount', 'paid_at', 'created_at'])
            ->groupBy(fn ($t) => Carbon::parse($t->paid_at ?? $t->created_at)->format('Y-m'))
            ->map(fn (Collection $g) => (float) $g->sum('amount'));
        $revenueMonthly = $monthKeys->map(fn (Carbon $m) => [
            'month' => $m->format('M'),
            'total' => (float) ($paidByMonth[$m->format('Y-m')] ?? 0),
        ])->values();

        // ── Gender split ──
        $genderSplit = [
            'male'   => Registration::where('gender', 'male')->count(),
            'female' => Registration::where('gender', 'female')->count(),
        ];

        // ── Top locations (by biodata division) ──
        $topLocations = Biodata::query()
            ->whereNotNull('division')
            ->where('division', '!=', '')
            ->selectRaw('division, COUNT(*) as total')
            ->groupBy('division')
            ->orderByDesc('total')
            ->limit(6)
            ->get()
            ->map(fn ($r) => ['label' => (string) $r->division, 'count' => (int) $r->total])
            ->values();

        return [
            'userGrowth'     => $userGrowth,
            'revenueMonthly' => $revenueMonthly,
            'genderSplit'    => $genderSplit,
            'topLocations'   => $topLocations,
        ];
    }

    /** Carbon dates for the last $n days, oldest → today. */
    private function lastDays(int $n): Collection
    {
        $start = today()->subDays($n - 1);

        return collect(range(0, $n - 1))->map(fn (int $i) => $start->copy()->addDays($i));
    }

    /**
     * Per-day row counts for a model within the given day range.
     *
     * @param  \Illuminate\Database\Eloquent\Builder<*>  $query
     */
    private function countByDay($query, Collection $days): Collection
    {
        $grouped = $query
            ->where('created_at', '>=', $days->first()->copy()->startOfDay())
            ->get(['created_at'])
            ->groupBy(fn ($r) => $r->created_at->toDateString())
            ->map->count();

        return $days->map(fn (Carbon $d) => (int) ($grouped[$d->toDateString()] ?? 0));
    }

    /** Per-day paid revenue within the given day range. */
    private function revenueByDay(Collection $days): Collection
    {
        $grouped = PaymentTransaction::where('status', 'paid')
            ->get(['amount', 'paid_at', 'created_at'])
            ->groupBy(fn ($t) => Carbon::parse($t->paid_at ?? $t->created_at)->toDateString())
            ->map(fn (Collection $g) => (float) $g->sum('amount'));

        return $days->map(fn (Carbon $d) => (float) ($grouped[$d->toDateString()] ?? 0));
    }

    /** Percentage change of the last point vs. the previous point in a series. */
    private function pctChange(Collection $series): float
    {
        if ($series->count() < 2) {
            return 0.0;
        }
        $last = (float) $series->last();
        $prev = (float) $series->get($series->count() - 2);

        if ($prev == 0.0) {
            return $last > 0 ? 100.0 : 0.0;
        }

        return round(($last - $prev) / $prev * 100, 1);
    }
}
