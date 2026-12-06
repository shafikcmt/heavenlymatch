/// <reference path="../../types/ziggy.d.ts" />
import { burst } from '@/lib/confetti'
import { useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import { Heart, MessageCircle, ArrowRight, Eye, EyeOff, Lock, MapPin, X, BarChart3 } from 'lucide-react'
import type { PageProps, ProfileCard as ProfileCardType } from '@/types'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { use3DTilt } from '@/hooks/use3DTilt'
import { CompatibilityRing, compatibilityColor } from './CompatibilityRing'
import { ProfileBadge } from './ProfileBadge'
import { AvatarFallback } from './AvatarFallback'

interface Props {
  profile: ProfileCardType
  isShortlisted?: boolean
  interestSent?: boolean
  isNew?: boolean
  /** Denser, equal-height layout (shorter photo, icon-only breakdown + access). */
  compact?: boolean
  className?: string
}

const SCORE_LABEL: Record<string, string> = {
  age:        'score_age',
  location:   'score_location',
  religion:   'score_religion',
  education:  'score_education',
  occupation: 'score_occupation',
}

export function ProfileCard3D({
  profile,
  isShortlisted = false,
  interestSent = false,
  isNew = false,
  compact = false,
  className,
}: Props) {
  const { completion, auth } = usePage<PageProps>().props
  const { t } = useTranslation()
  const tiltRef = use3DTilt<HTMLDivElement>({ max: 8 })

  // Per-viewer "seen" indicator: logged-in users only, and only when the list
  // endpoint supplied the flag (otherwise nothing is rendered).
  const showSeenIcon = !!auth?.user && typeof profile.is_viewed_by_me === 'boolean'

  const [shortlisted, setShortlisted] = useState(isShortlisted)
  const [interested, setInterested] = useState(interestSent)
  const [showGuard, setShowGuard] = useState(false)
  const [showBreakdown, setShowBreakdown] = useState(false)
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

  const breakdownEntries = Object.entries(profile.score_breakdown ?? {}).filter(([, v]) => v > 0)
  const hasBreakdown = breakdownEntries.length > 0

  // ── Compact sizing tokens ──
  const ringSize = compact ? 44 : 60
  const ringStroke = compact ? 3 : 4
  const actIconSize = compact ? 14 : 16
  const actBtn = compact ? 'p-1.5' : 'p-2'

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
    burst(document.activeElement)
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

      {/* Score-breakdown modal — keeps the card height fixed (no inline expansion). */}
      {showBreakdown && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowBreakdown(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 size={16} className="text-primary-600" />
                <h3 className="text-sm font-bold text-slate-900">{t('dashboard', 'score_breakdown')}</h3>
              </div>
              <button onClick={() => setShowBreakdown(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-2">
              {breakdownEntries.map(([key, val]) => (
                <div key={key} className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">{t('dashboard', SCORE_LABEL[key] ?? key)}</span>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
                      <div className="h-full rounded-full bg-primary-500" style={{ width: `${Math.min(100, val)}%` }} />
                    </div>
                    <span className="w-6 text-right font-medium text-slate-700">{val}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div ref={tiltRef} className={cn('tilt-card group relative rounded-3xl hover:z-10', compact && 'h-full', className)}>
        <div className={cn(
          'relative overflow-hidden rounded-3xl border border-white/30 bg-white/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] backdrop-blur-lg',
          compact && 'flex h-full flex-col',
        )}>
          {/* ── Photo area ── */}
          <div className={cn('relative overflow-hidden bg-slate-100', compact ? 'aspect-square' : 'aspect-[4/5]')}>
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
                  <EyeOff size={compact ? 24 : 30} className="opacity-90" />
                  <span className={cn('font-semibold', compact ? 'text-xs' : 'text-sm')}>{t('dashboard', 'photo_hidden')}</span>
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
              <Link href={profileUrl} className="block h-full w-full">
                <AvatarFallback
                  name={profile.name}
                  seed={profile.registration_id}
                  className="h-full w-full"
                  letterClassName={compact ? 'text-5xl' : 'text-7xl'}
                />
              </Link>
            )}

            {/* Bottom gradient for legibility */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/70 via-transparent to-transparent" />

            {/* Badges (top-left) */}
            <div className={cn('absolute flex flex-col items-start', compact ? 'left-2 top-2 gap-1' : 'left-3 top-3 gap-1.5')}>
              {profile.is_verified && <ProfileBadge variant="verified" title={t('dashboard', 'badge_verified')} />}
              {profile.is_premium && <ProfileBadge variant="premium" title={t('dashboard', 'badge_premium')} />}
              {isNew && <ProfileBadge variant="new" label={t('dashboard', 'new_badge')} />}
            </div>

            {/* Halal mode (top-right) */}
            {profile.platform_mode === 'islamic' && (
              <span className={cn(
                'absolute rounded-full bg-emerald-500/90 font-bold text-white backdrop-blur-sm',
                compact ? 'right-2 top-2 px-1.5 py-0.5 text-[9px]' : 'right-3 top-3 px-2 py-0.5 text-[10px]',
              )}>
                ☪ {t('dashboard', 'halal_badge')}
              </span>
            )}
          </div>

          {/* ── Info area ── */}
          <div className={cn(
            'relative',
            compact ? 'flex flex-1 flex-col px-3 pb-3' : 'px-4 pb-4',
            score != null ? (compact ? 'pt-7' : 'pt-9') : (compact ? 'pt-5' : 'pt-6'),
          )}>
            {/* Compatibility ring around avatar (straddles the divider, left) */}
            {score != null && (
              <div className={cn('absolute', compact ? '-top-6 left-3' : '-top-8 left-4')}>
                <CompatibilityRing score={score} size={ringSize} stroke={ringStroke}>
                  <img
                    src={avatar}
                    alt=""
                    aria-hidden="true"
                    className={cn('rounded-full object-cover ring-2 ring-white', compact ? 'h-8 w-8' : 'h-11 w-11')}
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
              <div className={cn(
                'absolute flex items-center gap-0.5 rounded-full bg-white/90 p-1 shadow-lg backdrop-blur',
                compact ? '-top-4 right-3' : '-top-5 right-4',
              )}>
                <button
                  type="button"
                  onClick={toggleShortlist}
                  disabled={shortlistBusy}
                  aria-label={shortlisted ? t('dashboard', 'shortlist_remove') : t('dashboard', 'shortlist_add')}
                  className={cn('rounded-full transition-colors hover:bg-slate-100 disabled:opacity-60', actBtn)}
                >
                  <Heart size={actIconSize} className={shortlisted ? 'fill-primary-500 text-primary-500' : 'text-slate-500'} />
                </button>
                <button
                  type="button"
                  onClick={handleInterest}
                  disabled={interested || interestBusy}
                  aria-label={t('dashboard', 'message_btn')}
                  className={cn('rounded-full transition-colors hover:bg-slate-100 disabled:opacity-60', actBtn)}
                >
                  <MessageCircle size={actIconSize} className={interested ? 'fill-emerald-100 text-emerald-500' : 'text-slate-500'} />
                </button>
                <Link
                  href={profileUrl}
                  aria-label={t('dashboard', 'view_profile')}
                  className={cn('rounded-full text-slate-500 transition-colors hover:bg-slate-100', actBtn)}
                >
                  <ArrowRight size={actIconSize} />
                </Link>
              </div>
            )}

            {/* Name */}
            <Link
              href={profileUrl}
              className={cn(
                'block truncate font-display font-bold text-slate-900 transition-colors hover:text-primary-600',
                compact ? 'text-base' : 'text-xl',
              )}
            >
              {profile.name}
            </Link>

            {/* Age · location */}
            <p className={cn('mt-0.5 flex items-center gap-1 text-slate-500', compact ? 'text-xs' : 'text-sm')}>
              <span>{profile.age ? `${profile.age} ${t('common', 'yrs')}` : '—'}</span>
              {location && (
                <>
                  <span className="text-slate-300">·</span>
                  <MapPin size={12} className="shrink-0 text-slate-300" />
                  <span className="truncate">{location}</span>
                </>
              )}
              {showSeenIcon && (
                <span
                  className="ml-auto shrink-0"
                  title={t('dashboard', profile.is_viewed_by_me ? 'viewed_by_me' : 'not_viewed_by_me')}
                  aria-label={t('dashboard', profile.is_viewed_by_me ? 'viewed_by_me' : 'not_viewed_by_me')}
                >
                  {profile.is_viewed_by_me
                    ? <Eye size={15} className="text-primary-500" aria-hidden="true" />
                    : <EyeOff size={15} className="text-slate-400" aria-hidden="true" />}
                </span>
              )}
            </p>

            {compact ? (
              /* Uniform bottom bar — same height whether it shows the access button
                 or the breakdown icon (or nothing), so every card lines up. */
              <div className="mt-auto flex min-h-[2.25rem] items-end pt-2.5">
                {profile.blurred ? (
                  <button
                    type="button"
                    onClick={handleInterest}
                    disabled={interested || interestBusy}
                    title={t('dashboard', 'request_access')}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-70',
                      interested
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-primary-200 bg-primary-50 text-primary-700 hover:bg-primary-100',
                    )}
                  >
                    <Lock size={12} />
                    {interested ? t('dashboard', 'interest_sent_label') : t('dashboard', 'request_access')}
                  </button>
                ) : hasBreakdown ? (
                  <button
                    type="button"
                    onClick={() => setShowBreakdown(true)}
                    aria-label={t('dashboard', 'score_breakdown')}
                    title={t('dashboard', 'score_breakdown')}
                    className="inline-flex items-center justify-center rounded-full bg-slate-100 p-1.5 text-slate-500 transition-colors hover:bg-primary-50 hover:text-primary-600"
                  >
                    <BarChart3 size={15} />
                  </button>
                ) : null}
              </div>
            ) : (
              /* Non-compact (Search / Shortlist) — unchanged full-width access pill. */
              profile.blurred && (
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
              )
            )}
          </div>
        </div>

        {/* Cursor glare — above content, clipped to the card shape, click-through */}
        <div className="tilt-glare pointer-events-none absolute inset-0 z-20 rounded-3xl" aria-hidden="true" />
      </div>
    </>
  )
}
