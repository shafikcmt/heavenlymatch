export interface AuthUser {
  registration_id: string
  name: string
  gender: 'male' | 'female'
  platform_mode: 'general' | 'islamic'
  photo_visibility: 'public' | 'members_only' | 'blurred'
  account_status: 'active' | 'inactive' | 'suspended' | 'banned'
  role: string
  is_admin: boolean
  membership_status: 'free' | 'active' | 'expired' | 'cancelled'
  membership_plan: string | null
  membership_expires: string | null
  is_email_verified: boolean
  biodata_status: 'draft' | 'pending' | 'approved' | 'rejected' | 'hidden' | null
  biodata_complete: boolean
  /** Own primary photo serving URL, or null when no photo is uploaded. */
  photo_url: string | null
}

export interface Flash {
  success: string | null
  error: string | null
  warning: string | null
  info: string | null
}

export interface CompletionData {
  percentage: number
  completed_sections: string[]
  missing_sections: string[]
  next_step: number
  next_step_url: string
  can_send_interest: boolean
  can_be_publicly_listed: boolean
  has_photo: boolean
}

export type AccessStateName = 'incomplete' | 'pending' | 'rejected' | 'hidden' | 'approved'

export interface AccessState {
  has_biodata: boolean
  is_completed: boolean
  completion_percentage: number
  biodata_status: 'draft' | 'pending' | 'approved' | 'rejected' | 'hidden' | null
  approval_required: boolean
  state: AccessStateName
  can_access_matches: boolean
  can_access_search: boolean
  can_send_interest: boolean
  missing_sections: string[]
  next_step_url: string
}

export interface PageProps {
  auth: { user: AuthUser | null }
  branding?: { logo_url: string | null }
  flash: Flash
  ziggy: { location: string; url: string; port: number | null; defaults: Record<string, unknown>; routes: Record<string, unknown> }
  locale: 'en' | 'bn'
  translations: Record<string, Record<string, unknown>>
  completion: CompletionData | null
  access: AccessState | null
  unread_notifications: number
  admin_pending: AdminPending | null
  [key: string]: unknown
}

export interface AdminPending {
  payments: number
  biodatas: number
  reports: number
}

export interface ProfileCard {
  registration_id: string
  name: string
  gender: 'male' | 'female'
  age: number | null
  marital_status: string | null
  religion: string
  sect: string | null
  highest_qualification: string | null
  occupation: string | null
  occupation_category: string | null
  district: string | null
  division: string | null
  residing_country: string
  height_cm: number | null
  is_featured: boolean
  is_verified: boolean
  is_premium?: boolean
  is_boosted: boolean
  platform_mode: 'general' | 'islamic'
  photo_visibility: 'public' | 'members_only' | 'blurred'
  has_photo: boolean
  photo_url: string | null
  blurred: boolean
  completeness_score: number
  last_active_at: string | null
  match_score: number | null
  score_breakdown: Record<string, number> | null
  interest_sent?: boolean
  interest_reminders?: number
  /** When the next reminder is allowed (null = now). */
  interest_cooldown?: string | null
  /** My last message to this member. */
  message_state?: 'sent' | 'waiting' | 'read' | 'declined' | null
  /** Contact details viewed or interest accepted. */
  contacted?: boolean
  /** Active membership plan name (tier crown). */
  plan_name?: string | null
  is_shortlisted?: boolean
  /** Registered within the recent window and not yet seen by this user. */
  is_new?: boolean
  /** Whether the current logged-in user has opened this profile before.
      Absent (undefined) on endpoints that don't provide per-viewer seen state. */
  is_viewed_by_me?: boolean
}

export interface PaginatedResponse<T> {
  data: T[]
  current_page: number
  from: number | null
  last_page: number
  per_page: number
  to: number | null
  total: number
  prev_page_url: string | null
  next_page_url: string | null
  first_page_url: string
  last_page_url: string
  links: Array<{ url: string | null; label: string; active: boolean }>
}

export interface MembershipPlan {
  id: number
  name: string
  slug: string
  tier: 'free' | 'silver' | 'gold' | 'diamond'
  price_bdt: number
  duration_months: number
  contact_views_per_month: number | null
  messages_per_month: number | null
  max_shortlist: number | null
  features: string[]
  is_popular: boolean
}

export interface PaymentPlan {
  id: number
  name: string
  slug: string
  duration_months: number
  price: number
  currency: string
  badge: string | null
  is_popular: boolean
  features: string[] | null
  priority_placement: boolean
  family_support: boolean
  contact_view_limit: number
  message_limit: number
}

export interface PaymentGatewayOption {
  id: number
  name: string
  slug: string
  type: string
  merchant_id: string | null
  instructions: string | null
}

export interface SearchFilters {
  gender?: 'male' | 'female'
  age_min?: number
  age_max?: number
  religion?: string
  sect?: string
  marital_status?: string
  division?: string
  district?: string
  residing_country?: string
  height_cm_min?: number
  height_cm_max?: number
  occupation_category?: string
  income_min?: number
  income_max?: number
  highest_qualification?: string
  family_type?: string
  is_practicing?: boolean
  has_beard?: boolean
  wears_hijab?: boolean
  platform_mode?: 'general' | 'islamic'
  sort?: 'match_score' | 'newest' | 'last_active' | 'featured'
  page?: number
}
