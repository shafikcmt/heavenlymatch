import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Opt { value: string; label: string }

interface Props {
  label?: string
  value: string
  options: Opt[]
  onChange: (v: string) => void
  placeholder?: string
  required?: boolean
  error?: string
  helperText?: string
  /** Show a search box (not auto-focused, so no keyboard pops up) when the list is long. */
  searchAt?: number
  searchPlaceholder?: string
<<<<<<< HEAD
  /** Lets the user add a value that is not in the list (typed in the search box). */
  allowFreeText?: boolean
  clearLabel?: string
  disabled?: boolean
}

/** Tap-to-open popup selector (bottom sheet on phones, centered modal on desktop). Keyboard-free. */
export default function SheetSelect({ label, value, options, onChange, placeholder = 'Select', required, error, helperText, searchAt = 12, searchPlaceholder = 'Search', allowFreeText, clearLabel = 'Clear', disabled }: Props) {
=======
}

/** Tap-to-open popup selector (bottom sheet on phones, centered modal on desktop). Keyboard-free. */
export default function SheetSelect({ label, value, options, onChange, placeholder = 'Select', required, error, helperText, searchAt = 18, searchPlaceholder = 'Search' }: Props) {
>>>>>>> origin/master
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const selected = options.find(o => o.value === value)

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey) }
  }, [open])

  const close = () => { setOpen(false); setQ('') }
  const shown = q.trim() ? options.filter(o => o.label.toLowerCase().includes(q.trim().toLowerCase())) : options

  return (
    <div className="flex flex-col gap-1.5">
      {label && <span className="text-sm font-medium text-slate-700">{label}{required && <span className="ml-0.5 text-primary-500">*</span>}</span>}
<<<<<<< HEAD
      <button type="button" disabled={disabled} onClick={() => setOpen(true)} aria-haspopup="dialog"
=======
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
>>>>>>> origin/master
        className={cn('flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-4 py-3 text-left text-sm shadow-sm transition active:scale-[0.99]',
          open ? 'border-primary-500 ring-2 ring-primary-500/20' : error ? 'border-red-400' : 'border-slate-200')}>
        <span className={cn('truncate', selected ? 'text-slate-900' : 'text-slate-400')}>{selected?.label ?? (value || placeholder)}</span>
        <ChevronDown size={18} className="shrink-0 text-slate-400" />
      </button>
      {error ? <p className="text-xs text-red-600">{error}</p> : helperText && <p className="text-xs text-slate-500">{helperText}</p>}

      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div className="fixed inset-0 z-[10000] flex items-end justify-center bg-slate-900/50 sm:items-center"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
              <motion.div role="dialog" aria-label={label}
                className="flex max-h-[78vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-w-md sm:rounded-3xl"
                initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 320 }}
                onClick={e => e.stopPropagation()}>
                <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden" />
                <div className="flex items-center justify-between px-5 pb-2 pt-3">
                  <h3 className="text-base font-bold text-slate-900">{label ?? placeholder}</h3>
<<<<<<< HEAD
                  <div className="flex items-center gap-1">
                    {value && !required && <button type="button" onClick={() => { onChange(''); close() }} className="rounded-full px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100">{clearLabel}</button>}
                  <button type="button" onClick={close} aria-label="Close" className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
                  </div>
                </div>
                {(allowFreeText || options.length >= searchAt) && (
=======
                  <button type="button" onClick={close} aria-label="Close" className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
                </div>
                {options.length >= searchAt && (
>>>>>>> origin/master
                  <div className="px-5 pb-2">
                    <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2">
                      <Search size={16} className="text-slate-400" />
                      <input value={q} onChange={e => setQ(e.target.value)} placeholder={searchPlaceholder} className="w-full bg-transparent text-sm outline-none" />
                    </div>
                  </div>
                )}
                <ul className="overflow-y-auto overscroll-contain px-3 pb-5 pt-1">
                  {shown.map(o => {
                    const on = o.value === value
                    return (
                      <li key={o.value}>
                        <button type="button" onClick={() => { onChange(o.value); close() }}
                          className={cn('flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3.5 text-left text-[15px] transition active:bg-primary-50',
                            on ? 'bg-primary-50 font-semibold text-primary-700' : 'text-slate-800 hover:bg-slate-50')}>
                          <span>{o.label}</span>
                          {on && <Check size={18} className="shrink-0 text-primary-600" />}
                        </button>
                      </li>
                    )
                  })}
<<<<<<< HEAD
                  {allowFreeText && q.trim() && !options.some(o => o.label.toLowerCase() === q.trim().toLowerCase()) && (
                    <li>
                      <button type="button" onClick={() => { onChange(q.trim()); close() }}
                        className="flex w-full items-center gap-2 rounded-xl bg-primary-50 px-3 py-3.5 text-left text-[15px] font-semibold text-primary-700">
                        + “{q.trim()}”
                      </button>
                    </li>
                  )}
                  {shown.length === 0 && !(allowFreeText && q.trim()) && <li className="py-6 text-center text-sm text-slate-400">—</li>}
=======
                  {shown.length === 0 && <li className="py-6 text-center text-sm text-slate-400">—</li>}
>>>>>>> origin/master
                </ul>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  )
}
