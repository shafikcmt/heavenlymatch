import type { ReactNode } from 'react'

/** Ring colour by compatibility band: High ≥80 rose, Medium ≥50 amber, else slate. */
export function compatibilityColor(score: number): string {
  if (score >= 80) return '#e11d48' // rose-600
  if (score >= 50) return '#f59e0b' // amber-500
  return '#94a3b8' // slate-400
}

interface Props {
  score: number
  size?: number
  stroke?: number
  /** Rendered in the centre of the ring (e.g. an avatar). Falls back to the number. */
  children?: ReactNode
}

/** Circular SVG progress ring around an avatar. */
export function CompatibilityRing({ score, size = 60, stroke = 4, children }: Props) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)))
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - (clamped / 100) * circ
  const color = compatibilityColor(clamped)

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children ?? <span className="text-xs font-bold text-slate-800">{clamped}</span>}
      </div>
    </div>
  )
}
