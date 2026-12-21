/// <reference path="../../../types/ziggy.d.ts" />
import { Head } from '@inertiajs/react'
import AppLayout from '@/layouts/AppLayout'
import { useTranslation } from '@/lib/i18n'
import { ChatLayout } from '@/components/chat/ChatLayout'
import { ConversationList } from '@/components/chat/ConversationList'
import { MessageThread } from '@/components/chat/MessageThread'
import type { ChatMessage, ConversationSummary, OtherUser } from '@/components/chat/types'

interface Props {
  conversation: { id: number }
  messages: ChatMessage[]
  other: OtherUser
  myId: string
  chatOffer?: { message: string; url: string; price: number } | null
  conversations: ConversationSummary[]
}

export default function Thread({ conversation, messages, other, myId, chatOffer, conversations }: Props) {
  const { t } = useTranslation()

  return (
    <AppLayout>
      <Head title={t('inbox', 'chat_with').replace(':name', other.name)} />

      <ChatLayout
        hasActive
        sidebar={<ConversationList conversations={conversations} myId={myId} activeId={conversation.id} />}
      >
        <MessageThread conversation={conversation} initialMessages={messages} other={other} myId={myId} chatOffer={chatOffer ?? null} />
      </ChatLayout>
    </AppLayout>
  )
}
