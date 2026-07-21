import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
  type ReactNode,
} from 'react'

/**
 * ── Islamic Mode: global presentation state ──────────────────────────────────
 *
 * A *client-side* presentation preference layered on top of the user's persisted
 * account `platform_mode`. Islamic mode is always the more-conservative view:
 * it can only ADD respectful restrictions (heavier photo blur, guardian-first
 * layout, prayer/wali emphasis) — it can never lift a privacy lock that the
 * server enforced. That makes a client-only toggle safe: turning it off never
 * exposes anything the account itself keeps private.
 *
 * Source of truth precedence:
 *   1. An explicit user toggle (persisted to localStorage), else
 *   2. the seeded account mode (`platform_mode === 'islamic'`), else
 *   3. `false`.
 *
 * The active state is mirrored onto <html class="islamic-mode"> so the CSS
 * utilities in app.css (and the 300ms mode crossfade) can react globally.
 */

const STORAGE_KEY = 'hm:islamic-mode'

type Stored = boolean | null

function readStored(): Stored {
  if (typeof window === 'undefined') return null
  try {
    const v = window.localStorage.getItem(STORAGE_KEY)
    return v === 'on' ? true : v === 'off' ? false : null
  } catch {
    return null
  }
}

interface IslamicModeContextValue {
  /** Effective, active state (explicit override ?? account default ?? false). */
  islamic: boolean
  /** True when the user has explicitly toggled (vs. following the account mode). */
  isExplicit: boolean
  setIslamic: (value: boolean) => void
  toggle: () => void
  /** Reset the explicit override so the view follows the account mode again. */
  clearOverride: () => void
  /** Seed the account default (call once from a page with access to auth props). */
  seedFromAccount: (islamic: boolean) => void
}

const IslamicModeContext = createContext<IslamicModeContextValue | null>(null)

export function IslamicModeProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<Stored>(() => readStored())
  const [accountDefault, setAccountDefault] = useState(false)

  const islamic = stored ?? accountDefault

  // Mirror onto <html> so global CSS utilities + the mode crossfade can respond.
  useEffect(() => {
    document.documentElement.classList.toggle('islamic-mode', islamic)
  }, [islamic])

  const setIslamic = useCallback((value: boolean) => {
    setStored(value)
    try {
      window.localStorage.setItem(STORAGE_KEY, value ? 'on' : 'off')
    } catch {
      /* storage unavailable (private mode) — state still works for the session */
    }
  }, [])

  const toggle = useCallback(() => setIslamic(!islamic), [islamic, setIslamic])

  const clearOverride = useCallback(() => {
    setStored(null)
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* no-op */
    }
  }, [])

  const seedFromAccount = useCallback((value: boolean) => setAccountDefault(value), [])

  const value = useMemo<IslamicModeContextValue>(
    () => ({ islamic, isExplicit: stored !== null, setIslamic, toggle, clearOverride, seedFromAccount }),
    [islamic, stored, setIslamic, toggle, clearOverride, seedFromAccount],
  )

  return <IslamicModeContext.Provider value={value}>{children}</IslamicModeContext.Provider>
}

/** Access the global Islamic-mode state. Must be used within IslamicModeProvider. */
export function useIslamicMode(): IslamicModeContextValue {
  const ctx = useContext(IslamicModeContext)
  if (!ctx) {
    throw new Error('useIslamicMode must be used within an <IslamicModeProvider>')
  }
  return ctx
}
