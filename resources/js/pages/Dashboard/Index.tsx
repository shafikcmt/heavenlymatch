/// <reference path="../../types/ziggy.d.ts" />
import { Head, Link, usePage } from '@inertiajs/react'
import AppLayout from '@/layouts/AppLayout'
import { ProfileCard } from '@/components/profile/ProfileCard'
import { Button } from '@/components/ui/Button'
import { Card, CardBody } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { CountUp } from '@/components/ui/CountUp'
import type { PageProps, ProfileCard as ProfileCardType, AccessState, CompletionData } from '@/types'
import { DashboardBento } from '@/components/dashboard/DashboardBento'
import type { Membership, RecentConvo, ShortlistPerson, ViewDay, ActivityItem } from '@/components/dashboard/types'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import {
  Sparkles, Heart, Eye, MessageCircle, CheckCircle2,
  Shield, ArrowRight, Star, Circle, Mail,
  Edit, Search, User, Crown, AlertTriangle,
  ClipboardCheck, Camera, Users, Lock, Clock, Lightbulb,
} from 'lucide-react'

interface DashboardStats {
  matches_today: number
  interests_received: number
  interests_sent: number
  profile_views: number
  messages_unread: number
  shortlisted_count: number
}

interface Props {
  stats: DashboardStats
  daily_picks: ProfileCardType[]
  daily_picks_islamic?: ProfileCardType[]
  daily_picks_general?: ProfileCardType[]
  premium_members?: ProfileCardType[]
  biodata_completeness: number
  biodata_status?: string | null
  rejection_reason?: string | null
  recent_visitors: ProfileCardType[]
  is_verified: boolean
  // Bento widgets (approved users only)
  my_id?: string
  membership?: Membership
  recent_conversations?: RecentConvo[]
  recent_shortlist?: ShortlistPerson[]
  views_by_day?: ViewDay[]
  recent_activity?: ActivityItem[]
}

const SECTIONS = ['general','location','religion','education','lifestyle','family','marriage','partner','contact','review'] as const

