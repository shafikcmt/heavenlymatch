/// <reference path="../../../types/ziggy.d.ts" />
import { Head, Link, router } from '@inertiajs/react'
import { useState } from 'react'
import AdminLayout from '@/layouts/AdminLayout'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/lib/i18n'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import { cn } from '@/lib/utils'
import { Plus, Pencil, Trash2, Copy, Star, Gem } from 'lucide-react'

interface Plan {
  id: number
  name: string
  slug: string
  duration_months: number
  price: number
  currency: string | null
  badge: string | null
  color_hex: string | null
  is_popular: boolean
  is_active: boolean
  contact_view_limit: number
  message_limit: number
  profile_boost_hours: number
  priority_placement: boolean
  family_support: boolean
  payments_count: number
  subscribers_count: number
}

interface Group {
  name: string
  plans: Plan[]
}

type T = (ns: string, k: string) => string

function durationLabel(months: number, t: T): string {
  if (months === 12) return t('admin', 'plan_year_1')
  if (months > 12 && months % 12 === 0) return t('admin', 'plan_years').replace(':n', String(months / 12))
  return t('admin', 'plan_months').replace(':n', String(months))
}

interface Carryover { enabled: boolean; window_days: number; cap: number }

function CarryoverCard({ initial }: { initial: Carryover }) {
  const { t } = useTranslation()
  const [v, setV] = useState(initial)
  const [saving, setSaving] = useState(false)
  const save = (next: Carryover) => {
    setV(next)
    setSaving(true)
    router.post(route('admin.membership-plans.carryover'), { ...next }, { preserveScroll: true, preserveState: true, onFinish: () => setSaving(false) })
  }
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-slate-900">{t('admin', 'carryover_title')}</p>
          <p className="mt-0.5 text-xs text-slate-500">{t('admin', 'carryover_desc')}</p>
        </div>
        <button type="button" role="switch" aria-checked={v.enabled} onClick={() => save({ ...v, enabled: !v.enabled })}
          className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors', v.enabled ? 'bg-emerald-500' : 'bg-slate-300')}>
          <span className={cn('inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform', v.enabled ? 'translate-x-6' : 'translate-x-1')} />
        </button>
      </div>
      {v.enabled && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-semibold text-slate-600">{t('admin', 'carryover_window')}
            <input type="number" min={0} value={v.window_days} onChange={e => setV({ ...v, window_days: Number(e.target.value) })} onBlur={() => save(v)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <span className="font-normal text-slate-400">{t('admin', 'carryover_window_hint')}</span>
          </label>
          <label className="text-xs font-semibold text-slate-600">{t('admin', 'carryover_cap')}
            <input type="number" min={0} value={v.cap} onChange={e => setV({ ...v, cap: Number(e.target.value) })} onBlur={() => save(v)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <span className="font-normal text-slate-400">{t('admin', 'carryover_cap_hint')}</span>
          </label>
        </div>
      )}
      {saving && <p className="mt-2 text-xs text-slate-400">…</p>}
    </div>
  )
}

