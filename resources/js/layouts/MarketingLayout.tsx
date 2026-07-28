/// <reference path="../types/ziggy.d.ts" />
import { Link } from '@inertiajs/react'
import { Crown } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import GetAppButton from '@/components/pwa/GetAppButton'
import Footer from '@/components/marketing/Footer'

interface Props {
  children: React.ReactNode
}

export default function MarketingLayout({ children }: Props) {
  const { t } = useTranslation()

  return (
    <div className="min-h-screen bg-white flex flex-col [&_h1]:font-display [&_h2]:font-display [&_h1]:tracking-tight">
      {/* ── Navbar ── */}
      <nav className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 h-16 w-full flex items-center justify-between gap-3">
          <Link href={route('home')} className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 flex-shrink-0 rounded-xl bg-gradient-to-br from-primary-600 to-violet-600 flex items-center justify-center">
              <Crown size={16} className="text-white" />
            </div>
            <span className="font-bold text-slate-900 text-base sm:text-lg tracking-tight truncate">HeavenlyMatch</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
            <LanguageSwitcher className="hidden sm:flex" />
            <GetAppButton />
            <Link
              href={route('login')}
              className="inline-flex items-center text-sm font-semibold text-slate-700 hover:text-primary-700 px-2.5 sm:px-3.5 py-2 rounded-lg hover:bg-slate-100 transition-colors"
            >
              {t('marketing', 'nav_sign_in')}
            </Link>
            <Link
              href={route('register')}
              className="text-sm font-semibold bg-primary-600 text-white px-3.5 sm:px-4 py-2 rounded-xl hover:bg-primary-700 active:scale-[0.98] transition-all shadow-sm shadow-primary-200 whitespace-nowrap"
            >
              {t('marketing', 'nav_join_free')}
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Page content ── */}
      <main className="flex-1">
        {children}
      </main>

      {/* ── Footer ── */}
      <Footer />
    </div>
  )
}
