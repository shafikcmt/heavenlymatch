import { useState } from 'react'
import { Head, router, useForm } from '@inertiajs/react'
import AdminLayout from '@/layouts/AdminLayout'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'

interface Referrer { referrer_id: string; name: string; referred: number; members: number; earned: number; pending: number }
interface Member { registration_id: string; name: string; referrer_id: string; referrer_name: string; joined_at: string | null; is_member: boolean; commission: number }
interface Props {
  settings: { percent: number; enabled: boolean }
  totals: { referred: number; earned: number; pending: number }
  referrers: Referrer[]
  members: Member[]
}

export default function Referrals({ settings, totals, referrers, members }: Props) {
  const { locale } = useTranslation()
  const bn = locale === 'bn'
  const L = (b: string, e: string) => (bn ? b : e)
  const [tab, setTab] = useState<'referrers' | 'members'>('referrers')
  const { data, setData, put, processing } = useForm({ percent: String(settings.percent), enabled: settings.enabled })
  const money = (n: number) => `৳${n.toLocaleString('en-US')}`
  const save = (e: React.FormEvent) => { e.preventDefault(); put(route('admin.referrals.update'), { preserveScroll: true }) }
  const settle = (id: string) => {
    if (confirm(L(`${id}-এর সব বাকি কমিশন "পরিশোধ হয়েছে" করবেন?`, `Mark all pending commission of ${id} as paid?`)))
      router.post(route('admin.referrals.settle'), { referrer_id: id }, { preserveScroll: true })
  }

  return (
    <AdminLayout>
      <Head title={L('রেফারেল', 'Referrals')} />
      <div className="space-y-5">
        <h1 className="text-2xl font-bold text-slate-900">{L('রেফারেল প্রোগ্রাম', 'Referral programme')}</h1>

        <form onSubmit={save} className="flex flex-wrap items-end gap-4 rounded-2xl border border-slate-200 bg-white p-4">
          <label className="block">
            <span className="text-sm font-semibold text-slate-700">{L('কমিশন (%)', 'Commission (%)')}</span>
            <input type="number" min={0} max={100} step="0.5" value={data.percent} onChange={e => setData('percent', e.target.value)}
              className="mt-1 block w-32 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>
          <label className="flex items-center gap-2 pb-2 text-sm font-medium text-slate-700">
            <input type="checkbox" checked={data.enabled} onChange={e => setData('enabled', e.target.checked)} /> {L('প্রোগ্রাম চালু', 'Programme enabled')}
          </label>
          <Button type="submit" disabled={processing}>{L('সেভ করুন', 'Save')}</Button>
          <p className="basis-full text-xs text-slate-500">{L('বদলালে শুধু নতুন পেমেন্টে প্রযোজ্য হবে; আগের কমিশন যেমন ছিল তেমনই থাকবে।', 'Applies to new payments only; commissions already earned keep their rate.')}</p>
        </form>

        <div className="grid grid-cols-3 gap-3">
          {[[L('রেফারে যুক্ত সদস্য', 'Referred members'), String(totals.referred)], [L('মোট কমিশন', 'Total commission'), money(totals.earned)], [L('পরিশোধ বাকি', 'Pending payout'), money(totals.pending)]].map(([l, v]) => (
            <div key={l} className="rounded-2xl border border-slate-200 bg-white p-3.5 text-center">
              <p className="text-xl font-extrabold text-slate-900">{v}</p><p className="text-xs text-slate-500">{l}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          {([['referrers', L('যারা রেফার করেছে', 'Referrers')], ['members', L('রেফারে যুক্ত সদস্য', 'Referred members')]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={cn('rounded-full px-4 py-1.5 text-sm font-semibold', tab === k ? 'bg-primary-700 text-white' : 'bg-slate-100 text-slate-600')}>{l}</button>
          ))}
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          {tab === 'referrers' ? (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>
                <th className="px-4 py-2.5">{L('রেফারকারী', 'Referrer')}</th><th className="px-4 py-2.5">{L('যুক্ত করেছে', 'Referred')}</th>
                <th className="px-4 py-2.5">{L('সদস্য হয়েছে', 'Became members')}</th><th className="px-4 py-2.5">{L('মোট আয়', 'Earned')}</th>
                <th className="px-4 py-2.5">{L('বাকি', 'Pending')}</th><th />
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {referrers.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">—</td></tr>}
                {referrers.map(r => (
                  <tr key={r.referrer_id}>
                    <td className="px-4 py-2.5"><p className="font-semibold text-slate-900">{r.name}</p><p className="text-xs text-slate-500">{r.referrer_id}</p></td>
                    <td className="px-4 py-2.5 font-bold">{r.referred} {L('জন', '')}</td>
                    <td className="px-4 py-2.5">{r.members} {L('জন', '')}</td>
                    <td className="px-4 py-2.5">{money(r.earned)}</td>
                    <td className="px-4 py-2.5 font-semibold text-amber-700">{money(r.pending)}</td>
                    <td className="px-4 py-2.5 text-right">{r.pending > 0 && <Button size="sm" onClick={() => settle(r.referrer_id)}>{L('পরিশোধ হয়েছে', 'Mark paid')}</Button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>
                <th className="px-4 py-2.5">{L('সদস্য', 'Member')}</th><th className="px-4 py-2.5">{L('রেফার করেছে', 'Referred by')}</th>
                <th className="px-4 py-2.5">{L('যোগদান', 'Joined')}</th><th className="px-4 py-2.5">{L('সদস্যপদ', 'Membership')}</th><th className="px-4 py-2.5">{L('কমিশন', 'Commission')}</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {members.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">—</td></tr>}
                {members.map(m => (
                  <tr key={m.registration_id}>
                    <td className="px-4 py-2.5"><p className="font-semibold text-slate-900">{m.name}</p><p className="text-xs text-slate-500">{m.registration_id}</p></td>
                    <td className="px-4 py-2.5"><p>{m.referrer_name}</p><p className="text-xs text-slate-500">{m.referrer_id}</p></td>
                    <td className="px-4 py-2.5">{m.joined_at}</td>
                    <td className={cn('px-4 py-2.5 font-semibold', m.is_member ? 'text-emerald-600' : 'text-slate-400')}>{m.is_member ? L('সদস্য', 'Member') : L('ফ্রি', 'Free')}</td>
                    <td className="px-4 py-2.5">{money(m.commission)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminLayout>
  )
}
