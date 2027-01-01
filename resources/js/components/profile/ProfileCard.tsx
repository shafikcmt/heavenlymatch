/// <reference path="../../types/ziggy.d.ts" />
import { useInterestReminder } from '@/hooks/useInterestReminder'
import { burst } from '@/lib/confetti'
import { Link, router, usePage } from '@inertiajs/react'
import { useFavorite } from '@/hooks/useFavorite'
import ShareButton from '@/components/profile/ShareButton'
import { openCompose } from '@/components/chat/ComposeModal'
import { MapPin, GraduationCap, Briefcase, Heart, Star, MessageSquare, Flame, CheckCircle2, X } from 'lucide-react'
import type { PageProps, ProfileCard as ProfileCardType } from '@/types'
import { cn, cmToFeetInches, scoreRingColor } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { useEffect, useState } from 'react'

interface Props {
  profile: ProfileCardType
  isShortlisted?: boolean
  interestSent?: boolean
  interestReminders?: number
  interestCooldown?: string | null
  className?: string
}

function MatchRing({ score }: { score: number }) {
  const r = 18
  const circ = 2 * Math.PI * r
  const offset = circ - (score / 100) * circ

  return (
    <div className="relative h-11 w-11">
      <svg viewBox="0 0 44 44" className="-rotate-90">
        {/* Track uses the soft brand rose (primary-100 = #ffe4e6) for consistency */}
        <circle cx="22" cy="22" r={r} fill="none" stroke="#ffe4e6" strokeWidth="3" />
        <circle
          cx="22" cy="22" r={r} fill="none"
          stroke={scoreRingColor(score)}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-slate-800">
        {score}
      </span>
    </div>
  )
}

function CompletionGuard({ nextStepUrl, onClose }: { nextStepUrl: string; onClose: () => void }) {
  const { t } = useTranslation()

  // Esc-to-close (spec a11y rule). Radix Modal covers this elsewhere; this
  // lightweight guard keeps its inline look but must still honour Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="completion-guard-title"
    >
      <div
        className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 id="completion-guard-title" className="font-bold text-slate-900">{t('dashboard', 'interest_block_title')}</h3>
          <button
            onClick={onClose}
            aria-label={t('common', 'close')}
            className="rounded-full p-1 text-slate-400 transition-colors hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50"
          >
            <X size={18} />
          </button>
        </div>
        <p className="text-sm text-slate-600 mb-5">{t('dashboard', 'interest_block_body')}</p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            {t('dashboard', 'interest_block_dismiss')}
          </button>
          <Link
            href={nextStepUrl}
            className="flex-1 rounded-xl bg-primary-600 py-2 text-sm font-semibold text-white text-center hover:bg-primary-700 transition-colors"
          >
            {t('dashboard', 'interest_block_cta')}
          </Link>
        </div>
      </div>
    </div>
  )
}

