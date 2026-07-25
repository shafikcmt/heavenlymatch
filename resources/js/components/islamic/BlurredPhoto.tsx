import { Moon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { useIslamicMode } from '@/contexts/IslamicModeContext'

export type PhotoAccessStatus = 'pending' | 'granted' | 'denied' | null

interface Props {
  src?: string | null
  alt: string
  gender?: 'male' | 'female' | string
  /**
   * Server-enforced privacy blur. When true the photo is hidden and the only
   * way through is an approved access request — a client toggle can't lift it.
   */
  blurred?: boolean
  /**
   * When true, also blur in the active Islamic-mode view even if the server did
   * not lock the photo (respectful opposite-gender viewing). Purely presentational.
   */
  enforceInIslamicMode?: boolean
  /** Status of a pending "request access" flow — swaps the CTA for a status pill. */
  accessStatus?: PhotoAccessStatus
  /** Called when the user taps "Request Access". Omit to hide the button. */
  onRequestAccess?: () => void
  /** Aspect / sizing is controlled by the caller via className on the wrapper. */
  className?: string
  rounded?: string
}

/**
 * Reusable privacy-blurred photo.
 *
 * Elegant, not punitive: a heavily blurred image (`blur-xl`) under a soft
 * `bg-slate-900/40` scrim with a crescent moon, a short privacy line, and an
 * amber-outlined "Request Access" affordance. The blur animates (300ms) rather
 * than snapping, so toggling Islamic mode feels like a gentle veil settling.
 */
export default function BlurredPhoto({
  src,
  alt,
  gender = 'male',
  blurred = false,
  enforceInIslamicMode = false,
  accessStatus = null,
  onRequestAccess,
  className,
  rounded = 'rounded-2xl',
}: Props) {
  const { t } = useTranslation()
  const { islamic } = useIslamicMode()

  // Server lock always hides; Islamic-mode enforcement is a softer, view-only veil.
  const softVeil = enforceInIslamicMode && islamic && !blurred
  const hidden = blurred || softVeil
  const genderTint = gender === 'female'
    ? 'from-rose-50 to-pink-100'
    : 'from-blue-50 to-sky-100'

  return (
    <div className={cn('relative overflow-hidden bg-slate-100', rounded, className)}>
      {src ? (
        <img
          src={src}
          alt={alt}
          draggable={false}
          className={cn(
            'h-full w-full object-cover photo-blur-transition',
            hidden && 'blur-xl scale-110 private-photo',
          )}
          onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
        />
      ) : (
        <div className={cn('flex h-full w-full items-center justify-center bg-gradient-to-br', genderTint)}>
          <img
            src={`/images/avatar-${gender === 'female' ? 'female' : 'male'}.svg`}
            alt={alt}
            className="h-16 w-16 opacity-40"
            onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
          />
        </div>
      )}

      {/* Privacy scrim + affordances */}
      {hidden && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-slate-900/40 px-4 text-center islamic-mode-fade">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
            <Moon size={20} className="text-white" />
          </span>
          <p className="text-xs font-medium text-white/95">{t('islamic', 'photo_hidden')}</p>

          {onRequestAccess && (
            accessStatus === 'pending' ? (
              <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium text-amber-100 backdrop-blur-sm">
                {t('islamic', 'request_pending')}
              </span>
            ) : accessStatus === 'granted' ? (
              <span className="rounded-full bg-emerald-500/25 px-3 py-1 text-[11px] font-medium text-emerald-50 backdrop-blur-sm">
                {t('islamic', 'request_granted')}
              </span>
            ) : accessStatus === 'denied' ? (
              <span className="rounded-full bg-red-500/25 px-3 py-1 text-[11px] font-medium text-red-50 backdrop-blur-sm">
                {t('islamic', 'request_denied')}
              </span>
            ) : (
              <button
                type="button"
                onClick={onRequestAccess}
                className="rounded-full border border-amber-400 px-3.5 py-1.5 text-[11px] font-semibold text-amber-100 transition-colors hover:bg-amber-400/20"
              >
                {t('islamic', 'request_access')}
              </button>
            )
          )}
        </div>
      )}
    </div>
  )
}
