<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Registration;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AdminDeletionRequestController extends Controller
{
    public function index(): Response
    {
        $rows = DB::table('deletion_requests')->orderByRaw("status = 'pending' desc")->latest()->limit(200)->get();
        $matched = $rows->map(function ($r) {
            $u = Registration::query()
                ->when($r->registration_id, fn ($q) => $q->where('registration_id', $r->registration_id))
                ->when(!$r->registration_id && $r->email, fn ($q) => $q->where('email', $r->email))
                ->when(!$r->registration_id && !$r->email && $r->mobile, fn ($q) => $q->where('mobile_number', $r->mobile))
                ->first(['registration_id', 'name', 'email', 'mobile_number']);
            $r->account = $u ? ['registration_id' => $u->registration_id, 'name' => $u->name, 'email' => $u->email, 'mobile' => $u->mobile_number] : null;
            return $r;
        });

        return Inertia::render('Admin/DeletionRequests', ['requests' => $matched]);
    }

    /** Verify the requester first (reply from the account email/phone), then delete or reject. */
    public function handle(Request $request, int $id): RedirectResponse
    {
        $d = $request->validate(['action' => ['required', 'in:delete,reject']]);
        $r = DB::table('deletion_requests')->where('status', 'pending')->where('id', $id)->firstOrFail();

        if ($d['action'] === 'delete') {
            $user = Registration::query()
                ->when($r->registration_id, fn ($q) => $q->where('registration_id', $r->registration_id))
                ->when(!$r->registration_id && $r->email, fn ($q) => $q->where('email', $r->email))
                ->when(!$r->registration_id && !$r->email && $r->mobile, fn ($q) => $q->where('mobile_number', $r->mobile))
                ->first();
            if (!$user) {
                return back()->with('error', 'No matching account found.');
            }
            $user->anonymizeForDeletion();
            $user->delete();
        }

        DB::table('deletion_requests')->where('id', $id)->update([
            'status' => $d['action'] === 'delete' ? 'done' : 'rejected', 'handled_at' => now(), 'updated_at' => now(),
        ]);

        return back()->with('success', 'Request ' . ($d['action'] === 'delete' ? 'completed: account deleted.' : 'rejected.'));
    }
}