export default function MembershipPlansIndex({ groups, carryover }: { groups: Group[]; carryover: Carryover }) {
  const { t } = useTranslation()
  const [list, setList] = useState<Group[]>(groups)
  const [confirmDel, setConfirmDel] = useState<Plan | null>(null)
  const [deleting, setDeleting] = useState(false)

  const patchPlan = (id: number, patch: Partial<Plan>) =>
    setList(prev => prev.map(g => ({ ...g, plans: g.plans.map(p => (p.id === id ? { ...p, ...patch } : p)) })))

  function toggle(plan: Plan) {
    patchPlan(plan.id, { is_active: !plan.is_active }) // optimistic
    router.patch(route('admin.membership-plans.toggle', plan.id), {}, {
      preserveScroll: true,
      preserveState: true,
      onError: () => patchPlan(plan.id, { is_active: plan.is_active }),
    })
  }

  function duplicate(plan: Plan) {
    router.post(route('admin.membership-plans.duplicate', plan.id))
  }

  function doDelete() {
    if (!confirmDel) return
    const id = confirmDel.id
    setDeleting(true)
    router.delete(route('admin.membership-plans.destroy', id), {
      preserveScroll: true,
      onSuccess: () => setList(prev =>
        prev.map(g => ({ ...g, plans: g.plans.filter(p => p.id !== id) })).filter(g => g.plans.length > 0),
      ),
      onFinish: () => { setDeleting(false); setConfirmDel(null) },
    })
  }

  const canDelete = (p: Plan) => p.payments_count === 0 && p.subscribers_count === 0

  return (
    <AdminLayout>
      <Head title={t('admin', 'plans_title')} />
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{t('admin', 'plans_title')}</h1>
            <p className="text-sm text-slate-500">{t('admin', 'plans_subtitle')}</p>
          </div>
          <Link href={route('admin.membership-plans.create')}>
            <Button size="sm"><Plus size={15} /> {t('admin', 'plan_add')}</Button>
          </Link>
        </div>

        <CarryoverCard initial={carryover} />

        {list.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-16 text-center">
            <Gem size={36} className="mx-auto mb-3 text-slate-300" />
            <p className="text-sm text-slate-400">{t('admin', 'plans_empty')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {list.map(group => (
              <div key={group.name} className="rounded-2xl border border-slate-200 bg-white p-5">
                {/* Group header */}
                <div className="mb-4 flex items-center gap-2">
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/5"
                    style={{ backgroundColor: group.plans[0]?.color_hex ?? '#4F46E5' }}
                  />
                  <h3 className="font-semibold text-slate-900">{group.name}</h3>
                  <span className="text-xs text-slate-400">({group.plans.length})</span>
                </div>

                {/* Duration rows */}
                <div className="space-y-2">
                  {group.plans.map(p => (
                    <div
                      key={p.id}
                      className={cn('rounded-xl border p-3', p.is_active ? 'border-slate-200' : 'border-slate-100 bg-slate-50/50')}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-semibold text-slate-800">{durationLabel(p.duration_months, t)}</span>
                            {p.is_popular && (
                              <span className="inline-flex items-center gap-0.5 rounded-full border border-gold-300 bg-gold-100 px-1.5 py-0.5 text-[10px] font-semibold text-gold-700">
                                <Star size={9} className="fill-gold-500 text-gold-600" /> {p.badge || t('admin', 'plan_popular_label')}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            ৳{p.price.toLocaleString('en-BD')} · {t('admin', 'plan_subscribers').replace(':count', String(p.subscribers_count))}
                          </p>
                        </div>

                        {/* Active toggle */}
                        <button
                          type="button"
                          role="switch"
                          aria-checked={p.is_active}
                          aria-label={t('admin', 'plan_active')}
                          onClick={() => toggle(p)}
                          className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors', p.is_active ? 'bg-emerald-500' : 'bg-slate-300')}
                        >
                          <span className={cn('inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform', p.is_active ? 'translate-x-6' : 'translate-x-1')} />
                        </button>
                      </div>

                      {/* Actions */}
                      <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-2.5">
                        <Link href={route('admin.membership-plans.edit', p.id)} className="flex-1">
                          <Button variant="outline" size="sm" className="w-full"><Pencil size={13} /> {t('admin', 'plan_edit')}</Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => duplicate(p)}
                          title={t('admin', 'plan_duplicate')}
                          aria-label={t('admin', 'plan_duplicate')}
                        >
                          <Copy size={13} />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!canDelete(p)}
                          title={!canDelete(p) ? t('admin', 'plan_delete_blocked') : ''}
                          onClick={() => setConfirmDel(p)}
                          className={cn(canDelete(p) && 'border-red-200 text-red-600 hover:bg-red-50')}
                          aria-label={t('admin', 'plan_delete')}
                        >
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!confirmDel}
        title={t('admin', 'plan_delete_title')}
        body={t('admin', 'plan_delete_confirm').replace(':name', confirmDel ? `${confirmDel.name} — ${durationLabel(confirmDel.duration_months, t)}` : '')}
        confirmLabel={t('admin', 'plan_delete')}
        cancelLabel={t('common', 'cancel') || 'Cancel'}
        loading={deleting}
        onConfirm={doDelete}
        onClose={() => setConfirmDel(null)}
      />
    </AdminLayout>
  )
}
