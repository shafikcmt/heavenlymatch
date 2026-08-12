/// <reference path="../../types/ziggy.d.ts" />
import { Head, router } from '@inertiajs/react'
import AppLayout from '@/layouts/AppLayout'
import { ProfileCard3D } from '@/components/profile/ProfileCard3D'
import { MobileProfileCard } from '@/components/mobile/MobileProfileCard'
import { EmptyState } from '@/components/mobile/EmptyState'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { ProfileFilterBar, type ProfileFilters } from '@/components/profile/ProfileFilterBar'
import { type PaginatedResponse, type ProfileCard as ProfileCardType } from '@/types'
import { Search as SearchIcon, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from '@/lib/i18n'

interface Props {
  results: PaginatedResponse<ProfileCardType>
  filters: ProfileFilters
  membershipTier: string
  platformMode: string
  /** When set, this is the opposite-mode browse view ('islamic' | 'general'). */
  oppositeMode?: string | null
}

export default function Search({ results, filters, membershipTier, platformMode, oppositeMode }: Props) {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)
  // Mobile only: the search-by-ID + sort row is collapsed by default and revealed
  // via the inline toggle below. Desktop (lg+) always shows it.
  const [showMobileSearchBar, setShowMobileSearchBar] = useState(false)

  // Opposite-mode browse reuses this page but must keep submitting/clearing to
  // its own route, and shows the opposite mode's title.
  const listRoute = oppositeMode ? 'search.opposite' : 'search.index'
  const pageTitle = oppositeMode
    ? t('common', oppositeMode === 'islamic' ? 'islamic_profiles' : 'general_profiles')
    : t('dashboard', 'search_title')

  // Derived from the server-applied filters — drives the empty-state CTA.
  const hasActiveFilters = Object.entries(filters)
    .filter(([k]) => k !== 'sort' && k !== 'keyword')
    .some(([, v]) => v != null && v !== '')

  return (
    <AppLayout>
      <Head title={pageTitle} />

      <div className="max-w-6xl mx-auto">
        {/* Page title (desktop only) */}
        <h1 className="hidden lg:block text-2xl font-bold text-slate-900 mb-6">{pageTitle}</h1>

        <ProfileFilterBar
          filters={filters}
          routeName={listRoute}
          onLoadingChange={setLoading}
          mobileControlsOpen={showMobileSearchBar}
        />

        {/* Results count + mobile search toggle (icon hidden on desktop) */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="text-xs text-slate-500">
            {t('dashboard', 'profiles_found', { count: results.total })}
          </p>
          <button
            type="button"
            onClick={() => setShowMobileSearchBar(v => !v)}
            aria-label={t('dashboard', 'search_placeholder')}
            aria-expanded={showMobileSearchBar}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition-transform hover:bg-slate-50 active:scale-95 lg:hidden"
          >
            {showMobileSearchBar ? <X size={16} /> : <SearchIcon size={16} />}
          </button>
        </div>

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
                  index={i + 1}
                  pageFrom={results.from ?? 1}
                  interestSent={profile.interest_sent ?? false}
                  isShortlisted={profile.is_shortlisted ?? false}
                  isNew={profile.is_new ?? false}
                />
              ))}
            </div>

            {/* Desktop grid */}
            <div className="hidden lg:grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
              {results.data.map(profile => (
                <ProfileCard3D
                  key={profile.registration_id}
                  profile={profile}
                  interestSent={profile.interest_sent ?? false}
                  isShortlisted={profile.is_shortlisted ?? false}
                  isNew={profile.is_new ?? false}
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
