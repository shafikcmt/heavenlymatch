/// <reference path="../../types/ziggy.d.ts" />
import { useForm, usePage } from '@inertiajs/react'
import LegalDoc from '@/components/legal/LegalDoc'
import { useTranslation } from '@/lib/i18n'
import { CheckCircle2 } from 'lucide-react'

const EN = {
  title: 'Delete your HeavenlyMatch account', updated: 'You can request deletion here even if you no longer have the app.',
  s: [
    { h: 'Delete inside the app or website', ul: ['Sign in and open Menu → Delete Account (Settings → Delete Account).', 'Confirm with your password. Your profile, photos and personal identifiers are removed immediately.'] },
    { h: 'No access to your account?', p: ['Fill in the form below. We verify that you own the account (we may email or call you) and delete it within 7 days.'] },
    { h: 'What is deleted', ul: ['Profile, biodata, photos, guardian details and contact details.', 'Messages, interests, shortlists and favorites.', 'Your name, email and mobile number are anonymised so they can be used again to register.'] },
    { h: 'What may be kept', p: ['Limited payment records and abuse reports may be kept for as long as the law or fraud prevention requires. Encrypted backups are overwritten within 30 days.'] },
  ],
  f: { id: 'Account ID (e.g. HM000123)', email: 'Email address', mobile: 'Mobile number', note: 'Anything else we should know (optional)', send: 'Send deletion request', hint: 'Give at least one: account ID, email or mobile number.' },
}
const BN = {
  title: 'আপনার হেভেনলিম্যাচ অ্যাকাউন্ট ডিলিট করুন', updated: 'অ্যাপ না থাকলেও এখান থেকে ডিলিটের অনুরোধ পাঠাতে পারবেন।',
  s: [
    { h: 'অ্যাপ বা ওয়েবসাইট থেকে মুছুন', ul: ['লগ ইন করে মেনু → অ্যাকাউন্ট ডিলিট (সেটিংস → অ্যাকাউন্ট ডিলিট) খুলুন।', 'পাসওয়ার্ড দিয়ে নিশ্চিত করুন। আপনার প্রোফাইল, ছবি ও ব্যক্তিগত পরিচয়ের তথ্য সঙ্গে সঙ্গে মুছে যাবে।'] },
    { h: 'অ্যাকাউন্টে ঢুকতে পারছেন না?', p: ['নিচের ফর্ম পূরণ করুন। আমরা যাচাই করব অ্যাকাউন্টটি আপনার কি না (ইমেইল বা ফোন করতে পারি) এবং ৭ দিনের মধ্যে মুছে দেব।'] },
    { h: 'কী মুছে যায়', ul: ['প্রোফাইল, বায়োডাটা, ছবি, অভিভাবক ও যোগাযোগের তথ্য।', 'মেসেজ, ইন্টারেস্ট, শর্টলিস্ট ও পছন্দের তালিকা।', 'আপনার নাম, ইমেইল ও মোবাইল নম্বর অজ্ঞাত করা হয়, ফলে আবার ওই নম্বর/ইমেইলে রেজিস্ট্রেশন করা যায়।'] },
    { h: 'কী রাখা হতে পারে', p: ['আইন বা প্রতারণা প্রতিরোধের জন্য যতদিন দরকার, সীমিত পেমেন্ট রেকর্ড ও অভিযোগ রাখা হতে পারে। এনক্রিপ্টেড ব্যাকআপ ৩০ দিনের মধ্যে মুছে যায়।'] },
  ],
  f: { id: 'অ্যাকাউন্ট আইডি (যেমন HM000123)', email: 'ইমেইল', mobile: 'মোবাইল নম্বর', note: 'আর কিছু জানানোর থাকলে (ঐচ্ছিক)', send: 'ডিলিটের অনুরোধ পাঠান', hint: 'অন্তত একটি দিন: অ্যাকাউন্ট আইডি, ইমেইল বা মোবাইল।' },
}

export default function DeleteAccount() {
  const { locale } = useTranslation()
  const d = locale === 'bn' ? BN : EN
  const flash = (usePage().props as { flash?: { success?: string } }).flash
  const f = useForm({ registration_id: '', email: '', mobile: '', note: '' })
  const inp = 'w-full rounded-xl border border-slate-300 px-3.5 py-3 text-[15px] outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20'

  return (
    <LegalDoc title={d.title} updated={d.updated} sections={d.s}>
      <form onSubmit={e => { e.preventDefault(); f.post(route('account.deletion.store'), { preserveScroll: true, onSuccess: () => f.reset() }) }}
        className="mt-8 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
        {flash?.success && <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700"><CheckCircle2 size={18} />{flash.success}</p>}
        <p className="text-sm text-slate-500">{d.f.hint}</p>
        <input className={inp} placeholder={d.f.id} value={f.data.registration_id} onChange={e => f.setData('registration_id', e.target.value)} />
        <input className={inp} type="email" placeholder={d.f.email} value={f.data.email} onChange={e => f.setData('email', e.target.value)} />
        <input className={inp} placeholder={d.f.mobile} value={f.data.mobile} onChange={e => f.setData('mobile', e.target.value)} />
        <textarea className={inp} rows={3} placeholder={d.f.note} value={f.data.note} onChange={e => f.setData('note', e.target.value)} />
        {Object.values(f.errors)[0] && <p className="text-sm text-red-600">{Object.values(f.errors)[0]}</p>}
        <button disabled={f.processing} className="w-full rounded-xl bg-red-600 py-3 text-[15px] font-bold text-white hover:bg-red-700 disabled:opacity-60">{d.f.send}</button>
      </form>
    </LegalDoc>
  )
}
