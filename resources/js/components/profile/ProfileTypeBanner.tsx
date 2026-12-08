import { Globe } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'

/**
 * Ornamental heading above the biodata: a mihrab / window-arch with a gold double
 * border and the Bismillah ligature for Islamic profiles, and a distinct
 * indigo ribbon for General profiles.
 */
export function ProfileTypeBanner({ islamic }: { islamic: boolean }) {
  const { t } = useTranslation()

  if (!islamic) {
    return (
      <div className="relative inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-slate-700 via-indigo-700 to-slate-700 px-6 py-2 text-white shadow-md ring-2 ring-indigo-200 ring-offset-2 ring-offset-[#faf8fd]">
        <span className="absolute inset-y-1.5 left-1.5 w-px bg-white/30" aria-hidden />
        <span className="absolute inset-y-1.5 right-1.5 w-px bg-white/30" aria-hidden />
        <Globe size={17} className="text-indigo-200" aria-hidden />
        <span className="text-[15px] font-extrabold tracking-wide">{t('biodata', 'profile_type_general')}</span>
      </div>
    )
  }

  // Arabesque vine arch only (no dome, border or calligraphy): symmetric scrolling
  // vines rise from both sides to a pointed peak, with the title beneath.
  const leaf = (x: number, y: number, r: number, k = 1, fill = '#9a7a2a') => (
    <path d="M0 0 C4 -5 11 -5 15 0 C11 5 4 5 0 0 Z" fill={fill} transform={`translate(${x} ${y}) rotate(${r}) scale(${k})`} />
  )
  const vine = (
    <g fill="none" stroke="#5f7f8c" strokeWidth="1.3" strokeLinecap="round">
      {/* main rising stem */}
      <path d="M6 98 C14 66 40 52 74 52 C104 52 122 38 142 18 C148 12 154 10 160 6" strokeWidth="1.6" />
      {/* curls and branches */}
      <path d="M26 74 C22 56 44 46 56 58 C64 68 50 78 44 70 C40 64 48 60 51 64" />
      <path d="M74 52 C70 34 90 22 104 32 C112 40 102 50 95 44 C91 40 97 35 100 38" />
      <path d="M112 44 C112 28 128 20 138 28 C145 35 137 42 131 38" />
      <path d="M12 92 C28 94 38 86 40 80" strokeWidth="1" />
      <path d="M44 70 C58 74 68 66 74 52" strokeWidth="1" />
      <path d="M138 28 C146 22 150 16 152 8" strokeWidth="1" />
      {/* tendril dots */}
      <circle cx="51" cy="64" r="1.6" fill="#b4472f" stroke="none" />
      <circle cx="100" cy="38" r="1.6" fill="#b4472f" stroke="none" />
      <circle cx="131" cy="38" r="1.5" fill="#b4472f" stroke="none" />
      {leaf(16, 76, -55, 1.1)}
      {leaf(30, 60, -120, 0.9)}
      {leaf(60, 44, -80, 1.1)}
      {leaf(88, 36, -140, 0.9)}
      {leaf(104, 52, 30, 1)}
      {leaf(120, 32, -70, 1)}
      {leaf(146, 20, -60, 0.9)}
      {leaf(36, 90, 20, 0.9, '#6f8a4a')}
      {leaf(84, 56, 25, 0.9, '#6f8a4a')}
    </g>
  )

  return (
    <div role="img" aria-label={t('biodata', 'profile_type_islamic')} className="relative w-[300px] max-w-full">
      <svg viewBox="0 0 320 100" className="block h-auto w-full" aria-hidden>
        {vine}
        <g transform="translate(320 0) scale(-1 1)">{vine}</g>
      </svg>
      <p className="-mt-3 text-center text-[17px] font-extrabold tracking-wide text-[#0b5d4b]">
        {t('biodata', 'profile_type_islamic')}
      </p>
    </div>
  )
}
