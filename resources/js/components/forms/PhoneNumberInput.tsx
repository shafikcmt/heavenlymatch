import { useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'

interface Country { code: string; dial: string; flag: string; name: string }

// Bangladesh first (default). A small set of common NRB destinations follows so a
// guardian/contact abroad can still be entered. BD is strictly validated; other
// codes accept a generic 6–14 digit national number.
const COUNTRIES: Country[] = [
  { code: 'BD', dial: '+880', flag: '🇧🇩', name: 'Bangladesh' },
  { code: 'IN', dial: '+91',  flag: '🇮🇳', name: 'India' },
  { code: 'SA', dial: '+966', flag: '🇸🇦', name: 'Saudi Arabia' },
  { code: 'AE', dial: '+971', flag: '🇦🇪', name: 'UAE' },
  { code: 'QA', dial: '+974', flag: '🇶🇦', name: 'Qatar' },
  { code: 'KW', dial: '+965', flag: '🇰🇼', name: 'Kuwait' },
  { code: 'OM', dial: '+968', flag: '🇴🇲', name: 'Oman' },
  { code: 'MY', dial: '+60',  flag: '🇲🇾', name: 'Malaysia' },
  { code: 'GB', dial: '+44',  flag: '🇬🇧', name: 'UK' },
  { code: 'US', dial: '+1',   flag: '🇺🇸', name: 'USA' },
]
const DIALS = COUNTRIES.map(c => c.dial).sort((a, b) => b.length - a.length) // longest first

const BD_RE = /^\+8801[3-9]\d{8}$/

/** Strip a leading 0 (BD national numbers are entered as 01… or 1…). */
function bdNational(localDigits: string): string {
  return localDigits.replace(/^0+/, '')
}

/** Split a stored E.164-ish value into { dial, local-digits } for editing. */
function parseValue(value: string): { dial: string; local: string } {
  const v = (value ?? '').trim()
  if (!v) return { dial: '+880', local: '' }
  const digits = v.replace(/[^0-9]/g, '')
  // Match the longest known dial code (handles +880 before +88-style ambiguity).
  for (const dial of DIALS) {
    const d = dial.replace('+', '')
    if (digits.startsWith(d)) return { dial, local: digits.slice(d.length) }
  }
  // Legacy BD values like 018… / 01… with no country code.
  if (digits.startsWith('0') || (digits.length <= 11 && digits.startsWith('1'))) {
    return { dial: '+880', local: bdNational(digits) }
  }
  return { dial: '+880', local: digits }
}

/** Assemble the normalized value to store. '' when no local number typed. */
function assemble(dial: string, local: string): string {
  const digits = local.replace(/[^0-9]/g, '')
  if (!digits) return ''
  if (dial === '+880') return `+880${bdNational(digits)}`
  return `${dial}${digits}`
}

/** Is the assembled value valid? Empty is valid (optional). */
function isValid(dial: string, local: string): boolean {
  const digits = local.replace(/[^0-9]/g, '')
  if (!digits) return true
  if (dial === '+880') return BD_RE.test(assemble(dial, local))
  const intl = digits.length
  return intl >= 6 && intl <= 14
}

interface Props {
  label: string
  /** Stored value (e.g. "+88018XXXXXXXX" or legacy "018XXXXXXXX"). */
  value: string
  /** Emits the normalized value ("" when cleared). */
  onChange: (value: string) => void
  /** Server-side error for this field. */
  error?: string
  required?: boolean
  /** Append a localized "(Optional)" hint to the label. */
  optional?: boolean
}

/**
 * Country-code + local-number phone field. Bangladesh (+880) by default with
 * strict BD validation; other codes accept a generic national number. Emits a
 * normalized value the backend re-validates. Old saved numbers parse cleanly.
 */
export default function PhoneNumberInput({ label, value, onChange, error, required, optional }: Props) {
  const { t } = useTranslation()
  const initial = useMemo(() => parseValue(value), [value])
  const [dial, setDial] = useState(initial.dial)
  const [local, setLocal] = useState(initial.local)
  const [touched, setTouched] = useState(false)

  const country = COUNTRIES.find(c => c.dial === dial) ?? COUNTRIES[0]!
  const placeholder = dial === '+880' ? '18XXXXXXXX' : t('biodata', 'phone_local_ph')
  const localInvalid = touched && local.trim() !== '' && !isValid(dial, local)
  const inlineError = error || (localInvalid ? t('biodata', 'phone_invalid') : undefined)

  const emit = (d: string, l: string) => onChange(assemble(d, l))

  return (
    <div className="flex flex-col gap-1.5">
      {/* One bordered box, label inside — same look and height as <Input>. */}
      <div
        className={cn(
          'flex min-h-[3.5rem] flex-col justify-center rounded-xl border bg-white px-4 py-1.5 shadow-sm transition-colors',
          'focus-within:ring-2',
          inlineError
            ? 'border-red-400 focus-within:border-red-500 focus-within:ring-red-500/20'
            : 'border-slate-200 focus-within:border-primary-500 focus-within:ring-primary-500/20',
        )}
      >
        <span className="truncate text-xs leading-tight text-slate-500">
          {label}
          {required && <span className="ml-0.5 text-primary-500">*</span>}
          {optional && <span className="ml-1">({t('common', 'optional')})</span>}
        </span>
        <div className="mt-1 flex items-center gap-2.5">
          <div className="relative shrink-0">
            <select
              aria-label="Country code"
              value={dial}
              onChange={e => { setDial(e.target.value); emit(e.target.value, local) }}
              className="h-9 cursor-pointer appearance-none rounded-lg border-0 bg-slate-100 py-0 pl-2.5 pr-7 text-[15px] font-medium text-slate-900 focus:outline-none focus:ring-0"
            >
              {COUNTRIES.map(c => (
                <option key={c.code} value={c.dial}>{c.flag} {c.dial}</option>
              ))}
            </select>
            <ChevronDown size={15} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          </div>
          <input
            type="tel"
            inputMode="numeric"
            value={local}
            onChange={e => { const v = e.target.value.replace(/[^0-9]/g, ''); setLocal(v); emit(dial, v) }}
            onBlur={() => setTouched(true)}
            placeholder={placeholder}
            aria-invalid={!!inlineError}
            className="min-w-0 flex-1 border-0 bg-transparent p-0 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
          />
        </div>
      </div>

      {inlineError && <p className="text-xs text-primary-600">{inlineError}</p>}
      <span className="sr-only">{country.name}</span>
    </div>
  )
}
