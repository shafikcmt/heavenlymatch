@php
    // Analytics / pixels / verification — all IDs are managed in Admin → Analytics & SEO.
    // Never loaded on admin pages, and format-checked so a bad value cannot inject markup.
    $trk = [];
    $trkOn = false;
    try {
        $trkOn = \App\Models\SystemSetting::get('tracking.enabled', '1') !== '0' && ! request()->is('admin*');
        foreach (['ga4_id','gtm_id','google_ads_id','fb_pixel_id','clarity_id','tiktok_pixel_id','google_verification','bing_verification','fb_domain_verification'] as $k) {
            $v = (string) \App\Models\SystemSetting::get("tracking.{$k}", '');
            $re = \App\Http\Controllers\Admin\AdminTrackingController::FIELDS[$k];
            $trk[$k] = preg_match($re, $v) ? $v : '';
        }
    } catch (\Throwable $e) { $trk = []; }
    $trk = $trk + array_fill_keys(['ga4_id','gtm_id','google_ads_id','fb_pixel_id','clarity_id','tiktok_pixel_id','google_verification','bing_verification','fb_domain_verification'], '');
@endphp
{{-- Search-engine / domain verification (always on, harmless meta tags) --}}
@if ($trk['google_verification'])<meta name="google-site-verification" content="{{ $trk['google_verification'] }}" />@endif
@if ($trk['bing_verification'])<meta name="msvalidate.01" content="{{ $trk['bing_verification'] }}" />@endif
@if ($trk['fb_domain_verification'])<meta name="facebook-domain-verification" content="{{ $trk['fb_domain_verification'] }}" />@endif
@if ($trkOn)
<script>window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);}
window.__hmTrack = {ga4:@json($trk['ga4_id']), ads:@json($trk['google_ads_id']), fb:@json($trk['fb_pixel_id']), tt:@json($trk['tiktok_pixel_id'])};</script>
@if ($trk['gtm_id'])
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',@json($trk['gtm_id']));</script>
@endif
@if ($trk['ga4_id'] || $trk['google_ads_id'])
<script async src="https://www.googletagmanager.com/gtag/js?id={{ $trk['ga4_id'] ?: $trk['google_ads_id'] }}"></script>
<script>gtag('js', new Date());
@if ($trk['ga4_id']) gtag('config', @json($trk['ga4_id'])); @endif
@if ($trk['google_ads_id']) gtag('config', @json($trk['google_ads_id'])); @endif</script>
@endif
@if ($trk['fb_pixel_id'])
<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', @json($trk['fb_pixel_id'])); fbq('track', 'PageView');</script>
@endif
@if ($trk['clarity_id'])
<script>(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",@json($trk['clarity_id']));</script>
@endif
@if ($trk['tiktok_pixel_id'])
<script>!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e){var n="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=n+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load(@json($trk['tiktok_pixel_id']));ttq.page()}(window,document,'ttq');</script>
@endif
@endif
