<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Members by last activity, for a personal follow-up of the ones who stopped coming.
 * Closing and reopening a profile uses the existing biodata hide/unhide actions.
 */
class AdminActivityController extends Controller
{
    /** Last seen; members without a biodata only have a login time. */
    private const LAST = 'COALESCE(b.last_active_at, r.last_login_at, r.created_at)';

    private const FILTERS = ['all', 'active', '30', '60', '90', 'closed'];

    public function index(Request $request): Response
    {
        $filter = $this->filter($request);
        $counts = [];
        foreach (self::FILTERS as $f) {
            $counts[$f] = $this->query($f)->count();
        }

        return Inertia::render('Admin/Activity', [
            'members' => $this->query($filter, $request->string('search')->trim()->value())->paginate(30)->withQueryString()->through(fn ($r) => $this->row($r)),
            'counts'  => $counts,
            'filter'  => $filter,
            'search'  => $request->string('search')->trim()->value(),
        ]);
    }

    /** The same list as a spreadsheet, for calling people one by one. */
    public function export(Request $request): StreamedResponse
    {
        $query = $this->query($this->filter($request), $request->string('search')->trim()->value());
        // A leading = + - @ would run as a formula in Excel.
        $safe = fn ($v) => is_string($v) && preg_match('/^[=+\-@\t\r]/', $v) ? "'" . $v : $v;

        return response()->streamDownload(function () use ($query, $safe) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF"); // Excel reads Bangla correctly with this mark
            fputcsv($out, ['member_id', 'name', 'mobile', 'whatsapp', 'email', 'joined', 'last_active', 'inactive_days', 'active_days', 'profile', 'contacted_at', 'note']);
            foreach ($query->lazy(500) as $r) {
                $m = $this->row($r);
                fputcsv($out, array_map($safe, [
                    $m['registration_id'], $m['name'], $m['mobile'], $m['whatsapp'], $m['email'], substr((string) $r->created_at, 0, 10), substr((string) $r->last_seen, 0, 10),
                    $m['inactive_days'], $m['active_days'], $m['biodata_status'], substr((string) $r->contacted_at, 0, 10), $m['note'],
                ]));
            }
            fclose($out);
        }, 'member-activity-' . now()->format('Ymd') . '.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** "I have contacted this member", with a short note. */
    public function contacted(Request $request, string $registrationId): RedirectResponse
    {
        $data = $request->validate(['note' => ['nullable', 'string', 'max:500']]);
        abort_unless(DB::table('registrations')->where('registration_id', $registrationId)->exists(), 404);

        DB::table('inactivity_contacts')->updateOrInsert(
            ['registration_id' => $registrationId],
            ['contacted_at' => now(), 'note' => $data['note'] ?? null, 'created_at' => now(), 'updated_at' => now()],
        );

        return back()->with('success', __('admin.activity_contact_saved'));
    }

    private function filter(Request $request): string
    {
        $f = (string) $request->input('filter', '30');

        return in_array($f, self::FILTERS, true) ? $f : '30';
    }

    private function query(string $filter, string $search = ''): Builder
    {
        return DB::table('registrations as r')
            ->leftJoin('biodatas as b', 'b.registration_id', '=', 'r.registration_id')
            ->leftJoin('inactivity_contacts as c', 'c.registration_id', '=', 'r.registration_id')
            ->whereNull('r.deleted_at')
            ->where('r.role', '!=', 'admin')
            ->when($filter === 'active', fn ($q) => $q->whereRaw(self::LAST . ' >= ?', [now()->subDays(30)]))
            ->when(is_numeric($filter), fn ($q) => $q->whereRaw(self::LAST . ' < ?', [now()->subDays((int) $filter)])
                ->where(fn ($w) => $w->whereNull('b.status')->orWhere('b.status', '!=', 'hidden')))
            ->when($filter === 'closed', fn ($q) => $q->where('b.status', 'hidden'))
            ->when($search !== '', fn ($q) => $q->where(fn ($w) => $w->where('r.name', 'like', "%{$search}%")
                ->orWhere('r.registration_id', 'like', "%{$search}%")
                ->orWhere('r.mobile_number', 'like', "%{$search}%")
                ->orWhere('r.email', 'like', "%{$search}%")))
            ->select(['r.registration_id', 'r.name', 'r.email', 'r.country_code', 'r.mobile_number', 'r.created_at', 'r.account_status',
                'b.id as biodata_id', 'b.status as biodata_status', 'b.active_days', 'b.whatsapp_number', 'c.contacted_at', 'c.note'])
            ->selectRaw(self::LAST . ' as last_seen')
            ->orderByRaw(self::LAST . ($filter === 'all' || $filter === 'active' ? ' desc' : ' asc'))
            ->orderBy('r.id');
    }

    private function row(object $r): array
    {
        return [
            'registration_id' => $r->registration_id,
            'name'            => $r->name,
            'email'           => $r->email,
            'mobile'          => $r->mobile_number,
            'whatsapp'        => $r->whatsapp_number ?: $r->mobile_number,
            'joined'          => Carbon::parse($r->created_at)->toIso8601String(),
            'last_seen'       => Carbon::parse($r->last_seen)->toIso8601String(),
            'inactive_days'   => max(0, (int) Carbon::parse($r->last_seen)->diffInDays(now())),
            'active_days'     => (int) $r->active_days,
            'account_status'  => $r->account_status,
            'biodata_id'      => $r->biodata_id,
            'biodata_status'  => $r->biodata_status,
            'contacted_at'    => $r->contacted_at ? Carbon::parse($r->contacted_at)->toIso8601String() : null,
            'note'            => $r->note,
        ];
    }
}
