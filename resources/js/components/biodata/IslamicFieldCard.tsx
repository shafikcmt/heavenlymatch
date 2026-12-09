import { cn } from '@/lib/utils'

interface Option {
  value: string
  label: string
}

/** Field label + required marker, shared by the selectors below. */
function FieldLabel({ label, required }: { label?: string; required?: boolean }) {
  if (!label) return null
  return (
    <label className="mb-2 block text-sm font-medium text-slate-700">
      {label}
      {required && <span className="ml-0.5 text-rose-500">*</span>}
    </label>
  )
}

interface ChoiceProps {
  label?: string
  value: string
  onChange: (value: string) => void
  options: Option[]
  required?: boolean
  error?: string
}

/**
 * Chip selector — for short enumerations like prayer frequency
 * (5 times / 4 times / Sometimes / Rarely / Never). Tapping the active chip
 * clears it.
 */
export function ChoiceChips({ label, value, onChange, options, required, error }: ChoiceProps) {
  return (
    <div>
      <FieldLabel label={label} required={required} />
      <div className="flex flex-wrap gap-2">
        {options.map(o => {
          const active = value === o.value
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active ? '' : o.value)}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
                active
                  ? 'border-primary-600 bg-primary-600 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-primary-300 hover:bg-primary-50',
              )}
            >
              {o.label}
            </button>
          )
        })}
      </div>
      {error && <p data-field-error="1" className="mt-1.5 text-sm text-rose-600">{error}</p>}
    </div>
  )
}

/**
 * Card selector — larger tappable cards with a radio indicator, for choices
 * that benefit from more room (hijab/niqab style, beard style).
 */
export function ChoiceCards({
  label,
  value,
  onChange,
  options,
  required,
  error,
  columns = 2,
}: ChoiceProps & { columns?: 2 | 3 }) {
  return (
    <div>
      <FieldLabel label={label} required={required} />
      <div className={cn('grid gap-2', columns === 3 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2')}>
        {options.map(o => {
          const active = value === o.value
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(o.value)}
              className={cn(
                'rounded-xl border-2 px-3 py-2.5 text-left text-sm font-medium transition-all',
                active
                  ? 'border-primary-600 bg-primary-50 text-primary-800 shadow-sm'
                  : 'border-slate-200 text-slate-600 hover:border-primary-300',
              )}
            >
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    'flex h-3.5 w-3.5 items-center justify-center rounded-full border-2',
                    active ? 'border-primary-600 bg-primary-600' : 'border-slate-300',
                  )}
                >
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                </span>
                {o.label}
              </span>
            </button>
          )
        })}
      </div>
      {error && <p data-field-error="1" className="mt-1.5 text-sm text-rose-600">{error}</p>}
    </div>
  )
}

/** Highlighted Islamic-context card (e.g. Wali / guardian) — amber accent. */
export function IslamicHighlightCard({
  icon: Icon,
  title,
  children,
}: {
  icon?: any
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-3 rounded-2xl border border-amber-400 bg-amber-50 p-4">
      <div className="flex items-center gap-2 text-amber-800">
        {Icon && <Icon size={16} />}
        <span className="text-sm font-semibold">{title}</span>
      </div>
      {children}
    </div>
  )
}
