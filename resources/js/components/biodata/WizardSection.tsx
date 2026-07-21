import { cn } from '@/lib/utils'

/** Circular % progress for the section header. */
function ProgressRing({ value }: { value: number }) {
  const size = 44
  const stroke = 4
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const clamped = Math.max(0, Math.min(100, value))
  const off = c - (clamped / 100) * c
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#e11d48"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={off}
          className="transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-slate-700">
        {Math.round(clamped)}%
      </span>
    </div>
  )
}

interface HeaderProps {
  icon: any
  eyebrow?: string
  title: string
  description?: string
  progress: number
  action?: React.ReactNode
  accent?: boolean
}

/** Section header: icon tile + title/description + circular progress + action slot. */
export function SectionHeader({ icon: Icon, eyebrow, title, description, progress, action, accent }: HeaderProps) {
  return (
    <div
      className={cn(
        'border-b border-slate-100 px-6 py-5',
        accent ? 'bg-gradient-to-r from-primary-50 via-white to-amber-50' : 'bg-slate-50',
      )}
    >
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-600 text-white shadow-sm">
          <Icon size={20} />
        </div>
        <div className="min-w-0 flex-1">
          {eyebrow && (
            <p className="mb-0.5 text-xs font-semibold uppercase tracking-widest text-primary-500">{eyebrow}</p>
          )}
          <h2 className="font-display text-xl font-bold leading-tight text-slate-900">{title}</h2>
          {description && <p className="mt-0.5 text-sm leading-snug text-slate-500">{description}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden sm:block">
            <ProgressRing value={progress} />
          </div>
          {action}
        </div>
      </div>
    </div>
  )
}

/** Card shell for a wizard step. */
export function WizardSection({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card', className)}>
      {children}
    </div>
  )
}
