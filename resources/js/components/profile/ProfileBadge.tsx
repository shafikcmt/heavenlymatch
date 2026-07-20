import { CheckCircle, Crown, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

type Variant = 'verified' | 'premium' | 'new'

const CONFIG: Record<Variant, { icon: typeof CheckCircle; cls: string }> = {
  verified: { icon: CheckCircle, cls: 'bg-blue-50 text-blue-600 border-blue-200' },
  premium:  { icon: Crown,       cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  new:      { icon: Sparkles,    cls: 'bg-rose-50 text-primary-600 border-rose-200' },
}

interface Props {
  variant: Variant
  /** Optional visible text; when omitted the badge is icon-only. */
  label?: string
  /** Accessible label / tooltip (recommended for icon-only badges). */
  title?: string
  className?: string
}

export function ProfileBadge({ variant, label, title, className }: Props) {
  const { icon: Icon, cls } = CONFIG[variant]
  return (
    <span
      title={title ?? label}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold shadow-sm backdrop-blur',
        cls,
        className,
      )}
    >
      <Icon size={11} className={variant === 'premium' ? 'fill-amber-400' : undefined} />
      {label && <span>{label}</span>}
    </span>
  )
}
