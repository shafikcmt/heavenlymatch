/// <reference path="../../types/ziggy.d.ts" />
import { Link } from '@inertiajs/react'
import { Crown, ArrowUpRight } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { CountUp } from '@/components/ui/CountUp'
import { BentoWidget } from './BentoWidget'
import type { Membership } from './types'

function daysLeft(iso: string | null): number | null {
  if (!iso) return null
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000))
}

export function MembershipWidget({
  membership,
  index,
}: {
  membership: Membership
  index?: number
}) {
  const { t } = useTranslation()
  const active = membership.is_active
  const dleft = daysLeft(membership.expires_at)
  const planName = active
    ? membership.plan_name ?? t('dashboard', 'bento_plan_premium')
    : t('dashboard', 'bento_plan_free')

  const total = membership.started_at && membership.expires_at
    ? Math.max(1, Math.round((new Date(membership.expires_at).getTime() - new Date(membership.started_at).getTime()) / 86_400_000))
    : null
  const elapsedPct = total && dleft != null ? Math.min(100, Math.max(0, ((total - dleft) / total) * 100)) : 0
  const c = membership.contacts
  const contactPct = c && !c.unlimited && c.limit > 0 ? Math.min(100, ((c.remaining ?? 0) / c.limit) * 100) : 100
  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <BentoWidget
      title={t('dashboard', 'bento_membership_title')}
      icon={Crown}
      iconClass="bg-amber-50 text-amber-600"
      span="lg:col-span-1"
      index={index}
    >
      <div className="flex h-full flex-col">
        {active ? (
          <>
            <div className="flex items-center gap-2">
              <p className="font-display text-xl font-bold text-slate-900">{planName}</p>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">{t('dashboard', 'bento_prem_active')}</span>
            </div>

            {/* Time left */}
            <div className="mt-3 rounded-xl bg-amber-50/70 p-3">
              <div className="flex flex-wrap items-end justify-between gap-x-2 gap-y-0.5">
                <p className="whitespace-nowrap text-2xl font-extrabold leading-none text-amber-700">
                  <CountUp value={dleft ?? 0} /> <span className="text-xs font-semibold">{t('dashboard', 'bento_prem_days_left')}</span>
                </p>
                {total && <p className="text-[11px] font-medium text-slate-500">{t('dashboard', 'bento_prem_of_total').replace(':n', String(total))}</p>}
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-amber-100">
                <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500" style={{ width: `${100 - elapsedPct}%` }} />
              </div>
              {membership.expires_at && <p className="mt-1.5 text-[11px] text-slate-500">{t('dashboard', 'bento_prem_valid_till').replace(':d', fmtDate(membership.expires_at))}</p>}
            </div>

            {/* Contact views left */}
            {c && (
              <div className="mt-2.5 rounded-xl bg-emerald-50/70 p-3">
                <div className="flex flex-wrap items-end justify-between gap-x-2 gap-y-0.5">
                  {c.unlimited ? (
                    <p className="text-sm font-bold text-emerald-700">{t('dashboard', 'bento_prem_contacts_unlimited')}</p>
                  ) : (
                    <p className="whitespace-nowrap text-2xl font-extrabold leading-none text-emerald-700">
                      <CountUp value={c.remaining ?? 0} /> <span className="text-xs font-semibold">{t('dashboard', 'bento_prem_contacts_left')}</span>
                    </p>
                  )}
                  {!c.unlimited && <p className="text-[11px] font-medium text-slate-500">{t('dashboard', 'bento_prem_contacts_of').replace(':used', String(c.used)).replace(':limit', String(c.limit))}</p>}
                </div>
                {!c.unlimited && (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-emerald-100">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${contactPct}%` }} />
                  </div>
                )}
                {(c.credits ?? 0) > 0 && (
                  <p className="mt-1.5 text-[11px] font-semibold text-emerald-700">{t('dashboard', 'contact_credits_left').replace(':n', String(c.credits))}</p>
                )}
              </div>
            )}
          </>
        ) : (
          <div>
            <p className="font-display text-xl font-bold text-slate-900">{planName}</p>
            <p className="mt-0.5 text-xs text-slate-500">{t('dashboard', 'bento_membership_free_sub')}</p>
          </div>
        )}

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
