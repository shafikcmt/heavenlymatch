/// <reference path="../../../types/ziggy.d.ts" />
import { Head, router, useForm } from '@inertiajs/react'
import { useState } from 'react'
import AdminLayout from '@/layouts/AdminLayout'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Pencil, Plus, Trash2, Ticket } from 'lucide-react'

interface Pack {
  id: number; name: string; profile_count: number; price: number; description: string | null
  is_popular: boolean; is_active: boolean; sort_order: number; sold: number
}

const EMPTY = { name: '', profile_count: 1, price: 0, description: '', is_popular: false, is_active: true, sort_order: 0 }

export default function ContactPacksIndex({ packs, creditsOutstanding }: { packs: Pack[]; creditsOutstanding: number }) {
  const { t } = useTranslation()
  const [editing, setEditing] = useState<Pack | null>(null)
  const form = useForm({ ...EMPTY })

  const startEdit = (p: Pack | null) => {
    setEditing(p)
    form.clearErrors()
    form.setData(p
      ? { name: p.name, profile_count: p.profile_count, price: p.price, description: p.description ?? '', is_popular: p.is_popular, is_active: p.is_active, sort_order: p.sort_order }
      : { ...EMPTY })
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const opts = { preserveScroll: true, onSuccess: () => startEdit(null) }
    if (editing) form.put(route('admin.contact-packs.update', editing.id), opts)
    else form.post(route('admin.contact-packs.store'), opts)
  }

  const field = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none'

  return (
    <AdminLayout>
      <Head title={t('admin', 'packs_title')} />
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900"><Ticket size={20} />{t('admin', 'packs_title')}</h1>
          <p className="mt-1 text-sm text-slate-500">{t('admin', 'packs_subtitle')}</p>
          <p className="mt-1 text-xs font-semibold text-slate-600">{t('admin', 'pack_outstanding').replace(':n', String(creditsOutstanding))}</p>
        </div>

        <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-6">
          <label className="sm:col-span-2 text-xs font-semibold text-slate-600">{t('admin', 'pack_name')}
            <input className={field} value={form.data.name} onChange={e => form.setData('name', e.target.value)} placeholder="5 Profiles" />
            {form.errors.name && <span className="text-red-600">{form.errors.name}</span>}
          </label>
          <label className="text-xs font-semibold text-slate-600">{t('admin', 'pack_profiles')}
            <input type="number" min={1} className={field} value={form.data.profile_count} onChange={e => form.setData('profile_count', Number(e.target.value))} />
            {form.errors.profile_count && <span className="text-red-600">{form.errors.profile_count}</span>}
          </label>
          <label className="text-xs font-semibold text-slate-600">{t('admin', 'pack_price')}
            <input type="number" min={0} step="0.01" className={field} value={form.data.price} onChange={e => form.setData('price', Number(e.target.value))} />
            {form.errors.price && <span className="text-red-600">{form.errors.price}</span>}
          </label>
          <label className="text-xs font-semibold text-slate-600">{t('admin', 'pack_sort')}
            <input type="number" min={0} className={field} value={form.data.sort_order} onChange={e => form.setData('sort_order', Number(e.target.value))} />
          </label>
          <div className="flex items-end gap-3 text-xs font-semibold text-slate-600">
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.data.is_popular} onChange={e => form.setData('is_popular', e.target.checked)} />{t('admin', 'pack_popular')}</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.data.is_active} onChange={e => form.setData('is_active', e.target.checked)} />{t('admin', 'pack_active')}</label>
          </div>
          <label className="sm:col-span-5 text-xs font-semibold text-slate-600">{t('admin', 'pack_desc')}
            <input className={field} value={form.data.description} onChange={e => form.setData('description', e.target.value)} />
          </label>
          <div className="flex items-end gap-2">
            <Button type="submit" size="sm" isLoading={form.processing}>{editing ? t('admin', 'pack_save') : <><Plus size={14} /> {t('admin', 'pack_add')}</>}</Button>
            {editing && <Button type="button" size="sm" variant="outline" onClick={() => startEdit(null)}>✕</Button>}
          </div>
        </form>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {packs.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">{t('admin', 'pack_none')}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {packs.map(p => (
                <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900">{p.name} {p.is_popular && <span className="text-amber-500">★</span>}</p>
                    <p className="text-xs text-slate-500">
                      {p.profile_count} {t('admin', 'pack_profiles')} · ৳{p.price.toLocaleString('en-BD')} · {t('admin', 'pack_sold').replace(':n', String(p.sold))}
                    </p>
                  </div>
                  <button type="button" onClick={() => router.patch(route('admin.contact-packs.toggle', p.id), {}, { preserveScroll: true })}
                    className={cn('rounded-full px-3 py-1 text-xs font-bold', p.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500')}>
                    {p.is_active ? t('admin', 'pack_active') : '—'}
                  </button>
                  <button type="button" onClick={() => startEdit(p)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label={t('admin', 'pack_edit')}><Pencil size={16} /></button>
                  <button type="button" onClick={() => confirm(t('admin', 'pack_confirm_delete')) && router.delete(route('admin.contact-packs.destroy', p.id), { preserveScroll: true })}
                    className="rounded-lg p-2 text-red-500 hover:bg-red-50" aria-label={t('admin', 'pack_delete')}><Trash2 size={16} /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </AdminLayout>
  )
}
