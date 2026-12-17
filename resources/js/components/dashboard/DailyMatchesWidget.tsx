/// <reference path="../../types/ziggy.d.ts" />
import { Link } from '@inertiajs/react'
import { Sparkles, ArrowRight, Heart, Crown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { BentoWidget } from './BentoWidget'
import type { ProfileCard } from './types'

export function MiniCard({ p, showMode = false }: { p: ProfileCard; showMode?: boolean }) {
  const { t } = useTranslation()
  return (
    <Link
      href={route('profile.show', { registrationId: p.registration_id })}
      className="group block w-36 shrink-0 snap-start overflow-hidden rounded-2xl border border-slate-200 transition-shadow hover:shadow-card"
    >
      <div
        className={cn(
          'relative flex h-24 items-center justify-center',
          p.gender === 'female' ? 'bg-gradient-to-br from-rose-50 to-pink-100' : 'bg-gradient-to-br from-blue-50 to-sky-100',
        )}
      >
        <span className={cn('text-4xl', p.blurred && 'blur-sm')}>{p.gender === 'female' ? '👩' : '👨'}</span>
        {showMode && (
          <span className={cn(
            'absolute left-1.5 top-1.5 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold text-white shadow-sm',
            p.platform_mode === 'islamic' ? 'bg-emerald-600' : 'bg-primary-700',
          )}>
            {p.platform_mode === 'islamic' ? t('common', 'islamic_profiles') : t('common', 'general_profiles')}
          </span>
        )}
        {p.match_score != null && (
          <span className="absolute right-1.5 top-1.5 flex items-center gap-0.5 rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-primary-700 shadow-sm backdrop-blur">
            <Heart size={9} className="fill-primary-600 text-primary-600" />
            {p.match_score}
          </span>
        )}
      </div>
      <div className="p-2.5">
        <p className="truncate text-sm font-semibold text-slate-900">
          {p.name}
          {p.age ? `, ${p.age}` : ''}
        </p>
        <p className="truncate text-xs text-slate-400">{p.district ?? p.division ?? '—'}</p>
      </div>
    </Link>
  )
}

export function DailyMatchesWidget({ matches, index }: { matches: ProfileCard[]; index?: number }) {
  const { t } = useTranslation()

  return (
    <BentoWidget
      title={t('dashboard', 'bento_matches_title')}
      icon={Sparkles}
      iconClass="bg-violet-50 text-violet-600"
      span="lg:col-span-2"
      index={index}
      action={
        <Link href={route('matches.index')} className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700">
          {t('dashboard', 'bento_matches_all')}
          <ArrowRight size={13} />
        </Link>
      }
    >
      {matches.length === 0 ? (
        <div className="flex h-full min-h-[8rem] flex-col items-center justify-center text-center">
          <p className="text-sm text-slate-400">{t('dashboard', 'bento_matches_empty')}</p>
        </div>
      ) : (
        <>
          <div className="scrollbar-none -mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1">
            {matches.map(p => (
              <MiniCard key={p.registration_id} p={p} />
            ))}
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-300 sm:hidden">{t('dashboard', 'bento_swipe_hint')}</p>
        </>
      )}
    </BentoWidget>
  )
}

/**
 * Mode-scoped matches carousel — same MiniCard + horizontal snap-scroll as
 * DailyMatchesWidget, but with a caller-supplied title and "See all" target so
 * the dashboard can render one carousel per platform mode (Islamic / General).
 */
export function ModeMatchesWidget({
  matches,
  title,
  seeAllHref,
  index,
}: {
  matches: ProfileCard[]
  title: string
  seeAllHref: string
  index?: number
}) {
  const { t } = useTranslation()

  return (
    <BentoWidget
      title={title}
      icon={Sparkles}
      iconClass="bg-violet-50 text-violet-600"
      span="lg:col-span-2"
      index={index}
      action={
        <Link href={seeAllHref} className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700">
          {t('dashboard', 'bento_matches_all')}
          <ArrowRight size={13} />
        </Link>
      }
    >
      {matches.length === 0 ? (
        <div className="flex h-full min-h-[8rem] flex-col items-center justify-center text-center">
          <p className="text-sm text-slate-400">{t('dashboard', 'bento_matches_empty')}</p>
        </div>
      ) : (
        <>
          <div className="scrollbar-none -mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1">
            {matches.map(p => (
              <MiniCard key={p.registration_id} p={p} />
            ))}
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-300 sm:hidden">{t('dashboard', 'bento_swipe_hint')}</p>
        </>
      )}
    </BentoWidget>
  )
}

/** Premium members (any active plan) — each card is tagged Islamic / General in its corner. */
export function PremiumMembersWidget({ members, index }: { members: ProfileCard[]; index?: number }) {
  const { t } = useTranslation()
  if (members.length === 0) return null
  return (
    <BentoWidget
      title={t('dashboard', 'premium_members_title')}
      icon={Crown}
      iconClass="bg-amber-50 text-amber-600"
      span="lg:col-span-2"
      index={index}
    >
      <div className="scrollbar-none -mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1">
        {members.map(p => <MiniCard key={p.registration_id} p={p} showMode />)}
      </div>
      <p className="mt-2 text-center text-[11px] text-slate-300 sm:hidden">{t('dashboard', 'bento_swipe_hint')}</p>
    </BentoWidget>
  )
}
