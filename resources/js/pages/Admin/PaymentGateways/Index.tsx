/// <reference path="../../../types/ziggy.d.ts" />
import { Head, Link, router } from '@inertiajs/react'
import { useState } from 'react'
import AdminLayout from '@/layouts/AdminLayout'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/lib/i18n'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import { cn } from '@/lib/utils'
import { Plus, Pencil, Trash2, Star, CreditCard } from 'lucide-react'

interface Gateway {
  id: number
  name: string
  slug: string
  type: string
  checkout_url: string | null
  merchant_id: string | null
  is_active: boolean
  is_default: boolean
  sort_order: number
  payments_count: number
}

const TYPE_STYLES: Record<string, string> = {
  manual:     'bg-slate-100 text-slate-600',
  bkash:      'bg-pink-100 text-pink-700',
  nagad:      'bg-orange-100 text-orange-700',
  sslcommerz: 'bg-blue-100 text-blue-700',
  stripe:     'bg-violet-100 text-violet-700',
  redirect:   'bg-teal-100 text-teal-700',
}

export default function PaymentGatewaysIndex({ gateways }: { gateways: Gateway[] }) {
  const { t } = useTranslation()
  const [list, setList] = useState<Gateway[]>(gateways)
  const [confirmDel, setConfirmDel] = useState<Gateway | null>(null)
  const [deleting, setDeleting] = useState(false)

  function toggle(gw: Gateway) {
    // Optimistic flip — revert on error.
    setList(prev => prev.map(g => (g.id === gw.id ? { ...g, is_active: !g.is_active } : g)))
    router.patch(route('admin.payment-gateways.toggle', gw.id), {}, {
      preserveScroll: true,
      preserveState: true,
      onError: () => setList(prev => prev.map(g => (g.id === gw.id ? { ...g, is_active: gw.is_active } : g))),
    })
  }

  function doDelete() {
    if (!confirmDel) return
    const id = confirmDel.id
    setDeleting(true)
    router.delete(route('admin.payment-gateways.destroy', id), {
      preserveScroll: true,
      onSuccess: () => setList(prev => prev.filter(g => g.id !== id)),
      onFinish: () => { setDeleting(false); setConfirmDel(null) },
    })
  }

  return (
    <AdminLayout>
      <Head title={t('admin', 'gateways_title')} />
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{t('admin', 'gateways_title')}</h1>
            <p className="text-sm text-slate-500">{t('admin', 'gateways_subtitle')}</p>
          </div>
          <Link href={route('admin.payment-gateways.create')}>
            <Button size="sm"><Plus size={15} /> {t('admin', 'gateway_add')}</Button>
          </Link>
        </div>

        {list.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-16 text-center">
            <CreditCard size={36} className="mx-auto mb-3 text-slate-300" />
            <p className="text-sm text-slate-400">{t('admin', 'gateways_empty')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {list.map(gw => (
              <div key={gw.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate font-semibold text-slate-900">{gw.name}</h3>
                      {gw.is_default && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                          <Star size={10} /> {t('admin', 'gateway_default_label')}
                        </span>
                      )}
                    </div>
                    <span className={cn('mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium capitalize', TYPE_STYLES[gw.type] ?? 'bg-slate-100 text-slate-600')}>
                      {gw.type}
                    </span>
                  </div>

                  {/* Active toggle */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={gw.is_active}
                    aria-label={t('admin', 'gateway_active')}
                    onClick={() => toggle(gw)}
                    className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors', gw.is_active ? 'bg-emerald-500' : 'bg-slate-300')}
                  >
                    <span className={cn('inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform', gw.is_active ? 'translate-x-6' : 'translate-x-1')} />
                  </button>
                </div>

                {/* Credential preview */}
                <p className="mt-3 truncate text-xs text-slate-400">
                  {gw.merchant_id || gw.checkout_url || t('admin', 'gateway_no_credentials')}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {t('admin', 'gateway_txn_count').replace(':count', String(gw.payments_count))}
                </p>

                {/* Actions */}
                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                  <Link href={route('admin.payment-gateways.edit', gw.id)} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full"><Pencil size={14} /> {t('admin', 'gateway_edit')}</Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={gw.payments_count > 0}
                    title={gw.payments_count > 0 ? t('admin', 'gateway_delete_has_history') : ''}
                    onClick={() => setConfirmDel(gw)}
                    className={cn(gw.payments_count === 0 && 'border-red-200 text-red-600 hover:bg-red-50')}
                    aria-label={t('admin', 'gateway_delete')}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!confirmDel}
        title={t('admin', 'gateway_delete_title')}
        body={t('admin', 'gateway_delete_confirm').replace(':name', confirmDel?.name ?? '')}
        confirmLabel={t('admin', 'gateway_delete')}
        cancelLabel={t('common', 'cancel') || 'Cancel'}
        loading={deleting}
        onConfirm={doDelete}
        onClose={() => setConfirmDel(null)}
      />
    </AdminLayout>
  )
}
