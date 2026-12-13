import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { router } from '@inertiajs/react'
import { Phone, MessageCircle, Mail, Copy, X, Lock, Check, Clock } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/utils'

export interface ContactQuota { credits?: number; limit: number; used: number; unlimited: boolean; remaining: number | null }
interface Contact { key: string; value: string; kind: 'phone' | 'whatsapp' | 'email'; locked?: boolean }
interface Group { owner: 'self' | 'guardian'; title: string | null; subtitle: string | null; locked: boolean; contacts: Contact[] }

const csrf = () => decodeURIComponent((document.cookie.match(/XSRF-TOKEN=([^;]+)/) ?? [])[1] ?? '')

/**
 * "Contact details" button. Free users are sent to the plans page; members see the
 * contact in a window and each new profile uses one of the plan's contact views.
 */
export default function ContactButton({
  registrationId, quota, className, children, viewed, inline,
}: { registrationId: string; quota: ContactQuota | null; className?: string; children?: React.ReactNode; viewed?: boolean; inline?: boolean }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [data, setData] = useState<{ name: string; groups: Group[]; quota: ContactQuota; notice?: string; request?: string } | null>(null)

  const open = async (silent = false) => {
    if (!quota) { router.visit(route('upgrade.plans')); return }
    setBusy(true)
    try {
      const res = await fetch(route('profile.contact', { registrationId }), {
        method: 'POST',
        headers: { Accept: 'application/json', 'X-XSRF-TOKEN': csrf(), 'X-Requested-With': 'XMLHttpRequest' },
        credentials: 'same-origin',
      })
      const json = await res.json().catch(() => ({}))
      if (res.status === 402) {
        if (json.limit_reached) toast.error(t('dashboard', 'contact_limit_reached'))
        router.visit(json.url ?? route('upgrade.plans'))   // free members land on the coupon page, which explains the price
        return
      }
      if (!res.ok) throw new Error(json.message ?? 'Error')
      setData(json)
      if (!silent && !json.request) router.reload({ only: ['contactQuota'] })
    } catch (e) { if (!silent) toast.error((e as Error).message) } finally { setBusy(false) }
  }

  // Already-viewed profiles: contact details stay open permanently (no click, no quota use).
  useEffect(() => { if (viewed && quota) open(true) }, [viewed, registrationId]) // eslint-disable-line react-hooks/exhaustive-deps

  const copy = (v: string) => { navigator.clipboard?.writeText(v); toast.success(t('dashboard', 'contact_copied')) }
  const icon = (k: Contact['kind']) => k === 'email' ? <Mail size={16} /> : k === 'whatsapp' ? <MessageCircle size={16} /> : <Phone size={16} />
  const href = (c: Contact) => c.kind === 'email' ? `mailto:${c.value}` : c.kind === 'whatsapp' ? `https://wa.me/${c.value.replace(/\D/g, '')}` : `tel:${c.value}`

  const panelBody = data && (
    <>
            <p className="mb-3 text-sm font-semibold text-slate-800">{data.name}</p>
            {data.notice ? (
              <p className="flex items-start gap-2 rounded-xl border border-[#b4cbf2] bg-[#f5f8ff] p-3.5 text-[14px] leading-relaxed text-slate-700"><Clock size={16} className="mt-0.5 shrink-0 text-[#02359e]" />{data.notice}</p>
            ) : data.groups.length === 0 ? (
              <p className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-500"><Lock size={15} />{t('dashboard', 'contact_none')}</p>
            ) : (
              <div className="max-h-[60vh] space-y-3 overflow-y-auto">
                {data.groups.map(g => (
                  <section key={g.owner} className={cn('overflow-hidden rounded-2xl border', g.locked ? 'border-slate-200 bg-slate-50' : 'border-[#b4cbf2] bg-white')}>
                    {/* Box header: whose contacts these are */}
                    <header className={cn('flex items-center justify-between gap-2 px-3.5 py-2', g.locked ? 'bg-slate-100' : 'bg-[#edf3fe]')}>
                      <p className={cn('text-[13px] font-bold', g.locked ? 'text-slate-500' : 'text-[#02359e]')}>
                        {t('dashboard', g.owner === 'self' ? 'contact_group_self' : 'contact_group_guardian')}
                        {g.title && <span className="ml-1 font-semibold text-slate-700">· {g.title}{g.subtitle ? ` (${g.subtitle})` : ''}</span>}
                      </p>
                      {g.locked && <span className="flex shrink-0 items-center gap-1 text-[11px] text-slate-400"><Lock size={11} />{t('dashboard', 'contact_locked')}</span>}
                    </header>
                    {/* All of this person's contacts live inside the one box */}
                    <ul className="divide-y divide-slate-100">
                      {g.contacts.map(c => (
                        <li key={c.key} className="flex items-center gap-3 px-3.5 py-2.5">
                          <span className={c.locked ? 'text-slate-400' : 'text-[#02359e]'}>{icon(c.kind)}</span>
                          <div className="min-w-0 flex-1">
                            <div className={cn('text-[11px] font-medium', c.locked ? 'text-slate-400' : 'text-slate-500')}>{t('dashboard', `contact_${c.key}`)}</div>
                            {c.locked
                              ? <span className="block select-none truncate text-[15px] font-bold text-slate-500 blur-[5px]" aria-hidden>{c.value}</span>
                              : <a href={href(c)} className="block truncate text-[15px] font-bold text-slate-900">{c.value}</a>}
                          </div>
                          {c.locked
                            ? <Lock size={15} className="text-slate-400" />
                            : <button onClick={() => copy(c.value)} aria-label={t('dashboard', 'contact_copy')} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><Copy size={16} /></button>}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
            {data.notice ? null : data.quota.unlimited ? (
              <p className="mt-3 text-center text-xs text-emerald-600">{t('dashboard', 'contact_unlimited')}</p>
            ) : data.quota.limit > 0 && (
              <p className="mt-3 text-center text-xs text-slate-500">
                {t('dashboard', 'contact_left').replace(':n', String(data.quota.remaining)).replace(':limit', String(data.quota.limit))}
              </p>
            )}
            {!data.notice && (data.quota.credits ?? 0) > 0 && (
              <p className="mt-1 text-center text-xs font-semibold text-emerald-700">
                {t('dashboard', 'contact_credits_left').replace(':n', String(data.quota.credits))}
              </p>
            )}
    </>
  )

  if (viewed) {
    if (!inline) {
      // Action-bar button keeps its place: shows "contacted" and jumps to the open details.
      return (
        <button type="button" className={className}
          onClick={() => document.getElementById('contact-details-open')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>
          <Check size={17} />{t('dashboard', 'contact_done')}
        </button>
      )
    }
    if (!data) return null
    return (
      <section id="contact-details-open" className="rounded-2xl border border-[#b4cbf2] bg-white p-4 shadow-sm">
        <h3 className="mb-3 text-base font-bold text-[#02359e]">{t('dashboard', 'contact_details')}</h3>
        {panelBody}
      </section>
    )
  }

  return (
    <>
      <button type="button" onClick={() => open()} disabled={busy} className={className}>
        {children ?? (viewed
          ? <><Check size={17} />{t('dashboard', 'contact_view_again')}</>
          : <><Phone size={17} />{t('dashboard', 'contact_now')}</>)}
      </button>

      {data && createPortal(
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 sm:items-center" onClick={() => setData(null)}>
          <div className="w-full rounded-t-2xl bg-white p-4 shadow-2xl sm:max-w-sm sm:rounded-2xl" onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#02359e]">{t('dashboard', 'contact_details')}</h3>
              <button onClick={() => setData(null)} aria-label={t('common', 'close')} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            {panelBody}
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
