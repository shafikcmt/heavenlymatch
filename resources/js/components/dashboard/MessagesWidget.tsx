/// <reference path="../../types/ziggy.d.ts" />
import { useState } from 'react'
import { Link } from '@inertiajs/react'
import axios from 'axios'
import { MessageCircle, Send, Check } from 'lucide-react'
import { cn, relativeTime } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { BentoWidget } from './BentoWidget'
import type { RecentConvo } from './types'

export function MessagesWidget({
  conversations,
  unread,
  myId,
  index,
}: {
  conversations: RecentConvo[]
  unread: number
  myId: string
  index?: number
}) {
  const { t } = useTranslation()
  const [reply, setReply] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const top = conversations[0]

  const send = async () => {
    if (!reply.trim() || !top || sending) return
    setSending(true)
    try {
      await axios.post(route('inbox.send', { conversationId: top.id }), { body: reply.trim() })
      setReply('')
      setSent(true)
      window.setTimeout(() => setSent(false), 1500)
    } catch {
      /* ignore — user can open the thread to retry */
    } finally {
      setSending(false)
    }
  }

  return (
    <BentoWidget
      title={t('dashboard', 'bento_messages_title')}
      icon={MessageCircle}
      iconClass="bg-blue-50 text-blue-600"
      span="lg:col-span-2"
      index={index}
      action={
        unread > 0 ? (
          <span className="flex min-w-[20px] items-center justify-center rounded-full bg-primary-600 px-1.5 text-xs font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : (
          <Link href={route('inbox.index')} className="text-xs font-semibold text-primary-600 hover:text-primary-700">
            {t('dashboard', 'bento_messages_all')}
          </Link>
        )
      }
    >
      {conversations.length === 0 ? (
        <div className="flex h-full min-h-[7rem] flex-col items-center justify-center text-center">
          <p className="text-sm text-slate-400">{t('dashboard', 'bento_messages_empty')}</p>
        </div>
      ) : (
        <div className="flex h-full flex-col">
          <div className="space-y-1">
            {conversations.map(c => (
              <Link
                key={c.id}
                href={route('inbox.show', { conversationId: c.id })}
                className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-slate-50"
              >
                <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', c.other?.gender === 'female' ? 'bg-rose-100' : 'bg-blue-100')}>
                  {c.other?.gender === 'female' ? '👩' : '👨'}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={cn('truncate text-sm', c.unread_count > 0 ? 'font-semibold text-slate-900' : 'font-medium text-slate-700')}>
                    {c.other?.name ?? '—'}
                  </p>
                  <p className="truncate text-xs text-slate-400">
                    {c.latest_message
                      ? `${c.latest_message.sender_id === myId ? t('inbox', 'you_prefix') : ''}${c.latest_message.body}`
                      : t('inbox', 'no_messages')}
                  </p>
                </div>
                {c.latest_message && (
                  <span className="shrink-0 text-[10px] text-slate-400">{relativeTime(c.latest_message.created_at)}</span>
                )}
              </Link>
            ))}
          </div>

          {/* Quick reply to the most recent conversation */}
          {top && (
            <div className="mt-3 flex items-center gap-2 pt-1">
              <input
                value={reply}
                onChange={e => setReply(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') send() }}
                placeholder={t('dashboard', 'bento_quick_reply', { name: top.other?.name ?? '' })}
                className="min-w-0 flex-1 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-primary-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-primary-500/20"
              />
              <button
                type="button"
                onClick={send}
                disabled={!reply.trim() || sending}
                aria-label={t('inbox', 'send')}
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all',
                  sent ? 'bg-emerald-500 text-white' : reply.trim() ? 'bg-primary-600 text-white hover:bg-primary-700 active:scale-95' : 'bg-slate-100 text-slate-400',
                )}
              >
                {sent ? <Check size={15} /> : <Send size={14} />}
              </button>
            </div>
          )}
        </div>
      )}
    </BentoWidget>
  )
}
