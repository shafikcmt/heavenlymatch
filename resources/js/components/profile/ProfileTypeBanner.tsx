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

  const outer = 'M8 104 V58 C8 32 66 26 110 4 C154 26 212 32 212 58 V104 Z'
  const inner = 'M16 104 V59 C16 38 70 32 110 14 C150 32 204 38 204 59 V104 Z'

  return (
    <div role="img" aria-label={t('biodata', 'profile_type_islamic')} className="relative w-[230px] max-w-full drop-shadow-md">
      <svg viewBox="0 0 220 108" className="block h-auto w-full" aria-hidden>
        <defs>
          <linearGradient id="ptb-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0b5d4b" />
            <stop offset="1" stopColor="#053d33" />
          </linearGradient>
          <linearGradient id="ptb-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f3d98b" />
            <stop offset="0.5" stopColor="#c99a2e" />
            <stop offset="1" stopColor="#f0d27a" />
          </linearGradient>
        </defs>
        <path d={outer} fill="url(#ptb-fill)" stroke="url(#ptb-gold)" strokeWidth="3" />
        <path d={inner} fill="none" stroke="url(#ptb-gold)" strokeWidth="1" strokeDasharray="1 3" strokeLinecap="round" />
        {/* crescent + star finial */}
        <path d="M110 5 a6 6 0 1 0 5 8.6 a5 5 0 1 1 -5 -8.6 Z" fill="url(#ptb-gold)" transform="translate(-2 6)" />
        <text x="118" y="22" fontSize="8" fill="#f3d98b" textAnchor="middle">✦</text>
        {/* Bismillah calligraphy */}
        <text x="110" y="64" textAnchor="middle" fontSize="34" fill="url(#ptb-gold)" style={{ fontFamily: "'Amiri','Scheherazade New','Noto Naskh Arabic','Traditional Arabic',serif" }}>﷽</text>
        {/* side ornaments */}
        <text x="32" y="96" fontSize="10" fill="#e3c06a" textAnchor="middle">❖</text>
        <text x="188" y="96" fontSize="10" fill="#e3c06a" textAnchor="middle">❖</text>
      </svg>
      <span className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-[15px] font-extrabold tracking-wide text-white">
        {t('biodata', 'profile_type_islamic')}
      </span>
    </div>
  )
}
