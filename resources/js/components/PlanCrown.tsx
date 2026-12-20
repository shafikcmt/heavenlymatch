import { Crown } from 'lucide-react'
import { cn } from '@/lib/utils'

export type PlanTier = 'gold' | 'diamond' | 'platinum' | 'premium'

/** Tier from a membership plan name ("Diamond — 3 months" → diamond). */
export function planTier(name?: string | null): PlanTier {
  const n = (name ?? '').toLowerCase()
  if (n.includes('diamond')) return 'diamond'
  if (n.includes('platinum')) return 'platinum'
  if (n.includes('gold')) return 'gold'
  return 'premium'
}

const COLORS: Record<PlanTier, { fill: string; stroke: string; text: string }> = {
  gold:     { fill: '#F5B301', stroke: '#B7791F', text: 'text-amber-700' },
  diamond:  { fill: '#38BDF8', stroke: '#0369A1', text: 'text-sky-700' },
  platinum: { fill: '#CBD5E1', stroke: '#64748B', text: 'text-slate-600' },
  premium:  { fill: '#E879F9', stroke: '#9D04A0', text: 'text-fuchsia-700' },
}

export const tierTextClass = (name?: string | null) => COLORS[planTier(name)].text

/** A small crown that sits on top of a (round) photo; colour follows the plan tier. */
export function PlanCrown({ plan, size = 18, className }: { plan?: string | null; size?: number; className?: string }) {
  const c = COLORS[planTier(plan)]
  return (
    <span className={cn('pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 drop-shadow', className)} aria-hidden="true">
      <Crown size={size} fill={c.fill} stroke={c.stroke} strokeWidth={1.8} />
    </span>
  )
}
