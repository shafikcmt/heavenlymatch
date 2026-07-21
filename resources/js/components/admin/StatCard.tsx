import { cn } from '@/lib/utils'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { Sparkline } from './charts'

export type StatTone = 'rose' | 'blue' | 'emerald' | 'amber' | 'violet'

const toneMap: Record<StatTone, { chip: string; spark: string }> = {
  rose:    { chip: 'bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400', spark: 'text-primary-500' },
  blue:    { chip: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400',              spark: 'text-blue-500' },
  emerald: { chip: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',  spark: 'text-emerald-500' },
  amber:   { chip: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',          spark: 'text-amber-500' },
  violet:  { chip: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400',       spark: 'text-violet-500' },
}

export interface StatCardProps {
  icon: React.ReactNode
  label: string
  value: string | number
  /** Period-over-period change, as a percentage. */
  change?: number
  /** Small caption under the change chip, e.g. "vs yesterday". */
  changeLabel?: string
  spark?: number[]
  tone?: StatTone
  onClick?: () => void
}

export function StatCard({
  icon, label, value, change, changeLabel, spark, tone = 'rose', onClick,
}: StatCardProps) {
  const t = toneMap[tone]
  const up = (change ?? 0) >= 0
  const Comp = onClick ? 'button' : 'div'

  return (
    <Comp
      onClick={onClick}
      className={cn(
        'group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 text-left transition-all',
        'dark:border-slate-800 dark:bg-slate-900',
        onClick && 'hover:border-slate-300 hover:shadow-md dark:hover:border-slate-700',
      )}
    >
      <div className="flex items-start justify-between">
        <span className={cn('flex h-9 w-9 items-center justify-center rounded-xl', t.chip)}>{icon}</span>
        {change !== undefined && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-semibold',
              up ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
                 : 'bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400',
            )}
          >
            {up ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {Math.abs(change)}%
          </span>
        )}
      </div>

      <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>

      {spark && spark.length > 1 && (
        <div className={cn('mt-3', t.spark)}>
          <Sparkline data={spark} />
        </div>
      )}
      {changeLabel && <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500">{changeLabel}</p>}
    </Comp>
  )
}
