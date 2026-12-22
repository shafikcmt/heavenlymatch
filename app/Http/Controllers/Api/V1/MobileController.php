<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Dashboard\SearchController;
use App\Http\Controllers\ProfileViewController;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Response as InertiaResponse;

/**
 * JSON API for the Flutter app. It reuses the website's controllers (same
 * filters, privacy and visibility rules) and returns the Inertia props as JSON,
 * so the app can never see more than the website would show the same member.
 */
class MobileController extends Controller
{
    /** Run a website controller action as the token's user and return its Inertia props. */
    private function props(Request $request, callable $action): array
    {
        Auth::shouldUse('sanctum');
        $request->headers->set('X-Inertia', 'true');
        $response = $action();
        if (! $response instanceof InertiaResponse) {
            abort(404);
        }
        $page = $response->toResponse($request)->getData(true);

        if (str_starts_with((string) ($page['component'] ?? ''), 'Errors/')) {
            abort((int) ($page['props']['status'] ?? 404));
        }

        return $page['props'] ?? [];
    }

    /** GET /api/v1/browse/{list}  — list: all | general | islamic | premium (same filters as the website). */
    public function browse(Request $request, string $list): JsonResponse
    {
        abort_unless(in_array($list, ['all', 'general', 'islamic', 'premium'], true), 404);
        $c = app(SearchController::class);
        $p = $this->props($request, fn () => match ($list) {
            'general' => $c->general($request),
            'islamic' => $c->islamic($request),
            'premium' => $c->premium($request),
            default   => $c->index($request),
        });

        $r = $p['results'] ?? [];

        return response()->json([
            'data' => $r['data'] ?? [],
            'meta' => [
                'current_page' => $r['current_page'] ?? 1,
                'last_page'    => $r['last_page'] ?? 1,
                'total'        => $r['total'] ?? 0,
            ],
            'tier' => $p['membershipTier'] ?? 'free',
        ]);
    }

    /** GET /api/v1/profile/{registrationId} — full profile as the website would show it to this member. */
    public function profile(Request $request, string $registrationId): JsonResponse
    {
        $c = app(ProfileViewController::class);
        $p = $this->props($request, fn () => $c->show($registrationId));

        return response()->json($p);
    }
}
