/// <reference path="../../types/ziggy.d.ts" />
import { Link } from '@inertiajs/react'
import { cn, relativeTime } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { ChatAvatar } from './ChatAvatar'
import { Ticks } from './reactions'
import { isIslamic, type ConversationSummary } from './types'

export function ConversationItem({
  convo,
  myId,
  active,
}: {
  convo: ConversationSummary
  myId: string
  active: boolean
}) {
  const { t } = useTranslation()
  const other = convo.other_participant
  const preview = convo.latest_message
  const hasUnread = convo.unread_count > 0

  return (
    <Link
      href={route('inbox.show', { conversationId: convo.id })}
      preserveScroll
      className={cn(
        'flex items-center gap-3 border-l-4 px-4 py-3 transition-colors',
        active ? 'border-primary-600 bg-primary-50' : 'border-transparent hover:bg-slate-50',
      )}
    >
      <ChatAvatar gender={other?.gender} islamic={isIslamic(other)} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className={cn('truncate text-sm font-semibold', hasUnread ? 'text-slate-900' : 'text-slate-700')}>
            {other?.name ?? '—'}
          </p>
          <span className="shrink-0 text-[11px] text-slate-400">
            {preview ? relativeTime(preview.created_at) : ''}
          </span>
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          {preview && preview.sender_id === myId && <Ticks m={preview} size={14} />}
          <p className={cn('min-w-0 flex-1 truncate text-xs', hasUnread ? 'font-medium text-slate-700' : 'text-slate-400')}>
            {preview
              ? `${preview.sender_id === myId ? t('inbox', 'you_prefix') : ''}${preview.body}`
              : t('inbox', 'no_messages')}
          </p>
          {hasUnread && (
            <span className="flex min-w-[20px] shrink-0 items-center justify-center rounded-full bg-primary-600 px-1.5 text-xs font-bold text-white">
              {convo.unread_count > 9 ? '9+' : convo.unread_count}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
