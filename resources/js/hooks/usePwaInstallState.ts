import { useSyncExternalStore } from 'react'
import { subscribe, getCanInstall, getShowIosHint, promptInstall } from '@/lib/pwa'

/**
 * Shared PWA install state for any "Get App" button (header, footer, …).
 * - `canInstall`: a `beforeinstallprompt` was captured and the app isn't
 *   installed → clicking should call `promptInstall()`.
 * - `showIosHint`: iOS Safari (no native prompt) and not installed → clicking
 *   should show the manual "Add to Home Screen" instructions instead.
 * Callers render nothing when both are false.
 */
export function usePwaInstallState() {
  // These getters double as the server snapshot (SSR-safe: false off-browser).
  const canInstall = useSyncExternalStore(subscribe, getCanInstall, getCanInstall)
  const showIosHint = useSyncExternalStore(subscribe, getShowIosHint, getShowIosHint)
  return { canInstall, promptInstall, showIosHint }
}
