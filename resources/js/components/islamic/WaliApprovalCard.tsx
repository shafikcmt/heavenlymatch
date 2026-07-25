import { ShieldCheck, Phone, User, BadgeCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'

interface Props {
  waliName?: string | null
  relationship?: string | null
  /** Full phone — displayed partially masked for privacy. */
  phone?: string | null
  /** Show a small "verified" chip when the wali has confirmed their number. */
  verified?: boolean
  className?: string
}

/**
 * Mask the middle of a phone number, keeping the leading country/operator
 * prefix and the last two digits: "01712345678" → "0171•••••78".
 */
function maskPhone(phone: string): string {
  const trimmed = phone.trim()
  if (trimmed.length <= 6) return trimmed
  const head = trimmed.slice(0, 4)
  const tail = trimmed.slice(-2)
  const dots = '•'.repeat(Math.max(3, trimmed.length - 6))
  return `${head}${dots}${tail}`
}

/**
 * Wali (guardian) approval card — the trust anchor of an Islamic-mode profile.
 *
 * A prominent amber card that makes clear contact is mediated by the wali, and
 * surfaces just enough guardian detail (name, relationship, partially masked
 * phone) to feel accountable without exposing private contact information.
 */
export default function WaliApprovalCard({
  waliName,
  relationship,
  phone,
  verified = false,
  className,
}: Props) {
  const { t } = useTranslation()

  return (
    <div
      className={cn(
        'rounded-2xl border border-amber-400 bg-amber-50/50 p-4 islamic-mode-fade',
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <ShieldCheck size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-amber-900">{t('islamic', 'wali_required')}</p>

          {(waliName || relationship || phone) && (
            <dl className="mt-3 space-y-1.5">
              {waliName && (
                <div className="flex items-center gap-2 text-sm">
                  <User size={13} className="shrink-0 text-amber-500" />
                  <dt className="sr-only">{t('islamic', 'wali_name')}</dt>
                  <dd className="font-medium text-amber-900">{waliName}</dd>
                  {verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                      <BadgeCheck size={11} /> {t('islamic', 'wali_verified')}
                    </span>
                  )}
                </div>
              )}
              {relationship && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="w-[13px] shrink-0" aria-hidden />
                  <dt className="text-xs font-medium uppercase tracking-wide text-amber-500">
                    {t('islamic', 'wali_relationship')}
                  </dt>
                  <dd className="text-amber-900">{relationship}</dd>
                </div>
              )}
              {phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone size={13} className="shrink-0 text-amber-500" />
                  <dt className="sr-only">{t('islamic', 'wali_phone')}</dt>
                  <dd className="font-mono tracking-wide text-amber-900">{maskPhone(phone)}</dd>
                </div>
              )}
            </dl>
          )}
        </div>
      </div>
    </div>
  )
}
