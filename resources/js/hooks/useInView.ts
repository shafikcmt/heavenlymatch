import { useEffect, useRef, useState } from 'react'

/**
 * IntersectionObserver-based reveal. Returns a ref + `inView` that flips true
 * when the element scrolls into view (once by default). Degrades to always-in
 * where IntersectionObserver is unavailable.
 */
export function useInView<T extends HTMLElement>(once = true) {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true)
          if (once) obs.disconnect()
        } else if (!once) {
          setInView(false)
        }
      },
      { threshold: 0.1 },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [once])

  return { ref, inView }
}
