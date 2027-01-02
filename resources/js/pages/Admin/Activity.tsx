/// <reference path="../../types/ziggy.d.ts" />
import { Head, Link, router } from '@inertiajs/react'
import { useState } from 'react'
import { Activity as ActivityIcon, Check, Download, Mail, MessageCircle, Phone, Search } from 'lucide-react'
import AdminLayout from '@/layouts/AdminLayout'
import { useTranslation } from '@/lib/i18n'
import { toBnDigits } from '@/lib/eduOptions'
import { cn } from '@/lib/utils'

interface Member {
  registration_id: string; name: string; email: string | null; mobile: string | null; whatsapp: string | null
  joined: string; last_seen: string; inactive_days: number; active_days: number; account_status: string
  biodata_id: number | null; biodata_status: string | null; contacted_at: string | null; note: string | null
}
interface Page { data: Member[]; total: number; links: { url: string | null; label: string; active: boolean }[] }
type Filter = 'all' | 'active' | '30' | '60' | '90' | 'closed'

const FILTERS: Filter[] = ['30', '60', '90', 'closed', 'active', 'all']
const intl = (n: string) => { const d = n.replace(/\D/g, ''); return d.startsWith('01') ? `88${d}` : d }

function Row({ m }: { m: Member }) {
  const { t, locale } = useTranslation()
  const [note, setNote] = useState(m.note ?? '')
  const [busy, setBusy] = useState(false)
  const n = (v: number | string) => (locale === 'bn' ? toBnDigits(v) : String(v))
  const date = (iso: string) => new Date(iso).toLocaleDateString(locale === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  const post = (url: string, data: Record<string, string> = {}) =>
    router.post(url, data, { preserveScroll: true, onStart: () => setBusy(true), onFinish: () => setBusy(false) })
  const close = () => {
    const ask = t('admin', 'activity_close_confirm', { name: m.name })
    if (confirm(m.contacted_at ? ask : `${t('admin', 'activity_close_nocontact')}\n\n${ask}`)) post(route('admin.biodatas.hide', { id: m.biodata_id! }))
  }
  const link = 'inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-[13px] font-semibold text-slate-700 hover:bg-slate-50'

  return (
    <li className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={route('admin.users.show', { id: m.registration_id })} className="block truncate font-semibold text-slate-900 hover:text-primary-700">{m.name}</Link>
          <p className="text-xs text-slate-500"><span className="font-mono">{m.registration_id}</span> · {t('admin', 'activity_joined')} {date(m.joined)}</p>
        </div>
        <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-xs font-bold',
          m.inactive_days >= 90 ? 'bg-red-50 text-red-700' : m.inactive_days >= 30 ? 'bg-amber-50 text-amber-800' : 'bg-primary-50 text-primary-700')}>
          {m.inactive_days < 1 ? t('admin', 'activity_today') : t('admin', 'activity_days_ago', { n: n(m.inactive_days) })}
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg bg-slate-50 px-3 py-2"><dt className="text-xs text-slate-500">{t('admin', 'activity_last')}</dt><dd className="font-semibold text-slate-800">{date(m.last_seen)}</dd></div>
        <div className="rounded-lg bg-slate-50 px-3 py-2"><dt className="text-xs text-slate-500">{t('admin', 'activity_days')}</dt><dd className="font-semibold text-slate-800">{t('admin', 'activity_n_days', { n: n(m.active_days) })}</dd></div>
      </dl>

      <div className="mt-3 flex flex-wrap gap-2">
        {m.mobile && <a href={`tel:${m.mobile}`} className={link}><Phone size={14} />{t('admin', 'activity_call')} <span className="font-normal text-slate-500">{m.mobile}</span></a>}
        {m.whatsapp && <a href={`https://wa.me/${intl(m.whatsapp)}`} target="_blank" rel="noreferrer" className={link}><MessageCircle size={14} />WhatsApp</a>}
        {m.email && <a href={`mailto:${m.email}`} className={link}><Mail size={14} />{t('admin', 'activity_email')}</a>}
      </div>

      <div className="mt-3 flex gap-2">
        <input value={note} onChange={e => setNote(e.target.value)} maxLength={500} aria-label={t('admin', 'activity_note')} placeholder={t('admin', 'activity_note')}
          className="h-9 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm" />
        <button type="button" disabled={busy} onClick={() => post(route('admin.activity.contacted', { registrationId: m.registration_id }), { note })}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-primary-600 px-3 text-[13px] font-semibold text-white hover:bg-primary-700 disabled:opacity-60"><Check size={14} />{t('admin', 'activity_mark')}</button>
      </div>
      <div className="mt-2 flex min-h-9 items-center justify-between gap-3">
        <p className="text-xs text-slate-500">{m.contacted_at && t('admin', 'activity_contacted_on', { date: date(m.contacted_at) })}</p>
        {m.biodata_status === 'approved' ? (
          <button type="button" disabled={busy} onClick={close} className="h-9 shrink-0 rounded-lg border border-red-200 px-3 text-[13px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">{t('admin', 'activity_close')}</button>
        ) : m.biodata_status === 'hidden' ? (
          <span className="flex shrink-0 items-center gap-2 text-xs font-semibold text-slate-500">{t('admin', 'activity_closed')}
            <button type="button" disabled={busy} onClick={() => post(route('admin.biodatas.unhide', { id: m.biodata_id! }))} className="h-9 rounded-lg border border-primary-200 px-3 text-[13px] font-semibold text-primary-700 hover:bg-primary-50 disabled:opacity-60">{t('admin', 'activity_reopen')}</button>
          </span>
        ) : <span className="text-xs text-slate-500">{t('admin', 'activity_not_live')}</span>}
      </div>
    </li>
  )
}

