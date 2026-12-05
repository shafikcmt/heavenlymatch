/// <reference path="../../types/ziggy.d.ts" />
import { Head, router } from '@inertiajs/react'
import { useState } from 'react'
import { Search as SearchIcon, X } from 'lucide-react'
import AppLayout from '@/layouts/AppLayout'
import { useTranslation } from '@/lib/i18n'

/**
 * The Search tab: just two ways to find someone — by profile ID, or by keyword
 * (name, profession, education, place). Results open on the normal listing page.
 */
export default function SearchFind() {
  const { t } = useTranslation()
  const [id, setId] = useState('')
  const [keyword, setKeyword] = useState('')

  const go = (params: Record<string, string>) => router.get(route('search.index'), params)

  return (
    <AppLayout>
      <Head title={t('common', 'search')} />

      <div className="mx-auto max-w-xl space-y-6 pb-6">
        {/* Search by ID */}
        <form
          onSubmit={e => { e.preventDefault(); if (id.trim()) go({ id: id.trim() }) }}
          className="rounded-2xl border border-slate-200 bg-white p-5"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">{t('dashboard', 'find_by_id')}</h2>
            {(id || keyword) && (
              <button type="button" onClick={() => { setId(''); setKeyword('') }} className="text-sm font-semibold text-red-600">
                {t('dashboard', 'find_reset')}
              </button>
            )}
          </div>
          <div className="flex overflow-hidden rounded-xl border border-slate-300 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20">
            <input
              value={id}
              onChange={e => setId(e.target.value)}
              placeholder={t('dashboard', 'find_id_ph')}
              autoCapitalize="characters"
              enterKeyHint="search"
              className="min-w-0 flex-1 bg-white px-4 py-3.5 text-base text-slate-900 outline-none"
            />
            <button type="submit" aria-label={t('common', 'search_action')} className="flex w-14 items-center justify-center bg-slate-100 text-slate-600 hover:bg-primary-50 hover:text-primary-700">
              <SearchIcon size={22} />
            </button>
          </div>
        </form>

        <div className="relative flex items-center">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="mx-3 flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-xs font-medium text-slate-400">
            {t('dashboard', 'find_or')}
          </span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        {/* Keyword search */}
        <form
          onSubmit={e => { e.preventDefault(); if (keyword.trim()) go({ keyword: keyword.trim() }) }}
          className="rounded-2xl border border-slate-200 bg-white p-5"
        >
          <h2 className="text-lg font-bold text-slate-900">{t('dashboard', 'find_by_keyword')}</h2>
          <p className="mb-3 mt-1 text-sm text-slate-500">{t('dashboard', 'find_keyword_hint')}</p>
          <div className="flex overflow-hidden rounded-xl border border-slate-300 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20">
            <input
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              placeholder={t('dashboard', 'find_keyword_ph')}
              enterKeyHint="search"
              className="min-w-0 flex-1 bg-white px-4 py-3.5 text-base text-slate-900 outline-none"
            />
            {keyword && (
              <button type="button" onClick={() => setKeyword('')} aria-label={t('common', 'close')} className="px-2 text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            )}
            <button type="submit" className="bg-primary-600 px-5 text-sm font-bold uppercase tracking-wide text-white hover:bg-primary-700">
              {t('dashboard', 'find_go')}
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  )
}
