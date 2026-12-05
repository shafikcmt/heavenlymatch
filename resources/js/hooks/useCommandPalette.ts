import { useCallback, useEffect, useState } from 'react'

/** True when the user is currently typing in a form field / editable element. */
function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
}

/**
 * Global open-state + keyboard shortcuts for the command palette:
 *   - ⌘K / Ctrl+K  → toggle
 *   - /            → open (unless typing in a field)
 * `Esc` is handled inside the palette itself.
 */
export function useCommandPalette() {
  const [open, setOpen] = useState(false)

  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen(prev => !prev)
        return
      }
      if (e.key === '/' && !isEditableTarget(e.target)) {
        e.preventDefault()
        setOpen(true)
      }
    }

    const onOpen = () => setOpen(true)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('open-command-palette', onOpen)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('open-command-palette', onOpen)
    }
  }, [])

  return { open, setOpen, close }
}
