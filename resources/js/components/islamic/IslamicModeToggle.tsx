import { Moon, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { useIslamicMode } from '@/contexts/IslamicModeContext'

interface Props {
  /** Show the "Islamic Mode" text label alongside the pill. */
  showLabel?: boolean
  /** Render for a dark / brand-green header (label + focus ring adapt). */
  inverted?: boolean
  className?: string
}

/**
 * Islamic Mode pill toggle — sits in the header beside the language switcher.
 *
 *  Off → slate-200 track, crescent Moon on the thumb.
 *  On  → slate-900 track, Sparkles (star) on the thumb.
 *
 * The thumb slides with a spring easing while the two thumb icons crossfade,
 * so the switch reads as a calm change of mode rather than a hard flip.
 */
export default function IslamicModeToggle({ showLabel = true, inverted = false, className }: Props) {
  const { islamic, toggle } = useIslamicMode()
  const { t } = useTranslation()

  return (
    <button
      type="button"
      role="switch"
      aria-checked={islamic}
      onClick={toggle}
      aria-label={t('islamic', 'mode_label')}
      className={cn(
        'group inline-flex items-center gap-2 rounded-full outline-none transition-colors',
        'focus-visible:ring-2 focus-visible:ring-offset-2',
        inverted ? 'focus-visible:ring-white/60 focus-visible:ring-offset-transparent' : 'focus-visible:ring-slate-400 focus-visible:ring-offset-white',
        className,
      )}
    >
      {showLabel && (
        <span
          className={cn(
            'text-sm font-semibold whitespace-nowrap',
            inverted ? 'text-white/90' : 'text-slate-700',
          )}
        >
          {t('islamic', 'mode_label')}
        </span>
      )}

      {/* Track */}
      <span
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5',
          'transition-colors duration-normal',
          islamic ? 'bg-slate-900' : 'bg-slate-200 group-hover:bg-slate-300',
        )}
      >
        {/* Thumb — white circle that slides + crossfades its icon */}
        <span
          className={cn(
            'relative flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-sm',
            'transition-transform duration-normal ease-spring',
            islamic ? 'translate-x-5' : 'translate-x-0',
          )}
        >
          {/* Moon (off) */}
          <Moon
            size={11}
            className={cn(
              'absolute text-slate-500 transition-opacity duration-normal',
              islamic ? 'opacity-0' : 'opacity-100',
            )}
          />
          {/* Sparkles / star (on) */}
          <Sparkles
            size={11}
            className={cn(
              'absolute text-slate-900 transition-opacity duration-normal',
              islamic ? 'opacity-100' : 'opacity-0',
            )}
          />
        </span>
      </span>
    </button>
  )
}
