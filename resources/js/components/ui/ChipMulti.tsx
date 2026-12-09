import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Option { value: string; label: string }

/** Toggle-chip multi-select. Value is stored as a comma-separated string ("fair,wheatish"). */
export default function ChipMulti({
  label, value, onChange, options, error, hint, anyLabel, compact,
}: { label?: string; value: string; onChange: (v: string) => void; options: Option[]; error?: string; hint?: string
  /** "Any" box: shown beside the label; selected when nothing is ticked, tapping it clears the choice. */
  anyLabel?: string
  /** 4-per-row grid so a list of 8 fits in two lines. */
  compact?: boolean }) {
  const selected = value ? value.split(',').map(s => s.trim()).filter(Boolean) : []
  const toggle = (v: string) => {
    const next = selected.includes(v) ? selected.filter(x => x !== v) : [...selected, v]
    // keep option order so the stored string is stable
    onChange(options.map(o => o.value).filter(x => next.includes(x)).join(','))
  }
  return (
    <div>
      {(label || anyLabel) && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <p className="text-sm font-medium text-slate-700">{label}</p>
          {anyLabel && (
            <button type="button" onClick={() => onChange('')} aria-pressed={selected.length === 0}
              className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] font-semibold transition',
                selected.length === 0 ? 'border-primary-600 bg-primary-600 text-white' : 'border-slate-300 bg-white text-slate-600')}>
              <span className={cn('flex h-4 w-4 items-center justify-center rounded border', selected.length === 0 ? 'border-white/70' : 'border-slate-300')}>
                {selected.length === 0 && <Check size={12} strokeWidth={3} />}
              </span>
              {anyLabel}
            </button>
          )}
        </div>
      )}
      <div className={compact ? 'grid grid-cols-4 gap-1.5' : 'flex flex-wrap gap-2'}>
        {options.map(o => {
          const on = selected.includes(o.value)
          return (
            <button key={o.value} type="button" onClick={() => toggle(o.value)} aria-pressed={on}
              className={cn(compact
                ? 'inline-flex items-center justify-center rounded-full border px-1 py-2 text-[13px] font-medium transition'
                : 'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition',
                compact && on ? 'border-primary-600 bg-primary-600 text-white'
                  : on ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400')}>
              {on && !compact && <Check size={14} />}{o.label}
            </button>
          )
        })}
      </div>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      {error && <p data-field-error="1" className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}