export default function Dashboard(props: Props) {
  const { auth, completion, access } = usePage<PageProps>().props
  const user = auth.user!

  // Non-approved users get the focused onboarding / status dashboard.
  if (access && !access.can_access_matches) {
    return (
      <AppLayout>
        <Head title="Dashboard" />
        <OnboardingDashboard
          access={access}
          completion={completion}
          rejectionReason={props.rejection_reason ?? null}
          userName={user.name}
        />
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <Head title="Dashboard" />
      <DashboardBento
        stats={props.stats}
        islamicPicks={props.daily_picks_islamic ?? []}
        generalPicks={props.daily_picks_general ?? []}
        premiumMembers={props.premium_members ?? []}
        completion={completion}
        completeness={props.biodata_completeness}
        membership={props.membership ?? { plan_name: null, status: null, is_active: false, expires_at: null }}
        conversations={props.recent_conversations ?? []}
        shortlist={props.recent_shortlist ?? []}
        viewsByDay={props.views_by_day ?? []}
        activity={props.recent_activity ?? []}
        myId={props.my_id ?? ''}
        userMode={user.platform_mode ?? 'general'}
      />
    </AppLayout>
  )
}

/* ════════════════════════════════════════════════════════════════════════════
   ONBOARDING / NON-APPROVED DASHBOARD
   States: incomplete · pending · rejected · hidden
═══════════════════════════════════════════════════════════════════════════ */
function OnboardingDashboard({ access, completion, rejectionReason, userName }: {
  access: AccessState
  completion: CompletionData | null
  rejectionReason: string | null
  userName: string
}) {
  const { t, locale } = useTranslation()
  const pct = access.completion_percentage
  const firstName = userName.split(' ')[0] || userName

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {t('dashboard', 'dash_greeting', { name: firstName })} 👋
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {new Date().toLocaleDateString(locale === 'bn' ? 'bn-BD' : 'en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {access.state === 'pending'  && <PendingCard t={t} />}
      {access.state === 'rejected' && <RejectedCard t={t} reason={rejectionReason} />}
      {access.state === 'hidden'   && <HiddenCard t={t} />}

      {/* Completion card — only while there is still something to complete.
          Once submitted (pending) the status card above says it all. */}
      {(access.state === 'incomplete' || access.state === 'rejected') && (
        <CompletionCard t={t} access={access} completion={completion} pct={pct} />
      )}

      {/* Motivational tips */}
      {access.state === 'incomplete' && <TipsGrid t={t} />}

      {/* Locked-features hint */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-4">
        <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
          <Lock size={18} className="text-slate-400" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-800">{t('dashboard', 'onboard_locked_title')}</p>
          <p className="text-xs text-slate-500 mt-0.5">{t('dashboard', 'onboard_locked_desc')}</p>
        </div>
      </div>
    </div>
  )
}

function CompletionCard({ t, access, completion, pct }: {
  t: any; access: AccessState; completion: CompletionData | null; pct: number
}) {
  const started = pct > 0 || access.has_biodata
  const ctaUrl = completion?.next_step_url ?? access.next_step_url
  const barColor = pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-primary-500'

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      <div className="bg-gradient-to-br from-primary-600 to-primary-700 px-6 py-5 text-white">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Sparkles size={22} />
          </div>
          <div>
            <h2 className="text-lg font-bold leading-snug">{t('dashboard', 'onboard_title')}</h2>
            <p className="text-sm text-white/85 mt-1">{t('dashboard', 'onboard_subtitle')}</p>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-5">
        {/* Progress */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-medium text-slate-600">{t('dashboard', 'onboard_progress')}</span>
            <span className="text-sm font-bold text-slate-900">{pct}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div className={cn('h-full rounded-full transition-all', barColor)} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
          </div>
        </div>

        {/* Missing sections checklist */}
        {completion && (
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">{t('dashboard', 'dash_sections_title')}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {SECTIONS.map(section => {
                const done = completion.completed_sections.includes(section)
                const raw = t('biodata', `section_label.${section}`)
                const label = raw === `section_label.${section}` ? section : raw
                return (
                  <div key={section} className="flex items-center gap-1.5">
                    {done
                      ? <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                      : <Circle size={14} className="text-slate-300 shrink-0" />}
                    <span className={cn('text-xs', done ? 'text-slate-400 line-through' : 'text-slate-700')}>{label}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* CTA + note */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
          <Link href={ctaUrl} className="sm:w-auto">
            <Button variant="premium" size="lg" className="w-full sm:w-auto gap-1.5">
              <Edit size={16} />
              {started ? t('dashboard', 'onboard_cta_continue') : t('dashboard', 'onboard_cta_complete')}
              <ArrowRight size={16} />
            </Button>
          </Link>
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Lightbulb size={13} className="text-amber-500 shrink-0" />
            {t('dashboard', 'onboard_note')}
          </p>
        </div>
      </div>
    </div>
  )
}

function TipsGrid({ t }: { t: any }) {
  const tips = [
    { icon: ClipboardCheck, title: t('dashboard', 'onboard_tip_accurate'),  desc: t('dashboard', 'onboard_tip_accurate_desc'),  bg: 'bg-blue-50',    color: 'text-blue-600' },
    { icon: Camera,         title: t('dashboard', 'onboard_tip_photo'),     desc: t('dashboard', 'onboard_tip_photo_desc'),     bg: 'bg-violet-50',  color: 'text-violet-600' },
    { icon: Users,          title: t('dashboard', 'onboard_tip_family'),    desc: t('dashboard', 'onboard_tip_family_desc'),    bg: 'bg-rose-50',    color: 'text-rose-600' },
    { icon: Shield,         title: t('dashboard', 'onboard_tip_protected'), desc: t('dashboard', 'onboard_tip_protected_desc'), bg: 'bg-emerald-50', color: 'text-emerald-600' },
  ]
  return (
    <div>
      <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">{t('dashboard', 'onboard_tips_title')}</h2>
      <div className="grid grid-cols-2 gap-3">
        {tips.map((tip, i) => (
          <div key={i} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className={cn('h-9 w-9 rounded-xl flex items-center justify-center mb-2.5', tip.bg)}>
              <tip.icon size={18} className={tip.color} />
            </div>
            <p className="text-sm font-semibold text-slate-800 leading-snug">{tip.title}</p>
            <p className="text-xs text-slate-500 mt-0.5">{tip.desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function PendingCard({ t }: { t: any }) {
  return (
    <div className="rounded-2xl border border-sky-200 bg-sky-50 p-5 flex items-start gap-4">
      <div className="h-10 w-10 rounded-xl bg-sky-100 flex items-center justify-center shrink-0">
        <Clock size={20} className="text-sky-600" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-semibold text-sky-900">{t('dashboard', 'state_pending_title')}</p>
          <span className="rounded-full bg-sky-600 text-white text-[11px] font-semibold px-2 py-0.5">{t('dashboard', 'state_pending_badge')}</span>
        </div>
        <p className="text-xs text-sky-700 mt-1">{t('dashboard', 'state_pending_note')}</p>
      </div>
    </div>
  )
}

function RejectedCard({ t, reason }: { t: any; reason: string | null }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
      <div className="flex items-start gap-4">
        <div className="h-10 w-10 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
          <AlertTriangle size={20} className="text-red-600" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold text-red-900">{t('dashboard', 'state_rejected_title')}</p>
            <span className="rounded-full bg-red-600 text-white text-[11px] font-semibold px-2 py-0.5">{t('dashboard', 'state_badge_rejected')}</span>
          </div>
          <p className="text-xs text-red-700 mt-1">{t('dashboard', 'state_rejected_note')}</p>
          {reason && (
            <p className="mt-2 text-xs font-medium text-red-800 bg-red-100 rounded-lg px-3 py-2">
              {t('dashboard', 'dash_rejection_reason_label')} {reason}
            </p>
          )}
          <Link href={route('biodata.wizard')} className="inline-block mt-3">
            <Button size="sm" variant="destructive" className="gap-1.5">
              <Edit size={14} /> {t('dashboard', 'state_rejected_cta')}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}

function HiddenCard({ t }: { t: any }) {
  return (
    <div className="rounded-2xl border border-slate-300 bg-slate-50 p-5 flex items-start gap-4">
      <div className="h-10 w-10 rounded-xl bg-slate-200 flex items-center justify-center shrink-0">
        <Eye size={20} className="text-slate-500" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-semibold text-slate-800">{t('dashboard', 'state_hidden_title')}</p>
          <span className="rounded-full bg-slate-500 text-white text-[11px] font-semibold px-2 py-0.5">{t('dashboard', 'state_badge_hidden')}</span>
        </div>
        <p className="text-xs text-slate-600 mt-1">{t('dashboard', 'state_hidden_note')}</p>
        <Link href={route('biodata.wizard')} className="inline-block mt-3">
          <Button size="sm" variant="outline" className="gap-1.5">
            <Edit size={14} /> {t('common', 'edit_biodata')}
          </Button>
        </Link>
      </div>
    </div>
  )
}
