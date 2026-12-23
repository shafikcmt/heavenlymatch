<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Registration;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    /**
     * POST /api/auth/register
     */
    public function register(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name'          => 'required|string|max:150',
            'email'         => 'required|email|unique:registrations,email',
            'password'      => ['required', 'confirmed', Password::min(8)],
            'gender'        => 'required|in:male,female',
            'platform_mode' => 'required|in:general,islamic',   // lowercase — matches DB enum
            'mobile_number' => 'nullable|string|max:20',
            'country_code'  => 'nullable|string|max:5',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $reg = Registration::create([
            'name'          => $request->name,
            'email'         => $request->email,
            'password'      => Hash::make($request->password),
            'gender'        => $request->gender,
            'looking_for'   => $request->gender === 'male' ? 'bride' : 'groom',
            'platform_mode' => $request->platform_mode,
            'photo_visibility' => null, // member must choose explicitly
            'mobile_number' => $request->mobile_number,
            'country_code'  => $request->country_code ?? '+880',
            // account_status and role omitted — migration defaults: 'active' / 'user'
        ]);

        $token = $reg->createToken('api')->plainTextToken;

        return response()->json([
            'message'          => 'Registration successful.',
            'registration_id'  => $reg->registration_id,
            'token'            => $token,
        ], 201);
    }

    /**
     * POST /api/auth/login
     */
    public function login(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email'    => 'required|email',
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $reg = Registration::where('email', $request->email)->first();

        if (! $reg || ! Hash::check($request->password, $reg->password)) {
            return response()->json(['message' => 'Invalid credentials.'], 401);
        }

        if ($reg->account_status === 'banned') {
            return response()->json(['message' => 'Account has been suspended.'], 403);
        }

        $reg->update(['last_login_at' => now()]);
        $token = $reg->createToken('api')->plainTextToken;

        return response()->json([
            'token'           => $token,
            'registration_id' => $reg->registration_id,
            'name'            => $reg->name,
            'gender'          => $reg->gender,
            'platform_mode'   => $reg->platform_mode,
            'membership'      => [
                // membership_plan_name column does not exist — use plan_id instead
                'plan_id' => $reg->membership_plan_id,
                'status'  => $reg->membership_status,
                'expires' => $reg->membership_expires_at,
            ],
        ]);
    }

    /**
     * POST /api/auth/logout
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out.']);
    }

    /**
     * GET /api/auth/me
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load('biodata');

        return response()->json([
            'registration_id'  => $user->registration_id,
            'name'             => $user->name,
            'email'            => $user->email,
            'gender'           => $user->gender,
            'platform_mode'    => $user->platform_mode,
            'photo_visibility' => $user->photo_visibility,
            'premium_tier'     => $user->membershipTier(),
            'photo_url'        => ! empty($user->biodata?->photos) ? app(\App\Services\PhotoPrivacyService::class)->photoUrl($user->registration_id, 0, $user->registration_id) : null,
            'account_status'   => $user->account_status,
            'membership'       => [
                'plan_id'   => $user->membership_plan_id,
                'plan_name' => $user->membership_plan_name,
                'status'    => $user->membership_status,
                'expires'   => $user->membership_expires_at,
                'is_active' => (bool) $user->hasActiveMembership(),
                'plan_days' => ($m = $user->membership_plan_id ? \App\Models\MembershipPlan::find($user->membership_plan_id) : null) ? (int) $m->duration_months * 30 : null,
                // Contact-view quota (same numbers as the website dashboard); null without an active plan.
                'contacts'  => $user->hasActiveMembership() ? \App\Http\Controllers\Dashboard\ContactController::quota($user) : null,
            ],
            'biodata_complete' => (bool) ($user->biodata?->is_completed),
            'biodata_status'   => $user->biodata?->status,
            'completeness'     => (int) ($user->biodata?->completeness_score ?? 0),
            // Own data only: lets the app show the same status banners as the website dashboard.
            'rejection_reason' => $user->biodata?->status === 'rejected' ? $user->biodata?->rejection_reason : null,
            'identity_status'  => $user->identity_verification_status,
            'hidden'           => ($user->account_status ?? '') === 'hidden',
        ]);
    }
}
