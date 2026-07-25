import { cn } from '@/lib/utils'
import { Heart } from 'lucide-react'
import React from 'react'

export interface FavoriteHeartProps {
  active: boolean
  onChange: (active: boolean) => void
  disabled?: boolean
  size?: number
  className?: string
  'aria-label'?: string
}

/**
 * Favorite/like toggle. Toggling on bounces the heart (scale-pulse) and fires a
 * one-shot CSS particle burst (see `.heart-burst` in app.css). Reduced-motion
 * users get an instant fill.
 */
export function FavoriteHeart({
  active,
  onChange,
  disabled,
  size = 22,
  className,
  'aria-label': ariaLabel = 'Favorite',
}: FavoriteHeartProps) {
  const [bursting, setBursting] = React.useState(false)

  const toggle = () => {
    const next = !active
    if (next) {
      setBursting(false)
      // Re-arm on the next frame so the animation replays on repeat likes.
      requestAnimationFrame(() => setBursting(true))
    }
    onChange(next)
  }

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={toggle}
      className={cn(
        'heart-burst inline-flex items-center justify-center rounded-full p-2 transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
        'disabled:cursor-not-allowed disabled:opacity-50',
        active ? 'text-primary-600' : 'text-slate-400 hover:text-primary-500',
        bursting && 'is-bursting',
        className,
      )}
      onAnimationEnd={() => setBursting(false)}
    >
      <Heart
        size={size}
        fill={active ? 'currentColor' : 'none'}
        className={cn('transition-transform', active && 'animate-heart-pulse')}
      />
    </button>
  )
}
