import { cn } from '@/lib/utils'

/**
 * Lightweight, on-brand line illustrations for empty/error states. All are
 * decorative (aria-hidden) and inherit sizing from `className` (default h-28).
 * Stroke uses the muted slate palette; a single primary accent per scene keeps
 * them consistent with the Ethereal design system.
 */
type IllProps = { className?: string }

const base = 'h-28 w-28 text-slate-300'

function Frame({ className, children }: IllProps & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 120 120" fill="none" aria-hidden className={cn(base, className)}>
      {children}
    </svg>
  )
}

export function EmptySearchArt({ className }: IllProps) {
  return (
    <Frame className={className}>
      <circle cx="52" cy="52" r="30" stroke="currentColor" strokeWidth="4" />
      <line x1="74" y1="74" x2="96" y2="96" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
      <path d="M40 52h24M52 40v24" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="text-slate-200" />
      <circle cx="52" cy="52" r="30" stroke="currentColor" strokeWidth="4" strokeDasharray="4 8" className="text-primary-300" />
    </Frame>
  )
}

export function EmptyInboxArt({ className }: IllProps) {
  return (
    <Frame className={className}>
      <path d="M24 44l36-20 36 20v40a6 6 0 0 1-6 6H30a6 6 0 0 1-6-6V44Z" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <path d="M24 44l36 22 36-22" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" className="text-primary-300" />
    </Frame>
  )
}

export function EmptyHeartArt({ className }: IllProps) {
  return (
    <Frame className={className}>
      <path
        d="M60 90S26 70 26 46a18 18 0 0 1 34-8 18 18 0 0 1 34 8c0 24-34 44-34 44Z"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M60 38a18 18 0 0 0-34 8" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-primary-300" />
    </Frame>
  )
}

export function EmptyBellArt({ className }: IllProps) {
  return (
    <Frame className={className}>
      <path d="M42 50a18 18 0 0 1 36 0c0 18 6 24 6 24H36s6-6 6-24Z" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <path d="M52 84a8 8 0 0 0 16 0" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="30" r="4" stroke="currentColor" strokeWidth="3" />
      <path d="M80 30l6-4M40 30l-6-4" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="text-primary-300" />
    </Frame>
  )
}

export function ClockReviewArt({ className }: IllProps) {
  return (
    <Frame className={className}>
      <circle cx="60" cy="60" r="34" stroke="currentColor" strokeWidth="4" />
      <path d="M60 40v22l14 10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="text-primary-300" />
    </Frame>
  )
}

export function ProfileOutlineArt({ className }: IllProps) {
  return (
    <Frame className={className}>
      <circle cx="60" cy="46" r="18" stroke="currentColor" strokeWidth="4" />
      <path d="M28 92a32 32 0 0 1 64 0" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M60 28a18 18 0 0 1 18 18" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-primary-300" />
    </Frame>
  )
}

export function NotFoundArt({ className }: IllProps) {
  return (
    <Frame className={cn('h-32 w-32', className)}>
      <circle cx="60" cy="60" r="40" stroke="currentColor" strokeWidth="4" />
      <path d="M46 50a6 6 0 0 1 12 0c0 4-6 5-6 9" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-primary-300" />
      <circle cx="52" cy="72" r="2.5" fill="currentColor" className="text-primary-400" />
      <path d="M72 48v24M84 48v24M72 60h12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="text-slate-200" />
    </Frame>
  )
}

export function ServerErrorArt({ className }: IllProps) {
  return (
    <Frame className={cn('h-32 w-32', className)}>
      <rect x="28" y="34" width="64" height="20" rx="5" stroke="currentColor" strokeWidth="4" />
      <rect x="28" y="64" width="64" height="20" rx="5" stroke="currentColor" strokeWidth="4" />
      <circle cx="40" cy="44" r="3" fill="currentColor" className="text-primary-400" />
      <circle cx="40" cy="74" r="3" fill="currentColor" className="text-slate-300" />
      <path d="M74 70l10 10M84 70l-10 10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-primary-300" />
    </Frame>
  )
}

export function OfflineArt({ className }: IllProps) {
  return (
    <Frame className={className}>
      <path d="M30 58a42 42 0 0 1 60 0" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M42 70a26 26 0 0 1 36 0" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="84" r="4" fill="currentColor" />
      <path d="M26 26l68 68" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-primary-400" />
    </Frame>
  )
}
