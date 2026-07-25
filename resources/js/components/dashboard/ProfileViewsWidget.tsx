/// <reference path="../../types/ziggy.d.ts" />
import { Link } from '@inertiajs/react'
import { Eye, ArrowRight } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { CountUp } from '@/components/ui/CountUp'
import { BentoWidget } from './BentoWidget'
import { useInView } from '@/hooks/useInView'
import type { ViewDay } from './types'

export function ProfileViewsWidget({
  days,
  total,
  index,
}: {
  days: ViewDay[]
  total: number
  index?: number
}) {
  const { t } = useTranslation()
  const { ref, inView } = useInView<HTMLDivElement>()
  const max = Math.max(1, ...days.map(d => d.count))

  return (
    <BentoWidget
      title={t('dashboard', 'bento_views_title')}
      icon={Eye}
      iconClass="bg-emerald-50 text-emerald-600"
      span="lg:col-span-1"
      index={index}
      action={
        <Link href={route('profile.who-viewed')} className="text-slate-300 hover:text-primary-600">
          <ArrowRight size={16} />
        </Link>
      }
    >
      <div className="flex h-full flex-col">
        <p className="text-sm text-slate-600">
          {t('dashboard', 'bento_views_summary', { n: String(total) })}
        </p>

        {/* 7-day bar chart */}
        <div ref={ref} className="mt-auto flex items-end justify-between gap-1.5 pt-4">
          {days.map((d, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex h-16 w-full items-end">
                <div
                  className="w-full rounded-t-md bg-gradient-to-t from-primary-500 to-primary-400 transition-[height] duration-700 ease-out"
                  style={{ height: inView ? `${Math.round((d.count / max) * 100)}%` : '0%' }}
                  title={String(d.count)}
                />
              </div>
              <span className="text-[9px] text-slate-400">{d.label}</span>
            </div>
          ))}
        </div>
      </div>
    </BentoWidget>
  )
}
