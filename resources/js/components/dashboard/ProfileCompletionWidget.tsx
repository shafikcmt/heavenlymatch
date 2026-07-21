/// <reference path="../../types/ziggy.d.ts" />
import { useEffect, useState } from 'react'
import { Link } from '@inertiajs/react'
import { CheckCircle2, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { BentoWidget } from './BentoWidget'
import type { CompletionData } from '@/types'

function CompletionRing({ pct }: { pct: number }) {
  const size = 140
  const stroke = 12
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const [offset, setOffset] = useState(c)
  useEffect(() => {
    const id = window.setTimeout(() => setOffset(c - (Math.max(0, Math.min(100, pct)) / 100) * c), 60)
    return () => window.clearTimeout(id)
  }, [c, pct])

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1f5f9" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#e11d48"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 900ms cubic-bezier(0.34,1.56,0.64,1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-3xl font-bold text-slate-900">{Math.round(pct)}%</span>
      </div>
    </div>
  )
}

function sectionLabel(key: string): string {
  return key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ')
}

interface Props {
  completion: CompletionData | null
  fallbackPct: number
  index?: number
}

export function ProfileCompletionWidget({ completion, fallbackPct, index }: Props) {
  const { t } = useTranslation()
  const pct = completion?.percentage ?? fallbackPct
  const missing = completion?.missing_sections ?? []
  const complete = pct >= 100
  const ctaUrl = completion?.next_step_url ?? route('biodata.wizard')

  return (
    <BentoWidget
      title={t('dashboard', 'bento_completion_title')}
      icon={CheckCircle2}
      iconClass="bg-primary-50 text-primary-600"
      span="lg:col-span-2"
      index={index}
      bodyClassName="flex flex-col items-center justify-center gap-4 sm:flex-row sm:items-center sm:gap-6"
    >
      <CompletionRing pct={pct} />

      <div className="min-w-0 flex-1 text-center sm:text-left">
        <p className="text-sm text-slate-600">
          {complete
            ? t('dashboard', 'bento_completion_done')
            : t('dashboard', 'bento_completion_status', { pct: String(Math.round(pct)) })}
        </p>

        {!complete && missing.length > 0 && (
          <div className="mt-3 flex flex-wrap justify-center gap-1.5 sm:justify-start">
            {missing.slice(0, 6).map(key => (
              <Link
                key={key}
                href={ctaUrl}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
              >
                {sectionLabel(key)}
              </Link>
            ))}
          </div>
        )}

        {!complete && (
          <Link
            href={ctaUrl}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:scale-105 hover:bg-primary-700 active:scale-100"
          >
            {t('dashboard', 'bento_completion_cta')}
            <ArrowRight size={15} />
          </Link>
        )}
      </div>
    </BentoWidget>
  )
}
