import { cn } from '@/lib/utils'

/**
 * Placeholder avatar shown when a profile has no (or a broken) photo. Renders the
 * member's first initial on a soft pastel gradient. The gradient is chosen from a
 * fixed palette using a stable hash of `seed` (the registration id), so the same
 * member always gets the same colour across the app.
 */
const GRADIENTS = [
  'from-rose-100 to-pink-200 text-rose-500',
  'from-violet-100 to-purple-200 text-violet-500',
  'from-sky-100 to-blue-200 text-sky-500',
  'from-emerald-100 to-teal-200 text-emerald-500',
  'from-amber-100 to-orange-200 text-amber-500',
  'from-fuchsia-100 to-pink-200 text-fuchsia-500',
  'from-indigo-100 to-blue-200 text-indigo-500',
  'from-cyan-100 to-sky-200 text-cyan-500',
]

function hashSeed(seed: string): number {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0
  return Math.abs(h)
}

interface Props {
  /** Member name — first letter is used as the initial. */
  name?: string | null
  /** Stable identifier (registration id) that picks a consistent colour. */
  seed: string
  /** Extra classes for the wrapper (e.g. `absolute inset-0`, `rounded-full`). */
  className?: string
  /** Tailwind text-size class for the initial. */
  letterClassName?: string
}

export function AvatarFallback({ name, seed, className, letterClassName = 'text-3xl' }: Props) {
  const grad = GRADIENTS[hashSeed(seed) % GRADIENTS.length]
  const initial = (name?.trim().charAt(0) || '?').toUpperCase()

  return (
    <div
      className={cn('flex items-center justify-center bg-gradient-to-br', grad, className)}
      aria-hidden="true"
    >
      <span className={cn('font-display font-bold leading-none opacity-90', letterClassName)}>
        {initial}
      </span>
    </div>
  )
}
