import { useEffect, useRef } from 'react'

interface Options {
  /** Maximum rotation in degrees on each axis. */
  max?: number
}

/**
 * Pointer-driven 3D tilt + glare for a card element (desktop / fine-pointer only).
 *
 * Writes CSS custom properties straight to the node (no React re-render):
 *   --tilt-rx / --tilt-ry  → rotateX / rotateY
 *   --glare-x / --glare-y  → glare highlight position
 *   --glare-opacity        → glare visibility
 *
 * The consuming CSS (profile-card-3d.css) turns these into the transform + glare,
 * and disables everything under `prefers-reduced-motion` / coarse pointers.
 */
export function use3DTilt<T extends HTMLElement>({ max = 8 }: Options = {}) {
  const ref = useRef<T>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof window === 'undefined') return
    if (!window.matchMedia('(pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame = 0

    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect()
      const px = (e.clientX - rect.left) / rect.width // 0..1
      const py = (e.clientY - rect.top) / rect.height // 0..1

      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const ry = (px - 0.5) * 2 * max
        const rx = -(py - 0.5) * 2 * max
        el.style.setProperty('--tilt-rx', `${rx.toFixed(2)}deg`)
        el.style.setProperty('--tilt-ry', `${ry.toFixed(2)}deg`)
        el.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`)
        el.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`)
        el.style.setProperty('--glare-opacity', '1')
        el.classList.add('is-tilting')
      })
    }

    const onLeave = () => {
      cancelAnimationFrame(frame)
      el.style.setProperty('--tilt-rx', '0deg')
      el.style.setProperty('--tilt-ry', '0deg')
      el.style.setProperty('--glare-opacity', '0')
      el.classList.remove('is-tilting')
    }

    el.addEventListener('mousemove', onMove)
    el.addEventListener('mouseleave', onLeave)
    return () => {
      el.removeEventListener('mousemove', onMove)
      el.removeEventListener('mouseleave', onLeave)
      cancelAnimationFrame(frame)
    }
  }, [max])

  return ref
}
