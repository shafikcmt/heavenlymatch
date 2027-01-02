<?php

declare(strict_types=1);

use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\Auth\PhoneVerificationController;
use App\Http\Controllers\Auth\EmailVerificationController;
use App\Http\Controllers\Auth\SocialLoginController;
use App\Http\Controllers\Auth\PasswordController;
use App\Http\Controllers\Dashboard\DashboardController;
use App\Http\Controllers\Dashboard\MatchController;
use App\Http\Controllers\Dashboard\SearchController;
use App\Http\Controllers\Dashboard\InterestController;
use App\Http\Controllers\Dashboard\InboxController;
use App\Http\Controllers\Dashboard\ShortlistController;
use App\Http\Controllers\Dashboard\NotificationController;
use App\Http\Controllers\Dashboard\SettingsController;
use App\Http\Controllers\Biodata\BiodataWizardController;
use App\Http\Controllers\ProfileViewController;
use App\Http\Controllers\Admin\AdminLoginController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\MarketingController;
use App\Http\Controllers\PublicPageController;
use App\Http\Controllers\PublicProfileController;
use App\Http\Controllers\VerificationController;

// ── Public marketing pages ────────────────────────────────────────────────────
Route::get('/',             [PublicPageController::class, 'home'])->name('home');
Route::get('/how-it-works', [PublicPageController::class, 'howItWorks'])->name('how-it-works');
Route::get('/pricing',      [MarketingController::class, 'pricing'])->name('pricing');
Route::get('/about',        [PublicPageController::class, 'about'])->name('about');
Route::get('/contact',      [PublicPageController::class, 'contact'])->name('contact');
Route::get('/blog',         [PublicPageController::class, 'blog'])->name('blog.index');
Route::get('/blog/{slug}',  [PublicPageController::class, 'blogShow'])->name('blog.show');
Route::get('/terms',        [PublicPageController::class, 'terms'])->name('terms');
Route::get('/privacy',      [PublicPageController::class, 'privacy'])->name('privacy');
Route::get('/.well-known/assetlinks.json', function () {
    $fp = array_filter(array_map('trim', explode(',', (string) env('ANDROID_CERT_SHA256', ''))));
    return response()->json(!$fp ? [] : [[
        'relation' => ['delegate_permission/common.handle_all_urls'],
        'target' => ['namespace' => 'android_app', 'package_name' => env('ANDROID_PACKAGE', 'dev.shafiqul.heavenlymatch'), 'sha256_cert_fingerprints' => array_values($fp)],
    ]]);
});
Route::get('/delete-account',  [\App\Http\Controllers\DeletionRequestController::class, 'show'])->name('account.deletion');
Route::post('/delete-account', [\App\Http\Controllers\DeletionRequestController::class, 'store'])->middleware('throttle:5,60')->name('account.deletion.store');

// ── Public biodata search (accessible to guests) ─────────────────────────────
Route::get('/profiles',                  [PublicProfileController::class, 'index'])->name('profiles.index');
Route::get('/profiles/{registrationId}', [PublicProfileController::class, 'show'])->name('profiles.show');

// ── SEO / crawlers ────────────────────────────────────────────────────────────
Route::get('/robots.txt',   [PublicPageController::class, 'robots'])->name('robots');
Route::get('/sitemap.xml',  [PublicPageController::class, 'sitemap'])->name('sitemap');

// Public photo serving (HMAC-signed, privacy enforced)
Route::get('/photo/{registrationId}/{photoIndex?}', [\App\Http\Controllers\Api\PhotoController::class, 'serve'])
    ->where('photoIndex', '[0-9]+')
    ->name('api.photo.serve');

// ── Language switcher (guests + authenticated) ────────────────────────────────
Route::post('/language/{locale}', [PublicPageController::class, 'switchLocale'])
    ->middleware('web')
    ->name('language.switch');

// ── Admin auth (outside user auth middleware) ─────────────────────────────────
Route::prefix('admin')->name('admin.')->group(function () {
    Route::get('/login',  [AdminLoginController::class, 'show'])->name('login');
    Route::post('/login', [AdminLoginController::class, 'store'])->name('login.submit');
    Route::post('/logout', [AdminLoginController::class, 'destroy'])
        ->middleware('auth')
        ->name('logout');
});

