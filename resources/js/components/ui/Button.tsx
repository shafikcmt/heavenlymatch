import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'
import React from 'react'

/**
 * Premium pill button. Colours use the `primary-*` tokens, which the Ethereal
 * design system maps to rose (primary-600 = #e11d48 = rose-600) so buttons stay
 * themeable. Existing variants/sizes are preserved for API stability; new ones
 * (`primary`, `danger`, size `md`) match the component-library spec.
 */
const buttonVariants = cva(
  'relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
  {
    variants: {
      variant: {
        // Spec variants
        primary:     'bg-primary-600 text-white hover:bg-primary-700 shadow-lg shadow-primary-600/20',
        secondary:   'bg-white border border-slate-200 text-slate-900 hover:bg-slate-50',
        ghost:       'text-slate-600 hover:text-slate-900 hover:bg-slate-100',
        danger:      'bg-primary-50 text-primary-600 hover:bg-primary-100',
        // Preserved for existing usages
        default:     'bg-primary-600 text-white hover:bg-primary-700 shadow-lg shadow-primary-600/20',
        islamic:     'bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700 shadow-sm',
        'islamic-night': 'bg-slate-900 text-amber-400 hover:bg-slate-800 border border-amber-400/30',
        outline:     'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
        destructive: 'bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-600/20',
        premium:     'bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:from-amber-600 hover:to-orange-600 shadow-lg shadow-amber-500/20',
        link:        'rounded-none overflow-visible text-primary-600 underline-offset-4 hover:underline p-0 h-auto shadow-none',
      },
      size: {
        sm:      'h-9 px-4 text-sm',
        md:      'h-11 px-6 text-sm',
        default: 'h-11 px-6 text-sm',
        lg:      'h-[3.25rem] px-8 text-base',
        xl:      'h-14 px-10 text-lg',
        icon:    'h-11 w-11 p-3',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  /** Disable the CSS ripple on press. */
  disableRipple?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, isLoading, leftIcon, rightIcon, disableRipple, children, disabled, onClick, ...props },
    ref,
  ) => {
    const spawnRipple = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (disableRipple || variant === 'link') return
      const btn = e.currentTarget
      const rect = btn.getBoundingClientRect()
      const diameter = Math.max(rect.width, rect.height)
      const span = document.createElement('span')
      span.className = 'btn-ripple'
      span.style.width = span.style.height = `${diameter}px`
      span.style.left = `${e.clientX - rect.left - diameter / 2}px`
      span.style.top = `${e.clientY - rect.top - diameter / 2}px`
      span.addEventListener('animationend', () => span.remove())
      btn.appendChild(span)
    }

    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || isLoading}
        onClick={(e) => {
          spawnRipple(e)
          onClick?.(e)
        }}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        {children}
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    )
  },
)
Button.displayName = 'Button'

export { buttonVariants }
