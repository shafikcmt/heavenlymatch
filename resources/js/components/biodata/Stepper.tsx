import { useEffect, useRef } from 'react'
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
  onJump: (step: number) => void
}

/**
 * Premium wizard stepper — horizontal labeled row on desktop, a compact
 * scrollable icon rail (+ current label) on mobile. Completed steps are
 * emerald with a solid connector; the active step is rose; upcoming steps are
 * slate with a dashed connector. Only completed steps are clickable.
 */
export function Stepper({ steps, icons, current, total, onJump }: Props) {
  const { t } = useTranslation()
  const nums = Array.from({ length: total }, (_, i) => i + 1)
  const pct = Math.round((current / total) * 100)
  const label = (n: number) => steps[n] ?? t('biodata', `step_labels.${n}`)

  const railRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    railRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [current])

  return (
    <div className="mb-6">
      {/* Progress bar + percentage */}
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-semibold uppercase tracking-wide text-primary-600">
          {t('biodata', 'wizard_subtitle', { step: String(current), total: String(total) })}
        </span>
        <span className="font-bold tabular-nums text-slate-700">{pct}%</span>
      </div>
      <div className="mb-5 h-2 overflow-hidden rounded-full bg-slate-200">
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
          const done = current > n
          const active = current === n
          const clickable = n < current
          return (
            <div key={n} className="relative flex flex-1 flex-col items-center">
              {i < nums.length - 1 && (
                <span
                  className={cn(
                    'absolute left-1/2 top-4 h-0.5 w-full',
                    done ? 'bg-emerald-400' : 'border-t-2 border-dashed border-slate-200',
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
                    ? 'bg-emerald-500 text-white hover:scale-105'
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

      {/* Mobile: scrollable icon rail + current label */}
      <div className="md:hidden">
        <div ref={railRef} className="scrollbar-none flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1">
          {nums.map(n => {
            const Icon = icons[n] ?? User
            const done = current > n
            const active = current === n
            const clickable = n < current
            return (
              <button
                key={n}
                type="button"
                data-active={active}
                disabled={!clickable}
                title={label(n)}
                onClick={() => clickable && onJump(n)}
                className={cn(
                  'flex h-8 w-8 shrink-0 snap-center items-center justify-center rounded-full transition-all',
                  done
                    ? 'bg-emerald-500 text-white'
                    : active
                      ? 'bg-primary-600 text-white ring-4 ring-primary-100'
                      : 'border-2 border-slate-200 bg-white text-slate-300',
                )}
              >
                {done ? <Check size={14} /> : <Icon size={14} />}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
