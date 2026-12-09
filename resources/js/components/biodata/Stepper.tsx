import { motion } from 'framer-motion'
import { Check, User } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'

interface Props {
  /** Step number → label (server-provided; falls back to the biodata lang keys). */
  steps: Record<number, string>
  icons: Record<number, any>
  current: number
  total: number
  /** Visible step numbers in order (merged steps are hidden). */
  order?: number[]
  onJump: (step: number) => void
}

/**
 * Premium wizard stepper — horizontal labeled row on desktop, a compact
 * scrollable icon rail (+ current label) on mobile. Completed steps are
 * emerald with a solid connector; the active step is rose; upcoming steps are
 * slate with a dashed connector. Only completed steps are clickable.
 */
export function Stepper({ steps, icons, current, total, order, onJump }: Props) {
  const { t } = useTranslation()
  const nums = order && order.length ? order : Array.from({ length: total }, (_, i) => i + 1)
  // A hidden (merged) step counts as its parent page.
  const cur = nums.includes(current) ? current : [...nums].reverse().find(n => n < current) ?? 1
  const pos = nums.indexOf(cur) + 1
  // Compare by display POSITION, not step number: the order is not numeric (e.g. 1,2,4,6,3,7,9,10).
  const idxOf = (n: number) => nums.indexOf(n)
  const pct = Math.round((pos / nums.length) * 100)
  const label = (n: number) => steps[n] ?? t('biodata', `step_labels.${n}`)

  return (
    <div className="mb-6">
      {/* Progress bar + percentage */}
      <div className="mb-2 flex items-center justify-between text-xs md:mb-2">
        <span className="font-semibold text-primary-700">
          {t('biodata', 'wizard_subtitle', { step: String(pos), total: String(nums.length) })}
        </span>
        <span className="font-bold tabular-nums text-slate-700">{pct}%</span>
      </div>
      <div className="mb-5 hidden h-2 overflow-hidden rounded-full bg-slate-200 md:block">
        <motion.div
          className="h-full rounded-full bg-primary-600"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>

      {/* Desktop: horizontal labeled stepper */}
      <div className="hidden items-start md:flex">
        {nums.map((n, i) => {
          const Icon = icons[n] ?? User
          const done = idxOf(n) < pos - 1
          const active = cur === n
          const clickable = done
          return (
            <div key={n} className="relative flex flex-1 flex-col items-center">
              {i < nums.length - 1 && (
                <span
                  className={cn(
                    'absolute left-1/2 top-4 h-0.5 w-full',
                    done ? 'bg-primary-400' : 'border-t-2 border-dashed border-slate-200',
                  )}
                />
              )}
              <button
                type="button"
                disabled={!clickable}
                title={label(n)}
                onClick={() => clickable && onJump(n)}
                className={cn(
                  'relative z-10 flex h-8 w-8 items-center justify-center rounded-full transition-all duration-200',
                  done
                    ? 'bg-primary-500 text-white hover:scale-105'
                    : active
                      ? 'scale-110 bg-primary-600 text-white shadow-sm ring-4 ring-primary-100'
                      : 'border-2 border-slate-200 bg-white text-slate-300',
                  clickable ? 'cursor-pointer' : 'cursor-default',
                )}
              >
                {done ? <Check size={15} /> : <Icon size={15} />}
              </button>
              <span
                className={cn(
                  'mt-2 max-w-[76px] text-center text-[11px] leading-tight',
                  active ? 'font-semibold text-primary-700' : done ? 'text-slate-600' : 'text-slate-400',
                )}
              >
                {label(n)}
              </span>
            </div>
          )
        })}
      </div>

      {/* Mobile: one segment per step (no horizontal scrolling). Done = green,
          current = brand, upcoming = grey. Finished steps are tappable. */}
      <div className="md:hidden">
        <div className="flex gap-1.5">
          {nums.map(n => {
            const done = idxOf(n) < pos - 1
            const active = cur === n
            return (
              <button
                key={n}
                type="button"
                disabled={!done}
                aria-label={label(n)}
                aria-current={active ? 'step' : undefined}
                onClick={() => done && onJump(n)}
                className={cn(
                  'h-1.5 flex-1 rounded-full transition-colors',
                  done ? 'bg-primary-500' : active ? 'bg-primary-600' : 'bg-slate-200',
                )}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}
