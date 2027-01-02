import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Gift as GiftIcon, Send, ShoppingBag } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { toBnDigits } from '@/lib/eduOptions'
import { useToast } from '@/components/ui/Toast'
import { MyMessageStatus, type StatusMessage } from './reactions'

interface GiftItem { id: number; emoji: string; name_en: string; name_bn: string; price: number; owned: number; pending: number }
interface Gateway { id: number; name: string; instructions: string | null }
interface Target { id: string; name: string }

const csrf = () => decodeURIComponent((document.cookie.match(/XSRF-TOKEN=([^;]+)/) ?? [])[1] ?? '')
async function api(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-XSRF-TOKEN': csrf(), 'X-Requested-With': 'XMLHttpRequest' },
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(json.message ?? 'Error'), { data: json, status: res.status })
  return json
}

/** Open from anywhere: window.dispatchEvent(new CustomEvent('open-compose', { detail: { id, name } })) */
export function openCompose(id: string, name: string) {
  window.dispatchEvent(new CustomEvent('open-compose', { detail: { id, name } }))
}

/** Runs `fn` when a message to this member is sent from the compose window. Returns the unsubscribe function. */
export function onMessageSent(id: string, fn: () => void) {
  const on = (e: Event) => { if ((e as CustomEvent<string>).detail === id) fn() }
  window.addEventListener('message-sent', on)
  return () => window.removeEventListener('message-sent', on)
}

