import type { CompletionData } from '@/types'
import { ProfileCompletionWidget } from './ProfileCompletionWidget'
import { DailyMatchesWidget } from './DailyMatchesWidget'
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
  dailyPicks: ProfileCard[]
  completion: CompletionData | null
  completeness: number
  membership: Membership
  conversations: RecentConvo[]
  shortlist: ShortlistPerson[]
  viewsByDay: ViewDay[]
  activity: ActivityItem[]
  myId: string
}

/**
 * Bento grid dashboard — CSS Grid (1 / 2 / 4 cols), dense flow. Rows:
 * completion + matches · messages + activity · membership + shortlist + views.
 */
export function DashboardBento({
  stats,
  dailyPicks,
  completion,
  completeness,
  membership,
  conversations,
  shortlist,
  viewsByDay,
  activity,
  myId,
}: Props) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:grid-flow-row-dense">
      <ProfileCompletionWidget completion={completion} fallbackPct={completeness} index={0} />
      <DailyMatchesWidget matches={dailyPicks} index={1} />
      <MessagesWidget conversations={conversations} unread={stats.messages_unread} myId={myId} index={2} />
      <ActivityFeedWidget items={activity} index={3} />
      <MembershipWidget membership={membership} stats={stats} index={4} />
      <ShortlistWidget count={stats.shortlisted_count} people={shortlist} index={5} />
      <ProfileViewsWidget days={viewsByDay} total={stats.profile_views} index={6} />
    </div>
  )
}
