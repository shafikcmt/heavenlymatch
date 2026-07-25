/// <reference path="../../types/ziggy.d.ts" />
import { Link } from '@inertiajs/react'
import { Heart, Sparkles, MessageCircle, Eye, Bell } from 'lucide-react'
import { cn, relativeTime } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { BentoWidget } from './BentoWidget'
import type { ActivityItem } from './types'

const TYPE_ICONS: Record<string, { icon: any; cls: string }> = {
  new_interest: { icon: Heart, cls: 'bg-rose-50 text-rose-600' },
  interest: { icon: Heart, cls: 'bg-rose-50 text-rose-600' },
  match: { icon: Sparkles, cls: 'bg-violet-50 text-violet-600' },
  message: { icon: MessageCircle, cls: 'bg-blue-50 text-blue-600' },
  photo_request: { icon: Eye, cls: 'bg-emerald-50 text-emerald-600' },
  system: { icon: Bell, cls: 'bg-slate-100 text-slate-500' },
}

export function ActivityFeedWidget({ items, index }: { items: ActivityItem[]; index?: number }) {
  const { t } = useTranslation()

  return (
    <BentoWidget
      title={t('dashboard', 'bento_activity_title')}
      icon={Bell}
      iconClass="bg-slate-100 text-slate-500"
      span="lg:col-span-2"
      index={index}
      action={
        <Link href={route('notifications.index')} className="text-xs font-semibold text-primary-600 hover:text-primary-700">
          {t('dashboard', 'bento_activity_all')}
        </Link>
      }
    >
      {items.length === 0 ? (
        <div className="flex h-full min-h-[7rem] flex-col items-center justify-center text-center">
          <p className="text-sm text-slate-400">{t('dashboard', 'bento_activity_empty')}</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((a, i) => {
            const cfg = TYPE_ICONS[a.type] ?? TYPE_ICONS.system!
            const Icon = cfg.icon
            return (
              <li key={i} className="flex items-start gap-3">
                <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', cfg.cls)}>
                  <Icon size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">{a.title}</p>
                  <p className="truncate text-xs text-slate-400">{a.body}</p>
                </div>
                <span className="shrink-0 text-[10px] text-slate-300">{relativeTime(a.created_at)}</span>
              </li>
            )
          })}
        </ul>
      )}
    </BentoWidget>
  )
}
