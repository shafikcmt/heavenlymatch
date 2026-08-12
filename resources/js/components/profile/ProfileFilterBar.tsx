/// <reference path="../../types/ziggy.d.ts" />
import { router, useForm } from '@inertiajs/react'
import { Button } from '@/components/ui/Button'
import { Search as SearchIcon, SlidersHorizontal, X } from 'lucide-react'
import { useState } from 'react'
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
  /**
   * Opt-in mobile collapse for the search + sort row. When `false`, the row is
   * hidden on mobile (< lg) and revealed by the host page's toggle; it always
   * shows on desktop (lg+). When omitted, the row stays visible everywhere
   * (preserves behaviour for pages like Matches that don't opt in).
   */
  mobileControlsOpen?: boolean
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
export function ProfileFilterBar({ filters, routeName, showSort = true, onLoadingChange, mobileControlsOpen }: Props) {
  const { t } = useTranslation()
  const [showFilters, setShowFilters] = useState(
    Object.values(filters).some(v => v != null && v !== '' && v !== 'newest'),
  )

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

  const search = (e: React.FormEvent) => {
    e.preventDefault()
    get(route(routeName), {
      preserveState: true,
      preserveScroll: true,
      onStart: () => onLoadingChange?.(true),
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
      {/* Search bar + controls. Collapsible on mobile when the host page opts in
          (mobileControlsOpen === false → hidden < lg); always shown on lg+. */}
      <div
        className={cn(
          'gap-2 mb-2 flex-wrap sm:flex-nowrap lg:flex',
          mobileControlsOpen === false ? 'hidden' : 'flex',
        )}
      >
        <div className="relative flex-1 min-w-0">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
          <input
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
            is dropped (Enter in the keyword field still submits, and the
            header/bottom-nav search entry points cover discovery). */}
        <Button type="submit" isLoading={processing} className="shrink-0 hidden sm:inline-flex">
          {t('common', 'search_action')}
        </Button>
      </div>

      {/* Filter toggle (desktop) — own row below the search bar, right-aligned.
          On mobile it becomes a fixed floating action button (see below). */}
      <div className="mb-3 hidden sm:flex justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowFilters(v => !v)}
          className="gap-2 shrink-0"
        >
          <SlidersHorizontal size={16} />
          <span>{t('common', 'filter')}</span>
          {hasActiveFilters && <span className="h-2 w-2 rounded-full bg-primary-500" />}
        </Button>
      </div>

      {/* Filter FAB (mobile only) — icon-only, fixed bottom-right, stays put on
          scroll. Sits above the MobileBottomNav (h-16) and below it in z-order.
          Reuses the same toggle handler as the desktop button. */}
      <button
        type="button"
        onClick={() => setShowFilters(v => !v)}
        aria-label={t('common', 'filter')}
        className="sm:hidden fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary-600 text-white shadow-lg transition-transform active:scale-95"
      >
        <SlidersHorizontal size={22} />
        {hasActiveFilters && (
          <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white" />
        )}
      </button>

      {/* Advanced filters panel */}
      {showFilters && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 mb-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-700">{t('common', 'filter')}</h2>
            {hasActiveFilters && (
              <button type="button" onClick={clearFilters} className="flex items-center gap-1 text-xs text-red-500 hover:text-red-600 font-medium">
                <X size={12} />{t('dashboard', 'clear_filters')}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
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

          <div className="flex justify-end mt-4 gap-3">
            {hasActiveFilters && (
              <button type="button" onClick={clearFilters} className="text-sm text-slate-500 hover:text-slate-700">
                {t('dashboard', 'filter_clear_all')}
              </button>
            )}
            <Button type="submit" size="sm" isLoading={processing}>{t('common', 'search_action')}</Button>
          </div>
        </div>
      )}
    </form>
  )
}
