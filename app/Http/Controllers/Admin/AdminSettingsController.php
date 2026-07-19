<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PaymentGateway;
use App\Models\SystemSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class AdminSettingsController extends Controller
{
    private const VALID_MEDIA_KEYS = ['hero', 'success', 'testimonial'];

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
    ];

    /** Keys that default to enabled ('1') when no row exists yet. */
    private const ENABLED_BY_DEFAULT = [
        'system.profile_approval_required',
        'system.require_email_verification',
        'system.require_phone_verification',
        'system.enable_membership_payment',
    ];

    public function index(): Response
    {
        $settings = [];
        foreach (self::EDITABLE_KEYS as $key) {
            // Safety-first controls default to enabled ('1') so the safe workflow stays on.
            $default = in_array($key, self::ENABLED_BY_DEFAULT, true) ? '1' : '';
            $settings[$key] = SystemSetting::get($key, $default);
        }

        // Load ALL gateways (including disabled) so admin can enable/configure them.
        $gateways = PaymentGateway::orderBy('sort_order')
            ->get(['id', 'name', 'slug', 'type', 'merchant_id', 'checkout_url', 'public_key', 'secret_key', 'sandbox', 'is_active', 'instructions'])
            ->map(fn ($gw) => [
                'id'             => $gw->id,
                'name'           => $gw->name,
                'slug'           => $gw->slug,
                'type'           => $gw->type,
                'is_active'      => $gw->is_active ? '1' : '0',
                'merchant_id'    => $gw->merchant_id ?? '',
                'checkout_url'   => $gw->checkout_url ?? '',
                'public_key'     => $gw->public_key ?? '',
                // Never expose the stored secret; only signal whether one is saved.
                'secret_key_set' => filled($gw->secret_key),
                'sandbox'        => $gw->sandbox ? '1' : '0',
                'instructions'   => $gw->instructions ?? '',
            ]);

        $mediaKeys = ['hero', 'success', 'testimonial'];
        $mediaUrls = [];
        foreach ($mediaKeys as $mk) {
            $path = SystemSetting::get("marketing.{$mk}_image", '');
            $mediaUrls[$mk] = $path ? Storage::disk('public')->url($path) : null;
        }

        return Inertia::render('Admin/Settings', [
            'settings'  => $settings,
            'gateways'  => $gateways,
            'mediaUrls' => $mediaUrls,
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
            'gateways'                          => 'array',
            'gateways.*.id'                     => 'required|integer|exists:payment_gateways,id',
            'gateways.*.is_active'              => 'nullable|string|in:0,1',
            'gateways.*.merchant_id'            => 'nullable|string|max:100',
            'gateways.*.checkout_url'           => 'nullable|url|max:255',
            'gateways.*.public_key'             => 'nullable|string|max:255',
            'gateways.*.secret_key'             => 'nullable|string|max:255',
            'gateways.*.sandbox'                => 'nullable|string|in:0,1',
            'gateways.*.instructions'           => 'nullable|string|max:1000',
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

        // Update gateway enable/disable state + credentials
        if (! empty($validated['gateways'])) {
            foreach ($validated['gateways'] as $gwData) {
                $update = [
                    'is_active'    => ($gwData['is_active'] ?? '0') === '1',
                    'merchant_id'  => $gwData['merchant_id'] ?? null,
                    'checkout_url' => $gwData['checkout_url'] ?? null,
                    'public_key'   => $gwData['public_key'] ?? null,
                    'sandbox'      => ($gwData['sandbox'] ?? '0') === '1',
                    'instructions' => $gwData['instructions'] ?? null,
                ];

                // Only overwrite the secret when a new value is submitted — a blank
                // field means "keep the existing secret", never wipe it.
                if (filled($gwData['secret_key'] ?? null)) {
                    $update['secret_key'] = $gwData['secret_key'];
                }

                PaymentGateway::where('id', $gwData['id'])->update($update);
            }
        }

        return back()->with('success', __('admin.settings_saved'));
    }

    public function uploadMedia(Request $request, string $key): RedirectResponse
    {
        if (! in_array($key, self::VALID_MEDIA_KEYS, true)) {
            abort(422, 'Invalid media key.');
        }

        $request->validate(['image' => 'required|image|mimes:jpeg,png,jpg,gif,webp|max:2048']);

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
}
