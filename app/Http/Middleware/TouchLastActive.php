<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

/** Records "last active" on the member's biodata (at most once every 2 minutes per member). */
class TouchLastActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        try {
            $id = (Auth::guard('web')->user() ?? $request->user('sanctum'))?->registration_id; // website or app
            if ($id && Cache::add("last_active:{$id}", 1, 120)) {
                DB::table('biodatas')->where('registration_id', $id)->update(['last_active_at' => now()]);
            }
        } catch (\Throwable) {
            // never break a page because of activity tracking
        }

        return $response;
    }
}
