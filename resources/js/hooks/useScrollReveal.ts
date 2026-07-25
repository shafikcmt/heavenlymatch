import { useEffect, useRef, useState } from 'react'

export type RevealVariant = 'fade-up' | 'fade-in' | 'scale-in' | 'slide-left' | 'slide-right'

export interface ScrollRevealOptions {
  /** Reveal only the first time it enters (default true). */
  once?: boolean
  /** IntersectionObserver visibility threshold (default 0.1). */
  threshold?: number
  /** Root margin, e.g. to trigger slightly before the element is fully in view. */
  rootMargin?: string
}

/**
 * IntersectionObserver-based scroll reveal. Returns a ref + `isVisible`; pair
 * with the `.reveal` / `.reveal-<variant>` CSS classes (or use <Reveal>).
 * Degrades to visible where IntersectionObserver is unavailable, and the
 * reduced-motion rule in app.css forces the resting state.
 */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(
  { once = true, threshold = 0.1, rootMargin }: ScrollRevealOptions = {},
) {
  const ref = useRef<T>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true)
      return
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setIsVisible(true)
          if (once) obs.disconnect()
        } else if (!once) {
          setIsVisible(false)
        }
      },
      { threshold, rootMargin },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [once, threshold, rootMargin])

  return { ref, isVisible }
}
