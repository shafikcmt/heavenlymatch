/// <reference path="../../types/ziggy.d.ts" />
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { router } from '@inertiajs/react'
import { Search, X, ArrowRight, Pencil } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { FilterChip } from './FilterChip'
import { SearchResultItem } from './SearchResultItem'
import { MobileProfileCard } from '@/components/mobile/MobileProfileCard'
import { EmptyState } from '@/components/mobile/EmptyState'
import { RELIGION_OPTIONS, OCCUPATION_CATEGORIES, EDUCATION_FILTER_LEVELS } from '@/lib/profileOptions'
import { loadDivisions, type Division } from '@/lib/address-data'
import { type ProfileCard as ProfileCardType } from '@/types'
import type { PaletteGroup } from './types'

interface Props {
  open: boolean
  onClose: () => void
}

/** Header-panel filter categories. Single-select; each maps to one query param. */
type CategoryKey = 'religious' | 'education' | 'profession' | 'location'
interface CategoryDef { key: CategoryKey; labelKey: string; param: string }
interface SubOption { value: string; label: string }

const CATEGORIES: CategoryDef[] = [
  { key: 'religious',  labelKey: 'cmdk_cat_religious',  param: 'religion' },
  { key: 'education',  labelKey: 'cmdk_cat_education',   param: 'education' },
  { key: 'profession', labelKey: 'cmdk_cat_profession', param: 'occupation_category' },
  { key: 'location',   labelKey: 'cmdk_cat_location',   param: 'division' },
]

/** Quick-search JSON response — value-filter mode returns cards+total; else groups. */
interface PanelResponse {
  total: number | null
  cards: ProfileCardType[]
  groups: PaletteGroup[]
}

const GROUP_LABEL: Record<string, string> = {
  results: 'cmdk_group_results',
  top: 'cmdk_group_top',
  new: 'cmdk_group_new',
  recent: 'cmdk_group_recent',
}

function KbdHint({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-slate-500">
      {children}
    </kbd>
  )
}

