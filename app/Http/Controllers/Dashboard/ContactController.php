<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\Biodata;
use App\Models\MembershipPlan;
use App\Models\ProfileBlock;
use App\Models\Registration;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

/** "Contact details" — a paid feature limited by the plan's contact_view_limit (0 = unlimited). */
class ContactController extends Controller
{
    /** @return array{limit:int,used:int,remaining:int|null,unlimited:bool} */
    public static function quota(Registration $user): array
    {
        $plan  = $user->membership_plan_id ? MembershipPlan::find($user->membership_plan_id) : null;
        $limit = (int) ($plan?->contact_view_limit ?? 0);
        $used  = DB::table('contact_views')->where('viewer_id', $user->registration_id)
            ->when($user->membership_started_at, fn ($q, $d) => $q->where('created_at', '>=', $d))
            ->count();

        return [
            'limit'     => $limit,
            'used'      => $used,
            'unlimited' => $limit === 0,
            'remaining' => $limit === 0 ? null : max(0, $limit - $used),
        ];
    }

    public function reveal(string $registrationId): JsonResponse
    {
        /** @var Registration $user */
        $user = Auth::user();
        $me   = $user->registration_id;

        // Free users are sent to the plans page.
        if (!$user->hasActiveMembership()) {
            return response()->json(['upgrade' => true, 'url' => route('upgrade.plans')], 402);
        }
        if ($registrationId === $me || ProfileBlock::blockedBetween($me, $registrationId)) {
            return response()->json(['message' => __('common.error')], 403);
        }

        $profile = Registration::where('registration_id', $registrationId)->firstOrFail();
        $bio     = Biodata::where('registration_id', $registrationId)->first();

        $already = DB::table('contact_views')->where('viewer_id', $me)->where('profile_id', $registrationId)->exists();
        $q = self::quota($user);
        if (!$already && !$q['unlimited'] && $q['remaining'] <= 0) {
            return response()->json(['limit_reached' => true, 'url' => route('upgrade.plans'), 'quota' => $q], 402);
        }

        if (!$already) {
            DB::table('contact_views')->insert(['viewer_id' => $me, 'profile_id' => $registrationId, 'created_at' => now(), 'updated_at' => now()]);
            $q = self::quota($user);
        }

        // Family/guardian contact is the proposal contact; personal numbers only when the owner allows it.
        $personal = ($bio?->contact_privacy ?? 'private') !== 'private';
        return response()->json([
            'name'     => $profile->name,
            'contacts' => array_values(array_filter([
                $bio?->guardian_mobile ? ['key' => 'guardian_phone', 'value' => $bio->guardian_mobile, 'kind' => 'phone'] : null,
                $personal && $bio?->whatsapp_number ? ['key' => 'whatsapp', 'value' => $bio->whatsapp_number, 'kind' => 'whatsapp'] : null,
                $personal && $profile->mobile_number ? ['key' => 'phone', 'value' => $profile->mobile_number, 'kind' => 'phone'] : null,
                $personal && $bio?->guardian_email ? ['key' => 'email', 'value' => $bio->guardian_email, 'kind' => 'email'] : null,
            ])),
            'quota'    => $q,
        ]);
    }
}
