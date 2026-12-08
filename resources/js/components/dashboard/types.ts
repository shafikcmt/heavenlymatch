import type { ProfileCard } from '@/types'

export interface DashStats {
  matches_today: number
  interests_received: number
  interests_sent: number
  profile_views: number
  messages_unread: number
  shortlisted_count: number
}

export interface Membership {
  plan_name: string | null
  status: string | null
  is_active: boolean
  expires_at: string | null
  started_at?: string | null
  contacts?: { limit: number; used: number; remaining: number | null; unlimited: boolean; credits?: number } | null
}

export interface RecentConvo {
  id: number
  other: { registration_id: string; name: string; gender: string } | null
  latest_message: { body: string; sender_id: string; created_at: string } | null
  unread_count: number
}

export interface ShortlistPerson {
  registration_id: string
  name: string
  gender: string
}

export interface ViewDay {
  label: string
  count: number
}

export interface ActivityItem {
  type: string
  title: string
  body: string
  is_read: boolean
  created_at: string
}

export type { ProfileCard }
