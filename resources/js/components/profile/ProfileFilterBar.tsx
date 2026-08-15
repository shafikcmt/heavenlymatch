/// <reference path="../../types/ziggy.d.ts" />
import { router, useForm } from '@inertiajs/react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/ui/Button'
import { Search as SearchIcon, SlidersHorizontal, ChevronUp, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { BangladeshAddressPicker } from '@/components/forms/BangladeshAddressPicker'

export interface ProfileFilters {
  age_min?: string; age_max?: string
  height_cm_min?: string; height_cm_max?: string
  division?: string; district?: string; residing_country?: string
  marital_status?: string; occupation_category?: string; education?: string
  religion?: string; sect?: string
  income_min?: string; income_max?: string
  keyword?: string; sort?: string
}

interface Props {
  /** Server-provided current filter values used to seed the form. */
  filters: ProfileFilters
  /** Ziggy route name the form submits/clears to (e.g. 'search.index', 'matches.index'). */
  routeName: string
  /** Show the sort dropdown. Off for compatibility-ranked pages like Matches. */
  showSort?: boolean
  /** Notifies the parent while a filter request is in flight (drives its skeleton). */
  onLoadingChange?: (loading: boolean) => void
}

function FilterSelect({ name, label, value, onChange, options }: {
  name: string; label: string; value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
}) {
  const { t } = useTranslation()
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
      >
        <option value="">{t('common', 'any')}</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}

/**
 * Shared search + advanced-filter form for profile listing pages. Self-contained:
 * owns its own useForm and submits to `routeName`, so the host page only renders
 * results. The filter toggle sits on its own row below the search bar.
 */
export function ProfileFilterBar({ filters, routeName, showSort = true, onLoadingChange }: Props) {
  const { t } = useTranslation()

  // Two independent, mutually-exclusive collapsible sections:
  //  • showSearchById      — the "Search by ID" + sort row (bottom-nav Search tab)
  //  • showAdvancedFilters — the advanced filter fields (Filter FAB / desktop toggle)
  // Opening one always closes the other, so mobile never stacks two panels.
  const hasFilterValues = Object.entries(filters)
    .some(([k, v]) => k !== 'sort' && k !== 'keyword' && v != null && v !== '')
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(hasFilterValues)
  const [showSearchById, setShowSearchById] = useState(
    !hasFilterValues && !!filters.keyword && filters.keyword !== '',
  )

  const openAdvancedFilters = () => { setShowAdvancedFilters(true); setShowSearchById(false) }

  // The bottom-nav Search tab navigates here with ?focus=id to open ONLY the
  // Search-by-ID row and focus its input. The param is stripped afterwards so it
  // fires once and never leaks into the FAB / advanced-filters flow.
  const keywordRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    if (params.get('focus') !== 'id') return

    setShowSearchById(true)
    setShowAdvancedFilters(false)
    requestAnimationFrame(() => keywordRef.current?.focus())

    params.delete('focus')
    const qs = params.toString()
    window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : ''))
  }, [])

  const { data, setData, get, processing } = useForm<ProfileFilters>({
    age_min: filters.age_min ?? '',
    age_max: filters.age_max ?? '',
    height_cm_min: filters.height_cm_min ?? '',
    height_cm_max: filters.height_cm_max ?? '',
    division: filters.division ?? '',
    district: filters.district ?? '',
    residing_country: filters.residing_country ?? '',
    marital_status: filters.marital_status ?? '',
    occupation_category: filters.occupation_category ?? '',
    education: filters.education ?? '',
    religion: filters.religion ?? '',
    sect: filters.sect ?? '',
    income_min: filters.income_min ?? '',
    income_max: filters.income_max ?? '',
    keyword: filters.keyword ?? '',
    sort: filters.sort ?? 'newest',
  })

  // Advanced-filters bottom sheet: keep it mounted through the 300ms close
  // animation (so it can slide back down), and lock body scroll + honour Escape
  // while it's open.
  const [sheetMounted, setSheetMounted] = useState(showAdvancedFilters)
  const [sheetIn, setSheetIn] = useState(showAdvancedFilters)
  useEffect(() => {
    if (showAdvancedFilters) {
      setSheetMounted(true)
      const id = requestAnimationFrame(() => setSheetIn(true))
      return () => cancelAnimationFrame(id)
    }
    setSheetIn(false)
    const id = window.setTimeout(() => setSheetMounted(false), 300)
    return () => clearTimeout(id)
  }, [showAdvancedFilters])

  useEffect(() => {
    if (!sheetMounted) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setShowAdvancedFilters(false)
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [sheetMounted])

  // Callable both as the form's onSubmit (search-by-id row) and from the sheet's
  // Apply button. The sheet is portalled to <body>, so its button lives outside
  // the <form> in the DOM and submits via this handler rather than native submit.
  const search = (e?: React.FormEvent) => {
    e?.preventDefault()
    get(route(routeName), {
      preserveState: true,
      preserveScroll: true,
      onStart: () => onLoadingChange?.(true),
      onSuccess: () => {
        // Success → dismiss the panel(s) so the user lands back on the results.
        // Errors skip this (onError), keeping the sheet open to show messages.
        setShowAdvancedFilters(false)
        setShowSearchById(false)
      },
      onFinish: () => onLoadingChange?.(false),
    })
  }

  const clearFilters = () => {
    router.get(route(routeName), {}, { preserveState: false })
  }

  const hasActiveFilters = Object.entries(data)
    .filter(([k]) => k !== 'sort' && k !== 'keyword')
    .some(([, v]) => v != null && v !== '')

  const sortOptions = [
    { value: 'newest',      label: t('dashboard', 'sort_newest') },
    { value: 'last_active', label: t('dashboard', 'sort_last_active') },
    { value: 'featured',    label: t('dashboard', 'sort_featured') },
    { value: 'score',       label: t('dashboard', 'sort_score') },
  ]

  return (
    <form onSubmit={search}>
      {/* Search-by-ID + sort row — collapsed by default on mobile (opened only by
          the bottom-nav Search tab), always open on desktop (sm:grid-rows-[1fr]).
          Same grid-rows slide-down animation used by the advanced panel. */}
      <div
        className={cn(
          'grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none sm:grid-rows-[1fr]',
          showSearchById ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
        )}
      >
        <div className="overflow-hidden sm:overflow-visible">
          <div className="flex gap-2 mb-2 flex-wrap sm:flex-nowrap pt-1 sm:pt-0">
            <div className="relative flex-1 min-w-0">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
              <input
                ref={keywordRef}
                type="text"
                value={data.keyword ?? ''}
                onChange={e => setData('keyword', e.target.value)}
                placeholder={t('dashboard', 'search_placeholder')}
                className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-4 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
            </div>

            {showSort && (
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-medium text-slate-500 hidden sm:block">{t('dashboard', 'sort_label')}</span>
                <select
                  value={data.sort ?? 'newest'}
                  onChange={e => setData('sort', e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none"
                >
                  {sortOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            )}

            {/* Desktop-only submit; on mobile the redundant round search button
                is dropped (Enter in the keyword field still submits). */}
            <Button type="submit" isLoading={processing} className="shrink-0 hidden sm:inline-flex">
              {t('common', 'search_action')}
            </Button>

            {/* Mobile-only collapse control for this row. */}
            <button
              type="button"
              onClick={() => setShowSearchById(false)}
              aria-label={t('common', 'close')}
              className="sm:hidden shrink-0 flex items-center justify-center rounded-xl border border-slate-300 px-3 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            >
              <ChevronUp size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Filter toggle (desktop) — own row below the search bar, right-aligned.
          On mobile it becomes a fixed floating action button (see below). */}
      <div className="mb-3 hidden sm:flex justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => (showAdvancedFilters ? setShowAdvancedFilters(false) : openAdvancedFilters())}
          className="gap-2 shrink-0"
        >
          <SlidersHorizontal size={16} />
          <span>{t('common', 'filter')}</span>
          {hasActiveFilters && <span className="h-2 w-2 rounded-full bg-primary-500" />}
        </Button>
      </div>

      {/* Filter FAB (mobile only) — icon + "Filter" label pill. Opens ONLY the
          advanced-filters panel (and closes the Search-by-ID row). Shown while the
          panel is CLOSED; once open, the panel's own close control takes over so
          the FAB can never overlap the panel's Apply button. */}
      {!showAdvancedFilters && (
        <button
          type="button"
          onClick={openAdvancedFilters}
          className="sm:hidden fixed bottom-20 right-4 z-40 flex items-center gap-2 rounded-full bg-primary-600 py-3 pl-4 pr-5 text-white shadow-lg transition-transform active:scale-95"
        >
          <SlidersHorizontal size={20} className="shrink-0" />
          <span className="text-sm font-semibold">{t('common', 'filter')}</span>
          {hasActiveFilters && (
            <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white" />
          )}
        </button>
      )}

      {/* Advanced filters — bottom sheet (mobile) / centred modal (desktop). Capped
          height with a scrollable field area + sticky footer, so Apply is always
          reachable without scrolling past every field. Stays mounted through the
          300ms close animation so it can slide back down.
          Portalled to <body> so its `fixed inset-0` is relative to the true
          viewport, not the page-transition transform wrapper it's nested in. */}
      {sheetMounted && createPortal(
        <div
          className={cn(
            'fixed inset-0 z-[60] flex items-end justify-center bg-black/50 transition-opacity duration-300 motion-reduce:transition-none sm:items-center',
            sheetIn ? 'opacity-100' : 'opacity-0',
          )}
          onClick={() => setShowAdvancedFilters(false)}
          role="dialog"
          aria-modal="true"
          aria-label={t('common', 'filter')}
        >
          <div
            className={cn(
              'flex max-h-[85vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none sm:max-w-lg sm:rounded-2xl',
              sheetIn ? 'translate-y-0' : 'translate-y-full sm:translate-y-4',
            )}
            onClick={e => e.stopPropagation()}
          >
            {/* Drag-handle affordance (visual only, not draggable) */}
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
              <span className="h-1.5 w-10 rounded-full bg-slate-300" />
            </div>

            {/* Header — non-scrolling */}
            <div className="flex items-center justify-between px-5 pt-2 pb-3 sm:pt-4">
              <h2 className="text-base font-semibold text-slate-900">{t('common', 'filter')}</h2>
              <div className="flex items-center gap-3">
                {hasActiveFilters && (
                  <button type="button" onClick={clearFilters} className="flex items-center gap-1 text-xs font-medium text-red-500 hover:text-red-600">
                    <X size={12} />{t('dashboard', 'clear_filters')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAdvancedFilters(false)}
                  aria-label={t('common', 'close')}
                  className="rounded-full p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Fields — scrollable middle section */}
            <div className="flex-1 overflow-y-auto px-5 pb-2">
              <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{t('dashboard', 'filter_age_range')}</label>
              <div className="flex gap-1.5">
                <input
                  type="number" placeholder={t('common', 'filter_min')} min={18} max={80}
                  value={data.age_min ?? ''} onChange={e => setData('age_min', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm focus:border-primary-500 focus:outline-none"
                />
                <input
                  type="number" placeholder={t('common', 'filter_max')} min={18} max={80}
                  value={data.age_max ?? ''} onChange={e => setData('age_max', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm focus:border-primary-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{t('dashboard', 'height_range')}</label>
              <div className="flex gap-1.5">
                <input
                  type="number" placeholder={t('common', 'filter_min')} min={140} max={220}
                  value={data.height_cm_min ?? ''} onChange={e => setData('height_cm_min', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm focus:border-primary-500 focus:outline-none"
                />
                <input
                  type="number" placeholder={t('common', 'filter_max')} min={140} max={220}
                  value={data.height_cm_max ?? ''} onChange={e => setData('height_cm_max', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm focus:border-primary-500 focus:outline-none"
                />
              </div>
            </div>

            <FilterSelect
              name="marital_status" label={t('dashboard', 'filter_marital_status')}
              value={data.marital_status ?? ''} onChange={v => setData('marital_status', v)}
              options={[
                { value: 'never_married', label: t('biodata', 'never_married') },
                { value: 'divorced',      label: t('biodata', 'divorced') },
                { value: 'widowed',       label: t('biodata', 'widowed') },
              ]}
            />

            <FilterSelect
              name="education" label={t('dashboard', 'filter_education')}
              value={data.education ?? ''} onChange={v => setData('education', v)}
              options={[
                { value: 'hsc',             label: t('biodata', 'qual_hsc') },
                { value: 'graduation',      label: t('biodata', 'qual_graduation') },
                { value: 'post_graduation', label: t('biodata', 'qual_post_graduation') },
                { value: 'phd',             label: t('biodata', 'qual_phd') },
              ]}
            />

            <FilterSelect
              name="occupation_category" label={t('dashboard', 'filter_profession')}
              value={data.occupation_category ?? ''} onChange={v => setData('occupation_category', v)}
              options={[
                { value: 'business',        label: t('biodata', 'occ_business') },
                { value: 'service_govt',    label: t('biodata', 'occ_service_govt') },
                { value: 'service_private', label: t('biodata', 'occ_service_private') },
                { value: 'medical',         label: t('biodata', 'occ_medical') },
                { value: 'engineering',     label: t('biodata', 'occ_engineering') },
                { value: 'it',              label: t('biodata', 'occ_it') },
                { value: 'abroad_job',      label: t('biodata', 'occ_abroad_job') },
              ]}
            />

            <FilterSelect
              name="religion" label={t('dashboard', 'filter_religion')}
              value={data.religion ?? ''} onChange={v => setData('religion', v)}
              options={[
                { value: 'Islam',  label: 'Islam' },
                { value: 'Hindu',  label: 'Hindu' },
                { value: 'Other',  label: 'Other' },
              ]}
            />

            <FilterSelect
              name="sect" label={t('dashboard', 'filter_sect')}
              value={data.sect ?? ''} onChange={v => setData('sect', v)}
              options={[
                { value: 'sunni',      label: 'Sunni' },
                { value: 'hanafi',     label: 'Hanafi' },
                { value: 'shafi',      label: "Shafi'i" },
                { value: 'maliki',     label: 'Maliki' },
                { value: 'hanbali',    label: 'Hanbali' },
                { value: 'ahle_hadis', label: 'Ahle Hadis' },
              ]}
            />

            <BangladeshAddressPicker
              value={{ division: data.division ?? undefined, district: data.district ?? undefined }}
              onChange={val => setData(prev => ({ ...prev, division: val.division ?? '', district: val.district ?? '' }))}
              mode="filter"
              showUpazila={false}
            />

            <FilterSelect
              name="residing_country" label={t('dashboard', 'filter_country')}
              value={data.residing_country ?? ''} onChange={v => setData('residing_country', v)}
              options={[
                { value: 'Bangladesh',   label: 'Bangladesh' },
                { value: 'UK',           label: 'UK' },
                { value: 'USA',          label: 'USA' },
                { value: 'Canada',       label: 'Canada' },
                { value: 'Australia',    label: 'Australia' },
                { value: 'UAE',          label: 'UAE' },
                { value: 'Qatar',        label: 'Qatar' },
                { value: 'Saudi Arabia', label: 'Saudi Arabia' },
              ]}
            />
              </div>
            </div>

            {/* Sticky footer — Apply stays visible; safe-bottom clears the iOS
                home indicator / bottom nav. */}
            <div className="border-t border-slate-100 px-5 py-3 shadow-[0_-2px_8px_-4px_rgba(0,0,0,0.1)] safe-bottom">
              <Button type="button" onClick={() => search()} isLoading={processing} className="w-full">{t('common', 'apply')}</Button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </form>
  )
}
