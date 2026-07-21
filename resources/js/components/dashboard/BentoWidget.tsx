import { cn } from '@/lib/utils'
import { useInView } from '@/hooks/useInView'

interface Props {
  title?: string
  icon?: any
  /** Accent classes for the icon tile, e.g. "bg-rose-50 text-rose-600". */
  iconClass?: string
  action?: React.ReactNode
  /** Grid span classes, e.g. "lg:col-span-2". */
  span?: string
  /** Stagger index for the entrance animation. */
  index?: number
  className?: string
  bodyClassName?: string
  children: React.ReactNode
}

/**
 * Bento grid cell — rounded card with a soft shadow, an optional titled header,
 * and a staggered fade/slide-in entrance driven by IntersectionObserver.
 */
export function BentoWidget({
  title,
  icon: Icon,
  iconClass,
  action,
  span,
  index = 0,
  className,
  bodyClassName,
  children,
}: Props) {
  const { ref, inView } = useInView<HTMLDivElement>()

  return (
    <section
      ref={ref}
      style={{ transitionDelay: `${Math.min(index, 8) * 60}ms` }}
      className={cn(
        'flex flex-col rounded-3xl bg-white p-6 shadow-card transition-all duration-500 hover:shadow-card-hover',
        inView ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        span,
        className,
      )}
    >
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            {Icon && (
              <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', iconClass ?? 'bg-primary-50 text-primary-600')}>
                <Icon size={16} />
              </span>
            )}
            {title && <h3 className="truncate font-semibold text-slate-800">{title}</h3>}
          </div>
          {action}
        </div>
      )}
      <div className={cn('min-h-0 flex-1', bodyClassName)}>{children}</div>
    </section>
  )
}
