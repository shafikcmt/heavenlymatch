/**
 * PWA install state — the SINGLE source of truth for "can we install?".
 *
 * Global `beforeinstallprompt` / `appinstalled` listeners are attached once,
 * the moment this module is first imported (see the early import in app.tsx),
 * so the deferred prompt is captured even before React mounts. The button(s)
 * read this state via `usePwaInstallState()` — no detection logic is duplicated
 * elsewhere.
 */

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  prompt: () => Promise<void>
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const INSTALLED_KEY = 'hm_app_installed'

/** The most recent captured install prompt, or null if none is available. */
let deferredPrompt: BeforeInstallPromptEvent | null = null

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** True when the app is already running as an installed/standalone PWA. */
function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    // iOS Safari exposes standalone on navigator instead of matchMedia.
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  )
}

function wasInstalled(): boolean {
  try {
    return localStorage.getItem(INSTALLED_KEY) === 'true'
  } catch {
    return false
  }
}

function markInstalled(): void {
  try {
    localStorage.setItem(INSTALLED_KEY, 'true')
  } catch {
    /* storage unavailable (private mode) — non-fatal */
  }
}

// Attach the global listeners exactly once, as early as this module loads.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    // Prevent the mini-infobar so we can trigger the prompt from our button.
    e.preventDefault()
    deferredPrompt = e as BeforeInstallPromptEvent
    emit()
  })
  window.addEventListener('appinstalled', () => {
    markInstalled()
    deferredPrompt = null
    emit()
  })
}

/** Subscribe to install-state changes (for useSyncExternalStore). */
export function subscribe(cb: () => void): () => void {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

/**
 * Can we offer an install right now? Only when a prompt was captured AND the
 * app isn't already installed/standalone. Returns false on the server and in
 * browsers that never fire `beforeinstallprompt` (e.g. desktop Safari) — so a
 * non-functional button is never shown.
 */
export function getCanInstall(): boolean {
  return deferredPrompt !== null && !isStandalone() && !wasInstalled()
}

/** Trigger the native install prompt. No-op if none is available. */
export async function promptInstall(): Promise<void> {
  const evt = deferredPrompt
  if (!evt) return
  // A captured prompt can only be used once — clear it immediately.
  deferredPrompt = null
  emit()
  try {
    await evt.prompt()
    const choice = await evt.userChoice
    if (choice.outcome === 'accepted') markInstalled()
  } catch {
    /* user dismissed or prompt failed — nothing to do */
  }
}