export default function ComposeModal() {
  const { t, locale } = useTranslation()
  const toast = useToast()
  const [target, setTarget] = useState<Target | null>(null)
  const [body, setBody] = useState('')
  const [gifts, setGifts] = useState<GiftItem[]>([])
  const [gateways, setGateways] = useState<Gateway[]>([])
  const [giftId, setGiftId] = useState<number | null>(null)
  const [buying, setBuying] = useState<GiftItem | null>(null)
  const [buy, setBuy] = useState({ sender_number: '', trx_id: '', gateway_name: '' })
  const [busy, setBusy] = useState(false)
  const [offer, setOffer] = useState<{ message: string; url: string; price: number } | null>(null)

  const [last, setLast] = useState<StatusMessage | null>(null)

  const close = () => { setTarget(null); setLast(null); setBody(''); setGiftId(null); setBuying(null); setOffer(null) }
  const loadGifts = () => api(route('compose.gifts'), 'GET').then(d => { setGifts(d.gifts); setGateways(d.gateways) }).catch(() => {})

  useEffect(() => {
    const on = (e: Event) => { setTarget((e as CustomEvent<Target>).detail); loadGifts() }
    window.addEventListener('open-compose', on)
    return () => window.removeEventListener('open-compose', on)
  }, [])

  // My last message and its ticks; refreshed while the window is open.
  const targetId = target?.id
  const loadStatus = (id: string) => api(route('compose.status', { target: id }), 'GET').then(d => setLast(d.last)).catch(() => {})
  useEffect(() => {
    if (!targetId) return
    loadStatus(targetId)
    const timer = setInterval(() => loadStatus(targetId), 6000)
    return () => clearInterval(timer)
  }, [targetId])

  if (!target) return null
  const gname = (g: GiftItem) => (locale === 'bn' ? g.name_bn : g.name_en)
  const suggestions = [1, 2, 3, 4, 5].map(n => t('dashboard', `sug_${n}`))

  const send = async () => {
    setBusy(true)
    try {
      await api(route('compose.send'), 'POST', { target_id: target.id, body, gift_id: giftId })
      toast.success(t('dashboard', 'compose_sent'))
      window.dispatchEvent(new CustomEvent('message-sent', { detail: target.id }))
      // Stay open, so the ticks of the message just sent are visible.
      setBody(''); setGiftId(null); setOffer(null)
      await loadStatus(target.id)
      loadGifts()
    } catch (e) {
      const d = (e as { data?: { coupon?: string; message: string; url: string; price: number } }).data
      if (d?.coupon) setOffer({ message: d.message, url: d.url, price: d.price })
      else toast.error((e as Error).message)
    } finally { setBusy(false) }
  }

  const submitBuy = async () => {
    if (!buying) return
    setBusy(true)
    try {
      await api(route('compose.purchase', { gift: buying.id }), 'POST', buy)
      toast.success(t('dashboard', 'gift_purchase_sent'))
      setBuying(null); setBuy({ sender_number: '', trx_id: '', gateway_name: '' }); loadGifts()
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 sm:items-center" onClick={close}>
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-4 shadow-2xl sm:max-w-md sm:rounded-2xl" onClick={e => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">{t('dashboard', 'compose_title').replace(':name', target.name)}</h3>
          <button onClick={close} aria-label={t('common', 'close')} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
        </div>

        {!buying ? (
          <>
            {last && <div className="mb-3"><MyMessageStatus last={last} /></div>}
            <textarea value={body} onChange={e => setBody(e.target.value)} rows={3} maxLength={2000} placeholder={t('dashboard', 'compose_ph')}
              className="w-full resize-none rounded-xl border border-slate-300 p-3 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20" />

            <p className="mb-1.5 mt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{t('dashboard', 'compose_suggest')}</p>
            <div className="-mx-1 mb-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {suggestions.map(s => (
                <button key={s} type="button" onClick={() => setBody(s)} className="max-w-[220px] shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs text-slate-700 hover:border-primary-400">
                  {s}
                </button>
              ))}
            </div>

            {gifts.length > 0 && (
              <>
                <p className="mb-1.5 mt-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400"><GiftIcon size={13} />{t('dashboard', 'compose_gift')}</p>
                <div className="grid grid-cols-3 gap-2">
                  {gifts.map(g => {
                    const selected = giftId === g.id
                    const has = g.owned > 0
                    return (
                      <button key={g.id} type="button"
                        onClick={() => (has ? setGiftId(selected ? null : g.id) : setBuying(g))}
                        className={`rounded-xl border p-2 text-center transition active:scale-95 ${selected ? 'border-primary-500 bg-primary-50' : 'border-slate-200 hover:border-primary-300'}`}>
                        <div className="text-3xl leading-none">{g.emoji}</div>
                        <div className="mt-1 truncate text-[11px] font-medium text-slate-700">{gname(g)}</div>
                        {has ? (
                          <div className="mt-1 text-[10.5px] font-semibold text-emerald-600">{t('dashboard', 'gift_owned').replace(':n', locale === 'bn' ? toBnDigits(g.owned) : String(g.owned))}</div>
                        ) : (
                          <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                            <ShoppingBag size={10} />{t('dashboard', 'gift_buy')} ৳{g.price}
                          </div>
                        )}
                        {g.pending > 0 && <div className="mt-0.5 text-[9px] text-slate-400">{t('dashboard', 'gift_pending').replace(':n', String(g.pending))}</div>}
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            {offer && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="text-[13px] leading-relaxed text-amber-900">{offer.message}</p>
                <a href={offer.url} className="mt-2 inline-flex rounded-lg bg-primary-700 px-4 py-2 text-[13px] font-semibold text-white hover:bg-primary-800">
                  {t('dashboard', 'coupon_buy_btn').replace(':price', String(offer.price))}
                </a>
              </div>
            )}

            <button type="button" onClick={send} disabled={busy || (!body.trim() && !giftId)}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-bold text-white hover:bg-primary-700 disabled:opacity-50">
              <Send size={16} />{t('dashboard', 'compose_send')}
            </button>
          </>
        ) : (
          <div>
            <div className="mb-2 flex items-center gap-3"><span className="text-4xl">{buying.emoji}</span>
              <div><div className="font-semibold">{gname(buying)}</div><div className="text-sm text-amber-700">৳{buying.price}</div></div></div>
            <p className="mb-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">{t('dashboard', 'gift_pay_note').replace(':price', `৳${buying.price}`)}</p>
            {gateways.map(gw => (
              <label key={gw.id} className="mb-1.5 flex cursor-pointer gap-2 rounded-lg border border-slate-200 p-2 text-xs">
                <input type="radio" name="gw" checked={buy.gateway_name === gw.name} onChange={() => setBuy({ ...buy, gateway_name: gw.name })} />
                <span><b>{gw.name}</b>{gw.instructions && <span className="block whitespace-pre-line text-slate-500">{gw.instructions}</span>}</span>
              </label>
            ))}
            <input value={buy.sender_number} onChange={e => setBuy({ ...buy, sender_number: e.target.value })} placeholder={t('dashboard', 'gift_sender')} className="mb-2 mt-2 w-full rounded-xl border border-slate-300 p-2.5 text-sm" />
            <input value={buy.trx_id} onChange={e => setBuy({ ...buy, trx_id: e.target.value })} placeholder={t('dashboard', 'gift_trx')} className="mb-3 w-full rounded-xl border border-slate-300 p-2.5 text-sm" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setBuying(null)} className="flex-1 rounded-xl border border-slate-300 py-2.5 text-sm">{t('common', 'back')}</button>
              <button type="button" onClick={submitBuy} disabled={busy || !buy.sender_number || !buy.trx_id} className="flex-1 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-white disabled:opacity-50">{t('dashboard', 'gift_submit')}</button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
