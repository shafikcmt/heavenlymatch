/// <reference path="../../types/ziggy.d.ts" />
import { Head, Link, router } from '@inertiajs/react'
import AppLayout from '@/layouts/AppLayout'
import { Button } from '@/components/ui/Button'
import { CountUp } from '@/components/ui/CountUp'
import { EmptyState } from '@/components/mobile/EmptyState'
import { ProfileCard3D } from '@/components/profile/ProfileCard3D'
import { calcAge, cmToFeetInches } from '@/lib/utils'
import { toBnDigits } from '@/lib/eduOptions'
import { type PaginatedResponse, type ProfileCard as ProfileCardType } from '@/types'
import { Heart, EyeOff, Star, Search, X, MessageSquare } from 'lucide-react'
import { openCompose } from '@/components/chat/ComposeModal'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'

interface ShortlistedProfile {
  registration_id: string
  name: string
  gender: string
  platform_mode: string
  photo_visibility?: string
  identity_verification_status?: string
  district?: string
  division?: string
  occupation?: string
  height_cm?: number
  birth_date?: string
  marital_status?: string | null
  photo_url?: string | null
  has_photo?: boolean
  shortlisted_at: string
  last_active_at?: string | null
}

interface Props {
  shortlisted: PaginatedResponse<ShortlistedProfile>
}

/** Adapt a lean shortlist row into the ProfileCard shape ProfileCard3D expects. */
function toProfileCard(p: ShortlistedProfile): ProfileCardType {
  return {
    registration_id: p.registration_id,
    name: p.name,
    gender: (p.gender as 'male' | 'female') ?? 'male',
    age: p.birth_date ? calcAge(p.birth_date) : null,
    marital_status: p.marital_status ?? null,
    religion: 'Islam',
    sect: null,
    highest_qualification: null,
    occupation: p.occupation ?? null,
    occupation_category: null,
    district: p.district ?? null,
    division: p.division ?? null,
    residing_country: 'Bangladesh',
    height_cm: p.height_cm ?? null,
    is_featured: false,
    is_verified: p.identity_verification_status === 'verified',
    is_premium: false,
    is_boosted: false,
    platform_mode: (p.platform_mode as 'general' | 'islamic') ?? 'general',
    photo_visibility: (p.photo_visibility as 'public' | 'members_only' | 'blurred') ?? 'members_only',
    has_photo: p.has_photo ?? false,
    photo_url: p.photo_url ?? null,
    blurred: p.photo_visibility === 'blurred',
    completeness_score: 0,
    last_active_at: p.last_active_at ?? null,
    match_score: null,
    score_breakdown: null,
    interest_sent: false,
    is_shortlisted: true,
  }
}

/** "Active now" / "5 minutes ago" / "3 hours ago" / "2 days ago" for the shortlist rows. */
function lastSeen(iso: string | null | undefined, t: (ns: string, key: string, vars?: Record<string, string | number>) => string, locale: string) {
  if (!iso) return null
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000))
  const n = (v: number) => (locale === 'bn' ? toBnDigits(v) : v)
  if (mins < 5) return { fresh: true, text: t('dashboard', 'active_now') }
  if (mins < 60) return { fresh: true, text: t('common', 'minutes_ago', { n: n(mins) }) }
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return { fresh: hrs < 3, text: t('common', 'hours_ago', { n: n(hrs) }) }
  return { fresh: false, text: t('common', 'days_ago', { n: n(Math.min(Math.floor(hrs / 24), 365)) }) }
}

