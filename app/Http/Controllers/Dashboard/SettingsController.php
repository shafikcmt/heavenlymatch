<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\ProfileBlock;
use App\Models\Registration;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class SettingsController extends Controller
{
    public const SECTIONS = ['account', 'privacy', 'blocked', 'ignored', 'password', 'visibility', 'delete'];

    public function index(?string $section = null): Response
    {
        /** @var Registration $user */
        $user = Auth::user();

        $list = fn (string $type) => ProfileBlock::where('user_id', $user->registration_id)
            ->where('type', $type)->latest()->get()
            ->map(function (ProfileBlock $b) {
                $reg = Registration::where('registration_id', $b->target_id)->first();
                return [
                    'registration_id' => $b->target_id,
                    'name'            => $reg?->name ?? $b->target_id,
                    'since'           => $b->created_at?->diffForHumans(),
                ];
            })->values();

        return Inertia::render('Dashboard/Settings', [
            'section' => in_array($section, self::SECTIONS, true) ? $section : null,
            'blocked' => $list('block'),
            'ignored' => $list('ignore'),
            'user' => [
                'is_deactivated'     => $user->account_status === 'inactive',
                'name'               => $user->name,
                'email'              => $user->email,
                'mobile'             => $user->mobile_number,
                'platform_mode'      => $user->platform_mode,
                'photo_visibility'   => $user->photo_visibility,
                'account_status'     => $user->account_status,
                'registration_id'    => $user->registration_id,
                'preferred_language' => $user->preferred_language ?? 'en',
            ],
        ]);
    }

    public function block(Request $request): RedirectResponse
    {
        return $this->mark($request, 'block');
    }

    public function ignore(Request $request): RedirectResponse
    {
        return $this->mark($request, 'ignore');
    }

    private function mark(Request $request, string $type): RedirectResponse
    {
        $me = Auth::user()->registration_id;
        $data = $request->validate(['target_id' => ['required', 'string', 'exists:registrations,registration_id']]);

        if ($data['target_id'] === $me) {
            return back();
        }

        // A profile is either blocked or ignored — never both.
        ProfileBlock::where('user_id', $me)->where('target_id', $data['target_id'])->delete();
        ProfileBlock::create(['user_id' => $me, 'target_id' => $data['target_id'], 'type' => $type]);

        // Remove from shortlist when blocking/ignoring.
        \Illuminate\Support\Facades\DB::table('shortlists')->where('user_id', $me)
            ->where('shortlisted_id', $data['target_id'])->delete();

        return redirect()->route('search.index')
            ->with('success', __($type === 'block' ? 'settings.blocked_done' : 'settings.ignored_done'));
    }

    public function unmark(Request $request, string $targetId): RedirectResponse
    {
        ProfileBlock::where('user_id', Auth::user()->registration_id)->where('target_id', $targetId)->delete();

        return back()->with('success', __('settings.unblocked_done'));
    }

    /** Temporarily hide the profile (account_status = inactive) or bring it back. */
    public function visibility(Request $request): RedirectResponse
    {
        /** @var Registration $user */
        $user = Auth::user();
        $data = $request->validate(['action' => ['required', 'in:hide,show']]);

        if (in_array($user->account_status, ['banned', 'suspended'], true)) {
            return back()->with('error', __('common.error'));
        }

        if ($data['action'] === 'hide') {
            $user->forceFill(['account_status' => 'inactive', 'deactivated_at' => now()])->save();
            return back()->with('success', __('settings.profile_hidden_done'));
        }

        $user->forceFill(['account_status' => 'active', 'deactivated_at' => null])->save();
        return back()->with('success', __('settings.profile_visible_done'));
    }

    public function updateProfile(Request $request): RedirectResponse
    {
        /** @var Registration $user */
        $user = Auth::user();

        $validated = $request->validate([
            'name'               => ['required', 'string', 'max:100'],
            'mobile'             => ['nullable', 'string', 'max:20'],
            'platform_mode'      => ['required', 'in:general,islamic'],
            'photo_visibility'   => ['required', 'in:public,members_only,blurred'],
            'preferred_language' => ['required', 'in:en,bn'],
        ]);

        $modeChanged = $user->platform_mode !== $validated['platform_mode'];

        $user->update([
            'name'               => $validated['name'],
            'mobile_number'      => $validated['mobile'] ?? null,
            'platform_mode'      => $validated['platform_mode'],
            'photo_visibility'   => $validated['photo_visibility'],
            'preferred_language' => $validated['preferred_language'],
        ]);

        $request->session()->put('locale', $validated['preferred_language']);

        if ($modeChanged) {
            return redirect()->route('biodata.wizard', ['step' => 3])
                ->with('info', __('biodata.mode_changed_' . $validated['platform_mode']));
        }

        return back()->with('success', __('settings.account_saved'));
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        /** @var Registration $user */
        $user = Auth::user();

        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password'         => ['required', 'confirmed', Password::defaults()],
        ]);

        if (!Hash::check($validated['current_password'], $user->password)) {
            return back()->withErrors(['current_password' => __('settings.error_current_password')]);
        }

        $user->update(['password' => Hash::make($validated['password'])]);

        return back()->with('success', __('settings.password_updated'));
    }

    public function deleteAccount(Request $request): RedirectResponse
    {
        /** @var Registration $user */
        $user = Auth::user();

        $request->validate([
            'password' => ['required', 'string'],
        ]);

        if (!Hash::check($request->password, $user->password)) {
            return back()->withErrors(['password' => __('settings.error_delete_password')]);
        }

        Auth::logout();

        // Mark inactive + release email/phone/social ids so the person can sign up again.
        $user->anonymizeForDeletion();
        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('home')->with('success', __('settings.account_deleted'));
    }
}
