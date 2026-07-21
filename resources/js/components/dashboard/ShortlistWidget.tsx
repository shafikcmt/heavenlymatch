/// <reference path="../../types/ziggy.d.ts" />
import { Link } from '@inertiajs/react'
import { Star, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { CountUp } from '@/components/ui/CountUp'
import { BentoWidget } from './BentoWidget'
import type { ShortlistPerson } from './types'

export function ShortlistWidget({
  count,
  people,
  index,
}: {
  count: number
  people: ShortlistPerson[]
  index?: number
}) {
  const { t } = useTranslation()

  return (
    <BentoWidget
      title={t('dashboard', 'bento_shortlist_title')}
      icon={Star}
      iconClass="bg-amber-50 text-amber-600"
      span="lg:col-span-1"
      index={index}
      action={
        <Link href={route('shortlist.index')} className="text-slate-300 hover:text-primary-600">
          <ArrowRight size={16} />
        </Link>
      }
    >
      <div className="flex h-full flex-col justify-center">
        <p className="font-display text-4xl font-bold text-slate-900">
          <CountUp value={count} />
        </p>
        <p className="mt-0.5 text-xs text-slate-400">{t('dashboard', 'bento_shortlist_sub')}</p>

        {people.length > 0 && (
          <div className="mt-4 flex items-center">
            <div className="flex -space-x-2">
              {people.slice(0, 5).map(p => (
                <span
                  key={p.registration_id}
                  title={p.name}
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-sm',
                    p.gender === 'female' ? 'bg-rose-100' : 'bg-blue-100',
                  )}
                >
                  {p.gender === 'female' ? '👩' : '👨'}
                </span>
              ))}
            </div>
            {count > people.length && (
              <span className="ml-2 text-xs font-medium text-slate-400">+{count - people.length}</span>
            )}
          </div>
        )}
      </div>
    </BentoWidget>
  )
}