// ── Guest-only auth ───────────────────────────────────────────────────────────
Route::middleware('guest')->group(function () {
    Route::get('/login',    [LoginController::class, 'show'])->name('login');
    Route::post('/login',   [LoginController::class, 'store'])->name('login.store');

    Route::get('/register', [RegisterController::class, 'show'])->name('register');
    Route::post('/register',[RegisterController::class, 'store'])->name('register.store');

    // Registration email availability check (JSON). Throttled to curb scraping.
    Route::post('/register/email/check', [RegisterController::class, 'checkEmail'])
        ->middleware('throttle:20,1')
        ->name('register.email.check');

    // Registration email OTP (JSON). Throttled to curb mail abuse.
    Route::post('/register/email/send-otp', [EmailVerificationController::class, 'sendOtp'])
        ->middleware('throttle:6,10')
        ->name('register.email.send-otp');
    Route::post('/register/email/verify-otp', [EmailVerificationController::class, 'verifyOtp'])
        ->middleware('throttle:10,10')
        ->name('register.email.verify-otp');

    // Registration phone OTP (JSON). Throttled to curb SMS abuse.
    Route::post('/register/phone/send-otp', [PhoneVerificationController::class, 'sendOtp'])
        ->middleware('throttle:6,10')
        ->name('register.phone.send-otp');
    Route::post('/register/phone/verify-otp', [PhoneVerificationController::class, 'verifyOtp'])
        ->middleware('throttle:10,10')
        ->name('register.phone.verify-otp');

    Route::get('/forgot-password',        [PasswordController::class, 'request'])->name('password.request');
    Route::post('/forgot-password',       [PasswordController::class, 'email'])->name('password.email');
    Route::get('/reset-password/{token}', [PasswordController::class, 'reset'])->name('password.reset');
    Route::post('/reset-password',        [PasswordController::class, 'update'])->name('password.update');
});

// Social OAuth — Google and Facebook (provider validated by where constraint + controller)
Route::get('/auth/{provider}/redirect', [SocialLoginController::class, 'redirect'])
    ->name('auth.social.redirect')
    ->where('provider', 'google|facebook')
    ->middleware('throttle:10,1');
Route::get('/auth/{provider}/callback', [SocialLoginController::class, 'callback'])
    ->name('auth.social.callback')
    ->where('provider', 'google|facebook')
    ->middleware('throttle:10,1');

// Email verification
Route::get('/verify-email',                    [LoginController::class, 'verifyNotice'])->name('verification.notice')->middleware('auth');
Route::get('/verify-email/{id}/{hash}',        [LoginController::class, 'verifyEmail'])->name('verification.verify')->middleware(['auth', 'signed']);
Route::post('/verify-email/resend',            [LoginController::class, 'resendVerification'])->name('verification.send')->middleware(['auth', 'throttle:6,1']);

