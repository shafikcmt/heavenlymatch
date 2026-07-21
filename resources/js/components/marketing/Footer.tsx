/// <reference path="../../types/ziggy.d.ts" />
import { Link } from '@inertiajs/react'
import { useState } from 'react'
import { Crown, Facebook, Instagram, Youtube, Mail, MapPin, ArrowRight, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'

const SOCIALS = [
  { label: 'Facebook',  href: 'https://facebook.com',  icon: Facebook },
  { label: 'Instagram', href: 'https://instagram.com', icon: Instagram },
  { label: 'YouTube',   href: 'https://youtube.com',   icon: Youtube },
]

/** Dark 4-column marketing footer with a rose→amber gradient top border. */
export default function Footer() {
  const { t } = useTranslation()
  const year = new Date().getFullYear()

  const quickLinks = [
    { label: t('marketing', 'nav_how_it_works'), href: route('how-it-works') },
    { label: t('marketing', 'nav_pricing'),      href: route('pricing') },
    { label: t('marketing', 'nav_about'),        href: route('about') },
    { label: t('marketing', 'footer_blog'),      href: route('blog.index') },
  ]
  const supportLinks = [
    { label: t('marketing', 'footer_contact'), href: route('contact') },
    { label: t('marketing', 'footer_terms'),   href: route('terms') },
    { label: t('marketing', 'footer_privacy'), href: route('privacy') },
  ]

  return (
    <footer className="bg-slate-900 text-slate-300">
      {/* Gradient top border */}
      <div className="h-1 w-full bg-gradient-to-r from-primary-600 to-amber-400" />

      <div className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid grid-cols-2 gap-10 lg:grid-cols-4">
          {/* ── Brand ── */}
          <div className="col-span-2 lg:col-span-1">
            <Link href={route('home')} className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-600">
                <Crown size={16} className="text-white" />
              </span>
              <span className="text-lg font-bold tracking-tight text-white">HeavenlyMatch</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-400">
              {t('marketing', 'footer_tagline')}
            </p>
            <div className="mt-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                {t('marketing', 'footer_follow')}
              </p>
              <div className="flex gap-2">
                {SOCIALS.map(({ label, href, icon: Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-slate-300 transition-colors hover:bg-primary-600 hover:text-white"
                  >
                    <Icon size={16} />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* ── Quick Links ── */}
          <FooterColumn title={t('marketing', 'footer_quick_links')} links={quickLinks} />

          {/* ── Support ── */}
          <FooterColumn title={t('marketing', 'footer_support')} links={supportLinks} />

          {/* ── Contact + Newsletter ── */}
          <div className="col-span-2 lg:col-span-1">
            <h3 className="mb-4 text-sm font-semibold text-white">{t('marketing', 'footer_contact')}</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <a href={`mailto:${t('marketing', 'footer_email')}`} className="link-underline inline-flex items-center gap-2 hover:text-white">
                  <Mail size={15} className="shrink-0 text-slate-500" />
                  {t('marketing', 'footer_email')}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <MapPin size={15} className="shrink-0 text-slate-500" />
                {t('marketing', 'footer_location')}
              </li>
            </ul>
            <Newsletter />
          </div>
        </div>
      </div>

      {/* ── Bottom bar ── */}
      <div className="border-t border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 sm:flex-row">
          <p className="text-xs text-slate-500">{t('marketing', 'footer_copyright', { year })}</p>
          <nav className="flex gap-6 text-xs text-slate-400">
            <Link href={route('privacy')} className="link-underline hover:text-white">{t('marketing', 'footer_privacy_policy')}</Link>
            <Link href={route('terms')} className="link-underline hover:text-white">{t('marketing', 'footer_terms')}</Link>
          </nav>
        </div>
      </div>
    </footer>
  )
}

function FooterColumn({ title, links }: { title: string; links: Array<{ label: string; href: string }> }) {
  return (
    <div>
      <h3 className="mb-4 text-sm font-semibold text-white">{title}</h3>
      <ul className="space-y-2.5 text-sm">
        {links.map(({ label, href }) => (
          <li key={href}>
            <Link href={href} className="link-underline text-slate-400 hover:text-white">{label}</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Newsletter() {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [done, setDone] = useState(false)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    // No newsletter endpoint yet — acknowledge client-side. Wire to a real
    // subscribe route when the backend exists.
    setDone(true)
  }

  return (
    <div className="mt-6">
      <p className="text-sm font-semibold text-white">{t('marketing', 'newsletter_title')}</p>
      <p className="mb-3 text-xs text-slate-500">{t('marketing', 'newsletter_subtitle')}</p>
      {done ? (
        <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-400">
          <Check size={16} /> {t('marketing', 'newsletter_success')}
        </p>
      ) : (
        <form onSubmit={submit} className="flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/60 p-1 focus-within:border-primary-500">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('marketing', 'newsletter_placeholder')}
            aria-label={t('marketing', 'newsletter_placeholder')}
            className="min-w-0 flex-1 bg-transparent px-3 py-1.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            aria-label={t('marketing', 'newsletter_button')}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-600 text-white transition-colors hover:bg-primary-700"
          >
            <ArrowRight size={16} />
          </button>
        </form>
      )}
    </div>
  )
}
