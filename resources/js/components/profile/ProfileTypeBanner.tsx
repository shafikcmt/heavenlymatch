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

  // Mughal-style panel: cream plaque with a floral border, arabesque scrollwork in the
  // corners and a pointed (ogee) mihrab arch crowned with a lotus.
  const scroll = (
    <g fill="none" strokeLinecap="round">
      <path d="M14 14 C44 6 74 14 70 40 C68 56 46 56 48 42 C50 32 62 34 60 42" stroke="#5f7f8c" strokeWidth="1.3" />
      <path d="M14 34 C30 30 40 44 34 58 C30 66 18 62 22 54" stroke="#5f7f8c" strokeWidth="1.1" />
      <path d="M52 14 C62 8 80 6 100 10" stroke="#5f7f8c" strokeWidth="1.1" />
      <ellipse cx="46" cy="22" rx="7" ry="3" fill="#a07f2c" transform="rotate(-35 46 22)" stroke="none" />
      <ellipse cx="72" cy="26" rx="6" ry="2.6" fill="#a07f2c" transform="rotate(40 72 26)" stroke="none" />
      <ellipse cx="28" cy="48" rx="5.5" ry="2.4" fill="#a07f2c" transform="rotate(-60 28 48)" stroke="none" />
      <ellipse cx="88" cy="12" rx="5" ry="2.2" fill="#a07f2c" transform="rotate(15 88 12)" stroke="none" />
      <circle cx="60" cy="41" r="2.2" fill="#b4472f" stroke="none" />
    </g>
  )

  return (
    <div role="img" aria-label={t('biodata', 'profile_type_islamic')} className="relative w-[320px] max-w-full drop-shadow-sm">
      <svg viewBox="0 0 300 132" className="block h-auto w-full" aria-hidden>
        <defs>
          <pattern id="ptb-border" width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="2.2" fill="#c2693f" />
            <circle cx="4" cy="4" r="0.9" fill="#f6e7b8" />
            <circle cx="0" cy="0" r="1.2" fill="#6f8a4a" />
            <circle cx="8" cy="8" r="1.2" fill="#6f8a4a" />
            <circle cx="8" cy="0" r="1.2" fill="#6f8a4a" />
            <circle cx="0" cy="8" r="1.2" fill="#6f8a4a" />
          </pattern>
          <linearGradient id="ptb-arch" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#efe5c4" />
            <stop offset="1" stopColor="#e4d6a8" />
          </linearGradient>
        </defs>
        {/* floral border band */}
        <rect x="1.5" y="1.5" width="297" height="129" rx="5" fill="#fbf6e6" stroke="#7a4b24" strokeWidth="1.5" />
        <rect x="5" y="5" width="290" height="122" rx="3" fill="url(#ptb-border)" />
        <rect x="13" y="13" width="274" height="106" rx="2" fill="#fbf6e6" stroke="#7a4b24" strokeWidth="1" />
        {/* arabesque corners */}
        {scroll}
        <g transform="translate(300 0) scale(-1 1)">{scroll}</g>
        {/* mihrab arch */}
        <path d="M90 119 V84 C90 64 110 58 124 46 C136 36 143 30 150 18 C157 30 164 36 176 46 C190 58 210 64 210 84 V119 Z" fill="url(#ptb-arch)" stroke="#6b4423" strokeWidth="2" />
        <path d="M97 119 V85 C97 68 114 63 128 51 C138 43 145 37 150 28 C155 37 162 43 172 51 C186 63 203 68 203 85 V119" fill="none" stroke="#a07f2c" strokeWidth="0.9" strokeDasharray="1.5 2.5" strokeLinecap="round" />
        {/* lotus finial */}
        <g>
          <ellipse cx="150" cy="15" rx="3.2" ry="6" fill="#e86f93" />
          <ellipse cx="144" cy="17" rx="2.8" ry="5.2" fill="#f08aa8" transform="rotate(-35 144 17)" />
          <ellipse cx="156" cy="17" rx="2.8" ry="5.2" fill="#f08aa8" transform="rotate(35 156 17)" />
          <path d="M146 22 Q150 25 154 22" stroke="#3e7d4a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </g>
        {/* Bismillah calligraphy */}
        <text x="150" y="82" textAnchor="middle" fontSize="30" fill="#7a4b24" style={{ fontFamily: "'Amiri','Scheherazade New','Noto Naskh Arabic','Traditional Arabic',serif" }}>﷽</text>
      </svg>
      <span className="pointer-events-none absolute inset-x-0 bottom-[11%] text-center text-[14px] font-extrabold tracking-wide text-[#0b5d4b]">
        {t('biodata', 'profile_type_islamic')}
      </span>
    </div>
  )
}
