import { cn } from '@/lib/utils'
import React from 'react'

export interface TabItem {
  value: string
  label: React.ReactNode
}

export interface TabsProps {
  items: TabItem[]
  value: string
  onChange: (value: string) => void
  className?: string
  /** Visual style: pill (filled indicator) or line (underline indicator). */
  variant?: 'pill' | 'line'
}

/**
 * Segmented tabs with a single indicator that slides between items (CSS
 * transform — cheap, GPU-friendly). Keyboard: arrow keys move focus/selection.
 */
export function Tabs({ items, value, onChange, className, variant = 'pill' }: TabsProps) {
  const index = Math.max(0, items.findIndex((i) => i.value === value))
  const pct = 100 / items.length

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const dir = e.key === 'ArrowRight' ? 1 : -1
    const next = (index + dir + items.length) % items.length
    const nextItem = items[next]
    if (nextItem) onChange(nextItem.value)
  }

  return (
    <div
      role="tablist"
      onKeyDown={onKeyDown}
      className={cn(
        'relative flex',
        variant === 'pill' ? 'rounded-full bg-slate-100 p-1' : 'border-b border-slate-200',
        className,
      )}
    >
      {/* Sliding indicator */}
      <span
        aria-hidden
        className={cn(
          'absolute transition-transform duration-300 ease-spring',
          variant === 'pill'
            ? 'inset-y-1 rounded-full bg-white shadow-sm'
            : 'bottom-0 h-0.5 rounded-full bg-primary-600',
        )}
        style={{
          width: `calc(${pct}% ${variant === 'pill' ? '- 0.5rem' : ''})`,
          transform: `translateX(calc(${index * 100}% ${variant === 'pill' ? '+ ' + index * 0.5 + 'rem' : ''}))`,
          left: variant === 'pill' ? '0.25rem' : '0',
        }}
      />
      {items.map((item) => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.value)}
            className={cn(
              'relative z-10 flex-1 whitespace-nowrap px-4 py-2 text-sm font-semibold transition-colors',
              active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700',
            )}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