// ── Authenticated user routes ─────────────────────────────────────────────────
Route::middleware(['auth', 'verified.user'])->group(function () {

    Route::post('/logout', [LoginController::class, 'destroy'])->name('logout');

    // ── Biodata wizard (accessible before biodata is complete) ────────────────
    Route::prefix('biodata')->name('biodata.')->group(function () {
        // Steps 1–10 (10 = photo + review). The old [1-9] constraint 404'd step 10,
        // so Step 9 → "Save & Continue" landed on an unroutable page.
        Route::get('/wizard/{step?}', [BiodataWizardController::class, 'show'])
            ->where('step', '[1-9]|10')
            ->name('wizard');
        Route::post('/gender', [BiodataWizardController::class, 'changeGender'])->name('gender');
        Route::post('/mode', [BiodataWizardController::class, 'changeMode'])->name('mode');
        Route::post('/wizard/{step}', [BiodataWizardController::class, 'save'])
            ->where('step', '[1-9]|10')
            ->name('save');
    });

    // ── Dashboard routes (biodata must be completed) ───────────────────────────
    Route::middleware('check.biodata')->group(function () {

        Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

        // Matches & Search
        Route::get('/matches',   [MatchController::class, 'index'])->name('matches.index');
        Route::get('/search/find',     [SearchController::class, 'find'])->name('search.find');
        Route::get('/search',          [SearchController::class, 'index'])->name('search.index');
        Route::get('/search/opposite', [SearchController::class, 'opposite'])->name('search.opposite');
        Route::get('/search/general',  [SearchController::class, 'general'])->name('search.general');
        Route::get('/search/islamic',  [SearchController::class, 'islamic'])->name('search.islamic');
        Route::get('/search/premium',  [SearchController::class, 'premium'])->name('search.premium');
        Route::get('/search/count',    [SearchController::class, 'count'])->name('search.count');
        Route::get('/search/quick',    [SearchController::class, 'quick'])->name('search.quick');

        // Interests / connection requests
        Route::get('/interests/received',        [InterestController::class, 'received'])->name('interests.received');
        Route::get('/interests/sent',            [InterestController::class, 'sent'])->name('interests.sent');
        Route::post('/interests',                [InterestController::class, 'store'])->name('interests.store');
        Route::post('/interests/remind',         [InterestController::class, 'remind'])->name('interests.remind');
        Route::post('/interests/{id}/respond',   [InterestController::class, 'respond'])->name('interests.respond');
        Route::delete('/interests/{id}',         [InterestController::class, 'withdraw'])->name('interests.withdraw');

        // Inbox / messaging
        Route::get('/inbox',                             [InboxController::class, 'index'])->name('inbox.index');
        Route::get('/inbox/{conversationId}',            [InboxController::class, 'show'])->name('inbox.show');
        Route::post('/inbox/{conversationId}/send',      [InboxController::class, 'send'])->name('inbox.send');
        Route::get('/inbox/{conversationId}/poll/{afterId}', [InboxController::class, 'poll'])->name('inbox.poll');
        Route::post('/inbox/messages/{messageId}/react', [InboxController::class, 'react'])->name('inbox.react')->whereNumber('messageId')->middleware('throttle:30,1');

        // Shortlist
        Route::get('/shortlist',   [ShortlistController::class, 'index'])->name('shortlist.index');
        Route::post('/shortlist',  [ShortlistController::class, 'toggle'])->name('shortlist.toggle');

        // Favorites (heart) + message composer with gift emoji
        Route::get('/favorites',   [\App\Http\Controllers\Dashboard\FavoriteController::class, 'index'])->name('favorites.index');
        Route::get('/contacts/mine',    [\App\Http\Controllers\Dashboard\ContactHistoryController::class, 'mine'])->name('contacts.mine');
        Route::get('/contacts/viewers', [\App\Http\Controllers\Dashboard\ContactHistoryController::class, 'viewers'])->name('contacts.viewers');
        Route::post('/favorites',  [\App\Http\Controllers\Dashboard\FavoriteController::class, 'toggle'])->name('favorites.toggle');
        Route::get('/compose/gifts',          [\App\Http\Controllers\Dashboard\ComposeController::class, 'gifts'])->name('compose.gifts');
        Route::post('/compose/gifts/{gift}/purchase', [\App\Http\Controllers\Dashboard\ComposeController::class, 'purchase'])->name('compose.purchase')->whereNumber('gift');
        Route::post('/compose/send',          [\App\Http\Controllers\Dashboard\ComposeController::class, 'send'])->name('compose.send');
        Route::get('/compose/status/{target}', [\App\Http\Controllers\Dashboard\ComposeController::class, 'status'])->name('compose.status');

        // Notifications
        Route::get('/notifications',           [NotificationController::class, 'index'])->name('notifications.index');
        Route::post('/notifications/{id}/read',[NotificationController::class, 'markRead'])->name('notifications.read');
        Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead'])->name('notifications.read-all');

        // NOTE: must be declared BEFORE /profile/{registrationId}, otherwise
        // "photos" is swallowed as a registration id and the page 404s.
        // Photo management (own photos)
        Route::prefix('profile/photos')->name('profile.photos.')->group(function () {
            Route::get('/',                          [\App\Http\Controllers\Biodata\PhotoUploadController::class, 'index'])->name('index');
            Route::post('/',                         [\App\Http\Controllers\Biodata\PhotoUploadController::class, 'store'])->name('store');
            Route::put('/visibility',                [\App\Http\Controllers\Biodata\PhotoUploadController::class, 'updateVisibility'])->name('visibility');
            Route::delete('/{index}',                [\App\Http\Controllers\Biodata\PhotoUploadController::class, 'destroy'])->name('destroy')->whereNumber('index');
            Route::put('/{index}/primary',           [\App\Http\Controllers\Biodata\PhotoUploadController::class, 'setPrimary'])->name('primary')->whereNumber('index');
            Route::post('/requests/{requestId}/respond', [\App\Http\Controllers\Biodata\PhotoUploadController::class, 'respondRequest'])->name('requests.respond')->whereNumber('requestId');
        });

        // Profile pages
        Route::get('/dashboard/profile',        [ProfileViewController::class, 'myProfile'])->name('dashboard.profile');
        Route::get('/contact-requests', [\App\Http\Controllers\Dashboard\ContactRequestController::class, 'index'])->name('contact-requests.index');
        Route::post('/contact-requests/{id}/respond', [\App\Http\Controllers\Dashboard\ContactRequestController::class, 'respond'])->name('contact-requests.respond')->whereNumber('id');
        Route::post('/profile/{registrationId}/contact', [\App\Http\Controllers\Dashboard\ContactController::class, 'reveal'])->name('profile.contact');
        Route::get('/profile/{registrationId}', [ProfileViewController::class, 'show'])->name('profile.show');
        Route::get('/who-viewed',               [ProfileViewController::class, 'whoViewed'])->name('profile.who-viewed');

        Route::get('/referral', [\App\Http\Controllers\Dashboard\ReferralController::class, 'index'])->name('referral.index');

        // Upgrade / Payments
        Route::get('/upgrade',               [\App\Http\Controllers\Payment\PaymentController::class, 'plans'])->name('upgrade.plans');
        Route::get('/upgrade/coupon/{kind}/{target}', [\App\Http\Controllers\Payment\PaymentController::class, 'coupon'])->name('upgrade.coupon');
        Route::post('/upgrade/checkout',     [\App\Http\Controllers\Payment\PaymentController::class, 'checkout'])->name('upgrade.checkout');
        Route::get('/upgrade/manual/{txn}',  [\App\Http\Controllers\Payment\PaymentController::class, 'manualForm'])->name('upgrade.manual');
        Route::post('/upgrade/manual/{txn}', [\App\Http\Controllers\Payment\PaymentController::class, 'manualSubmit'])->name('upgrade.manual.submit');
        Route::get('/upgrade/status',        [\App\Http\Controllers\Payment\PaymentController::class, 'status'])->name('upgrade.status');
        Route::get('/upgrade/callback',      [\App\Http\Controllers\Payment\PaymentController::class, 'callback'])->name('upgrade.callback');
        Route::get('/upgrade/success',       [\App\Http\Controllers\Payment\PaymentController::class, 'success'])->name('upgrade.success');

        // Settings
        Route::get('/settings/{section?}',  [SettingsController::class, 'index'])->name('settings.index')
            ->whereIn('section', SettingsController::SECTIONS);
        Route::post('/settings/block',      [SettingsController::class, 'block'])->name('settings.block');
        Route::post('/settings/ignore',     [SettingsController::class, 'ignore'])->name('settings.ignore');
        Route::delete('/settings/mark/{targetId}', [SettingsController::class, 'unmark'])->name('settings.unmark');
        Route::post('/settings/visibility', [SettingsController::class, 'visibility'])->name('settings.visibility');
        Route::put('/settings/profile',     [SettingsController::class, 'updateProfile'])->name('settings.profile');
        Route::put('/settings/password',    [SettingsController::class, 'updatePassword'])->name('settings.password');
        Route::delete('/settings/account',  [SettingsController::class, 'deleteAccount'])->name('settings.delete');

        // Photo access (Islamic mode)
        Route::post('/photo/request-access/{registrationId}', [\App\Http\Controllers\Api\PhotoController::class, 'requestAccess'])->name('photo.request-access');
        Route::post('/photo/respond-access/{requestId}',      [\App\Http\Controllers\Api\PhotoController::class, 'respondAccess'])->name('photo.respond-access');

        // Identity verification
        Route::get('/verify/identity', [VerificationController::class, 'identity'])->name('verify.identity');

        // Reports
        Route::post('/report/{registrationId}', [\App\Http\Controllers\ReportController::class, 'store'])->name('report.store');
    });
});

