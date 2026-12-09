<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\Biodata;
use App\Models\ContactRequest;
use App\Models\Registration;
use App\Models\UserNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/** The profile owner's inbox of "I'd like to contact you" requests. */
class ContactRequestController extends Controller
{
    public function index(): Response
    {
        /** @var Registration $me */
        $me   = Auth::user();
        $lang = $me->preferred_language ?? 'bn';

        $rows = ContactRequest::where('owner_id', $me->registration_id)->latest('id')->limit(100)->get();
        $regs = Registration::whereIn('registration_id', $rows->pluck('requester_id'))->get()->keyBy('registration_id');
        $bios = Biodata::whereIn('registration_id', $rows->pluck('requester_id'))->get()->keyBy('registration_id');

        return Inertia::render('Dashboard/ContactRequests', [
            'requests' => $rows->map(function (ContactRequest $r) use ($regs, $bios, $lang) {
                $reg = $regs[$r->requester_id] ?? null;
                $bio = $bios[$r->requester_id] ?? null;

                return [
                    'id'         => $r->id,
                    'status'     => $r->status,
                    'created_at' => $r->created_at?->toIso8601String(),
                    'requester'  => [
                        'registration_id' => $r->requester_id,
                        'name'            => $reg?->name ?? $r->requester_id,
                        'age'             => $bio?->birth_date ? $bio->birth_date->age : null,
                        'occupation'      => $bio?->occupation ? ContactController::label((string) $bio->occupation, $lang) : null,
                        'district'        => $bio?->current_district ?: $bio?->district,
                    ],
                ];
            })->values(),
        ]);
    }

    public function respond(Request $request, int $id): RedirectResponse
    {
        $request->validate(['action' => 'required|in:approve,reject']);

        /** @var Registration $me */
        $me  = Auth::user();
        $req = ContactRequest::where('owner_id', $me->registration_id)->where('status', 'pending')->findOrFail($id);

        $approve = $request->action === 'approve';
        $req->update(['status' => $approve ? 'approved' : 'rejected', 'responded_at' => now()]);

        $requester = Registration::where('registration_id', $req->requester_id)->first();
        if ($requester) {
            $lang = $requester->preferred_language ?? 'bn';
            UserNotification::send(
                $requester->registration_id,
                'contact_request',
                trans($approve ? 'notifications.contact_approved_title' : 'notifications.contact_rejected_title', ['name' => $me->name], $lang),
                trans($approve ? 'notifications.contact_approved_body' : 'notifications.contact_rejected_body', ['name' => $me->name], $lang),
                ['from' => $me->registration_id, 'action_url' => '/profile/' . $me->registration_id],
            );
        }

        if (! $approve) {
            $this->checkRejections($me);
        }

        return back()->with('success', __($approve ? 'dashboard.contact_request_approved_flash' : 'dashboard.contact_request_rejected_flash'));
    }

    /** Repeated rejections: first a gentle notice to the member, later an admin follow-up listing. */
    private function checkRejections(Registration $owner): void
    {
        $rejected = ContactRequest::where('owner_id', $owner->registration_id)->where('status', 'rejected')->count();
        $warnAt   = (int) config('contact.warn_after', 10);
        $flagAt   = (int) config('contact.flag_after', 15);

        DB::transaction(function () use ($owner, $rejected, $warnAt, $flagAt) {
            $flag = DB::table('contact_request_flags')->where('owner_id', $owner->registration_id)->lockForUpdate()->first();
            $now  = now();

            if (! $flag) {
                DB::table('contact_request_flags')->insert(['owner_id' => $owner->registration_id, 'created_at' => $now, 'updated_at' => $now]);
                $flag = (object) ['warned_at' => null, 'flagged_at' => null];
            }

            $patch = [];
            if ($rejected >= $warnAt && ! $flag->warned_at) {
                $lang = $owner->preferred_language ?? 'bn';
                UserNotification::send(
                    $owner->registration_id,
                    'contact_request',
                    trans('notifications.contact_warning_title', [], $lang),
                    trans('notifications.contact_warning_body', ['n' => $rejected], $lang),
                    ['action_url' => '/contact-requests'],
                );
                $patch['warned_at'] = $now;
            }
            if ($rejected >= $flagAt && ! $flag->flagged_at) {
                $patch['flagged_at'] = $now;
            }
            if ($patch) {
                DB::table('contact_request_flags')->where('owner_id', $owner->registration_id)->update($patch + ['updated_at' => $now]);
            }
        });
    }
}
