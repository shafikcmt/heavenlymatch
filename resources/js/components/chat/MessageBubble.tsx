import { cn, relativeTime } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { ReactionButton, Ticks, isDecline, reactionEmoji } from './reactions'
import type { ChatMessage } from './types'

/**
 * A single chat bubble. Sent messages are blue (right-aligned, tail top-right) with
 * read ticks; received are slate (left-aligned) and can be reacted to.
 */
export function MessageBubble({
  message,
  mine,
  animate,
  onReact,
}: {
  message: ChatMessage
  mine: boolean
  animate?: boolean
  onReact?: (r: string | null) => void
}) {
  const { t } = useTranslation()
  const r = message.reaction
  return (
    <div className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
      <div className={cn('max-w-[78%] sm:max-w-md', animate && 'hm-msg-in')}>
        <div
          className={cn(
            'whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm',
            mine
              ? 'rounded-tr-sm bg-primary-600 text-white'
              : 'rounded-tl-sm bg-slate-100 text-slate-900',
          )}
        >
          {message.body}
        </div>
        {r && (
          <p className={cn('mt-1 text-xs font-semibold', isDecline(r) ? 'text-rose-600' : 'text-emerald-700', mine ? 'text-right' : 'text-left')}>
            {!isDecline(r) && `${reactionEmoji(r)} `}{t('dashboard', `react_${r}`)}
          </p>
        )}
        <div className={cn('mt-1 flex items-center gap-1.5 text-xs text-slate-400', mine ? 'justify-end' : 'justify-start')}>
          {relativeTime(message.created_at)}
          {mine && <Ticks m={message} />}
          {!mine && onReact && <ReactionButton messageId={message.id} reaction={r} onChange={onReact} className="gap-1 border-0 bg-transparent px-1 py-1 text-[11px] font-normal text-slate-500 hover:bg-slate-100" />}
        </div>
      </div>
    </div>
  )
}
