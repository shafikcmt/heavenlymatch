/// <reference path="../../../types/ziggy.d.ts" />
import { Head, router } from '@inertiajs/react'
import { useState } from 'react'
import AdminLayout from '@/layouts/AdminLayout'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { ShieldAlert } from 'lucide-react'

interface Member {
  registration_id: string; user_id: number | null; name: string; mobile: string | null; email: string | null
  total: number; rejected: number; approved: number; pending: number
  flagged_at: string; admin_noted_at: string | null; admin_note: string | null
}

export default function ContactRequestsIndex({ members, warnAfter, flagAfter }: { members: Member[]; warnAfter: number; flagAfter: number }) {
  const { t } = useTranslation()
  const [notes, setNotes] = useState<Record<string, string>>(() => Object.fromEntries(members.map(m => [m.registration_id, m.admin_note ?? ''])))
  const save = (id: string) => router.post(route('admin.contact-requests.note', { ownerId: id }), { admin_note: notes[id] ?? '' }, { preserveScroll: true })

  return (
    <AdminLayout>
      <Head title={t('admin', 'cf_title')} />
      <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900"><ShieldAlert size={20} />{t('admin', 'cf_title')}</h1>
          <p className="mt-1 text-sm text-slate-500">{t('admin', 'cf_hint').replace(':flag', String(flagAfter)).replace(':warn', String(warnAfter))}</p>
        </div>

        {members.length === 0 ? (
          <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">{t('admin', 'cf_empty')}</p>
        ) : members.map(m => (
          <div key={m.registration_id} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[15px] font-bold text-slate-900">{m.name} <span className="font-mono text-xs font-medium text-slate-400">{m.registration_id}</span></p>
                <p className="text-xs text-slate-500">{[m.mobile, m.email].filter(Boolean).join(' · ')}</p>
              </div>
              <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-bold', m.admin_noted_at ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')}>
                {t('admin', m.admin_noted_at ? 'cf_followed' : 'cf_not_followed')}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
              <span className="rounded-lg bg-red-50 px-2.5 py-1 text-red-700">{t('admin', 'cf_rejected')}: {m.rejected}</span>
              <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-700">{t('admin', 'cf_approved')}: {m.approved}</span>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-600">{t('admin', 'cf_pending')}: {m.pending}</span>
            </div>
            <label className="mt-3 block text-xs font-semibold text-slate-600">{t('admin', 'cf_note')}
              <textarea rows={2} maxLength={1000} value={notes[m.registration_id] ?? ''} onChange={e => setNotes(n => ({ ...n, [m.registration_id]: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none" />
            </label>
            <button type="button" onClick={() => save(m.registration_id)} className="mt-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white">{t('admin', 'cf_save')}</button>
          </div>
        ))}
      </div>
    </AdminLayout>
  )
}
