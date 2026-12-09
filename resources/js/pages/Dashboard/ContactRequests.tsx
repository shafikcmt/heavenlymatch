/// <reference path="../../types/ziggy.d.ts" />
import { Head, Link, router } from '@inertiajs/react'
import AppLayout from '@/layouts/AppLayout'
import { useTranslation } from '@/lib/i18n'
import { relativeTime, cn } from '@/lib/utils'
import { Check, X, UserRound } from 'lucide-react'

interface Req {
  id: number; status: 'pending' | 'approved' | 'rejected'; created_at: string
  requester: { registration_id: string; name: string; age: number | null; occupation: string | null; district: string | null }
}

export default function ContactRequests({ requests }: { requests: Req[] }) {
  const { t } = useTranslation()
  const respond = (id: number, action: 'approve' | 'reject') =>
    router.post(route('contact-requests.respond', { id }), { action }, { preserveScroll: true })

  return (
    <AppLayout>
      <Head title={t('dashboard', 'cr_title')} />
      <div className="mx-auto max-w-2xl px-4 py-6">
        <h1 className="text-xl font-bold text-slate-900">{t('dashboard', 'cr_title')}</h1>
        <p className="mt-0.5 text-sm text-slate-500">{t('dashboard', 'cr_subtitle')}</p>

        {requests.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">{t('dashboard', 'cr_empty')}</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {requests.map(r => (
              <li key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600"><UserRound size={20} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-bold text-slate-900">{r.requester.name}</p>
                    <p className="mt-0.5 text-[13px] leading-snug text-slate-600">
                      {[r.requester.occupation && `${t('dashboard', 'cr_profession')}: ${r.requester.occupation}`,
                        r.requester.age != null && `${t('dashboard', 'cr_age')}: ${r.requester.age}`,
                        r.requester.district].filter(Boolean).join(' · ')}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">{relativeTime(r.created_at)}</p>
                  </div>
                  {r.status !== 'pending' && (
                    <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold', r.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500')}>
                      {t('dashboard', r.status === 'approved' ? 'cr_status_approved' : 'cr_status_rejected')}
                    </span>
                  )}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <Link href={`/profile/${r.requester.registration_id}`} className="rounded-xl border border-[#cdbfe6] px-3.5 py-2 text-[13px] font-semibold text-[#5b2d8e] hover:bg-[#faf8fd]">
                    {t('dashboard', 'cr_view_profile')}
                  </Link>
                  {r.status === 'pending' && (
                    <>
                      <button type="button" onClick={() => respond(r.id, 'approve')}
                        className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2 text-[13px] font-bold text-white active:scale-95"><Check size={15} />{t('dashboard', 'cr_approve')}</button>
                      <button type="button" onClick={() => respond(r.id, 'reject')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-[13px] font-semibold text-slate-600 active:scale-95"><X size={15} />{t('dashboard', 'cr_reject')}</button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppLayout>
  )
}
