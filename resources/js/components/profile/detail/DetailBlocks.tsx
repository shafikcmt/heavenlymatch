import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** One labelled value. `wide` rows (addresses, notes) span the full width. */
export interface DetailItem {
  label: string
  value?: string | number | null
  wide?: boolean
  /** Long free text — rendered as a paragraph that keeps line breaks. */
  prose?: boolean
  /** Custom content instead of plain text (chips, lists). */
  node?: ReactNode
}

const hasValue = (i: DetailItem) =>
  i.node != null || (i.value != null && String(i.value).trim() !== '')

/** True when at least one item would render — lets callers hide empty sections. */
export const anyContent = (items: DetailItem[]) => items.some(hasValue)

/**
 * A profile section: icon + title header, then a two-column grid of
 * "small label above bold value" facts (one column on phones). Renders
 * nothing when there is nothing to show.
 */
export function DetailSection({
  id,
  icon: Icon,
  title,
  items,
  children,
  className,
}: {
  id?: string
  icon: LucideIcon
  title: string
  items: DetailItem[]
  children?: ReactNode
  className?: string
}) {
  const visible = items.filter(hasValue)
  if (visible.length === 0 && !children) return null

  return (
    <section
      id={id}
      className={cn('scroll-mt-28 border-t border-slate-100 px-4 py-6 first:border-t-0 sm:px-7 sm:py-7', className)}
    >
      {/* Heading stays visible as a full-width band — content below is never clipped */}
      <header className="-mx-4 mb-5 flex items-center gap-2.5 border-l-4 border-primary-600 bg-primary-50/60 px-4 py-2.5 sm:-mx-7 sm:px-7">
        <Icon size={18} className="text-primary-700" aria-hidden="true" />
        <h2 className="text-[17px] font-bold text-primary-900">{title}</h2>
      </header>

      {children}

      {visible.length > 0 && (
        <dl className="grid grid-cols-1 gap-x-10 sm:grid-cols-2">
          {visible.map((item, i) => (
            <div key={`${item.label}-${i}`} className={cn('min-w-0 border-b border-dashed border-slate-200 py-3', (item.wide || item.prose) && 'sm:col-span-2')}>
              {item.label && <dt className="text-xs font-medium text-slate-500">{item.label}</dt>}
              <dd
                className={cn(
                  'mt-0.5 break-words text-[15px] text-slate-900',
                  item.prose ? 'whitespace-pre-wrap font-normal leading-relaxed text-slate-700' : 'font-medium',
                )}
              >
                {item.node ?? item.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}

/** Small rounded fact chip used in the "at a glance" strip under the name. */
export function GlanceChip({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-700">
      <Icon size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
      <span className="truncate">{children}</span>
    </span>
  )
}

/** Circular percentage ring (profile completeness). */
export function ScoreRing({ value, label }: { value: number; label: string }) {
  const r = 26
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, value))
  // Colour follows the level: strong = emerald, medium = amber, low = rose.
  const tone = pct >= 80
    ? { from: '#34d399', to: '#059669', text: 'text-emerald-700', chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200' }
    : pct >= 50
      ? { from: '#fbbf24', to: '#d97706', text: 'text-amber-700', chip: 'bg-amber-50 text-amber-700 ring-amber-200' }
      : { from: '#fb7185', to: '#e11d48', text: 'text-rose-700', chip: 'bg-rose-50 text-rose-700 ring-rose-200' }
  const gid = `ring-${pct}-${tone.to.slice(1)}`
  return (
    <div className="flex shrink-0 flex-col items-center gap-1.5" role="img" aria-label={`${label}: ${pct}%`}>
      <div className="relative h-[66px] w-[66px] rounded-full bg-white shadow-[0_4px_14px_-4px_rgba(15,23,42,0.25)] ring-1 ring-slate-100">
        <svg viewBox="0 0 66 66" className="h-full w-full -rotate-90">
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={tone.from} />
              <stop offset="100%" stopColor={tone.to} />
            </linearGradient>
          </defs>
          <circle cx="33" cy="33" r={r} fill="none" stroke="#f1f5f9" strokeWidth="6" />
          <circle
            cx="33" cy="33" r={r} fill="none" stroke={`url(#${gid})`} strokeWidth="6" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c}
            style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(.2,.8,.2,1)' }}
          />
        </svg>
        <span className={`absolute inset-0 flex items-center justify-center text-[17px] font-extrabold tabular-nums ${tone.text}`}>
          {pct}<span className="ml-px text-[9px] font-bold opacity-70">%</span>
        </span>
      </div>
      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ${tone.chip}`}>{label}</span>
    </div>
  )
}