export function ProfileCard({ profile, isShortlisted = false, interestSent = false, interestReminders = 0, interestCooldown = null, className }: Props) {
  const { completion } = usePage<PageProps>().props
  const { t } = useTranslation()

  const fav = useFavorite(profile.registration_id)
  const [shortlisted, setShortlisted]     = useState(isShortlisted)
  const [interested, setInterested]       = useState(interestSent)
  const [justSent, setJustSent]           = useState(false)
  const [showGuard, setShowGuard]         = useState(false)
  const [shortlistBusy, setShortlistBusy] = useState(false)
  const [interestBusy, setInterestBusy]   = useState(false)
  const rem = useInterestReminder(profile.registration_id, interestReminders, interestCooldown)

  const isActive = profile.last_active_at
    ? Date.now() - new Date(profile.last_active_at).getTime() < 3_600_000
    : false

  const toggleShortlist = () => {
    if (shortlistBusy) return
    setShortlisted(v => !v) // optimistic
    setShortlistBusy(true)
    router.post(
      route('shortlist.toggle'),
      { target_id: profile.registration_id },
      {
        preserveState: true,
        preserveScroll: true,
        onError: () => setShortlisted(v => !v), // revert on error
        onFinish: () => setShortlistBusy(false),
      },
    )
  }

  const handleInterest = () => {
    if (interested) { rem.remind(); return }
    if (interestBusy) return
    if (!completion?.can_send_interest) {
      setShowGuard(true)
      return
    }
    burst(document.activeElement)
    setInterested(true) // optimistic
    setJustSent(true)   // trigger one-shot heart pulse
    setInterestBusy(true)
    // Reset the pulse flag after the 2-iteration animation finishes (~0.8s).
    window.setTimeout(() => setJustSent(false), 900)
    router.post(
      route('interests.store'),
      { receiver_id: profile.registration_id },
      {
        preserveState: true,
        preserveScroll: true,
        onError: () => setInterested(false), // revert on error
        onFinish: () => setInterestBusy(false),
      },
    )
  }

  return (
    <>
      {showGuard && completion && (
        <CompletionGuard
          nextStepUrl={completion.next_step_url}
          onClose={() => setShowGuard(false)}
        />
      )}

      <article
        className={cn(
          'group relative flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm card-hover',
          profile.is_boosted && 'ring-2 ring-orange-400',
          className,
        )}
      >
        {/* Photo area */}
        <Link href={route('profile.show', { registrationId: profile.registration_id })} className="block relative h-44 bg-slate-100 overflow-hidden">
          {profile.has_photo && profile.photo_url ? (
            <>
              <img
                src={profile.photo_url}
                alt={profile.name}
                className={cn(
                  'h-full w-full object-cover transition-transform duration-300 group-hover:scale-105',
                  profile.blurred && 'blur-xl',
                )}
                draggable={false}
                onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
              />
              {profile.blurred && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="rounded-full bg-black/40 px-3 py-1 text-[10px] font-medium text-white/90 backdrop-blur-sm">
                    {t('dashboard', 'photo_private')}
                  </span>
                </div>
              )}
            </>
          ) : (
            <div className={`h-full w-full flex items-center justify-center ${profile.gender === 'female' ? 'bg-gradient-to-br from-rose-50 to-pink-100' : 'bg-gradient-to-br from-blue-50 to-sky-100'}`}>
              <img
                src={`/images/avatar-${profile.gender}.svg`}
                alt={profile.name}
                className="h-16 w-16 opacity-40"
                onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
              />
            </div>
          )}

          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

          {/* Match ring top-right */}
          {profile.match_score != null && (
            <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded-full p-0.5">
              <MatchRing score={profile.match_score} />
            </div>
          )}

          {/* Boosted flame */}
          {profile.is_boosted && (
            <div className="absolute top-2 left-2 rounded-full bg-orange-500 p-1.5">
              <Flame size={12} className="text-white" />
            </div>
          )}

          {/* Active indicator */}
          {isActive && (
            <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-medium text-emerald-700">{t('dashboard', 'online_now')}</span>
            </div>
          )}

          {/* Platform badge */}
          {profile.platform_mode === 'islamic' && (
            <div className="absolute bottom-2 left-2 rounded-full bg-emerald-500/90 backdrop-blur-sm px-2 py-0.5 text-[10px] font-bold text-white">
              ☪ {t('dashboard', 'halal_badge')}
            </div>
          )}
          {profile.platform_mode !== 'islamic' && (
            <div className="absolute bottom-2 left-2 rounded-full bg-slate-700/80 backdrop-blur-sm px-2 py-0.5 text-[10px] font-bold text-white">
              🌐 {t('biodata', 'mode_general')}
            </div>
          )}
        </Link>

        {/* Card body */}
        <div className="flex flex-col flex-1 p-3.5 gap-1.5">
          {/* Name + verified */}
          <div className="flex items-center gap-1.5 min-w-0">
            <Link
              href={route('profile.show', { registrationId: profile.registration_id })}
              className="font-semibold text-slate-900 hover:text-primary-600 transition-colors text-sm truncate"
            >
              {profile.name}
            </Link>
            {profile.is_verified && (
              <CheckCircle2 size={13} className="text-blue-500 shrink-0" />
            )}
            {profile.is_premium && (
              <Star size={12} className="text-amber-500 fill-amber-400 shrink-0" />
            )}
            <ShareButton url={new URL(route('profile.show', { registrationId: profile.registration_id }), window.location.origin).toString()} title={`${profile.name} — HeavenlyMatch`} size={14} className="-my-1 ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#02359e] hover:bg-[#e4edfd] active:scale-95" />
          </div>

          {/* Age · marital status */}
          <p className="text-xs text-slate-500 leading-tight">
            {profile.age ? `${profile.age} ${t('common', 'yrs')}` : '—'}
            {profile.marital_status ? ` · ${t('biodata', profile.marital_status)}` : ''}
          </p>

          {/* Location */}
          {(profile.district || profile.division || profile.residing_country) && (
            <p className="flex items-center gap-1 text-xs text-slate-400">
              <MapPin size={10} className="shrink-0 text-slate-300" />
              <span className="truncate">
                {[profile.district, profile.division, profile.residing_country !== 'Bangladesh' ? profile.residing_country : null]
                  .filter(Boolean).join(', ')}
              </span>
            </p>
          )}

          {/* Chips */}
          <div className="flex flex-wrap gap-1 mt-0.5">
            {profile.highest_qualification && (
              <span className="flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                <GraduationCap size={9} />
                {t('biodata', `qual_${profile.highest_qualification}`)}
              </span>
            )}
            {profile.occupation && (
              <span className="flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                <Briefcase size={9} />
                <span className="truncate max-w-[80px]">{profile.occupation}</span>
              </span>
            )}
            {profile.height_cm && (
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                {cmToFeetInches(profile.height_cm)}
              </span>
            )}
          </div>

          {/* Action buttons */}
          <div className="mt-auto pt-2.5 flex gap-2 border-t border-slate-100">
            <button
              onClick={toggleShortlist}
              disabled={shortlistBusy}
              aria-label={shortlisted ? t('dashboard', 'shortlist_remove') : t('dashboard', 'shortlist_add')}
              className={cn(
                'flex items-center justify-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-[colors,transform] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50 disabled:opacity-60 motion-reduce:active:scale-100',
                shortlisted
                  ? 'border-amber-300 bg-amber-50 text-amber-600 hover:bg-amber-100'
                  : 'border-slate-200 text-slate-500 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-600',
              )}
            >
              <Star size={12} className={shortlisted ? 'fill-amber-500' : ''} />
            </button>

            <button
              onClick={fav.toggle}
              disabled={fav.busy}
              aria-label={fav.fav ? t('dashboard', 'favorite_remove') : t('dashboard', 'favorite_add')}
              className={cn(
                'flex items-center justify-center rounded-lg border px-2.5 py-1.5 text-xs transition active:scale-95 disabled:opacity-60',
                fav.fav ? 'border-rose-300 bg-rose-50 text-rose-600' : 'border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600',
              )}
            >
              <Heart size={12} className={fav.fav ? 'fill-rose-500' : ''} />
            </button>

            <button
              type="button"
              onClick={() => openCompose(profile.registration_id, profile.name)}
              aria-label={t('dashboard', 'chat_now')}
              className="flex items-center justify-center rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-500 transition active:scale-95 hover:bg-slate-50"
            >
              <MessageSquare size={12} />
            </button>

            <button
              onClick={handleInterest}
              disabled={interestBusy || rem.busy}
              aria-label={t('dashboard', 'interest_btn')}
              className={cn(
                'flex-1 flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-[colors,transform] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50 disabled:opacity-70 motion-reduce:active:scale-100',
                interested
                  ? 'bg-amber-500 text-white hover:bg-amber-600'
                  : 'bg-primary-600 text-white hover:bg-primary-700',
              )}
            >
              <Heart size={12} className={cn(justSent && 'animate-heart-pulse')} />
              {interested ? rem.label : t('dashboard', 'interest_btn')}
            </button>

            <Link
              href={route('profile.show', { registrationId: profile.registration_id })}
              aria-label={t('dashboard', 'view_profile')}
              className="flex items-center justify-center rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-[colors,transform] active:scale-95 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50 motion-reduce:active:scale-100"
            >
              →
            </Link>
          </div>
          {rem.notice && interested && (
            <p role="status" className="mt-2 rounded-lg bg-amber-50 px-3 py-1.5 text-[12.5px] font-medium leading-snug text-amber-800">{rem.notice}</p>
          )}
        </div>
      </article>
    </>
  )
}
