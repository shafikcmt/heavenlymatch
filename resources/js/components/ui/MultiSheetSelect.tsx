import { useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'

interface Opt { value: string; label: string }

/**
 * Multi-select list popup: same list look as the single-select sheet, but every row has a
 * check box and the popup stays open so several items can be ticked in one go.
 */
export default function MultiSheetSelect({ value, options, onChange, placeholder, title, anyLabel }: {
  value: string[]; options: Opt[]; onChange: (v: string[]) => void; placeholder: string; title: string; anyLabel?: string
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [typing, setTyping] = useState(false)
  const shown = q.trim() ? options.filter(o => o.label.toLowerCase().includes(q.trim().toLowerCase())) : options
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter(x => x !== v) : [...value, v])
  const close = () => { setOpen(false); setQ(''); setTyping(false) }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
        className="flex min-h-[3.25rem] w-full items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-left shadow-sm transition active:scale-[0.99]">
        <span className={cn('truncate text-[15px]', value.length ? 'text-slate-900' : 'text-slate-400')}>
          {value.length ? t('biodata', 'pl_selected_n', { n: String(value.length) }) : placeholder}
        </span>
        <ChevronDown size={18} className="shrink-0 text-slate-400" />
      </button>

      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div className={cn('fixed inset-0 z-[10000] flex justify-center bg-slate-900/50 sm:items-center', typing ? 'items-start p-2' : 'items-end')}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
              <motion.div role="dialog" aria-label={title}
                className={cn('flex w-full flex-col overflow-hidden bg-white shadow-2xl sm:max-w-md sm:rounded-3xl', typing ? 'max-h-[46vh] rounded-3xl' : 'max-h-[82vh] rounded-t-3xl')}
                initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 320 }}
                onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between px-5 pb-2 pt-4">
                  <h3 className="text-base font-bold text-slate-900">{title}</h3>
                  <div className="flex items-center gap-1">
                    {value.length > 0 && <button type="button" onClick={() => onChange([])} className="rounded-full px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100">{t('biodata', 'pl_clear_all')}</button>}
                    <button type="button" onClick={close} aria-label="Close" className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
                  </div>
                </div>
                <div className="px-5 pb-2">
                  <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2">
                    <Search size={16} className="text-slate-400" />
                    <input value={q} onChange={e => setQ(e.target.value)} placeholder={t('common', 'type_to_search')}
                      onFocus={() => setTyping(true)} onBlur={() => setTyping(false)}
                      className="w-full border-0 bg-transparent p-0 text-[15px] text-slate-900 outline-none ring-0 focus:border-0 focus:outline-none focus:ring-0" />
                    {q && <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="text-slate-400"><X size={16} /></button>}
                  </div>
                </div>
                <ul className="overflow-y-auto overscroll-contain px-3 pb-2 pt-1">
                  {anyLabel && !q.trim() && (
                    <li>
                      <button type="button" onClick={() => onChange([])} role="checkbox" aria-checked={value.length === 0}
                        className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[15px] font-semibold active:bg-slate-100', value.length === 0 ? 'bg-primary-50 text-primary-800' : 'text-slate-800')}>
                        <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition', value.length === 0 ? 'border-primary-600 bg-primary-600 text-white' : 'border-slate-300 bg-white')}>
                          {value.length === 0 && <Check size={14} strokeWidth={3} />}
                        </span>
                        {anyLabel}
                      </button>
                    </li>
                  )}
                  {shown.map(o => {
                    const on = value.includes(o.value)
                    return (
                      <li key={o.value}>
                        <button type="button" onClick={() => toggle(o.value)} role="checkbox" aria-checked={on}
                          className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[15px] active:bg-slate-100', on ? 'bg-primary-50 font-semibold text-primary-800' : 'text-slate-800')}>
                          <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition', on ? 'border-primary-600 bg-primary-600 text-white' : 'border-slate-300 bg-white')}>
                            {on && <Check size={14} strokeWidth={3} />}
                          </span>
                          {o.label}
                        </button>
                      </li>
                    )
                  })}
                  {shown.length === 0 && <li className="px-3 py-6 text-center text-sm text-slate-400">{t('common', 'no_options')}</li>}
                </ul>
                <div className="border-t border-slate-100 p-3">
                  <button type="button" onClick={close}
                    className="h-12 w-full rounded-xl bg-primary-600 text-[15px] font-bold text-white shadow-sm active:scale-[0.99]">
                    {t('biodata', 'pl_done')}{value.length > 0 && ` (${value.length})`}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}
