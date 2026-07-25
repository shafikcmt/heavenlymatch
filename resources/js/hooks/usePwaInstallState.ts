import { useSyncExternalStore } from 'react'
import { subscribe, getCanInstall, promptInstall } from '@/lib/pwa'

/**
 * Shared PWA install state for any "Get App" button (header, footer, …).
 * `canInstall` is false unless a `beforeinstallprompt` was captured and the app
 * isn't already installed — so callers can simply render nothing when false.
 */
export function usePwaInstallState() {
  // getCanInstall doubles as the server snapshot (returns false — SSR-safe).
  const canInstall = useSyncExternalStore(subscribe, getCanInstall, getCanInstall)
  return { canInstall, promptInstall }
}
