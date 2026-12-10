import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/anek-bangla/bengali-400.css'
import '@fontsource/anek-bangla/bengali-500.css'
import '@fontsource/anek-bangla/bengali-600.css'
import '@fontsource/anek-bangla/bengali-700.css'
import '@fontsource/hind-siliguri/bengali-400.css'
import '@fontsource/hind-siliguri/bengali-500.css'
import '@fontsource/hind-siliguri/bengali-600.css'
import '@fontsource/hind-siliguri/bengali-700.css'
import '@fontsource/hind-siliguri/latin-400.css'
import '@fontsource/hind-siliguri/latin-500.css'
import '@fontsource/hind-siliguri/latin-600.css'
import '@fontsource/hind-siliguri/latin-700.css'
import '../css/app.css'
import '../css/floating-card.css'
import '../css/profile-card-3d.css'
import '../css/chat.css'

// Attach PWA install listeners as early as possible (captures beforeinstallprompt
// before React mounts). Side-effect import only.
import '@/lib/pwa'
import { initHaptics } from '@/lib/haptics'
import AppSplash from '@/components/AppSplash'

initHaptics()

import { createInertiaApp, router } from '@inertiajs/react'
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers'
import { createRoot } from 'react-dom/client'
import { route } from 'ziggy-js'
import { IslamicModeProvider } from '@/contexts/IslamicModeContext'
import { ToastProvider, FlashToaster } from '@/components/ui/Toast'
import { initTracking } from '@/lib/tracking'
import { OfflineIndicator } from '@/components/ui/OfflineIndicator'

const appName = (window as unknown as Record<string, unknown>)['appName'] as string || 'HeavenlyMatch'

createInertiaApp({
  title: (title) => title ? `${title} — ${appName}` : appName,

  resolve: (name) =>
    resolvePageComponent(
      `./pages/${name}.tsx`,
      import.meta.glob('./pages/**/*.tsx'),
    ),

  setup({ el, App, props }) {
    // Seed Ziggy with the server-provided route config so route() works globally.
    // HandleInertiaRequests shares the full route table as props.ziggy on every request.
    ;(window as any).Ziggy = (props.initialPage.props as any).ziggy

    initTracking(router as never)

    // Keep Ziggy's location in sync on each Inertia SPA navigation.
    router.on('navigate', (event) => {
      ;(window as any).Ziggy = (event.detail.page.props as any).ziggy ?? (window as any).Ziggy
    })

    // Expose route() as a global — matches the declare function route() in types/ziggy.d.ts
    ;(window as any).route = route

    createRoot(el).render(
      <IslamicModeProvider>
        <ToastProvider>
          <App {...props}>
            {({ Component, key, props: pageProps }) => (
              <>
                {/* Rendered INSIDE <App> so usePage() / useTranslation() have
                    Inertia's page context. These persist across navigations
                    (only the keyed page div below remounts, replaying the
                    entrance animation). */}
                <AppSplash />
                <FlashToaster />
                <OfflineIndicator />
                <div key={key} className="page-transition">
                  <Component {...pageProps} />
                </div>
              </>
            )}
          </App>
        </ToastProvider>
      </IslamicModeProvider>,
    )
  },

  progress: {
    color: '#0a47b8',
    showSpinner: true,
  },
})
