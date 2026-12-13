/// <reference path="../../types/ziggy.d.ts" />
import { useState } from 'react'
import { Head, Link, router } from '@inertiajs/react'
import AppLayout from '@/layouts/AppLayout'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { MessageSquare, Phone } from 'lucide-react'

interface Gateway { id: number; name: string; instructions: string | null }
interface Props {
  kind: 'chat' | 'contact'
  price: number
  target: { id: string; name: string }
  gateways: Gateway[]
  paymentsEnabled: boolean
}

/** ৳100 chat coupon (one person) / ৳200 contact-details coupon (one profile) for free members. */
export default function Coupon({ kind, price, target, gateways, paymentsEnabled }: Props) {
  const { t } = useTranslation()
  const [gw, setGw] = useState<number | null>(gateways[0]?.id ?? null)
  const [busy, setBusy] = useState(false)
  const Icon = kind === 'chat' ? MessageSquare : Phone

  const go = () => {
    if (!gw || busy) return
    setBusy(true)
    router.post(route('upgrade.checkout'), { coupon: kind, target_id: target.id, gateway_id: gw }, { onFinish: () => setBusy(false) })
  }

  return (
    <AppLayout>
      <Head title={t('dashboard', kind === 'chat' ? 'coupon_page_chat_title' : 'coupon_page_contact_title')} />
      <div className="mx-auto max-w-md space-y-4">
        <div className="rounded-2xl border border-[#b4cbf2] bg-white p-5">
          <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-primary-700 text-white"><Icon size={20} aria-hidden="true" /></span>
          <h1 className="text-lg font-bold text-slate-900">{t('dashboard', kind === 'chat' ? 'coupon_page_chat_title' : 'coupon_page_contact_title')} — ৳{price}</h1>
          <p className="mt-1 text-[13px] text-slate-500">{t('dashboard', 'coupon_page_for')} <b className="text-slate-800">{target.name}</b></p>
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-[13.5px] leading-relaxed text-amber-900">
            {t('dashboard', kind === 'chat' ? 'coupon_chat_msg' : 'coupon_contact_msg').replace(':price', String(price))}
          </p>
        </div>

        {!paymentsEnabled || gateways.length === 0 ? (
          <p className="rounded-xl bg-slate-100 p-3 text-sm text-slate-600">{t('dashboard', 'coupon_payments_off')}</p>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="mb-2 text-sm font-semibold text-slate-800">{t('dashboard', 'coupon_choose_gateway')}</p>
            <div className="space-y-2">
              {gateways.map(g => (
                <label key={g.id} className={cn('flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm', gw === g.id ? 'border-primary-600 bg-primary-50' : 'border-slate-200')}>
                  <input type="radio" name="gw" checked={gw === g.id} onChange={() => setGw(g.id)} />
                  <span className="font-semibold text-slate-800">{g.name}</span>
                </label>
              ))}
            </div>
            <button onClick={go} disabled={busy || !gw} className="mt-4 h-11 w-full rounded-xl bg-primary-700 text-sm font-bold text-white hover:bg-primary-800 disabled:opacity-60">
              {t('dashboard', 'coupon_continue')} · ৳{price}
            </button>
          </div>
        )}

        <p className="text-center text-sm"><Link href={route('upgrade.plans')} className="font-semibold text-primary-700 hover:underline">{t('dashboard', 'coupon_or_plans')}</Link></p>
      </div>
    </AppLayout>
  )
}
