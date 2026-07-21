import { useState } from 'react'
import { Search } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { ConversationItem } from './ConversationItem'
import type { ConversationSummary } from './types'

export function ConversationList({
  conversations,
  myId,
  activeId,
}: {
  conversations: ConversationSummary[]
  myId: string
  activeId?: number
}) {
  const { t } = useTranslation()
  const [q, setQ] = useState('')

  const query = q.trim().toLowerCase()
  const filtered = query
    ? conversations.filter(c => (c.other_participant?.name ?? '').toLowerCase().includes(query))
    : conversations

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-slate-100 p-3">
        <h2 className="mb-2 px-1 text-lg font-bold text-slate-900">{t('inbox', 'title')}</h2>
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder={t('inbox', 'search_ph')}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-primary-500/20"
          />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-400">{t('inbox', 'no_conversations')}</p>
        ) : (
          filtered.map(c => <ConversationItem key={c.id} convo={c} myId={myId} active={c.id === activeId} />)
        )}
      </div>
    </div>
  )
}
