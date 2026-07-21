import { cn } from '@/lib/utils'
import { formatBdt } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { LineChart, BarChart, DonutChart, HBarChart } from './charts'

export interface DashboardCharts {
  userGrowth: Array<{ date: string; count: number }>
  revenueMonthly: Array<{ month: string; total: number }>
  genderSplit: { male: number; female: number }
  topLocations: Array<{ label: string; count: number }>
}

function ChartCard({
  title, subtitle, children, className,
}: { title: string; subtitle?: string; children: React.ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900',
        className,
      )}
    >
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
        {subtitle && <p className="text-xs text-slate-400 dark:text-slate-500">{subtitle}</p>}
      </div>
      {children}
    </section>
  )
}

function Empty({ label }: { label: string }) {
  return <p className="py-8 text-center text-sm text-slate-400 dark:text-slate-500">{label}</p>
}

export function ChartSection({ charts }: { charts: DashboardCharts }) {
  const { t } = useTranslation()
  const noData = t('admin', 'chart_no_data')
  const hasRevenue = charts.revenueMonthly.some((m) => m.total > 0)
  const hasGrowth = charts.userGrowth.some((d) => d.count > 0)

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <ChartCard title={t('admin', 'chart_user_growth')} subtitle={t('admin', 'chart_user_growth_sub')}>
        {hasGrowth ? <LineChart data={charts.userGrowth} /> : <Empty label={noData} />}
      </ChartCard>

      <ChartCard title={t('admin', 'chart_revenue')} subtitle={t('admin', 'chart_revenue_sub')}>
        {hasRevenue ? <BarChart data={charts.revenueMonthly} format={formatBdt} /> : <Empty label={noData} />}
      </ChartCard>

      <ChartCard title={t('admin', 'chart_gender')}>
        {charts.genderSplit.male + charts.genderSplit.female > 0 ? (
          <DonutChart
            segments={[
              { label: t('admin', 'gender_male'), value: charts.genderSplit.male, className: 'stroke-blue-500', dotClassName: 'bg-blue-500' },
              { label: t('admin', 'gender_female'), value: charts.genderSplit.female, className: 'stroke-primary-500', dotClassName: 'bg-primary-500' },
            ]}
          />
        ) : (
          <Empty label={noData} />
        )}
      </ChartCard>

      <ChartCard title={t('admin', 'chart_top_locations')}>
        {charts.topLocations.length ? <HBarChart data={charts.topLocations} /> : <Empty label={noData} />}
      </ChartCard>
    </div>
  )
}
