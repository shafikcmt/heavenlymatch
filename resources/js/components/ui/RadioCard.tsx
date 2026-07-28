import { cn } from '@/lib/utils'
import React from 'react'

export interface RadioCardProps {
  /** Radio group name — shared across the sibling cards. */
  name: string
  /** This card's value. */
  value: string
  /** Whether this card is the selected one. */
  checked: boolean
  /** Fires with this card's value when it becomes selected. */
  onChange: (value: string) => void
  label: React.ReactNode
  description?: React.ReactNode
  /** Optional leading icon (e.g. a Lucide glyph). */
  icon?: React.ReactNode
  disabled?: boolean
  className?: string
}

/**
 * RadioCard — a selectable card wrapping a native radio input. Single canonical
 * choice card used for settings (language, platform mode, photo privacy) and
 * biodata wizard options. Selected state = rose `primary-500` border + soft
 * `primary-50` fill (the "Ethereal Modern" tokens).
 *
 * The native radio is kept for keyboard + screen-reader semantics; the whole
 * `<label>` is the tap target and shows a focus ring via `focus-within`.
 */
export function RadioCard({
  name,
  value,
  checked,
  onChange,
  label,
  description,
  icon,
  disabled,
  className,
}: RadioCardProps) {
  return (
    <label
      className={cn(
        'flex gap-3 rounded-xl border-2 px-4 py-3 transition-all',
        // Single-line cards read better centred; cards with a description top-align.
        description ? 'items-start' : 'items-center',
        disabled
          ? 'cursor-not-allowed opacity-60'
          : 'cursor-pointer focus-within:ring-2 focus-within:ring-primary-500/50',
        checked ? 'border-primary-500 bg-primary-50' : 'border-slate-200 hover:border-slate-300',
        className,
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={() => onChange(value)}
        className={cn('accent-primary-600 shrink-0', description && 'mt-0.5')}
      />
      {icon && (
        <span className={cn('shrink-0', checked ? 'text-primary-600' : 'text-slate-500')}>{icon}</span>
      )}
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-800">{label}</p>
        {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
      </div>
    </label>
  )
}
