import { Users, User, Phone } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'

interface WaliContact {
  name?: string | null
  relationship?: string | null
  phone?: string | null
}

interface Props {
  fatherName?: string | null
  motherName?: string | null
  wali?: WaliContact | null
  className?: string
}

/**
 * Subtle Islamic geometric line pattern (an eight-point star tile) for the
 * section header. Kept low-contrast so it decorates without competing.
 */
function GeometricPattern({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      className={className}
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id="hm-islamic-star" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <g fill="none" stroke="currentColor" strokeWidth="1">
            <rect x="8" y="8" width="24" height="24" />
            <rect x="8" y="8" width="24" height="24" transform="rotate(45 20 20)" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#hm-islamic-star)" />
    </svg>
  )
}

/** A single labelled row; hidden entirely when the value is empty. */
function Field({ icon: Icon, label, value }: { icon: typeof User; label: string; value?: string | null }) {
  if (!value) return null
  return (
    <div className="flex items-baseline gap-3 py-2 border-b border-amber-100/70 last:border-0">
      <span className="flex w-32 shrink-0 items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-amber-600/80">
        <Icon size={12} className="text-amber-400" />
        {label}
      </span>
      <span className="flex-1 text-sm font-medium text-slate-800">{value}</span>
    </div>
  )
}

/**
 * Guardian / family information section for Islamic-mode profiles.
 *
 * Presents father, mother and wali contact under a "Family Information" heading
 * dressed with a faint geometric star pattern — framing guardianship as heritage
 * and care rather than a gate. Renders nothing when there is no data to show.
 */
export default function GuardianFields({ fatherName, motherName, wali, className }: Props) {
  const { t } = useTranslation()

  const waliValue = wali
    ? [wali.name, wali.relationship && `(${wali.relationship})`, wali.phone].filter(Boolean).join(' ')
    : null

  if (!fatherName && !motherName && !waliValue) return null

  return (
    <section
      className={cn(
        'overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm islamic-mode-fade',
        className,
      )}
    >
      {/* Decorative header */}
      <div className="relative overflow-hidden border-b border-amber-100 bg-gradient-to-r from-amber-50 to-amber-100/40 px-5 py-3">
        <GeometricPattern className="pointer-events-none absolute inset-0 text-amber-300/25" />
        <h3 className="relative flex items-center gap-2 text-sm font-semibold tracking-tight text-amber-900">
          <Users size={15} className="text-amber-600" />
          {t('islamic', 'family_info')}
        </h3>
      </div>

      <div className="px-5 py-4">
        <Field icon={User} label={t('islamic', 'father_name')} value={fatherName} />
        <Field icon={User} label={t('islamic', 'mother_name')} value={motherName} />
        <Field icon={Phone} label={t('islamic', 'wali_contact')} value={waliValue} />
      </div>
    </section>
  )
}
