import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

export interface LoadingSpinnerProps {
  size?: number
  className?: string
  /** Center in a padded block (e.g. a section placeholder). */
  center?: boolean
  label?: string
}

/**
 * Spinner for indeterminate waits. For content placeholders prefer a Skeleton;
 * use this for actions/overlays where a skeleton doesn't fit. Honours
 * reduced-motion via the shared rule in app.css (animate-spin neutralised).
 */
export function LoadingSpinner({ size = 20, className, center, label }: LoadingSpinnerProps) {
  const spinner = (
    <span role="status" aria-label={label ?? 'Loading'} className="inline-flex items-center gap-2 text-slate-400">
      <Loader2 size={size} className={cn('animate-spin', className)} />
      {label && <span className="text-sm">{label}</span>}
    </span>
  )
  if (!center) return spinner
  return <div className="flex items-center justify-center py-10">{spinner}</div>
}
