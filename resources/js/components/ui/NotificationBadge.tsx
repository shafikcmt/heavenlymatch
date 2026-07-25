import { cn } from '@/lib/utils'
import React from 'react'

export interface NotificationBadgeProps {
  count: number
  /** Cap the displayed number, e.g. 9 → "9+". Default 99. */
  max?: number
  /** Hide entirely when count is 0 (default true). */
  hideOnZero?: boolean
  className?: string
}

/**
 * Count badge that pops (spring scale-in) whenever the count increases — e.g. a
 * new notification/message arrives. Renders nothing at zero by default.
 */
export function NotificationBadge({ count, max = 99, hideOnZero = true, className }: NotificationBadgeProps) {
  const prev = React.useRef(count)
  const [popKey, setPopKey] = React.useState(0)

  React.useEffect(() => {
    if (count > prev.current) setPopKey((k) => k + 1)
    prev.current = count
  }, [count])

  if (count <= 0 && hideOnZero) return null

  return (
    <span
      key={popKey}
      className={cn(
        'inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-primary-600 px-1.5 text-xs font-bold leading-5 text-white',
        'animate-pop',
        className,
      )}
    >
      {count > max ? `${max}+` : count}
    </span>
  )
}
