/// <reference path="../../types/ziggy.d.ts" />
import { Link } from '@inertiajs/react'
import { Crown, ArrowUpRight } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { CountUp } from '@/components/ui/CountUp'
import { BentoWidget } from './BentoWidget'
import type { Membership } from './types'
import { usePage } from '@inertiajs/react'
import { Gift, Copy, Check, Share2 } from 'lucide-react'
import { copyText, shareLink } from '@/lib/shareRef'
import { useState } from 'react'

function ReferralPromo() {
  const { t } = useTranslation()
  const { auth } = usePage<any>().props
  const code: string = auth?.user?.registration_id ?? ''
  const [copied, setCopied] = useState(false)
  if (!code) return null
  const link = `${window.location.origin}/register?ref=${code}`
  const copy = async () => { if (await copyText(link)) { setCopied(true); setTimeout(() => setCopied(false), 1800) } }
  return (
    <div className="mt-3 overflow-hidden rounded-xl bg-gradient-to-br from-primary-700 to-love-600 p-3.5 text-white">
      <p className="flex items-center gap-1.5 text-[15px] font-extrabold"><Gift size={16} /> {t('dashboard', 'referral_title')}</p>
      <p className="mt-1 text-[12.5px] leading-snug text-white/90">{t('dashboard', 'referral_desc')}</p>
      <p className="mt-2 rounded-lg bg-white/15 px-3 py-1.5 text-[12px]">{t('dashboard', 'referral_code')}: <b className="tracking-wide">{code}</b></p>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={copy} className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-white px-2 py-1.5 text-[12px] font-bold text-primary-700">
          {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? t('dashboard', 'referral_copied') : t('dashboard', 'referral_copy')}
        </button>
        <button type="button" onClick={() => shareLink(link, t('dashboard', 'referral_share_msg').replace(':code', code))} className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-500 px-2 py-1.5 text-[12px] font-bold text-white">
          <Share2 size={13} /> {t('dashboard', 'referral_share')}
        </button>
      </div>
      <Link href={route('referral.index')} className="mt-2 block text-center text-[12px] font-semibold text-white/90 underline underline-offset-2">{t('dashboard', 'referral_details')}</Link>
    </div>
  )
}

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

            {/* Days left + contacts left — one box, divider between */}
            <div className="mt-3 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/60">
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                <p className="whitespace-nowrap text-[13px] font-semibold text-slate-600">
                  <span className="text-xl font-extrabold text-amber-700"><CountUp value={dleft ?? 0} /></span>{' '}
                  {t('dashboard', 'bento_prem_days_left')}
                </p>
                {membership.expires_at && <p className="text-right text-[11px] text-slate-500">{t('dashboard', 'bento_prem_valid_till').replace(':d', fmtDate(membership.expires_at))}</p>}
              </div>
              {c && (
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                  {c.unlimited ? (
                    <p className="text-[13px] font-bold text-primary-700">{t('dashboard', 'bento_prem_contacts_unlimited')}</p>
                  ) : (
                    <p className="whitespace-nowrap text-[13px] font-semibold text-slate-600">
                      <span className="text-xl font-extrabold text-primary-700"><CountUp value={c.remaining ?? 0} /></span>{' '}
                      {t('dashboard', 'bento_prem_contacts_left')}
                    </p>
                  )}
                  {!c.unlimited && <p className="text-right text-[11px] text-slate-500">{t('dashboard', 'bento_prem_contacts_of').replace(':used', String(c.used)).replace(':limit', String(c.limit))}</p>}
                </div>
              )}
            </div>
            {(c?.credits ?? 0) > 0 && (
              <p className="mt-1.5 text-[11px] font-semibold text-primary-700">{t('dashboard', 'contact_credits_left').replace(':n', String(c!.credits))}</p>
            )}
          </>
        ) : (
          <div>
            <p className="font-display text-xl font-bold text-slate-900">{planName}</p>
            <p className="mt-0.5 text-xs text-slate-500">{t('dashboard', 'bento_membership_free_sub')}</p>
          </div>
        )}

        <ReferralPromo />
        <div className="mt-auto" />

        <Link
          href={route('upgrade.plans')}
          className="mt-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:from-amber-600 hover:to-orange-600 mt-3"
        >
          {active ? t('dashboard', 'bento_membership_manage') : t('dashboard', 'bento_membership_upgrade')}
          <ArrowUpRight size={15} />
        </Link>
      </div>
    </BentoWidget>
  )
}
