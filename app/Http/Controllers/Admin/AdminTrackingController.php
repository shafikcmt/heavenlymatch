<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** Analytics, ad pixels and search-engine verification — managed from the admin panel. */
class AdminTrackingController extends Controller
{
    /** key => validation regex (null = free token) */
    public const FIELDS = [
        'ga4_id'               => '/^G-[A-Z0-9]{6,14}$/',
        'gtm_id'               => '/^GTM-[A-Z0-9]{4,10}$/',
        'google_ads_id'        => '/^AW-[0-9]{6,14}$/',
        'fb_pixel_id'          => '/^[0-9]{8,20}$/',
        'clarity_id'           => '/^[a-z0-9]{8,14}$/',
        'tiktok_pixel_id'      => '/^[A-Z0-9]{10,30}$/',
        'google_verification'  => '/^[A-Za-z0-9_\-]{20,80}$/',
        'bing_verification'    => '/^[A-Za-z0-9_\-]{20,80}$/',
        'fb_domain_verification' => '/^[A-Za-z0-9]{20,60}$/',
    ];

    public function index(): Response
    {
        $values = [];
        foreach (array_keys(self::FIELDS) as $k) {
            $values[$k] = (string) SystemSetting::get("tracking.{$k}", '');
        }
        $values['enabled'] = (string) SystemSetting::get('tracking.enabled', '1');

        return Inertia::render('Admin/Tracking', ['values' => $values]);
    }

    public function update(Request $request): RedirectResponse
    {
        $rules = ['enabled' => ['nullable', 'in:0,1']];
        foreach (self::FIELDS as $k => $regex) {
            $rules[$k] = ['nullable', 'string', 'max:100', 'regex:' . $regex];
        }
        $data = $request->validate($rules, [], [
            'ga4_id' => 'GA4 Measurement ID', 'gtm_id' => 'GTM Container ID', 'google_ads_id' => 'Google Ads ID',
            'fb_pixel_id' => 'Facebook Pixel ID', 'clarity_id' => 'Clarity Project ID', 'tiktok_pixel_id' => 'TikTok Pixel ID',
        ]);

        $flat = [];
        foreach ($data as $k => $v) {
            $flat["tracking.{$k}"] = trim((string) ($v ?? ''));
        }
        if (! array_key_exists('enabled', $data)) {
            $flat['tracking.enabled'] = '1';
        }
        SystemSetting::setMany($flat);

        return back()->with('success', __('admin.settings_saved'));
    }
}
