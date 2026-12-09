import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Option { value: string; label: string }

/** Toggle-chip multi-select. Value is stored as a comma-separated string ("fair,wheatish"). */
export default function ChipMulti({
  label, value, onChange, options, error, hint,
}: { label?: string; value: string; onChange: (v: string) => void; options: Option[]; error?: string; hint?: string }) {
  const selected = value ? value.split(',').map(s => s.trim()).filter(Boolean) : []
  const toggle = (v: string) => {
    const next = selected.includes(v) ? selected.filter(x => x !== v) : [...selected, v]
    // keep option order so the stored string is stable
    onChange(options.map(o => o.value).filter(x => next.includes(x)).join(','))
  }
  return (
    <div>
      {label && <p className="mb-1.5 text-sm font-medium text-slate-700">{label}</p>}
      <div className="flex flex-wrap gap-2">
        {options.map(o => {
          const on = selected.includes(o.value)
          return (
            <button key={o.value} type="button" onClick={() => toggle(o.value)} aria-pressed={on}
              className={cn('inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition',
                on ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400')}>
              {on && <Check size={14} />}{o.label}
            </button>
          )
        })}
      </div>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      {error && <p data-field-error="1" className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}
