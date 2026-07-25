import { cn, relativeTime } from '@/lib/utils'
import type { ChatMessage } from './types'

/**
 * A single chat bubble. Sent messages are rose (right-aligned, tail top-right);
 * received are slate (left-aligned, tail top-left). New messages slide + fade in.
 */
export function MessageBubble({
  message,
  mine,
  animate,
}: {
  message: ChatMessage
  mine: boolean
  animate?: boolean
}) {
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
        <p className={cn('mt-1 text-xs text-slate-400', mine ? 'text-right' : 'text-left')}>
          {relativeTime(message.created_at)}
        </p>
      </div>
    </div>
  )
}
