import { useEffect } from 'react'
import { router } from '@inertiajs/react'

/** Swipe left/right on touch screens to move between tab hrefs. */
export function useSwipeTabs(hrefs: string[], activeIndex: number, enabled: boolean) {
  useEffect(() => {
    if (!enabled || activeIndex < 0) return
    let sx = 0, sy = 0, ok = false
    const blocked = (el: HTMLElement | null) => {
      while (el && el !== document.body) {
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.dataset.noSwipe !== undefined) return true
        const s = getComputedStyle(el)
        if ((s.overflowX === 'auto' || s.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 4) return true
        el = el.parentElement
      }
      return false
    }
    const start = (e: TouchEvent) => { sx = e.touches[0]!.clientX; sy = e.touches[0]!.clientY; ok = !blocked(e.target as HTMLElement) && sx > 24 && sx < window.innerWidth - 24 }
    const end = (e: TouchEvent) => {
      if (!ok) return
      const dx = e.changedTouches[0]!.clientX - sx, dy = e.changedTouches[0]!.clientY - sy
      if (Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 1.8) return
      const next = activeIndex + (dx < 0 ? 1 : -1)
      if (next >= 0 && next < hrefs.length) router.get(hrefs[next]!)
    }
    document.addEventListener('touchstart', start, { passive: true })
    document.addEventListener('touchend', end, { passive: true })
    return () => { document.removeEventListener('touchstart', start); document.removeEventListener('touchend', end) }
  }, [hrefs.join('|'), activeIndex, enabled])
}
