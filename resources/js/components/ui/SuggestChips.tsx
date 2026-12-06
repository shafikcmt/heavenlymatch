import { Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

/** One-tap suggestions under a text input — tap to fill, no typing needed. */
export default function SuggestChips({ options, value, onPick, className }: {
  options: string[]; value?: string | null; onPick: (v: string) => void; className?: string
}) {
  const v = (value ?? '').trim().toLowerCase()
  const shown = options.filter(o => !v || (o.toLowerCase().includes(v) && o.toLowerCase() !== v)).slice(0, 8)
  if (!shown.length) return null
  return (
    <div className={cn('-mt-1 flex flex-wrap items-center gap-1.5 animate-fade-in', className)}>
      <Sparkles size={13} className="text-primary-600" />
      {shown.map(o => (
        <button key={o} type="button" onClick={() => onPick(o)}
          className="rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1 text-xs font-medium text-primary-700 transition active:scale-95 hover:bg-primary-100">
          {o}
        </button>
      ))}
    </div>
  )
}