export default function Activity({ members, counts, filter, search }: { members: Page; counts: Record<Filter, number>; filter: Filter; search: string }) {
  const { t, locale } = useTranslation()
  const [q, setQ] = useState(search)
  const go = (f: Filter, s = q) => router.get(route('admin.activity.index'), { filter: f, ...(s ? { search: s } : {}) }, { preserveState: true })

  return (
    <AdminLayout>
      <Head title={t('admin', 'activity_title')} />
      <div className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900"><ActivityIcon size={20} />{t('admin', 'activity_title')}</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">{t('admin', 'activity_hint')}</p>
          <p className="mt-1 text-xs text-slate-500">{t('admin', 'activity_days')}: {t('admin', 'activity_days_hint')}</p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {FILTERS.map(f => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => go(f)}
              className={cn('rounded-xl border px-3 py-2.5 text-left', filter === f ? 'border-primary-600 bg-primary-50' : 'border-slate-200 bg-white hover:border-slate-300')}>
              <span className="block text-xl font-extrabold text-slate-900">{locale === 'bn' ? toBnDigits(counts[f]) : counts[f]}</span>
              <span className={cn('block text-xs font-medium', filter === f ? 'text-primary-700' : 'text-slate-500')}>{t('admin', `activity_f_${f}`)}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <form onSubmit={e => { e.preventDefault(); go(filter) }} className="relative min-w-0 flex-1 basis-60">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="search" value={q} onChange={e => setQ(e.target.value)} aria-label={t('admin', 'activity_search')} placeholder={t('admin', 'activity_search')} className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm" />
          </form>
          <a href={route('admin.activity.export', { filter, ...(search ? { search } : {}) })} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Download size={15} />{t('admin', 'activity_export')}</a>
        </div>

        {members.data.length === 0
          ? <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">{t('admin', 'activity_empty')}</p>
          : <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">{members.data.map(m => <Row key={`${m.registration_id}-${m.contacted_at}`} m={m} />)}</ul>}

        {members.links.length > 3 && (
          <nav className="flex flex-wrap justify-center gap-1">
            {members.links.map((l, i) => l.url
              ? <Link key={i} href={l.url} className={cn('rounded-lg border px-3 py-1.5 text-sm', l.active ? 'border-primary-600 bg-primary-600 text-white' : 'border-slate-200 bg-white text-slate-600')} dangerouslySetInnerHTML={{ __html: l.label }} />
              : null)}
          </nav>
        )}
      </div>
    </AdminLayout>
  )
}
