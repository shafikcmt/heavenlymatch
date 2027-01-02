/// <reference path="../../types/ziggy.d.ts" />
import { Head, router } from '@inertiajs/react'
import { useState, type ReactNode } from 'react'
import AppLayout from '@/layouts/AppLayout'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/lib/i18n'
import { CheckCircle, AlertCircle, Clock, Star, Check, X, Gift } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Plan {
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
  profile_boost_hours: number
}

interface Gateway {
  id: number
  name: string
  slug: string
  type: string
  merchant_id: string | null
  instructions: string | null
}

interface PendingPayment {
  transaction_no: string
  plan_name: string
  amount: number
  is_submitted: boolean
}

interface Pack { id: number; name: string; profile_count: number; price: number; currency: string | null; description: string | null; is_popular: boolean }

interface Carryover { enabled: boolean; count: number; is_active: boolean }

interface Props {
  carryover?: Carryover
  packs?: Pack[]
  contactCredits?: number
  plans: Plan[]
  gateways: Gateway[]
  paymentsEnabled: boolean
  currentPlan: string | null
  currentPlanId: number | null
  membershipStatus: string
  membershipExpires: string | null
  pendingPayment: PendingPayment | null
}

/** Prices arrive as decimal strings ("6900.00"), so convert before formatting. */
const money = (v: number | string) => Number(v).toLocaleString('en-BD')

function durationLabel(months: number, t: (ns: string, k: string) => string): string {
  if (months === 1)  return t('pricing', 'duration_monthly')
  if (months === 3)  return t('pricing', 'duration_quarterly')
  if (months === 6)  return t('pricing', 'duration_biannual')
  if (months === 12) return t('pricing', 'duration_annual')
  return `${months} months`
}

function getCtaLabel(
  plan: Plan,
  currentPlanId: number | null,
  membershipStatus: string,
  t: (ns: string, k: string) => string,
): string {
  if (plan.id === currentPlanId && membershipStatus === 'active') return t('pricing', 'cta_renew_plan')
  if (membershipStatus === 'active') return t('pricing', 'cta_upgrade_now')
  return t('pricing', 'cta_choose_plan')
}

