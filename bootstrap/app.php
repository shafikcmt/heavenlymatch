<?php

declare(strict_types=1);

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Inertia\Inertia;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // SetLocale must run after StartSession + EncryptCookies (both in the core web group)
        // so it can read the session and decrypted cookie set by switchLocale.
        // It must also run before HandleInertiaRequests so App::getLocale() is correct
        // when Inertia shares the locale + translations props.
        $middleware->web(append: [
            \App\Http\Middleware\SetLocale::class,
            \App\Http\Middleware\HandleInertiaRequests::class,
            \App\Http\Middleware\TouchLastActive::class,
        ]);
        // The app counts as activity too (last seen, "delivered" ticks).
        $middleware->api(append: [\App\Http\Middleware\TouchLastActive::class]);

        // Behind Cloudflare Tunnel / nginx: trust forwarded proto/host so URLs are https.
        // Only client IP and scheme: a forwarded host/prefix could be forged by the visitor
        // to point password-reset and other generated links at another site.
        $middleware->trustProxies(
            at: '*',
            headers: Request::HEADER_X_FORWARDED_FOR | Request::HEADER_X_FORWARDED_PROTO,
        );

        // Named middleware aliases
        $middleware->alias([
            'verified.user' => \App\Http\Middleware\EnsureUserIsVerified::class,
            'check.biodata' => \App\Http\Middleware\CheckBiodataCompletion::class,
            'admin'         => \App\Http\Middleware\EnsureAdmin::class,
            'set.locale'    => \App\Http\Middleware\SetLocale::class,
        ]);

        // Throttle API routes
        $middleware->throttleApi();
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (\Illuminate\Auth\AuthenticationException $e, $request) {
            if ($request->expectsJson()) {
                return response()->json(['message' => 'Unauthenticated.'], 401);
            }
            return redirect()->guest(route('login'));
        });

        // Friendly branded error pages for every browser request (not only Inertia
        // visits): direct URL loads used to fall back to Laravel's bare grey page.
        $exceptions->render(function (\Symfony\Component\HttpKernel\Exception\HttpException $e, $request) {
            if ($request->expectsJson() && !$request->inertia()) {
                return null;
            }
            $code = $e->getStatusCode();
            $key  = in_array($code, [401, 403, 404, 419, 429, 500, 503], true) ? $code : ($code >= 500 ? 500 : 404);
            // Copy is resolved server-side: unmatched routes (404) never run the web
            // middleware group, so shared translations are not available there.
            return Inertia::render('Errors/HttpError', [
                'status' => $code,
                'title'  => __("common.error_{$key}_title"),
                'desc'   => __("common.error_{$key}_desc"),
            ])->toResponse($request)
                ->setStatusCode($e->getStatusCode());
        });

        // Unhandled exceptions in production → branded 500 page instead of a bare error.
        $exceptions->render(function (\Throwable $e, $request) {
            if (config('app.debug') || ($request->expectsJson() && !$request->inertia())) {
                return null;
            }
            if ($e instanceof \Illuminate\Validation\ValidationException
                || $e instanceof \Illuminate\Http\Exceptions\HttpResponseException
                || $e instanceof \Illuminate\Auth\AuthenticationException
                || $e instanceof \Symfony\Component\HttpKernel\Exception\HttpExceptionInterface) {
                return null;
            }
            report($e);
            return Inertia::render('Errors/HttpError', [
                'status' => 500,
                'title'  => __('common.error_500_title'),
                'desc'   => __('common.error_500_desc'),
            ])->toResponse($request)->setStatusCode(500);
        });
    })
    ->create();
