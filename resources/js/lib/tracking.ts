// Page-view + conversion events for SPA navigation. IDs/pixels are loaded from
// Admin → Analytics & SEO (see resources/views/partials/tracking-head.blade.php).
type W = Window & {
  gtag?: (...a: unknown[]) => void
  fbq?: (...a: unknown[]) => void
  ttq?: { page: () => void; track: (n: string) => void }
  dataLayer?: unknown[]
  __hmTrack?: { ga4?: string; ads?: string; fb?: string; tt?: string }
}

let first = true

export function initTracking(router: { on: (e: 'navigate', cb: (ev: CustomEvent) => void) => unknown }) {
  router.on('navigate', (ev) => {
    const w = window as W
    const page = (ev.detail as { page: { url: string; props: { flash?: { track?: string } } } }).page
    const sendView = !first
    first = false
    if (sendView) {
      // let Inertia update <title> first
      setTimeout(() => {
        const path = location.pathname + location.search
        w.gtag?.('event', 'page_view', { page_path: path, page_location: location.href, page_title: document.title })
        w.fbq?.('track', 'PageView')
        w.ttq?.page()
        w.dataLayer?.push({ event: 'virtual_page_view', page_path: path, page_title: document.title })
      }, 60)
    }
    if (page.props.flash?.track === 'sign_up') {
      w.gtag?.('event', 'sign_up', { method: 'email' })
      w.fbq?.('track', 'CompleteRegistration')
      w.ttq?.track('CompleteRegistration')
      w.dataLayer?.push({ event: 'sign_up' })
    }
  })
}