export function CommandPalette({ open, onClose }: Props) {
  const { t, locale } = useTranslation()
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey | null>(null)
  const [selectedValue, setSelectedValue] = useState('')
  const [divisions, setDivisions] = useState<Division[]>([])

  const [groups, setGroups] = useState<PaletteGroup[]>([])
  const [cards, setCards] = useState<ProfileCardType[]>([])
  const [total, setTotal] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])

  const activeCategory = useMemo(
    () => CATEGORIES.find(c => c.key === selectedCategory) ?? null,
    [selectedCategory],
  )
  const filterActive = !!(activeCategory && selectedValue)

  // Flat list across all groups — the model for keyboard navigation (groups mode).
  const flat = useMemo(() => groups.flatMap(g => g.items), [groups])

  // Sub-category options for the selected category (single source per category).
  const subOptions: SubOption[] = useMemo(() => {
    switch (selectedCategory) {
      case 'religious':  return RELIGION_OPTIONS.map(o => ({ value: o.value, label: o.label }))
      case 'education':  return EDUCATION_FILTER_LEVELS.map(o => ({ value: o.value, label: t('biodata', o.labelKey) }))
      case 'profession': return OCCUPATION_CATEGORIES.map(o => ({ value: o.value, label: t('biodata', o.labelKey) }))
      case 'location':   return divisions.map(d => ({ value: d.name, label: locale === 'bn' ? d.bn_name : d.name }))
      default:           return []
    }
  }, [selectedCategory, divisions, locale, t])

  // Lock body scroll while open.
  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [open])

  // Lazy-load Bangladesh divisions the first time the Location tab is opened.
  useEffect(() => {
    if (selectedCategory === 'location' && divisions.length === 0) {
      loadDivisions().then(setDivisions).catch(() => {})
    }
  }, [selectedCategory, divisions.length])

  // Debounced (300ms) fetch to the quick-search endpoint.
  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    setLoading(true)
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams()
        if (activeCategory && selectedValue) params.set(activeCategory.param, selectedValue)

        const res = await fetch(`${route('search.quick')}?${params.toString()}`, {
          headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
          credentials: 'same-origin',
          signal: controller.signal,
        })
        const data: PanelResponse = await res.json()
        setGroups(Array.isArray(data.groups) ? data.groups : [])
        setCards(Array.isArray(data.cards) ? data.cards : [])
        setTotal(typeof data.total === 'number' ? data.total : null)
        setActiveIndex(0)
      } catch {
        if (!controller.signal.aborted) { setGroups([]); setCards([]); setTotal(null) }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 300)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [open, selectedCategory, selectedValue, activeCategory])

  // Keep the active row in view (groups mode).
  useEffect(() => {
    itemRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  if (!open) return null

  const openProfile = (registrationId: string) => {
    router.visit(route('profile.show', { registrationId }))
    onClose()
  }

  // Single-select category: clicking the active one clears it; switching resets the sub-value.
  const selectCategory = (key: CategoryKey) => {
    setSelectedCategory(prev => (prev === key ? null : key))
    setSelectedValue('')
  }

  // Single-select sub-value chip (toggle off if re-clicked).
  const selectValue = (value: string) => {
    setSelectedValue(prev => (prev === value ? '' : value))
  }

  // Hand the current query + selected filter off to the full /search page.
  const viewAllResults = () => {
    const params = new URLSearchParams()
    if (activeCategory && selectedValue) params.set(activeCategory.param, selectedValue)
    const qs = params.toString()
    router.visit(route('search.index') + (qs ? `?${qs}` : ''))
    onClose()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex(i => Math.min(i + 1, Math.max(flat.length - 1, 0)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex(i => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const item = flat[activeIndex]
      if (item) openProfile(item.registration_id)
    }
  }

  const showGroupsEmpty = !loading && !filterActive && flat.length === 0
  const showCardsEmpty = !loading && filterActive && cards.length === 0

  // Running counter so each rendered item maps to its flat-list index.
  let runningIndex = -1

  // Portalled to <body> so `fixed inset-0` covers the true viewport rather than
  // the page-transition transform wrapper this component is nested under.
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-slate-900/40 p-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onMouseDown={e => e.stopPropagation()}
        onKeyDown={onKeyDown}
        className="animate-fade-in w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5"
      >
        {/* Heading — this panel is fully click-driven (category → sub-option),
            so there is no text-search input. */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-800 sm:text-lg">
              {t('dashboard', 'cmdk_search_by_category')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {t('dashboard', 'cmdk_category_hint')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common', 'close')}
            className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={18} />
          </button>
        </div>

        {/* Category tabs (single-select) — single horizontal scrollable row */}
        <div className="flex flex-nowrap items-center gap-2 overflow-x-auto scrollbar-none border-b border-slate-100 px-4 py-3">
          {CATEGORIES.map(cat => (
            <button
              key={cat.key}
              type="button"
              aria-pressed={selectedCategory === cat.key}
              onClick={() => selectCategory(cat.key)}
              className={cn(
                'inline-flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors duration-150',
                selectedCategory === cat.key
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 active:bg-slate-200',
              )}
            >
              {t('dashboard', cat.labelKey)}
            </button>
          ))}
        </div>

        {/* Sub-category chips for the selected category (single-select) */}
        {selectedCategory && (
          <div className="border-b border-slate-100 bg-slate-50/60 px-4 py-3">
            {subOptions.length === 0 ? (
              <span className="text-xs text-slate-400">{t('common', 'loading')}</span>
            ) : (
              <div className="flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {subOptions.map(opt => (
                  <FilterChip
                    key={opt.value}
                    label={opt.label}
                    active={selectedValue === opt.value}
                    onToggle={() => selectValue(opt.value)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Count + Edit (only when a value filter is applied) */}
        {filterActive && !loading && (
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
            <p className="text-sm font-medium text-slate-700">
              {t('dashboard', 'cmdk_pref_match_count', { count: total ?? 0 })}
            </p>
            <button
              type="button"
              onClick={() => setSelectedValue('')}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary-600 transition-colors hover:bg-primary-50"
            >
              <Pencil size={13} />
              {t('common', 'edit')}
            </button>
          </div>
        )}

        {/* Results */}
        <div className="max-h-[46vh] overflow-y-auto py-2" role="listbox">
          {loading && (
            <div className="space-y-2 px-3 py-2">
              {[0, 1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-3">
                  <div className="skeleton-shimmer h-10 w-10 animate-shimmer rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <div className="skeleton-shimmer h-3 w-1/3 animate-shimmer rounded" />
                    <div className="skeleton-shimmer h-2.5 w-1/2 animate-shimmer rounded" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Value-filter mode → full profile cards (reuses the listing card) */}
          {!loading && filterActive && (
            showCardsEmpty ? (
              <EmptyState
                icon={Search}
                title={t('dashboard', 'no_profiles_found')}
                description={t('dashboard', 'try_different_filters') || undefined}
              />
            ) : (
              <div className="space-y-3 px-3 py-1">
                {cards.map((card, i) => (
                  <MobileProfileCard
                    key={card.registration_id}
                    profile={card}
                    index={i + 1}
                    pageFrom={1}
                    interestSent={card.interest_sent ?? false}
                    isShortlisted={card.is_shortlisted ?? false}
                    isNew={card.is_new ?? false}
                  />
                ))}
              </div>
            )
          )}

          {/* No-filter mode → keyword / curated groups */}
          {!loading && !filterActive && showGroupsEmpty && (
            <div className="px-4 py-10 text-center text-sm text-slate-500">
              {t('dashboard', 'cmdk_empty')}
            </div>
          )}

          {!loading && !filterActive && !showGroupsEmpty &&
            groups.map(group => (
              <div key={group.key} className="mb-1">
                <p className="px-4 pb-1.5 pt-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {t('dashboard', GROUP_LABEL[group.key] ?? 'cmdk_group_results')}
                </p>
                {group.items.map(item => {
                  runningIndex += 1
                  const idx = runningIndex
                  return (
                    <SearchResultItem
                      key={item.registration_id}
                      ref={el => { itemRefs.current[idx] = el }}
                      item={item}
                      active={idx === activeIndex}
                      onSelect={() => openProfile(item.registration_id)}
                      onHover={() => setActiveIndex(idx)}
                    />
                  )
                })}
              </div>
            ))}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-4 border-t border-slate-100 bg-white px-4 py-2.5 text-[11px] text-slate-400">
          {/* Keyboard hints are desktop-only (irrelevant on touch) */}
          <div className="hidden items-center gap-4 sm:flex">
            <span className="flex items-center gap-1">
              <KbdHint>↑</KbdHint>
              <KbdHint>↓</KbdHint>
              {t('dashboard', 'cmdk_nav_hint')}
            </span>
            <span className="flex items-center gap-1">
              <KbdHint>↵</KbdHint>
              {t('dashboard', 'cmdk_open_hint')}
            </span>
            <span className="flex items-center gap-1">
              <KbdHint>esc</KbdHint>
              {t('dashboard', 'cmdk_close_hint')}
            </span>
          </div>

          <button
            type="button"
            onClick={viewAllResults}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-primary-700 active:scale-95"
          >
            {t('dashboard', 'cmdk_view_all')}
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
