import { Sunrise, Sun, CloudSun, Sunset, Moon, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'

/** The five daily prayers, in order, each with a time-of-day icon. */
export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'

const PRAYERS: { key: PrayerKey; Icon: LucideIcon }[] = [
  { key: 'fajr',    Icon: Sunrise },
  { key: 'dhuhr',   Icon: Sun },
  { key: 'asr',     Icon: CloudSun },
  { key: 'maghrib', Icon: Sunset },
  { key: 'isha',    Icon: Moon },
]

interface Props {
  /** Prayers the person regularly observes — the rest render as inactive. */
  active?: PrayerKey[]
  size?: 'sm' | 'md'
  className?: string
}

/**
 * Prayer-habit chips — a warm, glanceable read of a person's salah routine.
 *
 * Observed prayers glow amber (filled icon + amber chip); the rest stay as quiet
 * slate outlines. Reads as encouragement rather than a scorecard.
 */
export default function PrayerChips({ active = [], size = 'md', className }: Props) {
  const { t } = useTranslation()
  const activeSet = new Set(active)
  const iconSize = size === 'sm' ? 13 : 15

  return (
    <ul className={cn('flex flex-wrap gap-1.5', className)}>
      {PRAYERS.map(({ key, Icon }) => {
        const on = activeSet.has(key)
        return (
          <li
            key={key}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border font-medium transition-colors',
              size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
              on
                ? 'border-amber-200 bg-amber-50 text-amber-700'
                : 'border-slate-200 bg-white text-slate-400',
            )}
          >
            <Icon
              size={iconSize}
              className={on ? 'text-amber-500' : 'text-slate-300'}
              // Softly "fill" active icons with a translucent amber wash.
              fill={on ? 'currentColor' : 'none'}
              fillOpacity={on ? 0.2 : 0}
            />
            {t('islamic', `prayer_${key}`)}
          </li>
        )
      })}
    </ul>
  )
}
