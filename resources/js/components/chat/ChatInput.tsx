import { useState } from 'react'
import { Send, Gift, Smile } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { useAutoResizeTextarea } from '@/hooks/useAutoResizeTextarea'

const EMOJIS = ['🙂', '😊', '🤲', '❤️', '👍', '😅', '🌸', '☪️', '✨', '🕌', '🙏', '💐']
// Same suggestions as the profile message popup (dashboard.sug_1..5) so both entry points match.
const GREETING_KEYS = ['sug_1', 'sug_2', 'sug_3', 'sug_4', 'sug_5'] as const

interface Props {
  onSend: (text: string) => void
  sending: boolean
  islamic?: boolean
  /** Show suggested greetings (e.g. when the thread is empty). */
  showGreetings?: boolean
  /** Opens the same gift picker used from the profile message button. */
  onGift?: () => void
}

export function ChatInput({ onSend, sending, islamic, showGreetings, onGift }: Props) {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [waliCc, setWaliCc] = useState(false)
  const textareaRef = useAutoResizeTextarea(text)

  const canSend = text.trim().length > 0 && !sending

  const submit = () => {
    if (!canSend) return
    onSend(text.trim())
    setText('')
    setEmojiOpen(false)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  const showPrompts = (showGreetings || text.trim() === '') && !sending

  return (
    <div className="border-t border-slate-200 bg-white p-3">
      {/* Suggested greetings */}
      {showPrompts && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {GREETING_KEYS.map(k => {
            const g = t('dashboard', k)
            return (
              <button
                key={k}
                type="button"
                onClick={() => setText(g)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
              >
                {g}
              </button>
            )
          })}
        </div>
      )}

      <div className="flex items-end gap-2">
        {/* Send a gift (same picker as the profile message button) */}
        {onGift && (
          <button
            type="button"
            onClick={onGift}
            className="flex shrink-0 flex-col items-center rounded-xl px-1 text-amber-700 transition-colors hover:bg-amber-50"
          >
            <Gift size={28} aria-hidden="true" />
            <span className="whitespace-nowrap text-[10.5px] font-semibold leading-tight">{t('dashboard', 'compose_gift')}</span>
          </button>
        )}

        {/* Textarea + emoji */}
        <div className="relative flex-1">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder={t('inbox', 'type_placeholder')}
            className="block w-full resize-none rounded-2xl border border-slate-300 bg-white py-2 pl-4 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500/20"
          />
          <button
            type="button"
            onClick={() => setEmojiOpen(o => !o)}
            aria-label={t('inbox', 'emoji')}
            className="absolute bottom-2 right-2 rounded-full p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <Smile size={18} />
          </button>

          {emojiOpen && (
            <div className="absolute bottom-11 right-0 z-20 grid grid-cols-6 gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg">
              {EMOJIS.map(e => (
                <button
                  key={e}
                  type="button"
                  onClick={() => { setText(prev => prev + e); setEmojiOpen(false) }}
                  className="rounded-lg p-1.5 text-lg transition-colors hover:bg-slate-100"
                >
                  {e}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Send */}
        <button
          type="button"
          onClick={submit}
          disabled={!canSend}
          aria-label={t('inbox', 'send')}
          className={cn(
            'mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-fast',
            canSend
              ? 'bg-primary-600 text-white shadow-sm hover:bg-primary-700 active:scale-95'
              : 'cursor-not-allowed bg-slate-100 text-slate-400',
          )}
        >
          <Send size={16} />
        </button>
      </div>

      {/* Islamic mode: Wali CC (UI preference — pending guardian-CC backend) */}
      {islamic && (
        <label className="mt-2 flex w-fit items-center gap-2 text-xs text-slate-500" title={t('inbox', 'wali_cc_hint')}>
          <input
            type="checkbox"
            checked={waliCc}
            onChange={e => setWaliCc(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-300 text-primary-600 focus:ring-primary-500/30"
          />
          {t('inbox', 'wali_cc')}
        </label>
      )}
    </div>
  )
}
