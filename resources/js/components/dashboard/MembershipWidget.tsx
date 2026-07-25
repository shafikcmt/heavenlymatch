/// <reference path="../../types/ziggy.d.ts" />
import { Link } from '@inertiajs/react'
import { Crown, ArrowUpRight } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { CountUp } from '@/components/ui/CountUp'
import { BentoWidget } from './BentoWidget'
import type { DashStats, Membership } from './types'

function daysLeft(iso: string | null): number | null {
  if (!iso) return null
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000))
}

export function MembershipWidget({
  membership,
  stats,
  index,
}: {
  membership: Membership
  stats: DashStats
  index?: number
}) {
  const { t } = useTranslation()
  const active = membership.is_active
  const dleft = daysLeft(membership.expires_at)
  const planName = active
    ? membership.plan_name ?? t('dashboard', 'bento_plan_premium')
    : t('dashboard', 'bento_plan_free')

  return (
    <BentoWidget
      title={t('dashboard', 'bento_membership_title')}
      icon={Crown}
      iconClass="bg-amber-50 text-amber-600"
      span="lg:col-span-1"
      index={index}
    >
      <div className="flex h-full flex-col">
        <div>
          <p className="font-display text-xl font-bold text-slate-900">{planName}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {active && dleft != null
              ? t('dashboard', 'bento_membership_expires', { days: String(dleft) })
              : t('dashboard', 'bento_membership_free_sub')}
          </p>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 p-2">
            <p className="text-lg font-bold text-slate-900">
              <CountUp value={stats.matches_today} />
            </p>
            <p className="text-[10px] text-slate-400">{t('dashboard', 'bento_membership_matches')}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-2">
            <p className="text-lg font-bold text-slate-900">
              <CountUp value={stats.profile_views} />
            </p>
            <p className="text-[10px] text-slate-400">{t('dashboard', 'bento_membership_views')}</p>
          </div>
        </div>

        <Link
          href={route('upgrade.plans')}
          className="mt-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 pt-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:from-amber-600 hover:to-orange-600 mt-4"
        >
          {active ? t('dashboard', 'bento_membership_manage') : t('dashboard', 'bento_membership_upgrade')}
          <ArrowUpRight size={15} />
        </Link>
      </div>
    </BentoWidget>
  )
}
