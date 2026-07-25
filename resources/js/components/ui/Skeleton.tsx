import { cn } from '@/lib/utils'

type SkeletonProps = React.HTMLAttributes<HTMLDivElement>

/**
 * Loading placeholder with a shimmer sweep. Use instead of blank space while
 * data loads. Animation degrades to a static surface under reduced-motion
 * (see the media query in resources/css/app.css).
 *
 * Example: <Skeleton className="h-4 w-32" />
 */
export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden
      className={cn('skeleton-shimmer animate-shimmer rounded-lg', className)}
      {...props}
    />
  )
}

/** A run of text lines; the last line is shortened for a natural look. */
export function SkeletonText({
  lines = 3,
  className,
  ...props
}: SkeletonProps & { lines?: number }) {
  return (
    <div className={cn('flex flex-col gap-2', className)} {...props}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn('h-3.5', i === lines - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  )
}

/** Circular avatar placeholder. `size` is a rem/px Tailwind size (default 12 = 3rem). */
export function SkeletonAvatar({
  size = 12,
  className,
  ...props
}: SkeletonProps & { size?: number }) {
  return (
    <Skeleton
      className={cn('rounded-full', className)}
      style={{ width: `${size * 0.25}rem`, height: `${size * 0.25}rem` }}
      {...props}
    />
  )
}

/** Generic card placeholder: media block + a couple of text lines. */
export function SkeletonCard({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn('rounded-3xl border border-slate-100 bg-white p-4 shadow-sm', className)}
      {...props}
    >
      <Skeleton className="mb-4 h-40 w-full rounded-2xl" />
      <SkeletonText lines={3} />
    </div>
  )
}

/** A vertical list of avatar + two-line rows (inbox/notification placeholders). */
export function SkeletonList({
  rows = 5,
  className,
  ...props
}: SkeletonProps & { rows?: number }) {
  return (
    <div className={cn('divide-y divide-slate-100', className)} {...props}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 py-3">
          <SkeletonAvatar size={11} />
          <div className="flex-1">
            <Skeleton className="mb-2 h-3.5 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Profile-card placeholder: avatar + name/meta lines + action row. */
export function SkeletonProfile({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn('rounded-3xl border border-slate-100 bg-white p-5 shadow-sm', className)}
      {...props}
    >
      <div className="flex items-center gap-4">
        <SkeletonAvatar size={16} />
        <div className="flex-1">
          <Skeleton className="mb-2 h-4 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
      </div>
      <div className="mt-5 flex gap-2">
        <Skeleton className="h-9 flex-1 rounded-full" />
        <Skeleton className="h-9 flex-1 rounded-full" />
      </div>
    </div>
  )
}
