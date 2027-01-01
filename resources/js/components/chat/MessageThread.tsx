/// <reference path="../../types/ziggy.d.ts" />
import { useEffect, useRef, useState } from 'react'
import { Link } from '@inertiajs/react'
import axios from 'axios'
import { ArrowLeft, MoreVertical, Flag, UserRound, AlertTriangle, ShieldAlert } from 'lucide-react'
import { cn, relativeTime } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { useScrollToBottom } from '@/hooks/useScrollToBottom'
import { ChatAvatar } from './ChatAvatar'
import { MessageBubble } from './MessageBubble'
import { TypingIndicator } from './TypingIndicator'
import { ChatInput } from './ChatInput'
import { openCompose } from './ComposeModal'
import { isIslamic, type ChatMessage, type OtherUser } from './types'

interface Props {
  conversation: { id: number }
  initialMessages: ChatMessage[]
  other: OtherUser
  myId: string
  chatOffer?: { message: string; url: string; price: number } | null
}

function sameDay(a: Date, b: Date) {
  return a.toDateString() === b.toDateString()
}

export function MessageThread({ conversation, initialMessages, other, myId, chatOffer = null }: Props) {
  const { t } = useTranslation()
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [offer, setOffer] = useState<{ message: string; url: string; price: number } | null>(chatOffer)
  const [menuOpen, setMenuOpen] = useState(false)
  // WebSocket-ready: real-time typing has no signal over polling, stays false.
  const [otherTyping] = useState(false)

  const lastIdRef = useRef(initialMessages[initialMessages.length - 1]?.id ?? 0)
  const initialIds = useRef(new Set(initialMessages.map(m => m.id)))
  const bottomRef = useScrollToBottom(messages.length)

  const islamic = isIslamic(other)
  const lastActive = other.biodata?.last_active_at
  const online = lastActive ? Date.now() - new Date(lastActive).getTime() < 5 * 60 * 1000 : false
  const status = online
    ? t('inbox', 'online')
    : lastActive
      ? t('inbox', 'last_seen', { time: relativeTime(lastActive) })
      : [other.biodata?.occupation, other.biodata?.district].filter(Boolean).join(', ')

  // Long-poll for new messages every 4s (swap for a WS subscription later).
  useEffect(() => {
    const poll = async () => {
      try {
        const { data } = await axios.get<{ messages: ChatMessage[]; states: Pick<ChatMessage, 'id' | 'read_at' | 'delivered' | 'reaction'>[] }>(
          route('inbox.poll', { conversationId: conversation.id, afterId: lastIdRef.current, states: 1 }),
        )
        const states = new Map(data.states.map(s => [s.id, s]))
        setMessages(prev => {
          // Keep the same array when nothing changed, so the thread does not re-render every poll.
          const changed = prev.some(m => { const s = states.get(m.id); return s && ((s.read_at ?? null) !== (m.read_at ?? null) || !!s.delivered !== !!m.delivered || (s.reaction ?? null) !== (m.reaction ?? null)) })
          if (!changed && !data.messages.length) return prev
          return [...prev, ...data.messages].map(m => ({ ...m, ...states.get(m.id) }))
        })
        if (data.messages.length) lastIdRef.current = data.messages[data.messages.length - 1]!.id
      } catch {
        /* transient network errors are ignored between polls */
      }
    }
    const timer = setInterval(poll, 4000)
    return () => clearInterval(timer)
  }, [conversation.id])

  const handleSend = async (text: string) => {
    setSending(true)
    setSendError(null)
    try {
      const { data } = await axios.post<ChatMessage>(
        route('inbox.send', { conversationId: conversation.id }),
        { body: text },
      )
      setMessages(prev => [...prev, data])
      lastIdRef.current = data.id
    } catch (e) {
      const d = (e as { response?: { status?: number; data?: { coupon?: string; message: string; url: string; price: number } } }).response
      if (d?.status === 402 && d.data?.coupon) setOffer({ message: d.data.message, url: d.data.url, price: d.data.price })
      else setSendError(t('inbox', 'error_send'))
    } finally {
      setSending(false)
    }
  }

  const profileUrl = route('profile.show', { registrationId: other.registration_id })

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
        <Link href={route('inbox.index')} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 md:hidden">
          <ArrowLeft size={18} />
        </Link>
        <ChatAvatar gender={other.gender} islamic={islamic} size="lg" />
        <div className="min-w-0 flex-1">
          <Link href={profileUrl} className="block truncate text-sm font-semibold text-slate-900 hover:text-primary-600">
            {other.name}
          </Link>
          <p className="flex items-center gap-1.5 truncate text-xs text-slate-400">
            {online && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
            {status}
          </p>
        </div>

        {/* Action menu */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen(o => !o)}
            aria-label={t('inbox', 'more')}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <MoreVertical size={18} />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-10 z-20 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                <Link href={profileUrl} className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                  <UserRound size={15} className="text-slate-400" />
                  {t('inbox', 'view_profile')}
                </Link>
                <Link href={profileUrl} className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                  <Flag size={15} className="text-slate-400" />
                  {t('inbox', 'report')}
                </Link>
                <Link href={profileUrl} className="flex items-center gap-2 px-3 py-2 text-sm text-rose-600 hover:bg-rose-50">
                  <ShieldAlert size={15} />
                  {t('inbox', 'block')}
                </Link>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Safety notice */}
      <div className="flex items-start gap-2 border-b border-amber-100 bg-amber-50 px-4 py-2">
        <AlertTriangle size={13} className="mt-0.5 shrink-0 text-amber-500" />
        <p className="text-xs text-amber-700">{t('inbox', 'safety_notice')}</p>
      </div>

      {/* Messages */}
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-slate-50/50 px-4 py-4">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <ChatAvatar gender={other.gender} islamic={islamic} size="lg" />
            <p className="mt-3 text-sm font-medium text-slate-500">{t('inbox', 'start_greeting')}</p>
          </div>
        )}

        {messages.map((msg, i) => {
          const prev = messages[i - 1]
          const showDate = !prev || !sameDay(new Date(prev.created_at), new Date(msg.created_at))
          const label = (() => {
            const d = new Date(msg.created_at)
            const now = new Date()
            const yst = new Date()
            yst.setDate(now.getDate() - 1)
            if (sameDay(d, now)) return t('inbox', 'today')
            if (sameDay(d, yst)) return t('inbox', 'yesterday')
            return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
          })()
          return (
            <div key={msg.id}>
              {showDate && (
                <div className="my-3 flex justify-center">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-400">{label}</span>
                </div>
              )}
              <MessageBubble message={msg} mine={msg.sender_id === myId} animate={!initialIds.current.has(msg.id)}
                onReact={r => setMessages(all => all.map(m => (m.id === msg.id ? { ...m, reaction: r } : m)))} />
            </div>
          )
        })}

        {otherTyping && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Send error */}
      {sendError && <p className="border-t border-slate-100 px-4 pt-2 text-xs text-rose-600">{sendError}</p>}
      {offer && (
        <div className="mx-3 mb-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
          <p className="text-[13px] leading-relaxed text-amber-900">{offer.message}</p>
          <Link href={offer.url} className="mt-2 inline-flex rounded-lg bg-primary-700 px-4 py-2 text-[13px] font-semibold text-white hover:bg-primary-800">
            {t('dashboard', 'coupon_buy_btn').replace(':price', String(offer.price))}
          </Link>
        </div>
      )}

      {/* Input */}
      {!offer && <ChatInput onSend={handleSend} sending={sending} islamic={islamic} showGreetings={messages.length === 0} onGift={() => openCompose(other.registration_id, other.name)} />}
    </div>
  )
}
