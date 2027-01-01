/// <reference path="../../types/ziggy.d.ts" />
import { Head, Link } from '@inertiajs/react'
import AppLayout from '@/layouts/AppLayout'
import { MobileProfileCard } from '@/components/mobile/MobileProfileCard'
import { EmptyState } from '@/components/mobile/EmptyState'
import { Button } from '@/components/ui/Button'
import { ProfileFilterBar, type ProfileFilters } from '@/components/profile/ProfileFilterBar'
import { type ProfileCard as ProfileCardType } from '@/types'
import { useTranslation } from '@/lib/i18n'
import { CountUp } from '@/components/ui/CountUp'
import { TrendingUp, Sparkles, Edit2 } from 'lucide-react'

interface Props {
  matches: ProfileCardType[]
  hasBiodata: boolean
  membershipTier: string
  filters: ProfileFilters
}

export default function Matches({ matches, hasBiodata, membershipTier, filters }: Props) {
  const { t } = useTranslation()
  const isPremium = membershipTier === 'premium'

  return (
    <AppLayout>
      <Head title={t('dashboard', 'matches_title')} />

      {/* ── Desktop header ── */}
      <div className="hidden lg:flex max-w-6xl mx-auto items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('dashboard', 'matches_title')}</h1>
          <p className="text-sm text-slate-500 mt-1">{t('dashboard', 'ranked_by_compatibility')}</p>
        </div>
        {!isPremium && (
          <Link href={route('upgrade.plans')}>
            <Button variant="premium" size="sm">
              {t('dashboard', 'unlock_all_matches')}
            </Button>
          </Link>
        )}
      </div>

      <div className="max-w-6xl mx-auto">
        {/* No-biodata nudge */}
        {!hasBiodata && (
          <div className="mb-4 rounded-2xl border border-blue-200 bg-blue-50 p-4 flex gap-3 items-start">
            <div className="h-9 w-9 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
              <TrendingUp size={18} className="text-blue-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-blue-900 text-sm">{t('dashboard', 'matches_need_biodata_title')}</p>
              <p className="text-xs text-blue-700 mt-0.5">{t('dashboard', 'matches_need_biodata_body')}</p>
            </div>
            <Link href={route('biodata.wizard', { step: 1 })}>
              <Button size="sm">{t('dashboard', 'start_biodata')}</Button>
            </Link>
          </div>
        )}

        {/* Filter bar — compatibility ranking is fixed, so the sort control is hidden. */}
        {hasBiodata && (
          <ProfileFilterBar filters={filters} routeName="matches.index" />
        )}

        {matches.length > 0 && (
          <div className="mb-3 flex items-center gap-3 rounded-2xl border border-primary-200 bg-gradient-to-r from-primary-50 to-white px-4 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-700 text-white"><Sparkles size={17} aria-hidden="true" /></span>
            <p className="text-[14px] font-bold text-primary-800">{t('dashboard', 'daily_matches_banner').replace(':n', String(matches.length))}</p>
          </div>
        )}

        {matches.length === 0 ? (
          /* ── Empty state ── */
          <EmptyState
            icon={Sparkles}
            title={hasBiodata ? t('dashboard', 'no_matches') : t('dashboard', 'matches_need_biodata_title')}
            description={!hasBiodata ? t('dashboard', 'matches_need_biodata_body') : undefined}
            ctaLabel={!hasBiodata ? t('dashboard', 'start_biodata') : t('dashboard', 'browse_profiles')}
            ctaHref={!hasBiodata ? route('biodata.wizard', { step: 1 }) : route('search.index')}
            secondaryLabel={hasBiodata ? undefined : undefined}
          />
        ) : (
          <>
            {/* ── Mobile: count banner + card list ── */}
            <div className="lg:hidden">
              {/* Count + Edit header */}
              <div className="flex items-center justify-between mb-3 px-1">
                <p className="text-[13px] font-bold text-slate-800">
                  <CountUp value={matches.length} /> {t('dashboard', 'members_match_pref') || 'Members match your preferences'}
                </p>
                <Link
                  href={route('biodata.wizard')}
                  className="flex items-center gap-1 rounded-full border border-primary-700 px-3 py-1 text-[11px] font-semibold text-primary-700 hover:bg-primary-50 transition-colors"
                >
                  <Edit2 size={11} />
                  {t('common', 'edit') || 'Edit'}
                </Link>
              </div>

              {/* Profile list — full-bleed rows separated by hairline dividers */}
              <div className="-mx-4 border-t border-slate-100">
                {matches.map((profile, i) => (
                  <MobileProfileCard
                    key={profile.registration_id}
                    profile={profile}
                    serial={i + 1}
                    contacted={profile.contacted ?? false}
                    interestSent={profile.interest_sent ?? false}
                  interestReminders={profile.interest_reminders ?? 0}
                  interestCooldown={profile.interest_cooldown ?? null}
                    isShortlisted={profile.is_shortlisted ?? false}
                  />
                ))}
              </div>
            </div>

            {/* ── Desktop: same compact card as mobile/app, in a grid ── */}
            <div className="hidden items-stretch gap-4 lg:grid lg:grid-cols-2 xl:grid-cols-3">
              {matches.map((profile, i) => (
                <MobileProfileCard
                  key={profile.registration_id}
                  profile={profile}
                  serial={i + 1}
                  contacted={profile.contacted ?? false}
                  className="!m-0 h-full"
                  interestSent={profile.interest_sent ?? false}
                  interestReminders={profile.interest_reminders ?? 0}
                  interestCooldown={profile.interest_cooldown ?? null}
                  isShortlisted={profile.is_shortlisted ?? false}
                />
              ))}
            </div>
          </>
        )}

        {!isPremium && matches.length >= 10 && (
          <div className="mt-8 rounded-2xl bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 p-6 text-center">
            <p className="text-base font-bold text-amber-900 mb-2">
              {t('dashboard', 'matches_free_limit')}
            </p>
            <Link href={route('upgrade.plans')}>
              <Button variant="premium">{t('dashboard', 'upgrade_now')} →</Button>
            </Link>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
