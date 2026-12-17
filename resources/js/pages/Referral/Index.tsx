import { useState } from 'react'
import { Head } from '@inertiajs/react'
import AppLayout from '@/layouts/AppLayout'
import { useTranslation } from '@/lib/i18n'
import { Gift, Copy, Check, Share2, Users, BadgeCheck, Wallet } from 'lucide-react'
import { copyText, shareLink } from '@/lib/shareRef'

interface Member { registration_id: string; name: string; joined_at: string | null; is_member: boolean; commission: number }
interface Props {
  code: string; enabled: boolean; percent: number; link: string
  totals: { referred: number; members: number; earned: number; paid: number }
  members: Member[]
}

export default function ReferralIndex({ code, enabled, percent, link, totals, members }: Props) {
  const { locale } = useTranslation()
  const bn = locale === 'bn'
  const L = (b: string, e: string) => (bn ? b : e)
  const [copied, setCopied] = useState<'code' | 'link' | null>(null)
  const money = (n: number) => `৳${n.toLocaleString(bn ? 'bn-BD' : 'en-US')}`
  const copy = async (what: 'code' | 'link') => {
    if (await copyText(what === 'code' ? code : link)) { setCopied(what); setTimeout(() => setCopied(null), 1800) }
  }
  const msg = L('হেভেনলি ম্যাচে বিয়ের জন্য প্রোফাইল তৈরি করুন — আমার রেফার কোড: ' + code, 'Create your matrimony profile on HeavenlyMatch — my referral code: ' + code)

  return (
    <AppLayout>
      <Head title={L('রেফারেল আয়', 'Referral earnings')} />
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-primary-700 to-love-600 p-5 text-white">
          <p className="flex items-center gap-2 text-lg font-extrabold"><Gift size={20} /> {L('রেফারেলের মাধ্যমে আয় করুন', 'Earn with referrals')}</p>
          <p className="mt-1.5 text-[14px] leading-snug text-white/90">
            {enabled
              ? L(`আপনার কোড বা লিংক দিয়ে কেউ প্রোফাইল তৈরি করে সদস্যপদ নিলে সদস্যপদের মূল্যের ${percent}% আপনি আয় করবেন।`,
                  `When someone creates a profile with your code or link and buys a membership, you earn ${percent}% of the price.`)
              : L('রেফারেল প্রোগ্রাম এখন বন্ধ আছে।', 'The referral programme is currently paused.')}
          </p>
          <div className="mt-4 rounded-xl bg-white/15 p-3">
            <p className="text-[12px] text-white/80">{L('আপনার রেফার কোড', 'Your referral code')}</p>
            <p className="text-2xl font-extrabold tracking-wider">{code}</p>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => copy('code')} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[13px] font-bold text-primary-700">
              {copied === 'code' ? <Check size={14} /> : <Copy size={14} />} {L('কোড কপি', 'Copy code')}
            </button>
            <button onClick={() => copy('link')} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[13px] font-bold text-primary-700">
              {copied === 'link' ? <Check size={14} /> : <Copy size={14} />} {L('লিংক কপি', 'Copy link')}
            </button>
            <button onClick={() => shareLink(link, msg)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-[13px] font-bold text-white">
              <Share2 size={14} /> {L('শেয়ার করুন', 'Share')}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-[13px] leading-snug text-amber-900">
          <b>{L('গুরুত্বপূর্ণ:', 'Important:')}</b>{' '}
          {L('আয় গণনা হবে শুধু তখনই যখন নতুন সদস্য আপনার লিংকে ক্লিক করে অথবা রেজিস্ট্রেশনের সময় আপনার কোড দিয়ে প্রোফাইল তৈরি করেন। প্রোফাইল তৈরি হয়ে যাওয়ার পর কোড যুক্ত করা যায় না।',
             'Earnings count only when the new member signs up through your link or enters your code during registration. A code cannot be added after the profile is created.')}
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {[{ i: Users, l: L('রেফার করেছেন', 'Referred'), v: String(totals.referred) },
            { i: BadgeCheck, l: L('সদস্য হয়েছেন', 'Became members'), v: String(totals.members) },
            { i: Wallet, l: L('মোট আয়', 'Total earned'), v: money(totals.earned) }].map(c => (
            <div key={c.l} className="rounded-2xl border border-slate-200 bg-white p-3 text-center">
              <c.i size={18} className="mx-auto text-primary-700" />
              <p className="mt-1 text-lg font-extrabold text-slate-900">{c.v}</p>
              <p className="text-[11.5px] text-slate-500">{c.l}</p>
            </div>
          ))}
        </div>
        <p className="text-center text-[12.5px] text-slate-500">{L('পরিশোধ হয়েছে', 'Paid out')}: {money(totals.paid)} · {L('বাকি', 'Pending')}: {money(totals.earned - totals.paid)}</p>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <p className="border-b border-slate-100 px-4 py-3 text-[14px] font-bold text-slate-800">{L('যাদের রেফার করেছেন', 'Members you referred')}</p>
          {members.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-400">{L('এখনো কেউ আপনার কোডে যুক্ত হননি।', 'Nobody has joined with your code yet.')}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {members.map(m => (
                <li key={m.registration_id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-slate-900">{m.name}</p>
                    <p className="text-[12px] text-slate-500">{m.registration_id} · {m.joined_at}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`text-[12px] font-bold ${m.is_member ? 'text-emerald-600' : 'text-slate-400'}`}>
                      {m.is_member ? L('সদস্য হয়েছেন', 'Member') : L('এখনো সদস্য নয়', 'Not yet a member')}
                    </p>
                    {m.commission > 0 && <p className="text-[13px] font-extrabold text-primary-700">+{money(m.commission)}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </AppLayout>
  )
}
