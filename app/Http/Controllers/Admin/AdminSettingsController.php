<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PaymentGateway;
use App\Models\SystemSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Intervention\Image\ImageManagerStatic as Image;
use Inertia\Inertia;
use Inertia\Response;

class AdminSettingsController extends Controller
{
    /** Five moving pictures on the app's home screen (GET /api/v1/showcase). */
    public const SHOWCASE_KEYS = ['work_wedding', 'work_photography', 'work_decor', 'work_catering', 'work_car'];

    private const VALID_MEDIA_KEYS = ['hero', 'success', 'testimonial', ...self::SHOWCASE_KEYS];

    private const EDITABLE_KEYS = [
        'general.site_name',
        'general.maintenance_mode',
        'general.support_email',
        'notification.mail_from_name',
        'notification.mail_from_address',
        'social.google_enabled',
        'social.facebook_enabled',
        // Biodata Approval Control — '1' requires admin approval, '0' auto-approves.
        'system.profile_approval_required',
        // User Verification Control — '1' requires verification, '0' skips it.
        'system.require_email_verification',
        'system.require_phone_verification',
        // Membership Payment Control — '1' allows checkout, '0' blocks the payment flow.
        'system.enable_membership_payment',
        // Pay-per-person coupons for free members (৳).
        'pricing.chat_pass_price',
        'pricing.contact_single_price',
    ];

    /** Keys that default to enabled ('1') when no row exists yet. */
    private const ENABLED_BY_DEFAULT = [
        'system.profile_approval_required',
        'system.require_email_verification',
        'system.require_phone_verification',
        'system.enable_membership_payment',
    ];

    public const SECTIONS = ['general', 'verification', 'email', 'approval', 'payment', 'branding'];

    public function index(?string $section = null): Response
    {
        $section = in_array($section, self::SECTIONS, true) ? $section : 'general';

        $settings = [];
        foreach (self::EDITABLE_KEYS as $key) {
            // Safety-first controls default to enabled ('1') so the safe workflow stays on.
            $default = in_array($key, self::ENABLED_BY_DEFAULT, true) ? '1' : '';
            $settings[$key] = SystemSetting::get($key, $default);
        }

        // Gateways are managed on their own dedicated page — Settings only shows a summary.
        $gatewayCount = PaymentGateway::where('is_active', true)->count();

        $mediaUrls = [];
        foreach (self::VALID_MEDIA_KEYS as $mk) {
            $path = SystemSetting::get("marketing.{$mk}_image", '');
            $mediaUrls[$mk] = $path ? Storage::disk('public')->url($path) : null;
        }

        // Current PWA app icon — served from the fixed /icons path. The version
        // query only cache-busts THIS admin preview, never the manifest/assets.
        $iconUpdatedAt = SystemSetting::get('branding.app_icon_updated_at', '');
        $iconVersion   = $iconUpdatedAt ? strtotime($iconUpdatedAt) : @filemtime(public_path('icons/icon-512.png'));

        return Inertia::render('Admin/Settings', [
            'section'      => $section,
            'settings'     => $settings,
            'mail'         => [
                'host'         => (string) SystemSetting::get('mail.host', ''),
                'port'         => (string) SystemSetting::get('mail.port', '587'),
                'username'     => (string) SystemSetting::get('mail.username', ''),
                'encryption'   => (string) SystemSetting::get('mail.encryption', 'tls'),
                'has_password' => (string) SystemSetting::get('mail.password', '') !== '',
            ],
            'gatewayCount' => $gatewayCount,
            'mediaUrls'    => $mediaUrls,
            'logo'         => $this->logoUrl(),
            'appIcon'      => [
                'url'       => '/icons/icon-512.png?v=' . $iconVersion,
                'is_custom' => (bool) SystemSetting::get('branding.app_icon_path', ''),
            ],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'settings'                          => 'array',
            'settings.general.site_name'        => 'nullable|string|max:100',
            'settings.general.maintenance_mode' => 'nullable|string|in:0,1',
            'settings.general.support_email'    => 'nullable|email|max:150',
            'settings.notification.mail_from_name'    => 'nullable|string|max:100',
            'settings.notification.mail_from_address' => 'nullable|email|max:150',
            'settings.social.google_enabled'          => 'nullable|string|in:0,1',
            'settings.social.facebook_enabled'        => 'nullable|string|in:0,1',
            'settings.system.profile_approval_required'   => 'nullable|string|in:0,1',
            'settings.system.require_email_verification'  => 'nullable|string|in:0,1',
            'settings.system.require_phone_verification'  => 'nullable|string|in:0,1',
            'settings.system.enable_membership_payment'   => 'nullable|string|in:0,1',
            'settings.pricing.chat_pass_price'            => 'nullable|integer|min:1|max:100000',
            'settings.pricing.contact_single_price'       => 'nullable|integer|min:1|max:100000',
        ]);

        // Save system settings
        if (! empty($validated['settings'])) {
            $flat = [];
            foreach ($validated['settings'] as $group => $pairs) {
                foreach ($pairs as $subkey => $value) {
                    $flat["{$group}.{$subkey}"] = (string) ($value ?? '');
                }
            }
            SystemSetting::setMany($flat);
        }

        return back()->with('success', __('admin.settings_saved'));
    }

