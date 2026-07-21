import { Link } from '@inertiajs/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

export interface SlidingNavItem {
  label: string
  href: string
  active: boolean
  /** Optional badge count (e.g. unread notifications). */
  badge?: number
}

interface Indicator {
  left: number
  width: number
  opacity: number
}

/**
 * Horizontal nav with a pill indicator that slides between items. The pill
 * rests on the active route and follows the pointer on hover, returning to the
 * active item on mouse leave. Positions are measured from the DOM so items can
 * be any width.
 */
export function SlidingNav({ items, className }: { items: SlidingNavItem[]; className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([])
  const activeIndex = Math.max(0, items.findIndex((i) => i.active))
  const [indicator, setIndicator] = useState<Indicator>({ left: 0, width: 0, opacity: 0 })

  const moveTo = (index: number) => {
    const el = itemRefs.current[index]
    const container = containerRef.current
    if (!el || !container) return
    setIndicator({ left: el.offsetLeft, width: el.offsetWidth, opacity: 1 })
  }

  // Settle on the active item on mount / when the route or items change.
  useLayoutEffect(() => {
    moveTo(activeIndex)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, items.length])

  useEffect(() => {
    const onResize = () => moveTo(activeIndex)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex])

  return (
    <div
      ref={containerRef}
      onMouseLeave={() => moveTo(activeIndex)}
      className={cn('relative flex items-center gap-1', className)}
    >
      {/* Sliding pill */}
      <span
        aria-hidden
        className="absolute inset-y-0 -z-0 rounded-full bg-primary-50 transition-all duration-300 ease-spring"
        style={{ left: indicator.left, width: indicator.width, opacity: indicator.opacity }}
      />
      {items.map((item, i) => (
        <Link
          key={item.href}
          href={item.href}
          ref={(el) => { itemRefs.current[i] = el as HTMLAnchorElement | null }}
          onMouseEnter={() => moveTo(i)}
          className={cn(
            'relative z-10 flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors',
            item.active ? 'text-primary-700' : 'text-slate-600 hover:text-slate-900',
          )}
        >
          {item.label}
          {item.badge !== undefined && item.badge > 0 && (
            <span className="flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {item.badge > 9 ? '9+' : item.badge}
            </span>
          )}
        </Link>
      ))}
    </div>
  )
}
