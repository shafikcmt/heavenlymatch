/// <reference path="../../types/ziggy.d.ts" />
import { Link } from '@inertiajs/react'
import { MapPin, GraduationCap, Briefcase, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { use3DTilt } from '@/hooks/use3DTilt'
import { ProfileBadge } from './ProfileBadge'

/** Anonymised public-directory profile (guest-facing — no name, no photos). */
export interface PublicProfileData {
  id: string
  gender: 'male' | 'female'
  age: number | null
  height_cm: number | null
  marital_status: string | null
  district: string | null
  division: string | null
  occupation: string | null
  highest_qualification: string | null
  religion: string | null
  sect: string | null
  is_verified: boolean
  avatar_num: number
}

function feetInches(cm: number): string {
  return `${Math.floor(cm / 30.48)}′${Math.round(((cm / 30.48) % 1) * 12)}″`
}

/**
 * 3D-tilt card for the public /profiles grid. Shares the glassmorphism shell +
 * tilt hook with ProfileCard3D, but stays read-only (no auth actions) and
 * anonymised — placeholder avatar, no name, single "View Biodata" CTA.
 */
export function PublicProfileCard3D({ profile }: { profile: PublicProfileData }) {
  const { t } = useTranslation()
  const tiltRef = use3DTilt<HTMLDivElement>({ max: 8 })
  const location = [profile.district, profile.division].filter(Boolean).join(', ')

  return (
    <div ref={tiltRef} className="tilt-card group relative rounded-3xl hover:z-10">
      <div className="relative overflow-hidden rounded-3xl border border-white/30 bg-white/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] backdrop-blur-lg">
        {/* Anonymised photo area */}
        <div className="relative aspect-[4/5] overflow-hidden">
          <div
            className={cn(
              'flex h-full w-full items-center justify-center',
              profile.gender === 'female'
                ? 'bg-gradient-to-br from-rose-50 to-pink-100'
                : 'bg-gradient-to-br from-blue-50 to-sky-100',
            )}
          >
            <img
              src={`/images/marketing/profile-placeholder-${profile.gender}.svg`}
              alt=""
              aria-hidden="true"
              className="h-20 w-20 object-contain opacity-50 transition-transform duration-500 ease-out group-hover:scale-105"
              onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
            />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/50 via-transparent to-transparent" />

          {profile.is_verified && (
            <div className="absolute left-3 top-3">
              <ProfileBadge variant="verified" title={t('dashboard', 'badge_verified')} />
            </div>
          )}

          <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm',
                profile.gender === 'female' ? 'bg-rose-500/90' : 'bg-blue-500/90',
              )}
            >
              {profile.gender === 'female' ? t('common', 'female') : t('common', 'male')}
            </span>
            {profile.sect && (
              <span className="rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-medium text-slate-700 backdrop-blur">
                {profile.sect}
              </span>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="p-4">
          <p className="font-display text-lg font-bold text-slate-900">
            {profile.age ? t('marketing', 'public_age_years', { n: profile.age }) : '—'}
            {profile.height_cm ? `, ${feetInches(profile.height_cm)}` : ''}
          </p>
          {profile.marital_status && (
            <p className="mt-0.5 text-xs text-slate-400">
              {t('biodata', profile.marital_status) || profile.marital_status.replace('_', ' ')}
            </p>
          )}

          <div className="mt-2 space-y-1">
            {location && (
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin size={11} className="shrink-0 text-slate-300" />
                <span className="truncate">{location}</span>
              </p>
            )}
            {profile.highest_qualification && (
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <GraduationCap size={11} className="shrink-0 text-slate-300" />
                <span className="truncate">{profile.highest_qualification}</span>
              </p>
            )}
            {profile.occupation && (
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <Briefcase size={11} className="shrink-0 text-slate-300" />
                <span className="truncate">{profile.occupation}</span>
              </p>
            )}
          </div>

          <Link
            href={route('profiles.show', { registrationId: profile.id })}
            className="mt-3 flex items-center justify-center gap-1.5 rounded-full border border-primary-200 py-2 text-xs font-semibold text-primary-600 transition-colors hover:border-primary-400 hover:bg-primary-50"
          >
            {t('marketing', 'public_view_biodata')}
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      <div className="tilt-glare pointer-events-none absolute inset-0 z-20 rounded-3xl" aria-hidden="true" />
    </div>
  )
}
