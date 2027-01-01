/// <reference path="../../types/ziggy.d.ts" />
import { Head, Link, router } from '@inertiajs/react'
import AppLayout from '@/layouts/AppLayout'
import { MobileProfileCard } from '@/components/mobile/MobileProfileCard'
import { EmptyState } from '@/components/mobile/EmptyState'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { ProfileFilterBar, type ProfileFilters } from '@/components/profile/ProfileFilterBar'
import { type PaginatedResponse, type ProfileCard as ProfileCardType } from '@/types'
import { Search as SearchIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from '@/lib/i18n'

interface Props {
  results: PaginatedResponse<ProfileCardType>
  filters: ProfileFilters
  membershipTier: string
  platformMode: string
  /** Category tab ('general' | 'islamic'); null = the plain all-profiles search. */
  listMode?: string | null
}

export default function Search({ results, filters, membershipTier, platformMode, listMode }: Props) {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)

  // Opposite-mode browse reuses this page but must keep submitting/clearing to
  // its own route, and shows the opposite mode's title.
  const listRoute = listMode === 'islamic' ? 'search.islamic' : listMode === 'general' ? 'search.general' : listMode === 'premium' ? 'search.premium' : 'search.index'
  const pageTitle = listMode
    ? (listMode === 'premium' ? t('dashboard', 'premium_members_title') : t('common', listMode === 'islamic' ? 'islamic_profiles' : 'general_profiles'))
    : t('dashboard', 'search_title')

  // Derived from the server-applied filters — drives the empty-state CTA.
  const hasActiveFilters = Object.entries(filters)
    .filter(([k]) => k !== 'sort' && k !== 'keyword' && k !== 'id')
    .some(([, v]) => v != null && v !== '')

  return (
    <AppLayout>
      <Head title={pageTitle} />

      <div className="max-w-6xl mx-auto">
        {/* Page title (desktop only) */}
        <h1 className="hidden lg:block text-2xl font-bold text-slate-900 mb-6">{pageTitle}</h1>

        <ProfileFilterBar filters={filters} routeName={listRoute} countMode={listMode ?? ''} showModeFilter={!listMode && platformMode !== 'islamic'} viewMode={listMode === 'islamic' || listMode === 'general' ? listMode : platformMode === 'islamic' ? 'islamic' : null} onLoadingChange={setLoading} />

        {/* Came from the Search tab → show what was searched, with a way back */}
        {(filters.id || filters.keyword) && (
          <div className="mb-3 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-sm font-medium text-primary-800">
              <SearchIcon size={13} />
              {filters.id ? `${t('dashboard', 'find_id_label')}: ${filters.id}` : filters.keyword}
            </span>
            <Link href={route('search.find')} className="text-sm font-semibold text-primary-700 underline">
              {t('dashboard', 'find_new_search')}
            </Link>
          </div>
        )}

        {/* Results count */}
        <p className="text-xs text-slate-500 mb-3">
          {t('dashboard', 'profiles_found', { count: results.total })}
        </p>

        {loading ? (
          <ResultsSkeleton />
        ) : results.data.length === 0 ? (
          <EmptyState
            icon={SearchIcon}
            title={t('dashboard', 'no_profiles_found')}
            description={hasActiveFilters ? t('dashboard', 'try_different_filters') || 'Try adjusting your filters to find more profiles.' : undefined}
            ctaLabel={hasActiveFilters ? t('dashboard', 'clear_filters') : t('dashboard', 'browse_profiles')}
            ctaHref={hasActiveFilters ? route(listRoute) : route('matches.index')}
          />
        ) : (
          <>
            {/* Mobile list — full-bleed rows separated by hairline dividers */}
            <div className="lg:hidden -mx-4 border-t border-slate-100">
              {results.data.map((profile, i) => (
                <MobileProfileCard
                  key={profile.registration_id}
                  profile={profile}
                  serial={(results.from ?? 1) + i}
                  contacted={profile.contacted ?? false}
                  interestSent={profile.interest_sent ?? false}
                  interestReminders={profile.interest_reminders ?? 0}
                  interestCooldown={profile.interest_cooldown ?? null}
                  isShortlisted={profile.is_shortlisted ?? false}
                  isNew={profile.is_new ?? false}
                  showModeTag={listMode === 'premium'}
                />
              ))}
            </div>

            {/* Desktop grid — same compact card as mobile/app */}
            <div className="hidden items-stretch gap-4 lg:grid lg:grid-cols-2 xl:grid-cols-3">
              {results.data.map((profile, i) => (
                <MobileProfileCard
                  key={profile.registration_id}
                  profile={profile}
                  serial={(results.from ?? 1) + i}
                  contacted={profile.contacted ?? false}
                  className="!m-0 h-full"
                  interestSent={profile.interest_sent ?? false}
                  interestReminders={profile.interest_reminders ?? 0}
                  interestCooldown={profile.interest_cooldown ?? null}
                  isShortlisted={profile.is_shortlisted ?? false}
                  isNew={profile.is_new ?? false}
                  showModeTag={listMode === 'premium'}
                />
              ))}
            </div>

            {/* Pagination */}
            {results.last_page > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                {results.current_page > 1 && (
                  <Button variant="outline" size="sm" onClick={() => router.get(results.prev_page_url ?? '', {}, { preserveState: true })}>
                    ← {t('common', 'previous')}
                  </Button>
                )}
                <span className="text-sm text-slate-500">{results.current_page} / {results.last_page}</span>
                {results.current_page < results.last_page && (
                  <Button variant="outline" size="sm" onClick={() => router.get(results.next_page_url ?? '', {}, { preserveState: true })}>
                    {t('common', 'next')} →
                  </Button>
                )}
              </div>
            )}

            {membershipTier !== 'premium' && results.total > results.per_page && (
              <div className="mt-6 rounded-2xl bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 p-6 text-center">
                <p className="text-sm font-semibold text-amber-900 mb-1">{t('dashboard', 'search_limited')}</p>
                <a href={route('upgrade.plans')} className="text-sm text-amber-700 hover:underline">
                  {t('dashboard', 'upgrade_now')} →
                </a>
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  )
}

/** Placeholder grid shown while a search/filter request is in flight. */
function ResultsSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <Skeleton className="h-44 w-full rounded-none" />
          <div className="p-3.5 space-y-2">
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-3/4" />
            <div className="flex gap-2 pt-2">
              <Skeleton className="h-7 w-9" />
              <Skeleton className="h-7 flex-1" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