export default function Plans({
  carryover, packs = [], contactCredits = 0, plans, gateways, paymentsEnabled, currentPlan, currentPlanId, membershipStatus, membershipExpires, pendingPayment,
}: Props) {
  const { t } = useTranslation()

  // Derive sorted list of unique durations for the tab strip
  const durations = [...new Set(plans.map(p => p.duration_months))].sort((a, b) => a - b)
  const [activeDuration, setActiveDuration] = useState<number>(durations[0] ?? 3)

  const visiblePlans = plans.filter(p => p.duration_months === activeDuration)

  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)
  const [selectedGateway, setSelectedGateway] = useState<Gateway | null>(
    gateways.length === 1 ? gateways[0]! : null,
  )
  const [processing, setProcessing] = useState(false)

  // When switching tab, clear selected plan if it's not in the new tab
  function switchDuration(months: number) {
    setActiveDuration(months)
    setSelectedPlan(prev => (prev?.duration_months === months ? prev : null))
  }

  function handleCheckout() {
    if (!selectedPlan || !selectedGateway || processing || !paymentsEnabled) return
    setProcessing(true)
    router.post(route('upgrade.checkout'), {
      plan_id:    selectedPlan.id,
      gateway_id: selectedGateway.id,
    }, { onError: () => setProcessing(false) })
  }

  const isActive = membershipStatus === 'active'

  return (
    <AppLayout>
      <Head title={t('pricing', 'page_title')} />

      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-10">
          <Star className="mx-auto text-amber-400 mb-3" size={32} />
          <h1 className="text-2xl font-extrabold text-slate-900 mb-2">{t('pricing', 'page_title')}</h1>
          <p className="text-slate-500">{t('pricing', 'page_subtitle')}</p>
        </div>

        {/* Payment disabled banner */}
        {!paymentsEnabled && (
          <div className="mb-8 rounded-2xl bg-slate-50 border border-slate-200 px-5 py-4 flex items-center gap-3">
            <AlertCircle size={20} className="text-slate-500 shrink-0" />
            <p className="text-sm font-medium text-slate-700">
              {t('dashboard', 'membership_payment_disabled')}
            </p>
          </div>
        )}

        {/* Carry-over: unused contact views are added to the renewed plan */}
        {carryover?.enabled && carryover.count > 0 && (
          <div className="mb-8 flex items-start gap-3 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 px-5 py-4">
            <Gift size={22} className="mt-0.5 shrink-0 text-amber-600" />
            <p className="text-sm font-semibold leading-relaxed text-amber-900">
              {t('pricing', carryover.is_active ? 'carryover_active' : 'carryover_expired').replace(':n', String(carryover.count))}
            </p>
          </div>
        )}

        {/* Active membership banner */}
        {isActive && (
          <div className="mb-8 rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-4 flex items-center gap-3">
            <CheckCircle size={20} className="text-emerald-600 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-emerald-800">
                {currentPlan} — {t('pricing', 'cta_current_plan')}
              </p>
              {membershipExpires && (
                <p className="text-xs text-emerald-600 mt-0.5">
                  {t('dashboard', 'plan_expires', { date: membershipExpires })}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Pending payment banner */}
        {pendingPayment && (
          <div className="mb-8 rounded-2xl bg-amber-50 border border-amber-200 px-5 py-4 flex items-center gap-3">
            <Clock size={20} className="text-amber-600 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-amber-800">
                {t('pricing', 'payment_pending')}
              </p>
              <p className="text-xs text-amber-600 mt-0.5">
                {pendingPayment.plan_name} — ৳{money(pendingPayment.amount)}
              </p>
            </div>
            {!pendingPayment.is_submitted && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => router.get(route('upgrade.manual', pendingPayment.transaction_no))}
              >
                {t('pricing', 'complete_payment')}
              </Button>
            )}
          </div>
        )}

        {plans.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <Star size={36} className="mx-auto mb-4 opacity-40" />
            <p>{t('pricing', 'plans_empty')}</p>
          </div>
        ) : (
          <>
            {/* Duration tabs */}
            {durations.length > 1 && (
              <div className="flex justify-center mb-8">
                <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-50 p-1 gap-1">
                  {durations.map(mo => (
                    <button
                      key={mo}
                      type="button"
                      onClick={() => switchDuration(mo)}
                      className={cn(
                        'rounded-xl px-5 py-2 text-sm font-semibold transition-all',
                        activeDuration === mo
                          ? 'bg-white shadow text-slate-900'
                          : 'text-slate-500 hover:text-slate-700',
                      )}
                    >
                      {durationLabel(mo, t)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Plans grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
              {visiblePlans.map(plan => {
                const isSelected = selectedPlan?.id === plan.id
                const isCurrentActive = plan.id === currentPlanId && isActive

                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setSelectedPlan(isSelected ? null : plan)}
                    className={cn(
                      'relative rounded-3xl border-2 p-6 text-left transition-all duration-200 focus:outline-none',
                      isSelected
                        ? 'border-primary-600 shadow-lg shadow-primary-100 bg-primary-50/30'
                        : isCurrentActive
                        ? 'border-emerald-400 bg-emerald-50/20 hover:border-emerald-500'
                        : plan.is_popular
                        ? 'border-amber-300 hover:border-amber-400'
                        : 'border-slate-200 hover:border-slate-300',
                    )}
                  >
                    {plan.badge && (
                      <div className={cn(
                        'absolute -top-3 left-1/2 -translate-x-1/2 text-white text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap',
                        plan.is_popular ? 'bg-amber-500' : 'bg-primary-600',
                      )}>
                        {plan.badge}
                      </div>
                    )}

                    {isSelected && (
                      <div className="absolute top-4 right-4 h-5 w-5 rounded-full bg-primary-600 flex items-center justify-center">
                        <Check size={12} className="text-white" />
                      </div>
                    )}

                    {isCurrentActive && !isSelected && (
                      <div className="absolute top-4 right-4">
                        <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-100 rounded-full px-2 py-0.5">
                          {t('pricing', 'cta_current_plan')}
                        </span>
                      </div>
                    )}

                    <h3 className="font-bold text-slate-900 text-lg mb-4">{plan.name}</h3>

                    <div className="flex items-baseline gap-1 mb-5">
                      <span className={cn(
                        'text-3xl font-extrabold',
                        isSelected ? 'text-primary-600' : isCurrentActive ? 'text-emerald-600' : 'text-slate-900',
                      )}>
                        ৳{money(plan.price)}
                      </span>
                      <span className="text-xs text-slate-400">
                        / {durationLabel(plan.duration_months, t)}
                      </span>
                    </div>

                    {/* Admin-managed plan.features when set; else derived matrix highlights */}
                    <ul className="space-y-2">
                      {(plan.features?.filter(Boolean).length ?? 0) > 0 ? (
                        plan.features!.filter(Boolean).map((feature, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                            <CheckCircle size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                            {feature}
                          </li>
                        ))
                      ) : (
                        <>
                          <li className="flex items-start gap-2 text-xs text-slate-600">
                            <CheckCircle size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                            {plan.contact_view_limit === 0
                              ? t('pricing', 'unlimited')
                              : plan.contact_view_limit}{' '}
                            {t('pricing', 'feature_contacts')}
                          </li>
                          <li className="flex items-start gap-2 text-xs text-slate-600">
                            <CheckCircle size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                            {plan.message_limit === 0
                              ? t('pricing', 'unlimited')
                              : plan.message_limit}{' '}
                            {t('pricing', 'feature_messages')}
                          </li>
                          {plan.priority_placement && (
                            <li className="flex items-start gap-2 text-xs text-slate-600">
                              <CheckCircle size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                              {t('pricing', 'feature_priority_placement')}
                            </li>
                          )}
                          {plan.family_support && (
                            <li className="flex items-start gap-2 text-xs text-slate-600">
                              <CheckCircle size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                              {t('pricing', 'feature_family_support')}
                            </li>
                          )}
                          {plan.profile_boost_hours > 0 && (
                            <li className="flex items-start gap-2 text-xs text-slate-600">
                              <CheckCircle size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                              {plan.profile_boost_hours}h {t('pricing', 'feature_boost_hours')}
                            </li>
                          )}
                        </>
                      )}
                    </ul>
                  </button>
                )
              })}
            </div>

            {/* Feature comparison matrix (shows only visible plans) */}
            <div className="mb-8 rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100 bg-slate-50">
                <h2 className="text-sm font-semibold text-slate-700">{t('pricing', 'matrix_title')}</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 min-w-[160px]">
                        {t('pricing', 'matrix_feature')}
                      </th>
                      {visiblePlans.map(p => (
                        <th
                          key={p.id}
                          className={cn(
                            'px-3 py-3 text-center text-xs font-semibold min-w-[90px]',
                            p.id === currentPlanId && isActive
                              ? 'text-emerald-700'
                              : 'text-slate-500',
                          )}
                        >
                          {p.name}
                          {p.id === currentPlanId && isActive && (
                            <span className="block text-[10px] font-normal text-emerald-500 normal-case">
                              ({t('pricing', 'cta_current_plan')})
                            </span>
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <MatrixRow
                      label={t('pricing', 'feature_contacts')}
                      plans={visiblePlans}
                      render={p =>
                        p.contact_view_limit === 0
                          ? <span className="text-emerald-600 font-semibold text-xs">{t('pricing', 'unlimited')}</span>
                          : <span className="text-xs font-medium text-slate-700">{p.contact_view_limit}</span>
                      }
                    />
                    <MatrixRow
                      label={t('pricing', 'feature_messages')}
                      plans={visiblePlans}
                      render={p =>
                        p.message_limit === 0
                          ? <span className="text-emerald-600 font-semibold text-xs">{t('pricing', 'unlimited')}</span>
                          : <span className="text-xs font-medium text-slate-700">{p.message_limit}</span>
                      }
                    />
                    <MatrixRow
                      label={t('pricing', 'feature_boost_hours')}
                      plans={visiblePlans}
                      render={p =>
                        p.profile_boost_hours > 0
                          ? <span className="text-xs font-medium text-slate-700">{p.profile_boost_hours}h</span>
                          : <X size={13} className="mx-auto text-slate-300" />
                      }
                    />
                    <MatrixRow
                      label={t('pricing', 'feature_priority_placement')}
                      plans={visiblePlans}
                      render={p =>
                        p.priority_placement
                          ? <Check size={14} className="mx-auto text-emerald-500" />
                          : <X size={13} className="mx-auto text-slate-300" />
                      }
                    />
                    <MatrixRow
                      label={t('pricing', 'feature_family_support')}
                      plans={visiblePlans}
                      render={p =>
                        p.family_support
                          ? <Check size={14} className="mx-auto text-emerald-500" />
                          : <X size={13} className="mx-auto text-slate-300" />
                      }
                    />
                  </tbody>
                </table>
              </div>
            </div>

            {/* Gateway selection (visible only when plan selected + multiple gateways) */}
            {selectedPlan && gateways.length > 1 && (
              <div className="mb-6">
                <p className="text-sm font-medium text-slate-700 mb-3">
                  {t('pricing', 'payment_method')}
                </p>
                <div className="flex flex-wrap gap-3">
                  {gateways.map(gw => (
                    <button
                      key={gw.id}
                      type="button"
                      onClick={() => setSelectedGateway(gw)}
                      className={cn(
                        'flex items-center gap-2 rounded-xl border-2 px-4 py-2.5 text-sm font-medium transition-colors',
                        selectedGateway?.id === gw.id
                          ? 'border-primary-600 bg-primary-50 text-primary-700'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300',
                      )}
                    >
                      {gw.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Checkout CTA */}
            <div className="flex flex-col items-center gap-3">
              {!selectedPlan ? (
                <p className="text-sm text-slate-400 flex items-center gap-1.5">
                  <AlertCircle size={14} />
                  {t('pricing', 'select_plan_hint')}
                </p>
              ) : (
                <Button
                  size="lg"
                  variant="premium"
                  disabled={!selectedGateway || processing || !paymentsEnabled}
                  isLoading={processing}
                  onClick={handleCheckout}
                  className="min-w-56"
                >
                  {getCtaLabel(selectedPlan, currentPlanId, membershipStatus, t)}
                  {' — ৳'}{money(selectedPlan.price)}
                </Button>
              )}
            </div>
          </>
        )}
        <PackSection packs={packs} credits={contactCredits} gateways={gateways} paymentsEnabled={paymentsEnabled} />
      </div>
    </AppLayout>
  )
}

/** Pay-per-profile packs: buy 1 / 5 / 10 … profile contact views without a membership. */
function PackSection({ packs, credits, gateways, paymentsEnabled }: { packs: Pack[]; credits: number; gateways: Gateway[]; paymentsEnabled: boolean }) {
  const { t } = useTranslation()
  const [sel, setSel] = useState<Pack | null>(null)
  const [gw, setGw] = useState<Gateway | null>(gateways.length === 1 ? gateways[0]! : null)
  const [busy, setBusy] = useState(false)
  if (packs.length === 0 && credits === 0) return null

  const buy = () => {
    if (!sel || !gw || busy || !paymentsEnabled) return
    setBusy(true)
    router.post(route('upgrade.checkout'), { pack_id: sel.id, gateway_id: gw.id }, { onError: () => setBusy(false) })
  }

  return (
    <section className="mt-14 border-t border-slate-200 pt-10">
      <div className="mb-6 text-center">
        <h2 className="text-xl font-extrabold text-slate-900">{t('pricing', 'packs_title')}</h2>
        <p className="mt-1 text-sm text-slate-500">{t('pricing', 'packs_subtitle')}</p>
      </div>
      {credits > 0 && (
        <p className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-center text-sm font-semibold text-emerald-800">
          {t('pricing', 'pack_credits_banner').replace(':n', String(credits))}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {packs.map(p => {
          const on = sel?.id === p.id
          return (
            <button key={p.id} type="button" onClick={() => setSel(on ? null : p)}
              className={cn('relative rounded-2xl border-2 bg-white p-5 text-left transition',
                on ? 'border-primary-600 shadow-lg ring-2 ring-primary-100' : p.is_popular ? 'border-amber-300' : 'border-slate-200 hover:border-slate-300')}>
              {p.is_popular && <span className="absolute -top-3 left-4 rounded-full bg-amber-500 px-3 py-0.5 text-[11px] font-bold text-white">★</span>}
              <p className="text-sm font-bold text-slate-500">{p.name}</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                {p.profile_count === 1 ? t('pricing', 'pack_one_profile') : t('pricing', 'pack_profiles_label').replace(':n', String(p.profile_count))}
              </p>
              <p className="mt-2 text-3xl font-extrabold text-primary-700">৳{money(p.price)}</p>
              {p.profile_count > 1 && (
                <p className="text-xs text-slate-400">{t('pricing', 'pack_per_profile').replace(':p', String(Math.round(p.price / p.profile_count)))}</p>
              )}
              <ul className="mt-3 space-y-1 text-[13px] text-slate-600">
                <li className="flex items-center gap-1.5"><Check size={14} className="text-emerald-500" />{t('pricing', 'pack_contact_all')}</li>
                <li className="flex items-center gap-1.5"><Check size={14} className="text-emerald-500" />{t('pricing', 'pack_no_expiry')}</li>
                {p.description && <li className="text-slate-500">{p.description}</li>}
              </ul>
              <p className={cn('mt-4 rounded-lg py-2 text-center text-sm font-bold', on ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-700')}>
                {on ? t('pricing', 'pack_selected') : t('pricing', 'pack_buy')}
              </p>
            </button>
          )
        })}
      </div>
      {sel && (
        <div className="mt-6 flex flex-col items-center gap-3">
          {gateways.length > 1 && (
            <div className="flex flex-wrap justify-center gap-3">
              {gateways.map(g => (
                <button key={g.id} type="button" onClick={() => setGw(g)}
                  className={cn('rounded-xl border-2 px-4 py-2.5 text-sm font-medium transition-colors',
                    gw?.id === g.id ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-600 hover:border-slate-300')}>
                  {g.name}
                </button>
              ))}
            </div>
          )}
          <Button size="lg" variant="premium" disabled={!gw || busy || !paymentsEnabled} isLoading={busy} onClick={buy} className="min-w-56">
            {t('pricing', 'pack_buy')}{' — ৳'}{money(sel.price)}
          </Button>
        </div>
      )}
    </section>
  )
}

function MatrixRow({
  label,
  plans,
  render,
}: {
  label: string
  plans: Plan[]
  render: (p: Plan) => ReactNode
}) {
  return (
    <tr className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50">
      <td className="px-5 py-3 text-xs text-slate-600 font-medium">{label}</td>
      {plans.map(p => (
        <td key={p.id} className="px-3 py-3 text-center">
          {render(p)}
        </td>
      ))}
    </tr>
  )
}
