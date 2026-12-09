import { cn } from '@/lib/utils'
import { Eye, EyeOff } from 'lucide-react'
import React from 'react'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string
  label?: string
  helperText?: string
  /** Icon rendered inside the field, on the left. */
  icon?: React.ReactNode
  /** Render the label as a static field label instead of the animated floating one. */
  staticLabel?: boolean
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, label, helperText, icon, staticLabel, id, type, placeholder, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

    const isPassword = type === 'password'
    const [showPassword, setShowPassword] = React.useState(false)
    const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type

    const hasFloating = label && !staticLabel
    const paddingLeft = icon ? 'pl-11' : 'px-4'
    const paddingRight = isPassword ? 'pr-11' : ''

    const field = (
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
            {icon}
          </span>
        )}
        <input
          id={inputId}
          ref={ref}
          type={resolvedType}
          // A space placeholder keeps :placeholder-shown working for the float animation.
          placeholder={hasFloating ? (placeholder ?? ' ') : placeholder}
          className={cn(
            'peer block w-full rounded-xl border border-slate-200 bg-white py-2.5 text-sm text-slate-900 shadow-sm transition-all',
            'placeholder:text-slate-400',
            'focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20',
            hasFloating && 'pt-5 pb-1.5 placeholder:text-transparent',
            paddingLeft,
            paddingRight,
            error && 'border-primary-500 bg-primary-50/30 focus:border-primary-500 focus:ring-primary-500/20',
            className,
          )}
          {...props}
        />
        {hasFloating && (
          <label
            htmlFor={inputId}
            className={cn(
              'pointer-events-none absolute top-1/2 -translate-y-1/2 text-sm text-slate-400 transition-all duration-150',
              icon ? 'left-11' : 'left-4',
              // Floated position: top of the field, small + tinted.
              'peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-xs peer-focus:text-primary-600',
              'peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-xs',
              error && 'peer-focus:text-primary-600',
            )}
          >
            {label}
            {props.required && <span className="ml-0.5 text-primary-500">*</span>}
          </label>
        )}
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            tabIndex={0}
            className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 transition-colors hover:text-primary-600 focus:text-primary-600 focus:outline-none"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
    )

    return (
      <div className="flex flex-col gap-1.5">
        {label && staticLabel && (
          <label htmlFor={inputId} className="text-sm font-medium text-slate-700">
            {label}
            {props.required && <span className="ml-0.5 text-primary-500">*</span>}
          </label>
        )}
        {field}
        {error && <p data-field-error="1" className="text-xs text-primary-600">{error}</p>}
        {!error && helperText && <p className="text-xs text-slate-500">{helperText}</p>}
      </div>
    )
  },
)
Input.displayName = 'Input'
