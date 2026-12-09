import { cn } from '@/lib/utils'
import { ChevronDown } from 'lucide-react'
import React from 'react'

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: string
  label?: string
  helperText?: string
  /** Icon rendered inside the field, on the left. */
  icon?: React.ReactNode
}

/**
 * Styled native <select> — keeps the standard value/onChange form API (so it
 * drops into useForm/react-hook-form) while matching the Input look.
 */
export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, error, label, helperText, icon, id, children, ...props }, ref) => {
    const selectId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={selectId} className="text-sm font-medium text-slate-700">
            {label}
            {props.required && <span className="ml-0.5 text-primary-500">*</span>}
          </label>
        )}
        <div className="relative">
          {icon && (
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              {icon}
            </span>
          )}
          <select
            id={selectId}
            ref={ref}
            className={cn(
              'block w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pr-10 text-sm text-slate-900 shadow-sm transition-all',
              'focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20',
              icon ? 'pl-11' : 'pl-4',
              error && 'border-primary-500 bg-primary-50/30',
              className,
            )}
            {...props}
          >
            {children}
          </select>
          <ChevronDown
            size={18}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
        </div>
        {error && <p data-field-error="1" className="text-xs text-primary-600">{error}</p>}
        {!error && helperText && <p className="text-xs text-slate-500">{helperText}</p>}
      </div>
    )
  },
)
Select.displayName = 'Select'
