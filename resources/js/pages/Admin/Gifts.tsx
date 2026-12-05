/// <reference path="../../types/ziggy.d.ts" />
import { Head, router, useForm } from '@inertiajs/react'
import AdminLayout from '@/layouts/AdminLayout'
import { Button } from '@/components/ui/Button'
import { Check, X, Trash2 } from 'lucide-react'

interface Gift { id: number; emoji: string; name_en: string; name_bn: string; price: number | string; is_active: boolean; sort_order: number }
interface Purchase {
  id: number; amount: number | string; status: string; gateway_name: string | null; sender_number: string | null; trx_id: string | null; created_at: string
  gift: { emoji: string; name_en: string } | null; registration: { registration_id: string; name: string } | null
}

const inp = 'rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm'

function GiftRow({ g }: { g: Gift }) {
  const f = useForm({ emoji: g.emoji, name_en: g.name_en, name_bn: g.name_bn, price: String(g.price), sort_order: String(g.sort_order), is_active: g.is_active })
  return (
    <tr className="border-t">
      <td className="p-2"><input className={`${inp} w-16 text-center text-xl`} value={f.data.emoji} onChange={e => f.setData('emoji', e.target.value)} /></td>
      <td className="p-2"><input className={inp} value={f.data.name_en} onChange={e => f.setData('name_en', e.target.value)} /></td>
      <td className="p-2"><input className={inp} value={f.data.name_bn} onChange={e => f.setData('name_bn', e.target.value)} /></td>
      <td className="p-2"><input className={`${inp} w-24`} type="number" value={f.data.price} onChange={e => f.setData('price', e.target.value)} /></td>
      <td className="p-2"><input className={`${inp} w-16`} type="number" value={f.data.sort_order} onChange={e => f.setData('sort_order', e.target.value)} /></td>
      <td className="p-2"><input type="checkbox" checked={f.data.is_active} onChange={e => f.setData('is_active', e.target.checked)} /></td>
      <td className="flex gap-2 p-2">
        <Button size="sm" onClick={() => f.put(route('admin.gifts.update', { id: g.id }), { preserveScroll: true })} disabled={f.processing}>Save</Button>
        <button onClick={() => confirm('Delete this gift?') && router.delete(route('admin.gifts.destroy', { id: g.id }), { preserveScroll: true })} className="text-red-600"><Trash2 size={16} /></button>
      </td>
    </tr>
  )
}

export default function Gifts({ gifts, purchases }: { gifts: Gift[]; purchases: Purchase[] }) {
  const add = useForm({ emoji: '', name_en: '', name_bn: '', price: '', sort_order: '0', is_active: true })
  const review = (id: number, action: 'approve' | 'reject') => router.post(route('admin.gift-purchases.review', { id }), { action }, { preserveScroll: true })

  return (
    <AdminLayout>
      <Head title="Gifts" />
      <div className="space-y-8 p-4 sm:p-6">
        <section>
          <h1 className="mb-3 text-xl font-bold text-slate-900">Gift emoji catalogue</h1>
          <div className="overflow-x-auto rounded-xl border bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr><th className="p-2">Emoji</th><th className="p-2">Name (EN)</th><th className="p-2">Name (BN)</th><th className="p-2">Price ৳</th><th className="p-2">Order</th><th className="p-2">Active</th><th className="p-2" /></tr>
              </thead>
              <tbody>
                {gifts.map(g => <GiftRow key={g.id} g={g} />)}
                <tr className="border-t bg-emerald-50/50">
                  <td className="p-2"><input className={`${inp} w-16 text-center text-xl`} value={add.data.emoji} onChange={e => add.setData('emoji', e.target.value)} placeholder="🎁" /></td>
                  <td className="p-2"><input className={inp} value={add.data.name_en} onChange={e => add.setData('name_en', e.target.value)} placeholder="Name" /></td>
                  <td className="p-2"><input className={inp} value={add.data.name_bn} onChange={e => add.setData('name_bn', e.target.value)} placeholder="নাম" /></td>
                  <td className="p-2"><input className={`${inp} w-24`} type="number" value={add.data.price} onChange={e => add.setData('price', e.target.value)} placeholder="Price" /></td>
                  <td className="p-2"><input className={`${inp} w-16`} type="number" value={add.data.sort_order} onChange={e => add.setData('sort_order', e.target.value)} /></td>
                  <td className="p-2" />
                  <td className="p-2"><Button size="sm" disabled={add.processing} onClick={() => add.post(route('admin.gifts.store'), { preserveScroll: true, onSuccess: () => add.reset() })}>Add</Button></td>
                </tr>
              </tbody>
            </table>
          </div>
          {Object.values(add.errors)[0] && <p className="mt-2 text-sm text-red-600">{Object.values(add.errors)[0]}</p>}
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold text-slate-900">Gift purchases</h2>
          <div className="overflow-x-auto rounded-xl border bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr><th className="p-2">User</th><th className="p-2">Gift</th><th className="p-2">Amount</th><th className="p-2">Gateway / Number</th><th className="p-2">Trx ID</th><th className="p-2">Status</th><th className="p-2" /></tr>
              </thead>
              <tbody>
                {purchases.length === 0 && <tr><td colSpan={7} className="p-4 text-center text-slate-400">No purchases yet.</td></tr>}
                {purchases.map(p => (
                  <tr key={p.id} className="border-t">
                    <td className="p-2">{p.registration?.name} <span className="text-xs text-slate-400">{p.registration?.registration_id}</span></td>
                    <td className="p-2">{p.gift?.emoji} {p.gift?.name_en}</td>
                    <td className="p-2">৳{p.amount}</td>
                    <td className="p-2">{p.gateway_name} {p.sender_number}</td>
                    <td className="p-2 font-mono text-xs">{p.trx_id}</td>
                    <td className="p-2"><span className={p.status === 'pending' ? 'font-semibold text-amber-600' : 'text-slate-500'}>{p.status}</span></td>
                    <td className="p-2">
                      {p.status === 'pending' && (
                        <div className="flex gap-2">
                          <button onClick={() => review(p.id, 'approve')} className="rounded bg-emerald-600 p-1.5 text-white" title="Approve"><Check size={14} /></button>
                          <button onClick={() => review(p.id, 'reject')} className="rounded bg-red-600 p-1.5 text-white" title="Reject"><X size={14} /></button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminLayout>
  )
}