    public function uploadMedia(Request $request, string $key): RedirectResponse
    {
        if (! in_array($key, self::VALID_MEDIA_KEYS, true)) {
            abort(422, 'Invalid media key.');
        }

        $request->validate(['image' => 'required|image|mimes:jpeg,png,jpg,gif,webp|max:5120']);

        $oldPath = SystemSetting::get("marketing.{$key}_image", '');
        if ($oldPath && Storage::disk('public')->exists($oldPath)) {
            Storage::disk('public')->delete($oldPath);
        }

        $path = $request->file('image')->store('marketing', 'public');
        SystemSetting::setValue("marketing.{$key}_image", $path, 'string');

        return back()->with('success', __('admin.image_uploaded'));
    }

    public function removeMedia(Request $request, string $key): RedirectResponse
    {
        if (! in_array($key, self::VALID_MEDIA_KEYS, true)) {
            abort(422, 'Invalid media key.');
        }

        $path = SystemSetting::get("marketing.{$key}_image", '');
        if ($path && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }

        SystemSetting::setValue("marketing.{$key}_image", '', 'string');

        return back()->with('success', __('admin.image_removed'));
    }

    /**
     * Replace the PWA app icon. Regenerates the fixed /icons/*.png files from an
     * uploaded square image (overwriting the placeholders), so the static
     * manifest never needs to change. No code deploy required to rebrand.
     */
    public function uploadAppIcon(Request $request): RedirectResponse
    {
        $request->validate([
            'image' => ['required', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048',
                        Rule::dimensions()->minWidth(192)->minHeight(192)],
        ], ['image.dimensions' => __('admin.app_icon_min_dimensions')]);

        $file = $request->file('image');

        // Reject clearly non-square images (allow ~10% tolerance).
        [$w, $h] = getimagesize($file->getPathname());
        if ($w && $h && abs($w - $h) / max($w, $h) > 0.1) {
            return back()->withErrors(['image' => __('admin.app_icon_not_square')]);
        }

        // Generate the fixed PWA icon files (overwrites placeholders).
        $dir = public_path('icons');
        Image::make($file->getPathname())->fit(512)->save($dir . '/icon-512.png');
        Image::make($file->getPathname())->fit(192)->save($dir . '/icon-192.png');
        Image::make($file->getPathname())->fit(180)->save($dir . '/apple-touch-icon.png');

        // Archive the original + record state (drives the admin preview).
        $stored = $file->store('branding', 'public');
        SystemSetting::setValue('branding.app_icon_path', $stored, 'string');
        SystemSetting::setValue('branding.app_icon_updated_at', now()->toDateTimeString(), 'string');

        return back()->with('success', __('admin.app_icon_updated'));
    }

    private function logoUrl(): ?string
    {
        $path = (string) SystemSetting::get('branding.logo_path', '');
        return $path && Storage::disk('public')->exists($path) ? Storage::disk('public')->url($path) : null;
    }

    /** Upload the site logo shown in headers, sidebars, login and footer. */
    public function uploadLogo(Request $request): RedirectResponse
    {
        $request->validate([
            'image' => ['required', 'file', 'mimes:png,jpg,jpeg,webp,svg', 'max:2048'],
        ]);

        $old = (string) SystemSetting::get('branding.logo_path', '');
        if ($old && Storage::disk('public')->exists($old)) {
            Storage::disk('public')->delete($old);
        }

        $stored = $request->file('image')->store('branding', 'public');
        SystemSetting::setValue('branding.logo_path', $stored, 'string');

        return back()->with('success', __('admin.logo_updated'));
    }

    public function removeLogo(): RedirectResponse
    {
        $old = (string) SystemSetting::get('branding.logo_path', '');
        if ($old && Storage::disk('public')->exists($old)) {
            Storage::disk('public')->delete($old);
        }
        SystemSetting::setValue('branding.logo_path', '', 'string');

        return back()->with('success', __('admin.logo_removed'));
    }
}
