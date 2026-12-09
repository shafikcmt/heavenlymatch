<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Registration;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/** Members who keep rejecting contact requests — listed for a personal follow-up. */
class AdminContactRequestController extends Controller
{
    public function index(): Response
    {
        $flags = DB::table('contact_request_flags')->whereNotNull('flagged_at')->orderByDesc('flagged_at')->get();
        $ids   = $flags->pluck('owner_id');
        $regs  = Registration::whereIn('registration_id', $ids)->get()->keyBy('registration_id');
        $stats = DB::table('contact_requests')->whereIn('owner_id', $ids)
            ->selectRaw("owner_id, COUNT(*) as total, SUM(status='rejected') as rejected, SUM(status='approved') as approved, SUM(status='pending') as pending")
            ->groupBy('owner_id')->get()->keyBy('owner_id');

        return Inertia::render('Admin/ContactRequests/Index', [
            'warnAfter' => (int) config('contact.warn_after', 10),
            'flagAfter' => (int) config('contact.flag_after', 15),
            'members'   => $flags->map(function ($f) use ($regs, $stats) {
                $r = $regs[$f->owner_id] ?? null;
                $s = $stats[$f->owner_id] ?? null;

                return [
                    'registration_id' => $f->owner_id,
                    'user_id'         => $r?->id,
                    'name'            => $r?->name ?? $f->owner_id,
                    'mobile'          => $r?->mobile_number,
                    'email'           => $r?->email,
                    'total'           => (int) ($s->total ?? 0),
                    'rejected'        => (int) ($s->rejected ?? 0),
                    'approved'        => (int) ($s->approved ?? 0),
                    'pending'         => (int) ($s->pending ?? 0),
                    'flagged_at'      => $f->flagged_at,
                    'admin_noted_at'  => $f->admin_noted_at,
                    'admin_note'      => $f->admin_note,
                ];
            })->values(),
        ]);
    }

    public function note(Request $request, string $ownerId): RedirectResponse
    {
        $data = $request->validate(['admin_note' => ['nullable', 'string', 'max:1000']]);

        DB::table('contact_request_flags')->where('owner_id', $ownerId)->update([
            'admin_noted_at' => now(),
            'admin_note'     => $data['admin_note'] ?? null,
            'updated_at'     => now(),
        ]);

        return back()->with('success', __('admin.contact_followup_saved'));
    }
}
