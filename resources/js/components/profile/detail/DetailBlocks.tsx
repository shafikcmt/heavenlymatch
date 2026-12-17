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
  /** Small group heading (e.g. Education | Occupation). Only shown when 2+ groups have content. */
  sub?: boolean
}

const hasValue = (i: DetailItem) =>
  i.sub || i.node != null || (i.value != null && String(i.value).trim() !== '')

/** True when at least one item would render — lets callers hide empty sections. */
export const anyContent = (items: DetailItem[]) => items.some(i => !i.sub && hasValue(i))

/** Keep group headings only when at least two groups actually have content. */
function pruneSubs(items: DetailItem[]): DetailItem[] {
  const groups: DetailItem[][] = []
  let cur: DetailItem[] | null = null
  for (const it of items) {
    if (it.sub) { cur = [it]; groups.push(cur) } else if (cur) cur.push(it); else groups.push((cur = [it]))
  }
  const filled = groups.filter(g => g.some(i => !i.sub && hasValue(i)))
  if (filled.length < 2) return items.filter(i => !i.sub)
  return filled.flat()
}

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
  const visible = pruneSubs(items.filter(hasValue))
  if (visible.length === 0 && !children) return null

  return (
    <section
      id={id}
      className={cn('scroll-mt-28 px-4 py-3 sm:px-7 sm:py-5', className)}
    >
      {/* Biodata heading: tinted icon badge + deep-violet title, thin rule below */}
      <header className="mb-3 flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e4edfd]">
          <Icon size={17} className="text-[#02359e]" aria-hidden="true" />
        </span>
        {/* Underline hugs the title text only */}
        <h2 className="border-b-2 border-[#02359e]/40 pb-0.5 text-[17px] font-bold text-[#02359e]">{title}</h2>
      </header>

      {children}

      {visible.length > 0 && (
        <dl className="grid grid-cols-1 gap-x-10 sm:grid-cols-2">
          {visible.map((item, i) => {
            // Short answers sit beside their question; long/free-text answers go
            // underneath it, full width.
            if (item.sub) {
              return (
                <div key={`sub-${i}`} className="mb-0.5 mt-3 flex items-center gap-2 first:mt-0 sm:col-span-2">
                  <span className="rounded-full bg-[#e4edfd] px-3 py-0.5 text-[12.5px] font-bold text-[#02359e]">{item.label}</span>
                  <span className="h-px flex-1 bg-[#d3e1f8]" />
                </div>
              )
            }
            const text = item.node == null ? String(item.value ?? '') : ''
            const long = !!item.prose || !!item.wide || (item.node == null && (text.length > 36 || text.includes('\n')))
            return (
              <div
                key={`${item.label}-${i}`}
                className={cn(
                  'min-w-0 py-1.5',
                  long ? 'sm:col-span-2' : 'flex items-baseline gap-2',
                )}
              >
                {/* Biodata style: "Question : Answer", answer left-aligned after the colon. */}
                {item.label && (
                  <dt
                    className={cn(
                      'text-[13px] font-semibold text-[#02359e]',
                      !long && 'flex w-[42%] max-w-[200px] shrink-0 items-start justify-between gap-1',
                    )}
                  >
                    <span className="min-w-0">
                      {item.label}
                      {/* non-breaking space keeps the colon glued to the last word when long labels wrap */}
                      {long && <span className="font-semibold text-[#02359e]">{'\u00A0:'}</span>}
                    </span>
                    {!long && <span className="shrink-0 font-semibold text-[#02359e]">:</span>}
                  </dt>
                )}
                <dd
                  className={cn(
                    'break-words text-[15px] text-slate-900',
                    long
                      ? 'mt-1 whitespace-pre-wrap font-semibold leading-relaxed text-slate-900'
                      : 'min-w-0 flex-1 text-left font-semibold',
                  )}
                >
                  {item.node ?? item.value}
                </dd>
              </div>
            )
          })}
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
/** Profile-completeness meter: slim gradient bar with the percentage (no circle). */
export function ScoreRing({ value, label, hidePct }: { value: number; label: string; hidePct?: boolean }) {
  const pct = Math.max(0, Math.min(100, value))
  const tone = pct >= 80
    ? { bar: 'from-emerald-400 to-emerald-600', text: 'text-emerald-700' }
    : pct >= 50
      ? { bar: 'from-amber-300 to-amber-500', text: 'text-amber-700' }
      : { bar: 'from-rose-400 to-rose-600', text: 'text-rose-700' }
  return (
    <div className="!mt-0.5 w-full" role="img" aria-label={`${label}: ${pct}%`}>
      {!hidePct && <p className={`mb-0.5 text-right text-sm font-extrabold leading-none tabular-nums ${tone.text}`}>{pct}%</p>}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${tone.bar}`}
          style={{ width: `${pct}%`, transition: 'width 0.9s cubic-bezier(.2,.8,.2,1)' }}
        />
      </div>
      <p className="mt-1 text-right text-xs font-semibold leading-tight text-slate-500">{label}</p>
    </div>
  )
}
