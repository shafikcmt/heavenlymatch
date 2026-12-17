/// <reference path="../../types/ziggy.d.ts" />
import type { CompletionData } from '@/types'
import { useTranslation } from '@/lib/i18n'
import { ProfileCompletionWidget } from './ProfileCompletionWidget'
import { ModeMatchesWidget, PremiumMembersWidget } from './DailyMatchesWidget'
import { MembershipWidget } from './MembershipWidget'
import { MessagesWidget } from './MessagesWidget'
import { ShortlistWidget } from './ShortlistWidget'
import { ProfileViewsWidget } from './ProfileViewsWidget'
import { ActivityFeedWidget } from './ActivityFeedWidget'
import type {
  ActivityItem,
  DashStats,
  Membership,
  ProfileCard,
  RecentConvo,
  ShortlistPerson,
  ViewDay,
} from './types'

interface Props {
  stats: DashStats
  islamicPicks: ProfileCard[]
  generalPicks: ProfileCard[]
  premiumMembers: ProfileCard[]
  completion: CompletionData | null
  completeness: number
  membership: Membership
  conversations: RecentConvo[]
  shortlist: ShortlistPerson[]
  viewsByDay: ViewDay[]
  activity: ActivityItem[]
  myId: string
  userMode: string
}

/**
 * Bento grid dashboard — CSS Grid (1 / 2 / 4 cols), dense flow. Membership leads
 * the grid, followed by the two mode carousels (Islamic / General). The carousel
 * matching the user's own mode links to normal Search; the opposite one links to
 * the explicit opposite-mode browse (search.opposite).
 */
export function DashboardBento({
  stats,
  islamicPicks,
  generalPicks,
  premiumMembers,
  completion,
  completeness,
  membership,
  conversations,
  shortlist,
  viewsByDay,
  activity,
  myId,
  userMode,
}: Props) {
  const { t } = useTranslation()

  const islamicHref = route('search.islamic')
  const generalHref = route('search.general')

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:grid-flow-row-dense">
      <MembershipWidget membership={membership} index={0} />
      <ModeMatchesWidget matches={islamicPicks} title={t('common', 'islamic_profiles')} seeAllHref={islamicHref} index={1} />
      <PremiumMembersWidget members={premiumMembers} index={2} />
      <ModeMatchesWidget matches={generalPicks} title={t('common', 'general_profiles')} seeAllHref={generalHref} index={2} />
      <ProfileCompletionWidget completion={completion} fallbackPct={completeness} index={3} />
      <MessagesWidget conversations={conversations} unread={stats.messages_unread} myId={myId} index={4} />
      <ActivityFeedWidget items={activity} index={5} />
      <ShortlistWidget count={stats.shortlisted_count} people={shortlist} index={6} />
      <ProfileViewsWidget days={viewsByDay} total={stats.profile_views} index={7} />
    </div>
  )
}
