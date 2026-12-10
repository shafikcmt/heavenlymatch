import { useState } from 'react'
import { Head, Link, useForm } from '@inertiajs/react'
import AdminLayout from '@/layouts/AdminLayout'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/lib/i18n'
import { CheckCircle2, ChevronDown, ExternalLink, ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

type Values = Record<string, string>
type L = { bn: string; en: string }
interface Tool {
  key: string
  name: string
  group: 'seo' | 'analytics' | 'ads'
  field: string
  ph: string
  what: L
  url: string
  steps: { bn: string[]; en: string[] }
}

const SITEMAP = 'https://heavenlymatch.net/sitemap.xml'

const TOOLS: Tool[] = [
  {
    key: 'gsc', name: 'Google Search Console', group: 'seo', field: 'google_verification', ph: 'abc123…(লম্বা কোড)',
    what: { bn: 'গুগলে আপনার সাইট কীভাবে দেখা যাচ্ছে, কোন কিওয়ার্ডে মানুষ আসছে — সবচেয়ে জরুরি ফ্রি SEO টুল। এটা আগে করুন।', en: 'Shows how Google sees your site and which searches bring people. The most important free SEO tool — do this first.' },
    url: 'https://search.google.com/search-console',
    steps: {
      bn: ['search.google.com/search-console এ আপনার Gmail দিয়ে ঢুকুন।', '"Add property" → "URL prefix" বেছে https://heavenlymatch.net দিন।', 'ভেরিফাই পদ্ধতি থেকে "HTML tag" বেছে নিন। <meta name="google-site-verification" content="XXXX"> দেখাবে।', 'শুধু content="…" এর ভেতরের কোডটুকু (XXXX) কপি করে নিচের ঘরে বসিয়ে Save করুন।', 'সাইটে Save হওয়ার পর Search Console এ ফিরে "Verify" চাপুন।', 'বাঁদিকের "Sitemaps" এ গিয়ে ' + SITEMAP + ' সাবমিট করুন।'],
      en: ['Sign in at search.google.com/search-console with your Gmail.', 'Add property → "URL prefix" → https://heavenlymatch.net.', 'Choose the "HTML tag" method. It shows <meta name="google-site-verification" content="XXXX">.', 'Copy only the code inside content="…" into the box below and Save.', 'Go back to Search Console and press "Verify".', 'Open "Sitemaps" and submit ' + SITEMAP + '.'],
    },
  },
  {
    key: 'bing', name: 'Bing Webmaster Tools', group: 'seo', field: 'bing_verification', ph: 'ABCDEF…',
    what: { bn: 'Bing/Yahoo/DuckDuckGo সার্চে সাইট যুক্ত করার টুল। Search Console থেকে এক ক্লিকে ইমপোর্টও করা যায়।', en: 'Gets your site into Bing, Yahoo and DuckDuckGo search. Can import from Search Console in one click.' },
    url: 'https://www.bing.com/webmasters',
    steps: {
      bn: ['bing.com/webmasters এ Microsoft/Google অ্যাকাউন্টে ঢুকুন।', 'Add site → https://heavenlymatch.net দিন।', '"HTML Meta Tag" পদ্ধতি বেছে নিন। <meta name="msvalidate.01" content="XXXX"> দেখাবে।', 'content এর ভেতরের XXXX কোডটুকু নিচে বসিয়ে Save করুন, তারপর Bing এ "Verify" চাপুন।', 'Sitemaps এ ' + SITEMAP + ' যোগ করুন।'],
      en: ['Sign in at bing.com/webmasters.', 'Add site → https://heavenlymatch.net.', 'Choose "HTML Meta Tag": <meta name="msvalidate.01" content="XXXX">.', 'Paste only XXXX below, Save, then press "Verify" in Bing.', 'Add ' + SITEMAP + ' under Sitemaps.'],
    },
  },
  {
    key: 'ga4', name: 'Google Analytics 4', group: 'analytics', field: 'ga4_id', ph: 'G-XXXXXXXXXX',
    what: { bn: 'কত মানুষ সাইটে আসছে, কোথা থেকে (গুগল/ফেসবুক/সরাসরি), কোন পেজে কত সময় — সব হিসাব।', en: 'Counts visitors, where they come from and what they do. Registrations are tracked automatically as "sign_up".' },
    url: 'https://analytics.google.com',
    steps: {
      bn: ['analytics.google.com এ ঢুকে Admin (⚙️) → "Create" → "Account" করুন।', 'Property তৈরি করুন (নাম: HeavenlyMatch, সময়: Bangladesh, মুদ্রা: BDT)।', 'Platform এ "Web" বেছে https://heavenlymatch.net ও নাম দিন।', 'তৈরি হলে "Measurement ID" পাবেন — G- দিয়ে শুরু (যেমন G-AB12CD34EF)।', 'সেটি নিচের ঘরে বসিয়ে Save করুন। Google Tag Manager ব্যবহার করলে এখানে বসাবেন না (দুইবার গণনা হবে)।', 'যাচাই: GA4 → Reports → Realtime এ নিজে সাইটে ঢুকে দেখুন ১ জন দেখাচ্ছে কিনা।'],
      en: ['Go to analytics.google.com → Admin (⚙️) → Create → Account.', 'Create a property (HeavenlyMatch, Bangladesh, BDT).', 'Platform: Web → https://heavenlymatch.net.', 'You get a Measurement ID starting with G- (e.g. G-AB12CD34EF).', 'Paste it below and Save. If you use Tag Manager for GA4, leave this empty (avoids double counting).', 'Verify: GA4 → Reports → Realtime while you open the site.'],
    },
  },
  {
    key: 'gtm', name: 'Google Tag Manager', group: 'analytics', field: 'gtm_id', ph: 'GTM-XXXXXXX',
    what: { bn: 'একটা কন্টেইনারে সব ট্যাগ (GA4, পিক্সেল ইত্যাদি) পরিচালনার টুল। পরে কোড না বদলে ট্যাগ যোগ করা যায়। শুরুতে না নিলেও চলবে।', en: 'One container to manage all tags without code changes. Optional — you can skip it at the start.' },
    url: 'https://tagmanager.google.com',
    steps: {
      bn: ['tagmanager.google.com এ ঢুকে "Create Account" করুন।', 'Container name: heavenlymatch.net, Target platform: Web।', 'তৈরি হলে উপরে ডানে GTM-XXXXXXX আইডি দেখাবে।', 'শুধু ওই আইডিটি নিচে বসিয়ে Save করুন (কোড কপি করার দরকার নেই — সাইট নিজেই বসিয়ে নেবে)।', 'GTM-এ GA4 যোগ করলে উপরের GA4 ঘর ফাঁকা রাখুন।', 'যাচাই: GTM → Preview চাপুন এবং সাইটের লিংক দিন।'],
      en: ['Create an account at tagmanager.google.com.', 'Container: heavenlymatch.net, platform Web.', 'The GTM-XXXXXXX ID appears at the top right.', 'Paste only the ID below and Save — the site inserts the code itself.', 'If GA4 lives inside GTM, leave the GA4 box empty.', 'Verify with GTM → Preview.'],
    },
  },
  {
    key: 'clarity', name: 'Microsoft Clarity', group: 'analytics', field: 'clarity_id', ph: 'abcde12345',
    what: { bn: 'সম্পূর্ণ ফ্রি। ইউজাররা কোথায় ক্লিক করে, কোথায় আটকে যায় — স্ক্রিন রেকর্ডিং ও হিটম্যাপে দেখা যায়। রেজিস্ট্রেশন ফর্মের সমস্যা ধরতে দারুণ।', en: 'Free session recordings and heatmaps. Great for finding where people get stuck in the registration form.' },
    url: 'https://clarity.microsoft.com',
    steps: {
      bn: ['clarity.microsoft.com এ Microsoft বা Google দিয়ে ঢুকুন।', '"New project" → নাম HeavenlyMatch, ওয়েবসাইট https://heavenlymatch.net।', 'Settings → Overview এ "Project ID" পাবেন (১০ অক্ষরের ছোট হাতের কোড)।', 'সেটি নিচে বসিয়ে Save করুন।', 'কিছুক্ষণ পর Dashboard এ রেকর্ডিং আসতে শুরু করবে।'],
      en: ['Sign in at clarity.microsoft.com.', 'New project → HeavenlyMatch → https://heavenlymatch.net.', 'Settings → Overview shows the "Project ID" (10 lowercase characters).', 'Paste it below and Save.', 'Recordings appear in the dashboard after a while.'],
    },
  },
  {
    key: 'fb', name: 'Facebook (Meta) Pixel', group: 'ads', field: 'fb_pixel_id', ph: '1234567890123456',
    what: { bn: 'ফেসবুক/ইনস্টাগ্রাম বিজ্ঞাপন চালালে কে সাইটে এসেছে, কে রেজিস্টার করেছে তা ট্র্যাক করে। রেজিস্ট্রেশন "CompleteRegistration" হিসেবে স্বয়ংক্রিয়ভাবে যাবে।', en: 'Tracks visitors and registrations for Facebook/Instagram ads. Registrations are sent automatically as "CompleteRegistration".' },
    url: 'https://business.facebook.com/events_manager',
    steps: {
      bn: ['প্রথমে একটি Facebook Business অ্যাকাউন্ট (business.facebook.com) ও Page খুলুন।', 'Events Manager → "Connect data sources" → Web → Meta Pixel।', 'Pixel এর নাম দিন, ওয়েবসাইট https://heavenlymatch.net দিন।', 'Pixel ID (শুধু সংখ্যা, ১৫–১৬ ডিজিট) কপি করে নিচে বসিয়ে Save করুন। কোড ইন্সটলের ধাপে "Install manually" বা পার্টনার ইন্টিগ্রেশন লাগবে না — সাইট নিজেই করবে।', 'যাচাই: Chrome এ "Meta Pixel Helper" এক্সটেনশন দিয়ে সাইট খুলুন — সবুজ আইকন দেখালে ঠিক আছে।', 'নিচের "Domain verification" ঘরও (পরের কার্ড) পূরণ করলে বিজ্ঞাপনে ডোমেইন সীমাবদ্ধতা থাকবে না।'],
      en: ['Create a Facebook Business account (business.facebook.com) and a Page.', 'Events Manager → Connect data sources → Web → Meta Pixel.', 'Name it and enter https://heavenlymatch.net.', 'Copy the Pixel ID (digits only) below and Save. No manual install needed.', 'Verify with the "Meta Pixel Helper" Chrome extension.', 'Also fill the Domain verification box (next card).'],
    },
  },
  {
    key: 'fbdom', name: 'Facebook Domain Verification', group: 'ads', field: 'fb_domain_verification', ph: 'abcdefghijklmnop…',
    what: { bn: 'ফেসবুক বিজ্ঞাপনে আপনার ডোমেইনের মালিকানা প্রমাণ করে। বিজ্ঞাপন চালানোর আগে করে নিন।', en: 'Proves you own the domain for Facebook ads. Do it before running ads.' },
    url: 'https://business.facebook.com/settings/owned-domains',
    steps: {
      bn: ['Business Settings → Brand safety → Domains → Add।', 'heavenlymatch.net দিন, পদ্ধতি "Meta-tag Verification" বেছে নিন।', '<meta name="facebook-domain-verification" content="XXXX"> এর content এর ভেতরের কোড কপি করে নিচে বসিয়ে Save করুন।', 'Facebook এ ফিরে "Verify domain" চাপুন।'],
      en: ['Business Settings → Brand safety → Domains → Add.', 'Enter heavenlymatch.net, choose "Meta-tag Verification".', 'Paste the content="…" code below, Save.', 'Return to Facebook and press "Verify domain".'],
    },
  },
  {
    key: 'ads', name: 'Google Ads', group: 'ads', field: 'google_ads_id', ph: 'AW-123456789',
    what: { bn: 'গুগলে বিজ্ঞাপন (Search/YouTube) দিলে। না দিলে ফাঁকা রাখুন।', en: 'Only if you run Google Ads. Leave empty otherwise.' },
    url: 'https://ads.google.com',
    steps: {
      bn: ['ads.google.com এ অ্যাকাউন্ট খুলুন।', 'Tools → Conversions → New conversion action → Website।', 'Tag setup এ "Google tag" এর ID (AW-…) দেখাবে।', 'সেটি নিচে বসিয়ে Save করুন।'],
      en: ['Create an account at ads.google.com.', 'Tools → Conversions → New conversion action → Website.', 'The Google tag ID (AW-…) is shown in tag setup.', 'Paste it below and Save.'],
    },
  },
  {
    key: 'tt', name: 'TikTok Pixel', group: 'ads', field: 'tiktok_pixel_id', ph: 'C1ABCDEFGHIJKL',
    what: { bn: 'TikTok বিজ্ঞাপন দিলে। না দিলে ফাঁকা রাখুন।', en: 'Only if you advertise on TikTok.' },
    url: 'https://ads.tiktok.com',
    steps: {
      bn: ['ads.tiktok.com → Assets → Events → Web Events → Create।', '"TikTok Pixel" বেছে "Manual setup" নিন।', 'Pixel ID (অক্ষর+সংখ্যা) কপি করে নিচে বসিয়ে Save করুন।'],
      en: ['ads.tiktok.com → Assets → Events → Web Events → Create.', 'Choose TikTok Pixel → Manual setup.', 'Copy the Pixel ID below and Save.'],
    },
  },
]

const GROUPS: { id: Tool['group']; bn: string; en: string }[] = [
  { id: 'seo', bn: '১. সার্চ ইঞ্জিন (আগে এটা করুন)', en: '1. Search engines (start here)' },
  { id: 'analytics', bn: '২. ভিজিটর অ্যানালিটিক্স', en: '2. Visitor analytics' },
  { id: 'ads', bn: '৩. বিজ্ঞাপন পিক্সেল (বিজ্ঞাপন দিলে)', en: '3. Ad pixels (when you advertise)' },
]

export default function Tracking({ values }: { values: Values }) {
  const { t, locale } = useTranslation()
  const bn = locale !== 'en'
  const [open, setOpen] = useState<string | null>('gsc')
  const { data, setData, put, processing, errors, recentlySuccessful } = useForm<Values>(values)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    put(route('admin.tracking.update'), { preserveScroll: true })
  }

  const connected = TOOLS.filter(x => (values[x.field] ?? '') !== '').length

  return (
    <AdminLayout>
      <Head title={t('admin', 'trk_title')} />
      <form onSubmit={submit} className="max-w-2xl space-y-5">
        <div>
          <Link href={route('admin.settings.index')} className="mb-2 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700">
            <ArrowLeft size={13} /> {t('admin', 'settings_title')}
          </Link>
          <h1 className="text-xl font-bold text-slate-900">{t('admin', 'trk_title')}</h1>
          <p className="mt-1 text-sm text-slate-500">{t('admin', 'trk_intro')} ({connected}/{TOOLS.length})</p>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
          <div>
            <p className="text-sm font-semibold text-slate-900">{t('admin', 'trk_master')}</p>
            <p className="text-xs text-slate-500">{t('admin', 'trk_master_hint')}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={data.enabled !== '0'}
            onClick={() => setData('enabled', data.enabled === '0' ? '1' : '0')}
            className={cn('relative inline-flex h-6 w-11 items-center rounded-full transition-colors', data.enabled !== '0' ? 'bg-emerald-500' : 'bg-slate-300')}
          >
            <span className={cn('inline-block h-4 w-4 rounded-full bg-white shadow transition-transform', data.enabled !== '0' ? 'translate-x-6' : 'translate-x-1')} />
          </button>
        </div>

        {GROUPS.map(g => (
          <div key={g.id} className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">{bn ? g.bn : g.en}</h2>
            {TOOLS.filter(x => x.group === g.id).map(tool => {
              const isOpen = open === tool.key
              const filled = (values[tool.field] ?? '') !== ''
              const err = errors[tool.field]
              return (
                <section key={tool.key} className="rounded-2xl border border-slate-200 bg-white">
                  <button type="button" onClick={() => setOpen(isOpen ? null : tool.key)} className="flex w-full items-center gap-3 p-4 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-900">{tool.name}</span>
                      <span className="mt-0.5 block text-xs text-slate-500">{bn ? tool.what.bn : tool.what.en}</span>
                    </span>
                    {filled && <CheckCircle2 size={18} className="shrink-0 text-emerald-500" aria-label="connected" />}
                    <ChevronDown size={16} className={cn('shrink-0 text-slate-400 transition-transform', isOpen && 'rotate-180')} />
                  </button>
                  {isOpen && (
                    <div className="space-y-4 border-t border-slate-100 p-4">
                      <ol className="list-decimal space-y-1.5 pl-5 text-[13px] leading-relaxed text-slate-700">
                        {(bn ? tool.steps.bn : tool.steps.en).map((s, i) => <li key={i}>{s}</li>)}
                      </ol>
                      <a href={tool.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline">
                        {tool.url.replace('https://', '')} <ExternalLink size={12} />
                      </a>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">{tool.name} — {t('admin', 'trk_id_label')}</label>
                        <input
                          value={data[tool.field] ?? ''}
                          onChange={e => setData(tool.field, e.target.value.trim())}
                          placeholder={tool.ph}
                          spellCheck={false}
                          autoComplete="off"
                          className={cn('w-full rounded-xl border px-3 py-2.5 font-mono text-sm outline-none focus:border-primary-500', err ? 'border-red-400' : 'border-slate-200')}
                        />
                        {err && <p className="mt-1 text-xs text-red-600">{t('admin', 'trk_invalid')}</p>}
                      </div>
                    </div>
                  )}
                </section>
              )
            })}
          </div>
        ))}

        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
          {t('admin', 'trk_privacy_note')}
        </div>

        <div className="sticky bottom-3 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur">
          <Button type="submit" disabled={processing}>{processing ? '…' : t('admin', 'trk_save')}</Button>
          {recentlySuccessful && <span className="text-sm text-emerald-600">{t('admin', 'settings_saved')}</span>}
        </div>
      </form>
    </AdminLayout>
  )
}
