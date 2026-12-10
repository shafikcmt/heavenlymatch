import { useEffect, useState } from 'react'
import { Check as TickIcon } from 'lucide-react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'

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
  /** Lets the user add a value that is not in the list (typed in the search box). */
  allowFreeText?: boolean
  clearLabel?: string
  /** Caption above the typed value in the "add your own" button. */
  addLabel?: string
  disabled?: boolean
}

/** Tap-to-open popup selector (bottom sheet on phones, centered modal on desktop). Keyboard-free. */
export default function SheetSelect({ label, value, options, onChange, placeholder = 'Select', required, error, helperText, searchAt = 12, searchPlaceholder = 'Search', allowFreeText, clearLabel = 'Clear', addLabel, disabled }: Props) {
  const { t: tr } = useTranslation()
  addLabel = addLabel ?? tr('common', 'use_my_own')
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  // While typing, the on-screen keyboard covers the bottom of the screen: pin the sheet to the
  // top (above the keyboard) so the typed text and the suggestions are always visible.
  const [typing, setTyping] = useState(false)
  const selected = options.find(o => o.value === value)
  // Track the visible area so the sheet stays above the on-screen keyboard.
  const [vv, setVv] = useState<{ h: number; top: number } | null>(null)
  useEffect(() => {
    if (!open || typeof window === 'undefined' || !window.visualViewport) return
    const v = window.visualViewport
    const upd = () => setVv({ h: v.height, top: v.offsetTop })
    upd()
    v.addEventListener('resize', upd); v.addEventListener('scroll', upd)
    return () => { v.removeEventListener('resize', upd); v.removeEventListener('scroll', upd); setVv(null) }
  }, [open])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey) }
  }, [open])

  const close = () => { setOpen(false); setQ(''); setTyping(false) }
  // Free-text fields: whatever was typed is taken when the sheet is dismissed — an exact match of a
  // listed label picks that option, anything else is kept as typed.
  const commitTyped = () => {
    const t = q.trim()
    if (allowFreeText && t) {
      const hit = options.find(o => o.label.toLowerCase() === t.toLowerCase())
      onChange(hit ? hit.value : t)
    }
    close()
  }
  const canAdd = !!allowFreeText && !!q.trim() && !options.some(o => o.label.toLowerCase() === q.trim().toLowerCase())
  const shown = q.trim() ? options.filter(o => o.label.toLowerCase().includes(q.trim().toLowerCase())) : options

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <button type="button" disabled={disabled} onClick={() => setOpen(true)} aria-haspopup="dialog"
        className={cn('flex min-h-[3.5rem] w-full items-center justify-between gap-2 rounded-xl border bg-white px-4 py-1.5 text-left shadow-sm transition active:scale-[0.99]',
          open ? 'border-primary-500 ring-1 ring-primary-500' : error ? 'border-red-400' : 'border-slate-300',
          disabled && 'cursor-not-allowed bg-slate-50')}>
        <span className="flex min-w-0 flex-1 flex-col justify-center">
          {label && <span className={cn('truncate text-xs leading-tight', open ? 'text-primary-600' : 'text-slate-500')}>{label}{required && <span className="ml-0.5 text-red-500">*</span>}</span>}
          <span className={cn('truncate text-[15px]', selected || value ? 'text-slate-900' : 'text-slate-400', label && 'mt-0.5')}>{selected?.label ?? (value || placeholder)}</span>
        </span>
        <ChevronDown size={18} className="shrink-0 text-slate-400" />
      </button>
      {error ? <p data-field-error="1" className="text-xs text-red-600">{error}</p> : helperText && <p className="text-xs text-slate-500">{helperText}</p>}

      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div className={cn('fixed inset-x-0 z-[10000] flex justify-center bg-slate-900/50 sm:items-center', typing ? 'items-start p-2' : 'items-end')}
              style={vv ? { top: vv.top, height: vv.h } : { top: 0, bottom: 0 }}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={commitTyped}>
              <motion.div role="dialog" aria-label={label}
                style={typing ? { maxHeight: vv ? Math.round(vv.h - 16) : '46vh' } : vv ? { maxHeight: Math.round(vv.h * 0.92) } : undefined}
                className={cn('flex w-full flex-col overflow-hidden bg-white shadow-2xl sm:max-w-md sm:rounded-3xl', typing ? 'max-h-[46vh] rounded-3xl' : 'max-h-[78vh] rounded-t-3xl')}
                initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 320 }}
                onClick={e => e.stopPropagation()}>
                <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden" />
                <div className="flex items-center justify-between px-5 pb-2 pt-3">
                  <h3 className="text-base font-bold text-slate-900">{label ?? placeholder}</h3>
                  <div className="flex items-center gap-1">
                    {value && !required && <button type="button" onClick={() => { onChange(''); close() }} className="rounded-full px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100">{clearLabel}</button>}
                  <button type="button" onClick={commitTyped} aria-label="Close" className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
                  </div>
                </div>
                {(allowFreeText || options.length >= searchAt) && (
                  <div className="px-5 pb-2">
                    <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2">
                      <Search size={16} className="text-slate-400" />
                      <input value={q} onChange={e => setQ(e.target.value)} placeholder={searchPlaceholder}
                        onFocus={() => setTyping(true)} onBlur={() => setTyping(false)}
                        enterKeyHint={allowFreeText ? 'done' : 'search'}
                        onKeyDown={e => {
                          if (e.key !== 'Enter') return
                          e.preventDefault()
                          const t = q.trim()
                          if (!t) return
                          if (allowFreeText) { commitTyped(); return }
                          if (shown.length === 1) { onChange(shown[0]!.value); close() }
                        }}
                        className="w-full border-0 bg-transparent p-0 text-[15px] text-slate-900 outline-none ring-0 focus:border-0 focus:outline-none focus:ring-0" />
                      {q && <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="text-slate-400"><X size={16} /></button>}
                      {canAdd && (
                        <button type="button" onPointerDown={e => { e.preventDefault(); onChange(q.trim()); close() }} onClick={() => { onChange(q.trim()); close() }} aria-label={addLabel}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-600 text-white shadow active:scale-90">
                          <TickIcon size={18} strokeWidth={3} />
                        </button>
                      )}
                    </div>
                  </div>
                )}
                <ul className="overflow-y-auto overscroll-contain px-3 pb-5 pt-1">
                  {canAdd && (
                    <li className="px-1 pb-2">
                      <button type="button" onPointerDown={e => { e.preventDefault(); onChange(q.trim()); close() }} onClick={() => { onChange(q.trim()); close() }}
                        className="flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-primary-300 bg-primary-50 px-4 py-3.5 text-left active:scale-[0.99]">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-600 text-white"><TickIcon size={18} strokeWidth={3} /></span>
                        <span className="min-w-0">
                          <span className="block text-xs font-medium text-primary-700">{addLabel}</span>
                          <span className="block truncate text-[15px] font-bold text-slate-900">{q.trim()}</span>
                        </span>
                      </button>
                    </li>
                  )}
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
                  {shown.length === 0 && !(allowFreeText && q.trim()) && <li className="py-6 text-center text-sm text-slate-400">—</li>}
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
