import { forwardRef } from 'react'
import { BadgeCheck, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import type { PaletteItem } from './types'

interface Props {
  item: PaletteItem
  active: boolean
  onSelect: () => void
  onHover: () => void
}

/** Compatibility badge colour + label: High ≥75 green, Medium ≥50 amber, else slate. */
function matchTone(score: number): { cls: string; key: string } {
  if (score >= 75) return { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', key: 'cmdk_match_high' }
  if (score >= 50) return { cls: 'bg-amber-50 text-amber-700 border-amber-200', key: 'cmdk_match_medium' }
  return { cls: 'bg-slate-100 text-slate-500 border-slate-200', key: 'cmdk_match_low' }
}

export const SearchResultItem = forwardRef<HTMLButtonElement, Props>(
  ({ item, active, onSelect, onHover }, ref) => {
    const { t } = useTranslation()
    const tone = matchTone(item.match_score)
    const avatar = item.photo_url || `/images/avatar-${item.gender}.svg`
    const meta = [item.age ? `${item.age}` : null, item.district, item.highest_qualification]
      .filter(Boolean)
      .join(' · ')

    return (
      <button
        ref={ref}
        type="button"
        role="option"
        aria-selected={active}
        onClick={onSelect}
        onMouseMove={onHover}
        className={cn(
          'flex w-full items-center gap-3 border-l-2 px-4 py-2.5 text-left transition-colors',
          active ? 'border-primary-600 bg-slate-50' : 'border-transparent hover:bg-slate-50 active:bg-slate-100',
        )}
      >
        {/* Avatar */}
        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-slate-100">
          <img
            src={avatar}
            alt=""
            aria-hidden="true"
            className={cn('h-full w-full object-cover', item.blurred && 'blur-[6px] scale-110')}
            onError={e => {
              ;(e.target as HTMLImageElement).src = `/images/avatar-${item.gender}.svg`
            }}
          />
        </span>

        {/* Name + meta */}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1">
            <span className="truncate text-sm font-semibold text-slate-900">{item.name}</span>
            {item.is_verified && <BadgeCheck size={13} className="shrink-0 text-emerald-500" />}
          </span>
          {meta && <span className="block truncate text-xs text-slate-500">{meta}</span>}
        </span>

        {/* Compatibility badge */}
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold',
            tone.cls,
          )}
          title={t('dashboard', tone.key)}
        >
          <Sparkles size={10} />
          {item.match_score}%
        </span>
      </button>
    )
  },
)
SearchResultItem.displayName = 'SearchResultItem'
