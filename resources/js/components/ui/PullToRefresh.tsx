import { cn } from '@/lib/utils'
import React from 'react'

export interface PullToRefreshProps {
  onRefresh: () => void | Promise<void>
  /** Pull distance (px) required to trigger. Default 70. */
  threshold?: number
  disabled?: boolean
  className?: string
  children: React.ReactNode
}

/**
 * Mobile pull-to-refresh. Wrap a scrollable region; when the user drags down
 * from the top past `threshold`, `onRefresh` runs and a custom spinner shows
 * until it resolves. Pointer-based, so it works for touch without extra libs;
 * no-ops on fine pointers (desktop) via the pull only starting at scrollTop 0.
 */
export function PullToRefresh({
  onRefresh,
  threshold = 70,
  disabled,
  className,
  children,
}: PullToRefreshProps) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const startY = React.useRef<number | null>(null)
  const [pull, setPull] = React.useState(0)
  const [refreshing, setRefreshing] = React.useState(false)

  const onTouchStart = (e: React.TouchEvent) => {
    if (disabled || refreshing) return
    const el = containerRef.current
    const touch = e.touches[0]
    if (el && touch && el.scrollTop <= 0) startY.current = touch.clientY
  }

  const onTouchMove = (e: React.TouchEvent) => {
    const touch = e.touches[0]
    if (startY.current === null || !touch) return
    const delta = touch.clientY - startY.current
    if (delta <= 0) {
      setPull(0)
      return
    }
    // Rubber-band damping so the pull feels resistant.
    setPull(Math.min(delta * 0.5, threshold * 1.5))
  }

  const onTouchEnd = async () => {
    if (startY.current === null) return
    startY.current = null
    if (pull >= threshold && !refreshing) {
      setRefreshing(true)
      setPull(threshold)
      try {
        await onRefresh()
      } finally {
        setRefreshing(false)
        setPull(0)
      }
    } else {
      setPull(0)
    }
  }

  const active = pull > 0 || refreshing
  const progress = Math.min(pull / threshold, 1)

  return (
    <div
      ref={containerRef}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      className={cn('relative overflow-y-auto', className)}
    >
      {/* Spinner sits above the content and is revealed by the pull. */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center"
        style={{
          height: active ? `${refreshing ? threshold : pull}px` : 0,
          opacity: active ? 1 : 0,
          transition: startY.current === null ? 'height 0.2s ease, opacity 0.2s ease' : undefined,
        }}
      >
        <span
          className={cn('ptr-spinner', refreshing && 'is-spinning')}
          style={refreshing ? undefined : { transform: `rotate(${progress * 270}deg)` }}
        />
      </div>
      <div
        style={{
          transform: active ? `translateY(${refreshing ? threshold : pull}px)` : undefined,
          transition: startY.current === null ? 'transform 0.2s ease' : undefined,
        }}
      >
        {children}
      </div>
    </div>
  )
}
