/// <reference path="../../types/ziggy.d.ts" />
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from '@inertiajs/react'
import axios from 'axios'
import { Check, CheckCheck, Mail, MessagesSquare, SmilePlus, X } from 'lucide-react'
import { cn, relativeTime } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { useToast } from '@/components/ui/Toast'

/** Same keys as App\Services\MessageStatus::REACTIONS. */
const POSITIVE = ['like', 'love', 'interested', 'thinking'] as const
const DECLINES = ['declined_profession', 'declined_education', 'declined_age', 'declined_location', 'declined_other'] as const
const EMOJI: Record<string, string> = { like: '👍', love: '❤️', interested: '🤝', thinking: '🤔' }

export const isDecline = (r?: string | null) => !!r?.startsWith('declined_')
export const reactionEmoji = (r: string) => EMOJI[r] ?? '🙏'

export interface StatusMessage { id: number; body: string | null; created_at: string; read_at: string | null; delivered?: boolean; reaction: string | null }
export interface MessageStatus { conversation_id: number | null; last: StatusMessage | null; received: StatusMessage | null }

/** WhatsApp-style ticks: ✓ sent, grey ✓✓ delivered, blue ✓✓ read. */
export function Ticks({ m, size = 15, className }: { m: { read_at?: string | null; delivered?: boolean }; size?: number; className?: string }) {
  const { t } = useTranslation()
  const key = m.read_at ? 'msg_read' : m.delivered ? 'msg_delivered' : 'msg_sent'
  const Icon = key === 'msg_sent' ? Check : CheckCheck
  return <Icon size={size} role="img" aria-label={t('dashboard', key)} className={cn('shrink-0', m.read_at ? 'text-sky-600' : 'text-slate-400', className)} />
}

/** My last message: text, then ticks or their reaction. */
export function MyMessageStatus({ last }: { last: StatusMessage }) {
  const { t } = useTranslation()
  const declined = isDecline(last.reaction)
  return (
    <div className={cn('rounded-lg p-3', declined ? 'bg-rose-50' : last.reaction ? 'bg-emerald-50' : last.read_at ? 'bg-sky-50' : 'bg-slate-50')}>
      <p className="text-xs text-slate-500">{t('dashboard', 'msg_mine')}</p>
      <p className="mt-0.5 line-clamp-2 whitespace-pre-line text-[13.5px] text-slate-700">{last.body}</p>
      <p className={cn('mt-2 flex items-center gap-1.5 text-[13px] font-semibold', last.read_at ? 'text-sky-700' : 'text-slate-500')}>
        <Ticks m={last} size={17} />
        {t('dashboard', last.read_at ? 'msg_read' : last.delivered ? 'msg_delivered' : 'msg_sent')}
        <span className="font-normal text-slate-500">· {relativeTime(last.read_at ?? last.created_at)}</span>
      </p>
      {last.reaction && (
        <p className={cn('mt-1 text-[13.5px] font-semibold', declined ? 'text-rose-700' : 'text-emerald-700')}>
          {t('dashboard', declined ? 'msg_declined' : 'msg_reacted', { reaction: `${declined ? '' : reactionEmoji(last.reaction) + ' '}${t('dashboard', `react_${last.reaction}`)}` })}
        </p>
      )}
    </div>
  )
}

/** Button + picker for reacting to a received message. */
export function ReactionButton({ messageId, reaction, onChange, className }: {
  messageId: number
  reaction?: string | null
  onChange: (r: string | null) => void
  className?: string
}) {
  const { t } = useTranslation()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const pick = async (r: string | null) => {
    setBusy(true)
    try {
      await axios.post(route('inbox.react', { messageId }), { reaction: r })
      onChange(r)
      setOpen(false)
    } catch (e) {
      toast.error((e as { response?: { data?: { message?: string } } }).response?.data?.message ?? t('common', 'error'))
    } finally {
      setBusy(false)
    }
  }

  const option = (r: string) => (
    <button key={r} type="button" disabled={busy} onClick={() => pick(r)} aria-pressed={reaction === r}
      className={cn('flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-left text-[13px] font-medium transition disabled:opacity-60',
        reaction === r ? 'border-primary-500 bg-primary-50 text-primary-800' : 'border-slate-200 text-slate-700 hover:border-primary-300')}>
      {!isDecline(r) && <span className="text-xl leading-none">{reactionEmoji(r)}</span>}
      {t('dashboard', `react_${r}`)}
    </button>
  )

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className={cn('inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-white px-3 py-1.5 text-xs font-semibold text-primary-700 hover:bg-primary-50', className)}>
        <SmilePlus size={14} />{reaction ? t('dashboard', 'react_change') : t('dashboard', 'react_btn')}
      </button>
      {open && createPortal(
        <div className="fixed inset-0 z-[95] flex items-end justify-center bg-black/50 sm:items-center" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-4 shadow-2xl sm:max-w-md sm:rounded-2xl" onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">{t('dashboard', 'react_title')}</h3>
              <button type="button" onClick={() => setOpen(false)} aria-label={t('common', 'close')} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">{POSITIVE.map(option)}</div>
            <p className="mb-2 mt-4 text-xs font-semibold text-slate-500">{t('dashboard', 'react_decline_title')}</p>
            <div className="grid grid-cols-2 gap-2">{DECLINES.map(option)}</div>
            {reaction && (
              <button type="button" disabled={busy} onClick={() => pick(null)} className="mt-4 w-full rounded-xl py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50">
                {t('dashboard', 'react_remove')}
              </button>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}

/** Profile page: did they read my message, how did they react, and my reaction to theirs. */
export function MessageStatusCard({ status, name, onCompose }: { status: MessageStatus; name: string; onCompose: () => void }) {
  const { t } = useTranslation()
  const { last, received, conversation_id } = status
  const [mine, setMine] = useState<string | null>(received?.reaction ?? null)
  if (!last && !received) return null

  const label = (r: string) => t('dashboard', `react_${r}`)
  const chat = conversation_id ? route('inbox.show', { conversationId: conversation_id }) : null

  return (
    <section className="rounded-xl border border-[#b4cbf2] bg-white p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900"><MessagesSquare size={18} className="text-[#02359e]" />{t('dashboard', 'msg_status_title')}</h2>
        {chat && <Link href={chat} className="text-[13px] font-semibold text-[#02359e] hover:underline">{t('dashboard', 'msg_open_chat')}</Link>}
      </div>
      {last && <MyMessageStatus last={last} />}
      {received && (
        <div className={cn('rounded-lg bg-[#f5f8ff] p-3', last && 'mt-2')}>
          <p className="text-xs text-slate-500">{t('dashboard', 'msg_theirs', { name })}</p>
          {received.body === null ? (
            <Link href={chat ?? '#'} className="mt-0.5 block text-[13.5px] font-semibold text-[#02359e]">{t('dashboard', 'msg_new')}</Link>
          ) : (
            <>
              <p className="mt-0.5 line-clamp-2 whitespace-pre-line text-[13.5px] text-slate-700">{received.body}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {mine && <span className="text-[13px] font-semibold text-slate-700">{t('dashboard', 'react_mine', { reaction: `${isDecline(mine) ? '' : reactionEmoji(mine) + ' '}${label(mine)}` })}</span>}
                <ReactionButton messageId={received.id} reaction={mine} onChange={setMine} />
              </div>
            </>
          )}
        </div>
      )}
      <button type="button" onClick={onCompose} className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg bg-[#02359e] px-4 text-[13.5px] font-semibold text-white hover:bg-[#022a7d]">
        <Mail size={16} />{t('dashboard', 'msg_send_again')}
      </button>
    </section>
  )
}
