/// <reference path="../../types/ziggy.d.ts" />
import { Head, router } from '@inertiajs/react'
import AdminLayout from '@/layouts/AdminLayout'
import { useTranslation } from '@/lib/i18n'
import { Users, UserPlus, Clock, Wallet, ArrowRight } from 'lucide-react'
import { cn, formatBdt } from '@/lib/utils'
import { StatCard } from '@/components/admin/StatCard'
import { ChartSection, type DashboardCharts } from '@/components/admin/ChartSection'

interface RecentUser {
  registration_id: string
  name: string
  email: string
  gender: 'male' | 'female'
  account_status: string
  membership_status: string
  created_at: string
}

interface PendingBiodata {
  id: number
  registration_id: string
  status: string
  updated_at: string
  registration: { registration_id: string; name: string; gender: string } | null
}

interface PendingPayment {
  id: number
  registration_id: string
  transaction_no: string
  plan_name: string
  amount: number
  updated_at: string
  registration: { registration_id: string; name: string } | null
}

interface Card {
  value: number
  change: number
  spark: number[]
}

interface Props {
  cards: {
    total_users: Card
    new_today: Card
    pending_approvals: Card
    revenue_today: Card
  }
  charts: DashboardCharts
  recentUsers: RecentUser[]
  pendingBiodatas: PendingBiodata[]
  pendingPayments: PendingPayment[]
}

export default function Dashboard({ cards, charts, recentUsers, pendingBiodatas, pendingPayments }: Props) {
  const { t } = useTranslation()

  return (
    <AdminLayout>
      <Head title={t('admin', 'dashboard_title')} />

      <div className="space-y-6">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">{t('admin', 'dashboard_title')}</h1>

        {/* Headline cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={<Users size={18} />}
            tone="blue"
            label={t('admin', 'total_users')}
            value={cards.total_users.value.toLocaleString('en-BD')}
            change={cards.total_users.change}
            changeLabel={t('admin', 'last_7_days')}
            spark={cards.total_users.spark}
          />
          <StatCard
            icon={<UserPlus size={18} />}
            tone="emerald"
            label={t('admin', 'new_today')}
            value={cards.new_today.value}
            change={cards.new_today.change}
            changeLabel={t('admin', 'vs_yesterday')}
            spark={cards.new_today.spark}
          />
          <StatCard
            icon={<Clock size={18} />}
            tone="amber"
            label={t('admin', 'pending_approvals')}
            value={cards.pending_approvals.value}
            change={cards.pending_approvals.change}
            changeLabel={t('admin', 'vs_yesterday')}
            spark={cards.pending_approvals.spark}
            onClick={() => router.get(route('admin.biodatas.index'))}
          />
          <StatCard
            icon={<Wallet size={18} />}
            tone="rose"
            label={t('admin', 'revenue_today')}
            value={formatBdt(cards.revenue_today.value)}
            change={cards.revenue_today.change}
            changeLabel={t('admin', 'vs_yesterday')}
            spark={cards.revenue_today.spark}
          />
        </div>

        {/* Charts */}
        <ChartSection charts={charts} />

        {/* Pending queues */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <QueueCard
            title={t('admin', 'pending_review')}
            emptyLabel={t('admin', 'no_pending')}
            onViewAll={() => router.get(route('admin.biodatas.index'))}
            items={pendingBiodatas.map((b) => ({
              id: b.id,
              primary: b.registration?.name ?? b.registration_id,
              secondary: b.registration?.gender ?? '',
              right: <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">{t('admin', 'biodata_tab_pending')}</span>,
              onClick: () => router.get(route('admin.biodatas.index')),
            }))}
          />
          <QueueCard
            title={t('admin', 'pending_payments')}
            emptyLabel={t('admin', 'no_pending_payments')}
            onViewAll={() => router.get(route('admin.payments.index'))}
            items={pendingPayments.map((p) => ({
              id: p.id,
              primary: p.registration?.name ?? p.registration_id,
              secondary: p.plan_name,
              right: <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{formatBdt(p.amount)}</span>,
              onClick: () => router.get(route('admin.payments.index')),
            }))}
          />
        </div>

        {/* Recent registrations */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">{t('admin', 'recent_users')}</h2>
            <button
              onClick={() => router.get(route('admin.users.index'))}
              className="flex items-center gap-1 text-xs text-primary-600 hover:underline dark:text-primary-400"
            >
              View all <ArrowRight size={12} />
            </button>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full min-w-[540px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50">
                  {['col_name', 'col_id', 'col_status', 'col_membership', 'col_joined'].map((k) => (
                    <th key={k} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">{t('admin', k)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentUsers.map((u) => (
                  <tr
                    key={u.registration_id}
                    className="cursor-pointer border-b border-slate-50 last:border-0 hover:bg-slate-50 dark:border-slate-800/50 dark:hover:bg-slate-800/40"
                    onClick={() => router.get(route('admin.users.show', u.registration_id))}
                  >
                    <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">{u.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">{u.registration_id}</td>
                    <td className="px-4 py-3"><StatusBadge status={u.account_status} /></td>
                    <td className="px-4 py-3"><MembershipBadge status={u.membership_status} /></td>
                    <td className="px-4 py-3 text-xs text-slate-400">{new Date(u.created_at).toLocaleDateString('en-BD')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminLayout>
  )
}

interface QueueItem {
  id: number
  primary: string
  secondary: string
  right: React.ReactNode
  onClick: () => void
}

function QueueCard({ title, items, emptyLabel, onViewAll }: { title: string; items: QueueItem[]; emptyLabel: string; onViewAll: () => void }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h2>
        <button onClick={onViewAll} className="flex items-center gap-1 text-xs text-primary-600 hover:underline dark:text-primary-400">
          View all <ArrowRight size={12} />
        </button>
      </div>
      {items.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-slate-400 dark:text-slate-500">{emptyLabel}</p>
      ) : (
        <ul className="divide-y divide-slate-50 dark:divide-slate-800/60">
          {items.map((it) => (
            <li key={it.id} onClick={it.onClick} className="flex cursor-pointer items-center justify-between px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{it.primary}</p>
                <p className="truncate text-xs text-slate-400 dark:text-slate-500">{it.secondary}</p>
              </div>
              {it.right}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active:    'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
    inactive:  'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
    suspended: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',
    banned:    'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400',
  }
  return <span className={cn('inline-block rounded-full px-2 py-0.5 text-xs font-medium', map[status] ?? map.inactive)}>{status}</span>
}

function MembershipBadge({ status }: { status: string }) {
  if (status === 'active') {
    return <span className="inline-block rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-700 dark:bg-violet-500/15 dark:text-violet-400">Premium</span>
  }
  return <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">Free</span>
}