// ── Admin panel (auth + admin middleware, no verified.user required) ───────────
Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/',           [\App\Http\Controllers\Admin\AdminDashboardController::class, 'index'])->name('dashboard');
    // ── User management ───────────────────────────────────────────────────────
    // Static segments MUST precede the /users/{id} wildcard so they aren't captured.
    Route::get('/users',                 [\App\Http\Controllers\Admin\AdminUserController::class, 'index'])->name('users.index');
    Route::get('/users/create',          [\App\Http\Controllers\Admin\AdminUserController::class, 'create'])->name('users.create');
    Route::post('/users',                [\App\Http\Controllers\Admin\AdminUserController::class, 'store'])->name('users.store');
    Route::get('/users/export',          [\App\Http\Controllers\Admin\AdminUserController::class, 'export'])->name('users.export');
    Route::get('/users/import',          [\App\Http\Controllers\Admin\AdminUserController::class, 'importForm'])->name('users.import');
    Route::post('/users/import/preview', [\App\Http\Controllers\Admin\AdminUserController::class, 'importPreview'])->name('users.import.preview');
    Route::post('/users/import',         [\App\Http\Controllers\Admin\AdminUserController::class, 'import'])->name('users.import.store');
    Route::post('/users/demo',           [\App\Http\Controllers\Admin\AdminUserController::class, 'seedDemo'])->name('users.demo');
    Route::post('/users/bulk-action',    [\App\Http\Controllers\Admin\AdminUserController::class, 'bulkAction'])->name('users.bulk-action');

    Route::get('/users/{id}',            [\App\Http\Controllers\Admin\AdminUserController::class, 'show'])->name('users.show');
    Route::get('/users/{id}/edit',       [\App\Http\Controllers\Admin\AdminUserController::class, 'edit'])->name('users.edit');
    Route::put('/users/{id}',            [\App\Http\Controllers\Admin\AdminUserController::class, 'update'])->name('users.update');
    Route::delete('/users/{id}',         [\App\Http\Controllers\Admin\AdminUserController::class, 'destroy'])->name('users.destroy');
    Route::post('/users/{id}/restore',   [\App\Http\Controllers\Admin\AdminUserController::class, 'restore'])->name('users.restore');
    Route::delete('/users/{id}/force',   [\App\Http\Controllers\Admin\AdminUserController::class, 'forceDelete'])->name('users.force-delete');
    Route::post('/users/{id}/reset-password', [\App\Http\Controllers\Admin\AdminUserController::class, 'resetPassword'])->name('users.reset-password');

    Route::post('/users/{id}/ban',      [\App\Http\Controllers\Admin\AdminUserController::class, 'ban'])->name('users.ban');
    Route::post('/users/{id}/unban',    [\App\Http\Controllers\Admin\AdminUserController::class, 'unban'])->name('users.unban');
    Route::post('/users/{id}/suspend',  [\App\Http\Controllers\Admin\AdminUserController::class, 'suspend'])->name('users.suspend');
    Route::post('/users/{id}/activate', [\App\Http\Controllers\Admin\AdminUserController::class, 'activate'])->name('users.activate');
    Route::post('/users/{id}/verify',   [\App\Http\Controllers\Admin\AdminUserController::class, 'verify'])->name('users.verify');
    Route::get('/biodatas',                 [\App\Http\Controllers\Admin\AdminBiodataController::class, 'index'])->name('biodatas.index');
    Route::post('/biodatas/bulk-action',    [\App\Http\Controllers\Admin\AdminBiodataController::class, 'bulkAction'])->name('biodatas.bulk-action');
    Route::get('/biodatas/{id}',            [\App\Http\Controllers\Admin\AdminBiodataController::class, 'show'])->name('biodatas.show')->whereNumber('id');
    Route::get('/biodatas/{id}/preview',    [\App\Http\Controllers\Admin\AdminBiodataController::class, 'preview'])->name('biodatas.preview')->whereNumber('id');
    Route::post('/biodatas/{id}/approve',   [\App\Http\Controllers\Admin\AdminBiodataController::class, 'approve'])->name('biodatas.approve')->whereNumber('id');
    Route::post('/biodatas/{id}/reject',    [\App\Http\Controllers\Admin\AdminBiodataController::class, 'reject'])->name('biodatas.reject')->whereNumber('id');
    Route::post('/biodatas/{id}/hide',      [\App\Http\Controllers\Admin\AdminBiodataController::class, 'hide'])->name('biodatas.hide')->whereNumber('id');
    Route::post('/biodatas/{id}/unhide',    [\App\Http\Controllers\Admin\AdminBiodataController::class, 'unhide'])->name('biodatas.unhide')->whereNumber('id');
    Route::get('/payments',                    [\App\Http\Controllers\Admin\AdminPaymentController::class, 'index'])->name('payments.index');
    Route::post('/payments/{id}/approve',      [\App\Http\Controllers\Admin\AdminPaymentController::class, 'approve'])->name('payments.approve');
    Route::post('/payments/{id}/reject',       [\App\Http\Controllers\Admin\AdminPaymentController::class, 'reject'])->name('payments.reject');
    Route::get('/payments/screenshot/{id}',    [\App\Http\Controllers\Admin\AdminPaymentController::class, 'serveScreenshot'])->name('payments.screenshot');
    Route::get('/reports',                [\App\Http\Controllers\Admin\AdminReportController::class, 'index'])->name('reports.index');
    Route::post('/reports/{id}/resolve',  [\App\Http\Controllers\Admin\AdminReportController::class, 'resolve'])->name('reports.resolve');
    Route::post('/reports/{id}/dismiss',  [\App\Http\Controllers\Admin\AdminReportController::class, 'dismiss'])->name('reports.dismiss');
    Route::get('/settings/{section?}',          [\App\Http\Controllers\Admin\AdminSettingsController::class, 'index'])->name('settings.index')->whereIn('section', \App\Http\Controllers\Admin\AdminSettingsController::SECTIONS);
    Route::put('/settings',                     [\App\Http\Controllers\Admin\AdminSettingsController::class, 'update'])->name('settings.update');
    Route::put('/settings/mail',                [\App\Http\Controllers\Admin\AdminMailSettingsController::class, 'update'])->name('settings.mail.update');
    Route::post('/settings/mail/test',          [\App\Http\Controllers\Admin\AdminMailSettingsController::class, 'test'])->name('settings.mail.test');
    Route::post('/settings/media/{key}',        [\App\Http\Controllers\Admin\AdminSettingsController::class, 'uploadMedia'])->name('settings.media.upload');
    Route::delete('/settings/media/{key}',      [\App\Http\Controllers\Admin\AdminSettingsController::class, 'removeMedia'])->name('settings.media.remove');
    Route::get('/referrals',                    [\App\Http\Controllers\Admin\AdminReferralController::class, 'index'])->name('referrals.index');
    Route::put('/referrals',                    [\App\Http\Controllers\Admin\AdminReferralController::class, 'update'])->name('referrals.update');
    Route::post('/referrals/settle',            [\App\Http\Controllers\Admin\AdminReferralController::class, 'settle'])->name('referrals.settle');
    Route::get('/tracking',                     [\App\Http\Controllers\Admin\AdminTrackingController::class, 'index'])->name('tracking.index');
    Route::put('/tracking',                     [\App\Http\Controllers\Admin\AdminTrackingController::class, 'update'])->name('tracking.update');
    Route::post('/settings/logo',               [\App\Http\Controllers\Admin\AdminSettingsController::class, 'uploadLogo'])->name('settings.logo.upload');
    Route::delete('/settings/logo',             [\App\Http\Controllers\Admin\AdminSettingsController::class, 'removeLogo'])->name('settings.logo.remove');
    Route::post('/settings/app-icon',           [\App\Http\Controllers\Admin\AdminSettingsController::class, 'uploadAppIcon'])->name('settings.app-icon.upload');

    // Payment Gateways — dedicated CRUD (moved out of Settings)
    Route::get('/deletion-requests',          [\App\Http\Controllers\Admin\AdminDeletionRequestController::class, 'index'])->name('deletion-requests.index');
    Route::post('/deletion-requests/{id}',    [\App\Http\Controllers\Admin\AdminDeletionRequestController::class, 'handle'])->name('deletion-requests.handle')->whereNumber('id');
    Route::get('/gifts',                 [\App\Http\Controllers\Admin\AdminGiftController::class, 'index'])->name('gifts.index');
    Route::post('/gifts',                [\App\Http\Controllers\Admin\AdminGiftController::class, 'store'])->name('gifts.store');
    Route::put('/gifts/{id}',            [\App\Http\Controllers\Admin\AdminGiftController::class, 'update'])->name('gifts.update')->whereNumber('id');
    Route::delete('/gifts/{id}',         [\App\Http\Controllers\Admin\AdminGiftController::class, 'destroy'])->name('gifts.destroy')->whereNumber('id');
    // Moving pictures on the app's home screen
    Route::get('/showcase',              [\App\Http\Controllers\Admin\AdminShowcaseController::class, 'index'])->name('showcase.index');
    Route::post('/showcase',             [\App\Http\Controllers\Admin\AdminShowcaseController::class, 'store'])->name('showcase.store');
    Route::post('/showcase/{id}',        [\App\Http\Controllers\Admin\AdminShowcaseController::class, 'update'])->name('showcase.update');
    Route::post('/showcase/{id}/move',   [\App\Http\Controllers\Admin\AdminShowcaseController::class, 'move'])->name('showcase.move');
    Route::delete('/showcase/{id}',      [\App\Http\Controllers\Admin\AdminShowcaseController::class, 'destroy'])->name('showcase.destroy');

    // Members by last activity
    Route::get('/activity',              [\App\Http\Controllers\Admin\AdminActivityController::class, 'index'])->name('activity.index');
    Route::get('/activity/export',       [\App\Http\Controllers\Admin\AdminActivityController::class, 'export'])->name('activity.export');
    Route::post('/activity/{registrationId}/contacted', [\App\Http\Controllers\Admin\AdminActivityController::class, 'contacted'])->name('activity.contacted');

    Route::post('/gift-purchases/{id}',  [\App\Http\Controllers\Admin\AdminGiftController::class, 'review'])->name('gift-purchases.review')->whereNumber('id');

    Route::get('/payment-gateways',               [\App\Http\Controllers\Admin\AdminPaymentGatewayController::class, 'index'])->name('payment-gateways.index');
    Route::get('/payment-gateways/create',        [\App\Http\Controllers\Admin\AdminPaymentGatewayController::class, 'create'])->name('payment-gateways.create');
    Route::post('/payment-gateways',              [\App\Http\Controllers\Admin\AdminPaymentGatewayController::class, 'store'])->name('payment-gateways.store');
    Route::get('/payment-gateways/{id}/edit',     [\App\Http\Controllers\Admin\AdminPaymentGatewayController::class, 'edit'])->name('payment-gateways.edit')->whereNumber('id');
    Route::put('/payment-gateways/{id}',          [\App\Http\Controllers\Admin\AdminPaymentGatewayController::class, 'update'])->name('payment-gateways.update')->whereNumber('id');
    Route::patch('/payment-gateways/{id}/toggle', [\App\Http\Controllers\Admin\AdminPaymentGatewayController::class, 'toggleActive'])->name('payment-gateways.toggle')->whereNumber('id');
    Route::delete('/payment-gateways/{id}',       [\App\Http\Controllers\Admin\AdminPaymentGatewayController::class, 'destroy'])->name('payment-gateways.destroy')->whereNumber('id');

    // Members who repeatedly reject contact requests
    Route::get('/contact-requests', [\App\Http\Controllers\Admin\AdminContactRequestController::class, 'index'])->name('contact-requests.index');
    Route::post('/contact-requests/{ownerId}/note', [\App\Http\Controllers\Admin\AdminContactRequestController::class, 'note'])->name('contact-requests.note');

    // Contact packs (pay-per-profile)
    Route::get('/contact-packs',               [\App\Http\Controllers\Admin\AdminContactPackController::class, 'index'])->name('contact-packs.index');
    Route::post('/contact-packs',              [\App\Http\Controllers\Admin\AdminContactPackController::class, 'store'])->name('contact-packs.store');
    Route::put('/contact-packs/{id}',          [\App\Http\Controllers\Admin\AdminContactPackController::class, 'update'])->name('contact-packs.update')->whereNumber('id');
    Route::patch('/contact-packs/{id}/toggle', [\App\Http\Controllers\Admin\AdminContactPackController::class, 'toggle'])->name('contact-packs.toggle')->whereNumber('id');
    Route::delete('/contact-packs/{id}',       [\App\Http\Controllers\Admin\AdminContactPackController::class, 'destroy'])->name('contact-packs.destroy')->whereNumber('id');

    // Membership Plans — dedicated CRUD
    Route::post('/membership-plans/carryover',     [\App\Http\Controllers\Admin\AdminMembershipPlanController::class, 'saveCarryover'])->name('membership-plans.carryover');
    Route::get('/membership-plans',                [\App\Http\Controllers\Admin\AdminMembershipPlanController::class, 'index'])->name('membership-plans.index');
    Route::get('/membership-plans/create',         [\App\Http\Controllers\Admin\AdminMembershipPlanController::class, 'create'])->name('membership-plans.create');
    Route::post('/membership-plans',               [\App\Http\Controllers\Admin\AdminMembershipPlanController::class, 'store'])->name('membership-plans.store');
    Route::post('/membership-plans/{id}/duplicate',[\App\Http\Controllers\Admin\AdminMembershipPlanController::class, 'duplicate'])->name('membership-plans.duplicate')->whereNumber('id');
    Route::get('/membership-plans/{id}/edit',      [\App\Http\Controllers\Admin\AdminMembershipPlanController::class, 'edit'])->name('membership-plans.edit')->whereNumber('id');
    Route::put('/membership-plans/{id}',           [\App\Http\Controllers\Admin\AdminMembershipPlanController::class, 'update'])->name('membership-plans.update')->whereNumber('id');
    Route::patch('/membership-plans/{id}/toggle',  [\App\Http\Controllers\Admin\AdminMembershipPlanController::class, 'toggleActive'])->name('membership-plans.toggle')->whereNumber('id');
    Route::delete('/membership-plans/{id}',        [\App\Http\Controllers\Admin\AdminMembershipPlanController::class, 'destroy'])->name('membership-plans.destroy')->whereNumber('id');

    // Biodata Field Control (Phase E2) — manage sections, fields, custom fields.
    Route::get('/biodata-fields',                    [\App\Http\Controllers\Admin\AdminBiodataFieldController::class, 'index'])->name('biodata-fields.index');
    Route::post('/biodata-fields/sections',          [\App\Http\Controllers\Admin\AdminBiodataFieldController::class, 'storeSection'])->name('biodata-fields.sections.store');
    Route::put('/biodata-fields/sections/{section}', [\App\Http\Controllers\Admin\AdminBiodataFieldController::class, 'updateSection'])->name('biodata-fields.sections.update');
    Route::delete('/biodata-fields/sections/{section}', [\App\Http\Controllers\Admin\AdminBiodataFieldController::class, 'destroySection'])->name('biodata-fields.sections.destroy');
    Route::post('/biodata-fields/sections/reorder',  [\App\Http\Controllers\Admin\AdminBiodataFieldController::class, 'reorderSections'])->name('biodata-fields.sections.reorder');
    Route::post('/biodata-fields/fields',            [\App\Http\Controllers\Admin\AdminBiodataFieldController::class, 'storeField'])->name('biodata-fields.fields.store');
    Route::put('/biodata-fields/fields/{field}',     [\App\Http\Controllers\Admin\AdminBiodataFieldController::class, 'updateField'])->name('biodata-fields.fields.update');
    Route::delete('/biodata-fields/fields/{field}',  [\App\Http\Controllers\Admin\AdminBiodataFieldController::class, 'destroyField'])->name('biodata-fields.fields.destroy');
    Route::post('/biodata-fields/fields/reorder',    [\App\Http\Controllers\Admin\AdminBiodataFieldController::class, 'reorderFields'])->name('biodata-fields.fields.reorder');
});
