<?php

namespace App\Http\Controllers;

use App\Models\Registration;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/** Public account-deletion request page (works without logging in). */
class DeletionRequestController extends Controller
{
    public function show(): Response
    {
        return Inertia::render('Legal/DeleteAccount');
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'registration_id' => ['nullable', 'string', 'max:20'],
            'email'           => ['nullable', 'email', 'max:150'],
            'mobile'          => ['nullable', 'string', 'max:30'],
            'note'            => ['nullable', 'string', 'max:1000'],
        ]);

        if (empty($data['registration_id']) && empty($data['email']) && empty($data['mobile'])) {
            return back()->withErrors(['email' => __('common.deletion_need_identifier')]);
        }

        DB::table('deletion_requests')->insert($data + [
            'ip' => $request->ip(), 'status' => 'pending', 'created_at' => now(), 'updated_at' => now(),
        ]);

        return back()->with('success', __('common.deletion_received'));
    }
}
