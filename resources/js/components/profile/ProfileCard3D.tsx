/// <reference path="../../types/ziggy.d.ts" />
import { useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import { Heart, MessageCircle, ArrowRight, EyeOff, Lock, MapPin, X } from 'lucide-react'
import type { PageProps, ProfileCard as ProfileCardType } from '@/types'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { use3DTilt } from '@/hooks/use3DTilt'
import { CompatibilityRing, compatibilityColor } from './CompatibilityRing'
import { ProfileBadge } from './ProfileBadge'

interface Props {
  profile: ProfileCardType
  isShortlisted?: boolean
  interestSent?: boolean
  isNew?: boolean
  className?: string
}

export function ProfileCard3D({
  profile,
  isShortlisted = false,
  interestSent = false,
  isNew = false,
  className,
}: Props) {
  const { completion } = usePage<PageProps>().props
  const { t } = useTranslation()
  const tiltRef = use3DTilt<HTMLDivElement>({ max: 8 })

  const [shortlisted, setShortlisted] = useState(isShortlisted)
  const [interested, setInterested] = useState(interestSent)
  const [showGuard, setShowGuard] = useState(false)
  const [shortlistBusy, setShortlistBusy] = useState(false)
  const [interestBusy, setInterestBusy] = useState(false)

  const profileUrl = route('profile.show', { registrationId: profile.registration_id })
  const score = profile.match_score
  // Never surface a real photo when privacy says it must be blurred.
  const avatar =
    profile.has_photo && profile.photo_url && !profile.blurred
      ? profile.photo_url
      : `/images/avatar-${profile.gender}.svg`

  const location = [
    profile.district,
    profile.division,
    profile.residing_country !== 'Bangladesh' ? profile.residing_country : null,
  ]
    .filter(Boolean)
    .join(', ')

  const toggleShortlist = () => {
    if (shortlistBusy) return
    setShortlisted(v => !v)
    setShortlistBusy(true)
    router.post(
      route('shortlist.toggle'),
      { target_id: profile.registration_id },
      {
        preserveState: true,
        preserveScroll: true,
        onError: () => setShortlisted(v => !v),
        onFinish: () => setShortlistBusy(false),
      },
    )
  }

  const handleInterest = () => {
    if (interested || interestBusy) return
    if (!completion?.can_send_interest) {
      setShowGuard(true)
      return
    }
    setInterested(true)
    setInterestBusy(true)
    router.post(
      route('interests.store'),
      { receiver_id: profile.registration_id },
      {
        preserveState: true,
        preserveScroll: true,
        onError: () => setInterested(false),
        onFinish: () => setInterestBusy(false),
      },
    )
  }

  return (
    <>
      {showGuard && completion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowGuard(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">{t('dashboard', 'interest_block_title')}</h3>
              <button onClick={() => setShowGuard(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <p className="mb-5 text-sm text-slate-600">{t('dashboard', 'interest_block_body')}</p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowGuard(false)}
                className="flex-1 rounded-xl border border-slate-200 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                {t('dashboard', 'interest_block_dismiss')}
              </button>
              <Link
                href={completion.next_step_url}
                className="flex-1 rounded-xl bg-primary-600 py-2 text-center text-sm font-semibold text-white hover:bg-primary-700"
              >
                {t('dashboard', 'interest_block_cta')}
              </Link>
            </div>
          </div>
        </div>
      )}

      <div ref={tiltRef} className={cn('tilt-card group relative rounded-3xl hover:z-10', className)}>
        <div className="relative overflow-hidden rounded-3xl border border-white/30 bg-white/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] backdrop-blur-lg">
          {/* ── Photo area ── */}
          <div className="relative aspect-[4/5] overflow-hidden bg-slate-100">
            {profile.blurred ? (
              <>
                <img
                  src={profile.photo_url || `/images/avatar-${profile.gender}.svg`}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full scale-110 object-cover blur-xl"
                  onError={e => { (e.target as HTMLImageElement).src = `/images/avatar-${profile.gender}.svg` }}
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/30 text-white backdrop-blur-md">
                  <EyeOff size={30} className="opacity-90" />
                  <span className="text-sm font-semibold">{t('dashboard', 'photo_hidden')}</span>
                </div>
              </>
            ) : profile.has_photo && profile.photo_url ? (
              <Link href={profileUrl} className="block h-full w-full">
                <img
                  src={profile.photo_url}
                  alt={profile.name}
                  draggable={false}
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                />
              </Link>
            ) : (
              <div
                className={cn(
                  'flex h-full w-full items-center justify-center',
                  profile.gender === 'female'
                    ? 'bg-gradient-to-br from-rose-50 to-pink-100'
                    : 'bg-gradient-to-br from-blue-50 to-sky-100',
                )}
              >
                <img src={`/images/avatar-${profile.gender}.svg`} alt={profile.name} className="h-20 w-20 opacity-40" />
              </div>
            )}

            {/* Bottom gradient for legibility */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/70 via-transparent to-transparent" />

            {/* Badges (top-left) */}
            <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
              {profile.is_verified && <ProfileBadge variant="verified" title={t('dashboard', 'badge_verified')} />}
              {profile.is_premium && <ProfileBadge variant="premium" title={t('dashboard', 'badge_premium')} />}
              {isNew && <ProfileBadge variant="new" label={t('dashboard', 'new_badge')} />}
            </div>

            {/* Halal mode (top-right) */}
            {profile.platform_mode === 'islamic' && (
              <span className="absolute right-3 top-3 rounded-full bg-emerald-500/90 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                ☪ {t('dashboard', 'halal_badge')}
              </span>
            )}
          </div>

          {/* ── Info area ── */}
          <div className={cn('relative px-4 pb-4', score != null ? 'pt-9' : 'pt-6')}>
            {/* Compatibility ring around avatar (straddles the divider, left) */}
            {score != null && (
              <div className="absolute -top-8 left-4">
                <CompatibilityRing score={score} size={60} stroke={4}>
                  <img
                    src={avatar}
                    alt=""
                    aria-hidden="true"
                    className="h-11 w-11 rounded-full object-cover ring-2 ring-white"
                    onError={e => { (e.target as HTMLImageElement).src = `/images/avatar-${profile.gender}.svg` }}
                  />
                </CompatibilityRing>
                <span
                  className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-white px-1.5 py-0.5 text-[9px] font-bold shadow-sm"
                  style={{ color: compatibilityColor(score) }}
                >
                  {Math.round(score)}%
                </span>
              </div>
            )}

            {/* Floating action bar (straddles the divider, right) — hidden when photo is private */}
            {!profile.blurred && (
              <div className="absolute -top-5 right-4 flex items-center gap-0.5 rounded-full bg-white/90 p-1 shadow-lg backdrop-blur">
                <button
                  type="button"
                  onClick={toggleShortlist}
                  disabled={shortlistBusy}
                  aria-label={shortlisted ? t('dashboard', 'shortlist_remove') : t('dashboard', 'shortlist_add')}
                  className="rounded-full p-2 transition-colors hover:bg-slate-100 disabled:opacity-60"
                >
                  <Heart size={16} className={shortlisted ? 'fill-primary-500 text-primary-500' : 'text-slate-500'} />
                </button>
                <button
                  type="button"
                  onClick={handleInterest}
                  disabled={interested || interestBusy}
                  aria-label={t('dashboard', 'message_btn')}
                  className="rounded-full p-2 transition-colors hover:bg-slate-100 disabled:opacity-60"
                >
                  <MessageCircle size={16} className={interested ? 'fill-emerald-100 text-emerald-500' : 'text-slate-500'} />
                </button>
                <Link
                  href={profileUrl}
                  aria-label={t('dashboard', 'view_profile')}
                  className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100"
                >
                  <ArrowRight size={16} />
                </Link>
              </div>
            )}

            {/* Name */}
            <Link
              href={profileUrl}
              className="block truncate font-display text-xl font-bold text-slate-900 transition-colors hover:text-primary-600"
            >
              {profile.name}
            </Link>

            {/* Age · location */}
            <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500">
              <span>{profile.age ? `${profile.age} ${t('common', 'yrs')}` : '—'}</span>
              {location && (
                <>
                  <span className="text-slate-300">·</span>
                  <MapPin size={12} className="shrink-0 text-slate-300" />
                  <span className="truncate">{location}</span>
                </>
              )}
            </p>

            {/* Request Access (private photo) */}
            {profile.blurred && (
              <button
                type="button"
                onClick={handleInterest}
                disabled={interested || interestBusy}
                className={cn(
                  'mt-3 flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-70',
                  interested
                    ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'bg-primary-600 text-white hover:bg-primary-700',
                )}
              >
                <Lock size={14} />
                {interested ? t('dashboard', 'interest_sent_label') : t('dashboard', 'request_access')}
              </button>
            )}
          </div>
        </div>

        {/* Cursor glare — above content, clipped to the card shape, click-through */}
        <div className="tilt-glare pointer-events-none absolute inset-0 z-20 rounded-3xl" aria-hidden="true" />
      </div>
    </>
  )
}
