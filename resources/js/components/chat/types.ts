export interface ChatMessage {
  id: number
  sender_id: string
  body: string
  created_at: string
  read_at?: string | null
  delivered?: boolean
  reaction?: string | null
}

export interface ChatParticipant {
  registration_id: string
  name: string
  gender: string
  platform_mode?: string
}

export interface ConversationSummary {
  id: number
  updated_at: string
  unread_count: number
  latest_message?: { body: string; sender_id: string; created_at: string; read_at?: string | null; delivered?: boolean } | null
  other_participant?: ChatParticipant | null
}

export interface OtherUser extends ChatParticipant {
  biodata?: { occupation?: string; district?: string; last_active_at?: string | null }
}

/** True when the other user's mode means their photo is always blurred. */
export const isIslamic = (p?: { platform_mode?: string } | null): boolean =>
  p?.platform_mode === 'islamic'
