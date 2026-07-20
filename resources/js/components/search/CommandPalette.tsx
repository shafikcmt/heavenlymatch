/// <reference path="../../types/ziggy.d.ts" />
import { useEffect, useMemo, useRef, useState } from 'react'
import { router } from '@inertiajs/react'
import { Search, X, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { FilterChip } from './FilterChip'
import { SearchResultItem } from './SearchResultItem'
import type { ChipKey, PaletteGroup } from './types'

interface Props {
  open: boolean
  onClose: () => void
}

const GROUP_LABEL: Record<string, string> = {
  results: 'cmdk_group_results',
  top: 'cmdk_group_top',
  new: 'cmdk_group_new',
  recent: 'cmdk_group_recent',
}

const CHIPS: { key: ChipKey; labelKey: string }[] = [
  { key: 'age', labelKey: 'cmdk_chip_age' },
  { key: 'religion', labelKey: 'cmdk_chip_religion' },
  { key: 'education', labelKey: 'cmdk_chip_education' },
  { key: 'location', labelKey: 'cmdk_chip_location' },
  { key: 'marital', labelKey: 'cmdk_chip_marital' },
]

const EMPTY_CHIPS: Record<ChipKey, boolean> = {
  age: false, religion: false, education: false, location: false, marital: false,
}

function KbdHint({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-slate-500">
      {children}
    </kbd>
  )
}

export function CommandPalette({ open, onClose }: Props) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [chips, setChips] = useState<Record<ChipKey, boolean>>(EMPTY_CHIPS)
  const [groups, setGroups] = useState<PaletteGroup[]>([])
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  const inputRef = useRef<HTMLInputElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])

  // Flat list across all groups — the model for keyboard navigation.
  const flat = useMemo(() => groups.flatMap(g => g.items), [groups])

  // Focus the input + lock body scroll while open.
  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = prevOverflow
    }
  }, [open])

  // Debounced (300ms) fetch to the quick-search endpoint.
  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    setLoading(true)
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams()
        if (query.trim()) params.set('q', query.trim())
        CHIPS.forEach(({ key }) => { if (chips[key]) params.set(`chip_${key}`, '1') })

        const res = await fetch(`${route('search.quick')}?${params.toString()}`, {
          headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
          credentials: 'same-origin',
          signal: controller.signal,
        })
        const data = await res.json()
        setGroups(Array.isArray(data.groups) ? data.groups : [])
        setActiveIndex(0)
      } catch {
        if (!controller.signal.aborted) setGroups([])
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 300)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [open, query, chips])

  // Keep the active row in view.
  useEffect(() => {
    itemRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  if (!open) return null

  const openProfile = (registrationId: string) => {
    router.visit(route('profile.show', { registrationId }))
    onClose()
  }

  // Hand the current query + chips off to the full /search page.
  const viewAllResults = () => {
    const params = new URLSearchParams()
    if (query.trim()) params.set('keyword', query.trim())
    CHIPS.forEach(({ key }) => { if (chips[key]) params.set(`chip_${key}`, '1') })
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

  const showEmpty = !loading && flat.length === 0

  // Running counter so each rendered item maps to its flat-list index.
  let runningIndex = -1

  return (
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
        {/* Input */}
        <div className="flex items-center gap-3 border-b border-slate-100 px-4">
          <Search size={20} className="shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t('dashboard', 'cmdk_placeholder')}
            className="h-14 w-full bg-transparent text-xl text-slate-900 placeholder-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common', 'close')}
            className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={18} />
          </button>
        </div>

        {/* Filter chips */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3">
          {CHIPS.map(({ key, labelKey }) => (
            <FilterChip
              key={key}
              label={t('dashboard', labelKey)}
              active={chips[key]}
              onToggle={() => setChips(c => ({ ...c, [key]: !c[key] }))}
            />
          ))}
        </div>

        {/* Results */}
        <div className="max-h-[46vh] overflow-y-auto py-2" role="listbox">
          {loading && flat.length === 0 && (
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

          {showEmpty && (
            <div className="px-4 py-10 text-center text-sm text-slate-500">
              {t('dashboard', 'cmdk_empty')}
            </div>
          )}

          {!showEmpty &&
            groups.map(group => (
              <div key={group.key} className="mb-1">
                <p className="px-4 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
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

        {/* Footer hints */}
        <div className="flex items-center gap-4 border-t border-slate-100 px-4 py-2.5 text-[11px] text-slate-400">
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

          <button
            type="button"
            onClick={viewAllResults}
            className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary-600 transition-colors hover:bg-primary-50"
          >
            {t('dashboard', 'cmdk_view_all')}
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>
  )
}
