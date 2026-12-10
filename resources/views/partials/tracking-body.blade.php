@php
    $gtmNs = '';
    try {
        if (\App\Models\SystemSetting::get('tracking.enabled', '1') !== '0' && ! request()->is('admin*')) {
            $g = (string) \App\Models\SystemSetting::get('tracking.gtm_id', '');
            if (preg_match(\App\Http\Controllers\Admin\AdminTrackingController::FIELDS['gtm_id'], $g)) { $gtmNs = $g; }
        }
    } catch (\Throwable $e) {}
@endphp
@if ($gtmNs)<noscript><iframe src="https://www.googletagmanager.com/ns.html?id={{ $gtmNs }}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>@endif
