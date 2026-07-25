import { cn } from '@/lib/utils'

interface Props {
  label: string
  active: boolean
  onToggle: () => void
}

/** Rounded toggle chip — active state uses the rose brand colour. */
export function FilterChip({ label, active, onToggle }: Props) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onToggle}
      className={cn(
        'rounded-full px-3 py-1 text-xs font-medium transition-colors duration-fast',
        active
          ? 'bg-primary-600 text-white shadow-sm'
          : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
      )}
    >
      {label}
    </button>
  )
}
