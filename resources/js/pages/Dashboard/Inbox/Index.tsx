/// <reference path="../../../types/ziggy.d.ts" />
import { Head } from '@inertiajs/react'
import AppLayout from '@/layouts/AppLayout'
import { type PaginatedResponse } from '@/types'
import { useTranslation } from '@/lib/i18n'
import { MessageCircle } from 'lucide-react'
import { ChatLayout } from '@/components/chat/ChatLayout'
import { ConversationList } from '@/components/chat/ConversationList'
import type { ConversationSummary } from '@/components/chat/types'

interface Props {
  conversations: PaginatedResponse<ConversationSummary>
  myId: string
}

export default function InboxIndex({ conversations, myId }: Props) {
  const { t } = useTranslation()

  return (
    <AppLayout>
      <Head title={t('inbox', 'title')} />

      <ChatLayout hasActive={false} sidebar={<ConversationList conversations={conversations.data} myId={myId} />}>
        <div className="flex h-full flex-col items-center justify-center px-6 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50">
            <MessageCircle size={30} className="text-primary-500" />
          </div>
          <p className="font-display text-lg font-bold text-slate-900">{t('inbox', 'select_title')}</p>
          <p className="mt-1 max-w-xs text-sm text-slate-500">{t('inbox', 'select_sub')}</p>
        </div>
      </ChatLayout>
    </AppLayout>
  )
}
