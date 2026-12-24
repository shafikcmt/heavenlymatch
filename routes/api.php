<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BiodataController;
use App\Http\Controllers\Api\ConnectionController;
use App\Http\Controllers\Api\MatchController;
use App\Http\Controllers\Api\PhotoController;
use App\Http\Controllers\Api\V1\MobileController;
use Illuminate\Support\Facades\Route;

// ── Public ────────────────────────────────────────────────────────────────────

// Authentication
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login',    [AuthController::class, 'login']);
});

// Photo serving — signed token enforces privacy server-side; no auth required
Route::post('/photo/token', [PhotoController::class, 'issueToken'])->name('api.photo.token');
// Note: photo serve is handled by the web route (api.photo.serve) to support both
// session-auth (Inertia) and token-auth (mobile) via the same HMAC-signed URL.

// Public biodata profile view (approved only)
Route::get('/profile/{registrationId}', [BiodataController::class, 'profile']);

// ── Authenticated ─────────────────────────────────────────────────────────────
Route::middleware('auth:sanctum')->group(function () {

    // Auth
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/me',      [AuthController::class, 'me']);

    // Biodata (own profile)
    Route::prefix('biodata')->group(function () {
        Route::get('/me',  [BiodataController::class, 'show']);
        Route::put('/me',  [BiodataController::class, 'update']);
    });

    // Matches & Search
    Route::prefix('matches')->group(function () {
        Route::get('/',       [MatchController::class, 'index']);   // pre-computed top matches
        Route::get('/search', [MatchController::class, 'search']);  // filtered search
        Route::get('/daily',  [MatchController::class, 'daily']);   // 5 daily suggestions
    });

    // Connection requests
    Route::prefix('connections')->group(function () {
        Route::post('/',             [ConnectionController::class, 'send']);
        Route::post('/{id}/respond', [ConnectionController::class, 'respond']);
        Route::get('/received',      [ConnectionController::class, 'received']);
        Route::get('/sent',          [ConnectionController::class, 'sent']);
        Route::delete('/{id}',       [ConnectionController::class, 'withdraw']);
    });

    // Photo access (Islamic mode)
    Route::prefix('photo')->group(function () {
        Route::post('/request-access/{registrationId}', [PhotoController::class, 'requestAccess']);
        Route::post('/respond-access/{requestId}',      [PhotoController::class, 'respondAccess']);
    });

    // Mobile app (v1): reuses the website's controllers, so privacy rules are identical.
    Route::prefix('v1')->group(function () {
        Route::get('/browse/{list}',            [MobileController::class, 'browse']);
        Route::get('/profile/{registrationId}', [MobileController::class, 'profile']);

        Route::get('/interests/{box}',            [MobileController::class, 'interests'])->whereIn('box', ['received', 'sent']);
        Route::post('/interests',                 [MobileController::class, 'sendInterest']);
        Route::post('/interests/remind',          [MobileController::class, 'remindInterest']);
        Route::post('/interests/{id}/respond',    [MobileController::class, 'respondInterest'])->whereNumber('id');
        Route::delete('/interests/{id}',          [MobileController::class, 'withdrawInterest'])->whereNumber('id');

        Route::get('/conversations',                       [MobileController::class, 'conversations']);
        Route::get('/conversations/{id}',                  [MobileController::class, 'thread'])->whereNumber('id');
        Route::post('/conversations/{id}/messages',        [MobileController::class, 'sendMessage'])->whereNumber('id');
        Route::get('/conversations/{id}/poll/{afterId}',   [MobileController::class, 'pollMessages'])->whereNumber(['id', 'afterId']);

        Route::get('/notifications',                       [MobileController::class, 'notifications']);
        Route::post('/notifications/read-all',             [MobileController::class, 'readAllNotifications']);
        Route::post('/notifications/{id}/read',            [MobileController::class, 'readNotification'])->whereNumber('id');

        Route::post('/profile/{registrationId}/contact',   [MobileController::class, 'revealContact']);
        Route::get('/browse-count/{list}',                 [MobileController::class, 'browseCount']);
        Route::get('/settings',                            [MobileController::class, 'settings']);
        Route::post('/settings/mark/{type}',               [MobileController::class, 'markProfile']);
        Route::delete('/settings/mark/{targetId}',         [MobileController::class, 'unmarkProfile']);
        Route::post('/settings/visibility',                [MobileController::class, 'settingsVisibility']);
        Route::put('/settings/password',                   [MobileController::class, 'settingsPassword']);
        Route::delete('/settings/account',                 [MobileController::class, 'deleteAccount']);
        Route::get('/referral',                            [MobileController::class, 'referral']);
        Route::get('/membership',                          [MobileController::class, 'membership']);
        Route::get('/contacts/{box}',                      [MobileController::class, 'contactHistory'])->whereIn('box', ['mine', 'viewers']);
        Route::get('/contact-requests',                    [MobileController::class, 'contactRequests']);
        Route::post('/contact-requests/{id}/respond',      [MobileController::class, 'respondContactRequest'])->whereNumber('id');

        Route::get('/biodata/wizard/{step}',               [MobileController::class, 'wizard'])->whereNumber('step');
        Route::post('/biodata/wizard/{step}',              [MobileController::class, 'saveWizard'])->whereNumber('step');
        Route::post('/biodata/gender',                     [MobileController::class, 'wizardGender']);
        Route::post('/biodata/mode',                       [MobileController::class, 'wizardMode']);

        Route::get('/photos',                              [MobileController::class, 'photos']);
        Route::post('/photos',                             [MobileController::class, 'uploadPhoto']);
        Route::put('/photos/visibility',                   [MobileController::class, 'photoVisibility']);
        Route::delete('/photos/{index}',                   [MobileController::class, 'deletePhoto'])->whereNumber('index');
        Route::put('/photos/{index}/primary',              [MobileController::class, 'primaryPhoto'])->whereNumber('index');
        Route::post('/photos/requests/{id}/respond',       [MobileController::class, 'respondPhotoRequest'])->whereNumber('id');

        Route::get('/shortlist',                  [MobileController::class, 'shortlist']);
        Route::get('/pay/options',                [MobileController::class, 'payOptions']);
        Route::post('/pay/checkout',              [MobileController::class, 'payCheckout']);
        Route::post('/pay/{txn}/submit',          [MobileController::class, 'paySubmit']);
        Route::post('/gifts/{gift}/purchase',     [MobileController::class, 'giftPurchase'])->whereNumber('gift');
        Route::get('/people/{kind}',              [MobileController::class, 'people']);
        Route::post('/shortlist/toggle',          [MobileController::class, 'toggleShortlist']);
        Route::post('/report/{registrationId}',   [MobileController::class, 'reportProfile']);
        Route::get('/gifts',                      [MobileController::class, 'gifts']);
        Route::get('/compose/status/{target}',    [MobileController::class, 'composeStatus']);
        Route::post('/compose/send',              [MobileController::class, 'composeSend']);
        Route::get('/who-viewed',                 [MobileController::class, 'whoViewed']);
        Route::post('/favorites/toggle',          [MobileController::class, 'toggleFavorite']);
    });
});