export default function Shortlist({ shortlisted }: Props) {
  const { t, locale } = useTranslation()

  const removeFromShortlist = (id: string) =>
    router.post(route('shortlist.toggle'), { target_id: id }, { preserveScroll: true })

  return (
    <AppLayout>
      <Head title={t('dashboard', 'shortlist_title')} />

      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="hidden lg:flex items-center gap-2 mb-6">
          <h1 className="text-2xl font-bold text-slate-900">{t('dashboard', 'shortlist_title')}</h1>
          <span className="text-base font-normal text-slate-400">(<CountUp value={shortlisted.total} />)</span>
        </div>

        {/* Mobile count */}
        <p className="lg:hidden text-[13px] font-bold text-slate-800 mb-3 px-1">
          <CountUp value={shortlisted.total} /> {t('dashboard', 'members_you_shortlisted') || 'Members you have shortlisted'}
        </p>

        {shortlisted.data.length === 0 ? (
          <EmptyState
            icon={Heart}
            title={t('dashboard', 'no_shortlist')}
            description={t('dashboard', 'no_shortlist_desc') || 'Start adding profiles you like to your shortlist.'}
            ctaLabel={t('dashboard', 'browse_profiles')}
            ctaHref={route('search.index')}
            secondaryLabel={t('dashboard', 'browse_matches') || 'Browse Matches'}
            secondaryHref={route('matches.index')}
          />
        ) : (
          <>
            {/* Mobile: compact list */}
            <div className="lg:hidden space-y-3">
              {shortlisted.data.map(profile => {
                const age     = profile.birth_date ? calcAge(profile.birth_date) : null
                const blurred = profile.photo_visibility === 'blurred'
                const active  = lastSeen(profile.last_active_at, t, locale)

                return (
                  <article
                    key={profile.registration_id}
                    className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
                  >
                    <Link
                      href={route('profile.show', { registrationId: profile.registration_id })}
                      className="flex gap-3 p-3"
                    >
                      {/* Avatar — square, height auto-matches the text column beside it */}
                      <div className="h-full min-h-[72px] w-[72px] self-stretch rounded-2xl overflow-hidden bg-slate-100 shrink-0 border-2 border-slate-200">
                        {profile.has_photo && profile.photo_url && !blurred ? (
                          <img
                            src={profile.photo_url}
                            alt={profile.name}
                            className="w-full h-full object-cover"
                            onError={e => { (e.target as HTMLImageElement).src = `/images/avatar-${profile.gender}.svg` }}
                          />
                        ) : blurred ? (
                          <div className="h-full w-full flex items-center justify-center bg-slate-200">
                            <EyeOff size={20} className="text-slate-400" />
                          </div>
                        ) : (
                          <div className={cn('h-full w-full flex items-center justify-center', profile.gender === 'female' ? 'bg-gradient-to-br from-rose-50 to-pink-100' : 'bg-gradient-to-br from-blue-50 to-sky-100')}>
                            <img src={`/images/avatar-${profile.gender}.svg`} alt="" className="h-9 w-9 opacity-40" />
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-900 text-[15px] leading-tight truncate">{profile.name}</p>
                        <p className="mt-1 font-mono text-xs font-semibold tracking-wide text-primary-700">{profile.registration_id}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {[
                            age ? `${age} ${t('common', 'yrs')}` : null,
                            profile.height_cm ? cmToFeetInches(profile.height_cm) : null,
                            profile.district,
                            profile.occupation,
                          ].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                    </Link>

                    {/* Actions */}
                    <div className="flex border-t border-slate-100">
                      <Link
                        href={route('profile.show', { registrationId: profile.registration_id })}
                        className="flex-1 whitespace-nowrap px-1 py-2.5 text-xs font-semibold text-primary-700 text-center hover:bg-slate-50 transition-colors"
                      >
                        {t('dashboard', 'view_profile')}
                      </Link>
                      <div className="w-px bg-slate-100" />
                      <button
                        type="button"
                        onClick={() => openCompose(profile.registration_id, profile.name)}
                        aria-label={t('dashboard', 'chat_now')}
                        className={cn('flex shrink-0 flex-col items-center justify-center gap-0.5 px-3 py-1.5 transition-colors hover:bg-slate-50', active?.fresh ? 'text-primary-700' : 'text-slate-600')}
                      >
                        <span className="flex items-center gap-1 text-xs font-semibold"><MessageSquare size={14} />{t('dashboard', 'chat_now')}</span>
                        {active && (
                          <span className={cn('inline-flex items-center gap-1 whitespace-nowrap text-[10.5px] font-semibold', active.fresh ? 'text-[#15803d]' : 'text-slate-500')}>
                            <span className={cn('h-1.5 w-1.5 rounded-full', active.fresh ? 'bg-[#22c55e]' : 'bg-slate-300')} />{active.text}
                          </span>
                        )}
                      </button>
                      <div className="w-px bg-slate-100" />
                      <button
                        onClick={() => removeFromShortlist(profile.registration_id)}
                        className="flex flex-1 items-center justify-center gap-1 px-2 py-2.5 text-xs font-semibold text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <X size={13} />
                        {t('dashboard', 'shortlist_remove')}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>

            {/* Desktop: 3D card grid — the Heart toggle un-shortlists. */}
            <div className="hidden lg:grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
              {shortlisted.data.map(profile => (
                <ProfileCard3D
                  key={profile.registration_id}
                  profile={toProfileCard(profile)}
                  isShortlisted
                />
              ))}
            </div>

            {/* Pagination */}
            {shortlisted.last_page > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                {shortlisted.current_page > 1 && (
                  <Button variant="outline" size="sm" onClick={() => router.get(shortlisted.prev_page_url ?? '', {}, { preserveScroll: true })}>
                    ← {t('common', 'previous')}
                  </Button>
                )}
                <span className="text-sm text-slate-500">{shortlisted.current_page} / {shortlisted.last_page}</span>
                {shortlisted.current_page < shortlisted.last_page && (
                  <Button variant="outline" size="sm" onClick={() => router.get(shortlisted.next_page_url ?? '', {}, { preserveScroll: true })}>
                    {t('common', 'next')} →
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  )
}
