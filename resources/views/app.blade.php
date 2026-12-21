<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="h-full" translate="no">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    {{-- The app has its own Bangla/English switch; browser auto-translate rewrites the DOM and breaks live lists. --}}
    <meta name="google" content="notranslate" />

    {{-- Inertia page title / description are set per-page via usePage() --}}
    <title inertia>{{ config('app.name', 'HeavenlyMatch') }}</title>

    {{-- Fonts — Inter (body) + Playfair Display (premium serif headings) --}}

    {{-- Favicon --}}
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <link rel="icon" href="/icons/icon-192.png" type="image/png" sizes="192x192" />
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />

    {{-- PWA — mobile only. This is a phone app: the manifest + service worker are
         deliberately NOT exposed on desktop, so Chrome never shows the
         address-bar install icon there. --}}
    @php
        $isMobilePwa = (bool) preg_match(
            '/Android|iPhone|iPad|iPod|Mobile|Windows Phone|webOS|BlackBerry|Opera Mini|IEMobile/i',
            (string) request()->userAgent()
        );
    @endphp
    <script>window.__hmIsMobile = {{ $isMobilePwa ? 'true' : 'false' }};</script>
    @if ($isMobilePwa)
        <link rel="manifest" href="/manifest.json" />
    @endif
    <meta name="theme-color" content="#0a47b8" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />

    @include('partials.tracking-head')

    {{-- Scripts & Styles (Vite) --}}
    @routes
    @viteReactRefresh
    @vite(['resources/js/app.tsx'])
    @inertiaHead

    {{-- Service worker — register on mobile only. On desktop we also unregister
         any SW left from a previous visit, so the install prompt can't linger. --}}
    <script>
        (function () {
            if (!('serviceWorker' in navigator)) return;
            if (window.__hmIsMobile) {
                window.addEventListener('load', function () {
                    navigator.serviceWorker.register('/sw.js').catch(function () {});
                });
            } else {
                navigator.serviceWorker.getRegistrations().then(function (regs) {
                    regs.forEach(function (r) { r.unregister(); });
                }).catch(function () {});
            }
        })();
    </script>
</head>
<body class="h-full font-sans antialiased bg-slate-50 text-slate-800">
    @include('partials.tracking-body')
    @inertia
</body>
</html>
