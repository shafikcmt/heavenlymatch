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
