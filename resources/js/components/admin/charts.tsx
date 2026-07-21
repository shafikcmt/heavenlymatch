import { cn } from '@/lib/utils'

/**
 * Dependency-free inline-SVG charts for the admin dashboard. Kept intentionally
 * light (no d3/recharts) for shared hosting. Colours come from the brand tokens
 * via `currentColor`, so each chart is tinted by a text-* class on the wrapper.
 */

/** Build a smooth-ish path (straight segments) from normalised points. */
function linePath(points: Array<{ x: number; y: number }>): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ')
}

function normalise(values: number[], width: number, height: number, pad = 2) {
  const max = Math.max(...values, 1)
  const min = Math.min(...values, 0)
  const span = max - min || 1
  const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0
  return values.map((v, i) => ({
    x: pad + i * step,
    y: height - pad - ((v - min) / span) * (height - pad * 2),
  }))
}

// ── Sparkline (StatCard) ────────────────────────────────────────────────────
export function Sparkline({ data, className }: { data: number[]; className?: string }) {
  if (!data.length) return null
  const w = 100
  const h = 32
  const pts = normalise(data, w, h)
  const first = pts[0]!
  const last = pts[pts.length - 1]!
  const area = `${linePath(pts)} L ${last.x.toFixed(2)} ${h} L ${first.x.toFixed(2)} ${h} Z`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={cn('h-8 w-full', className)}>
      <path d={area} fill="currentColor" opacity={0.12} />
      <path d={linePath(pts)} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

// ── Line chart (user growth) ────────────────────────────────────────────────
export function LineChart({ data }: { data: Array<{ date: string; count: number }> }) {
  if (!data.length) return null
  const w = 320
  const h = 120
  const values = data.map((d) => d.count)
  const pts = normalise(values, w, h, 6)
  const first = pts[0]!
  const last = pts[pts.length - 1]!
  const area = `${linePath(pts)} L ${last.x.toFixed(2)} ${h} L ${first.x.toFixed(2)} ${h} Z`
  const ticks = [0, Math.floor(data.length / 2), data.length - 1]
  return (
    <div className="text-primary-600 dark:text-primary-400">
      <svg viewBox={`0 0 ${w} ${h}`} className="h-40 w-full overflow-visible">
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={0} x2={w} y1={h * f} y2={h * f} className="stroke-slate-100 dark:stroke-slate-800" strokeWidth={1} />
        ))}
        <path d={area} fill="currentColor" opacity={0.1} />
        <path d={linePath(pts)} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={2.5} fill="currentColor" className="opacity-0 hover:opacity-100">
            <title>{`${data[i]!.date}: ${data[i]!.count}`}</title>
          </circle>
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-slate-400 dark:text-slate-500">
        {ticks.map((t) => <span key={t}>{data[t]?.date}</span>)}
      </div>
    </div>
  )
}

// ── Bar chart (monthly revenue) ─────────────────────────────────────────────
export function BarChart({ data, format }: { data: Array<{ month: string; total: number }>; format?: (n: number) => string }) {
  if (!data.length) return null
  const max = Math.max(...data.map((d) => d.total), 1)
  return (
    <div className="flex h-40 items-end gap-2">
      {data.map((d) => (
        <div key={d.month} className="flex flex-1 flex-col items-center gap-1">
          <div className="flex w-full flex-1 items-end">
            <div
              className="w-full rounded-t-md bg-primary-500/90 transition-all hover:bg-primary-600 dark:bg-primary-500/70"
              style={{ height: `${(d.total / max) * 100}%`, minHeight: d.total > 0 ? 4 : 0 }}
              title={format ? format(d.total) : String(d.total)}
            />
          </div>
          <span className="text-[10px] text-slate-400 dark:text-slate-500">{d.month}</span>
        </div>
      ))}
    </div>
  )
}

// ── Donut (gender split) ────────────────────────────────────────────────────
export function DonutChart({
  segments,
}: {
  /** `className` tints the arc (stroke-*), `dotClassName` the legend dot (bg-*). */
  segments: Array<{ label: string; value: number; className: string; dotClassName: string }>
}) {
  const total = segments.reduce((s, x) => s + x.value, 0)
  const r = 42
  const c = 2 * Math.PI * r
  let offset = 0
  return (
    <div className="flex items-center gap-5">
      <div className="relative shrink-0">
        <svg viewBox="0 0 100 100" className="h-28 w-28 -rotate-90">
          <circle cx={50} cy={50} r={r} fill="none" className="stroke-slate-100 dark:stroke-slate-800" strokeWidth={12} />
          {total > 0 && segments.map((seg) => {
            const len = (seg.value / total) * c
            const el = (
              <circle
                key={seg.label}
                cx={50}
                cy={50}
                r={r}
                fill="none"
                className={seg.className}
                strokeWidth={12}
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              >
                <title>{`${seg.label}: ${seg.value}`}</title>
              </circle>
            )
            offset += len
            return el
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-extrabold text-slate-900 dark:text-white">{total}</span>
        </div>
      </div>
      <ul className="space-y-2 text-sm">
        {segments.map((seg) => (
          <li key={seg.label} className="flex items-center gap-2">
            <span className={cn('h-2.5 w-2.5 rounded-full', seg.dotClassName)} />
            <span className="text-slate-600 dark:text-slate-300">{seg.label}</span>
            <span className="font-semibold text-slate-900 dark:text-white">{seg.value}</span>
            <span className="text-xs text-slate-400">{total > 0 ? Math.round((seg.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ── Horizontal bars (top locations) ─────────────────────────────────────────
export function HBarChart({ data }: { data: Array<{ label: string; count: number }> }) {
  if (!data.length) return null
  const max = Math.max(...data.map((d) => d.count), 1)
  return (
    <ul className="space-y-2.5">
      {data.map((d) => (
        <li key={d.label} className="flex items-center gap-3 text-sm">
          <span className="w-20 shrink-0 truncate text-slate-600 dark:text-slate-300" title={d.label}>{d.label}</span>
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div className="h-full rounded-full bg-accent-500" style={{ width: `${(d.count / max) * 100}%` }} />
          </div>
          <span className="w-8 shrink-0 text-right font-semibold text-slate-900 dark:text-white">{d.count}</span>
        </li>
      ))}
    </ul>
  )
}
