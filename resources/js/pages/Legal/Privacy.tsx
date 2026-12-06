import LegalDoc from '@/components/legal/LegalDoc'
import { useTranslation } from '@/lib/i18n'

const EN = {
  title: 'Privacy Policy', updated: 'Last updated: 6 December 2026',
  intro: 'HeavenlyMatch is a matrimonial service for people in Bangladesh and abroad. This policy explains what information we collect, why, who can see it, and the choices you have. By using HeavenlyMatch you agree to this policy.',
  s: [
    { h: '1. Information we collect', ul: [
      'Account details: name, email address, mobile number, password (stored hashed), gender, date of birth.',
      'Biodata you choose to add: education, profession, family information, religion and practice, physical details, location, partner preferences and a short about-me text.',
      'Photos you upload and, if you choose to verify, identity verification details.',
      'Guardian / family contact details you provide.',
      'Activity inside the service: interests, shortlists and favorites, messages and gifts you send, profile and contact views, blocks and reports.',
      'Payment information for paid plans and gifts: transaction ID, sender number, amount and payment screenshot. We never see your card or mobile-wallet PIN.',
      'Technical data: IP address, device and browser type, language, and log data used to keep the service secure.',
    ]},
    { h: '2. How we use it', ul: [
      'To create and run your account, show your profile to other members and suggest compatible matches.',
      'To let members contact each other, send interests, messages and gifts.',
      'To process payments, review and approve biodata, prevent fraud and enforce our rules.',
      'To send service messages such as verification, security and payment notices by email, SMS or in-app notification.',
      'To improve the service and fix problems.',
    ]},
    { h: '3. Who can see your information', p: [
      'Your biodata is shown to other registered members according to your privacy settings. Photos can be hidden, blurred or shown to members only. Your contact details (guardian phone, and personal phone, WhatsApp or email if you allow them) are shown only to members on a paid plan who use a contact view on your profile.',
      'You can hide your profile, block or ignore members at any time from Settings.',
    ]},
    { h: '4. Sharing with others', p: ['We do not sell your personal information and we do not show advertising. We share data only with service providers who help us run HeavenlyMatch (hosting, email and SMS delivery, payment confirmation) under confidentiality, or when the law requires it, or to protect the safety of members.'] },
    { h: '5. Security', p: ['Data is sent over HTTPS, passwords are hashed and access to administration tools is restricted. No system is perfectly secure, so please use a strong password and never share it.'] },
    { h: '6. Retention and deletion', p: [
      'We keep your data while your account is active. You can permanently delete your account any time in Settings → Delete Account, or by sending a request on our Delete Account page without needing the app. When you delete, your profile, photos and personal identifiers are removed or anonymised immediately; encrypted backups are overwritten within 30 days. We may keep limited records (for example payment records and abuse reports) for as long as the law or fraud prevention requires.',
    ]},
    { h: '7. Your rights', ul: ['Access and correct your information in your profile and biodata.', 'Hide or deactivate your profile.', 'Delete your account and data.', 'Ask us questions or complain using the contact details below.'] },
    { h: '8. Children', p: ['HeavenlyMatch is only for adults. Members must be at least 18 years old. We delete accounts we find belong to anyone younger.'] },
    { h: '9. Changes', p: ['We will update this page when the policy changes and show the date above. Significant changes will also be announced in the app.'] },
    { h: '10. Contact', p: ['Questions about this policy: use the Contact page on our website.'] },
  ],
}
const BN = {
  title: 'গোপনীয়তা নীতি', updated: 'সর্বশেষ হালনাগাদ: ৬ ডিসেম্বর ২০২৬',
  intro: 'হেভেনলিম্যাচ বাংলাদেশ ও প্রবাসের মানুষের জন্য একটি বিবাহ-সংক্রান্ত সেবা। আমরা কোন তথ্য সংগ্রহ করি, কেন করি, কারা দেখতে পারে এবং আপনার কী নিয়ন্ত্রণ আছে, এই নীতিতে তা বলা আছে। হেভেনলিম্যাচ ব্যবহার করলে আপনি এই নীতিতে সম্মত হচ্ছেন।',
  s: [
    { h: '১. আমরা যে তথ্য সংগ্রহ করি', ul: [
      'অ্যাকাউন্টের তথ্য: নাম, ইমেইল, মোবাইল নম্বর, পাসওয়ার্ড (এনক্রিপ্টেড আকারে), লিঙ্গ, জন্মতারিখ।',
      'আপনি যে বায়োডাটা দেন: শিক্ষা, পেশা, পারিবারিক তথ্য, ধর্ম ও আমল, শারীরিক তথ্য, ঠিকানা, পাত্র/পাত্রীর পছন্দ ও সংক্ষিপ্ত পরিচিতি।',
      'আপনার আপলোড করা ছবি এবং, যাচাই করালে, পরিচয় যাচাইয়ের তথ্য।',
      'আপনার দেওয়া অভিভাবক/পরিবারের যোগাযোগের তথ্য।',
      'সেবার ভেতরের কার্যক্রম: ইন্টারেস্ট, শর্টলিস্ট ও পছন্দের তালিকা, পাঠানো মেসেজ ও গিফট, প্রোফাইল ও যোগাযোগ দেখা, ব্লক ও রিপোর্ট।',
      'পেইড প্ল্যান ও গিফটের পেমেন্ট তথ্য: ট্রানজেকশন আইডি, প্রেরকের নম্বর, পরিমাণ ও পেমেন্টের স্ক্রিনশট। আপনার কার্ড বা মোবাইল ওয়ালেটের পিন আমরা কখনো দেখি না।',
      'প্রযুক্তিগত তথ্য: আইপি ঠিকানা, ডিভাইস ও ব্রাউজারের ধরন, ভাষা এবং নিরাপত্তার জন্য লগ।',
    ]},
    { h: '২. আমরা কীভাবে ব্যবহার করি', ul: [
      'আপনার অ্যাকাউন্ট তৈরি ও চালানো, অন্য সদস্যদের কাছে প্রোফাইল দেখানো এবং উপযুক্ত পাত্র/পাত্রী প্রস্তাব করা।',
      'সদস্যদের মধ্যে যোগাযোগ, ইন্টারেস্ট, মেসেজ ও গিফট পাঠানোর সুযোগ দেওয়া।',
      'পেমেন্ট প্রক্রিয়া, বায়োডাটা যাচাই ও অনুমোদন, প্রতারণা প্রতিরোধ এবং নিয়ম প্রয়োগ।',
      'যাচাই, নিরাপত্তা ও পেমেন্টের মতো সেবা-বার্তা ইমেইল, এসএমএস বা অ্যাপের নোটিফিকেশনে পাঠানো।',
      'সেবা উন্নত করা ও সমস্যা সারানো।',
    ]},
    { h: '৩. কারা আপনার তথ্য দেখতে পারে', p: [
      'আপনার গোপনীয়তা সেটিং অনুযায়ী নিবন্ধিত অন্য সদস্যরা আপনার বায়োডাটা দেখতে পায়। ছবি লুকানো, ঝাপসা বা শুধু সদস্যদের জন্য রাখা যায়। আপনার যোগাযোগের তথ্য (অভিভাবকের ফোন এবং আপনি অনুমতি দিলে নিজের ফোন, হোয়াটসঅ্যাপ বা ইমেইল) শুধু পেইড প্ল্যানের সদস্য তাদের "যোগাযোগ দেখা" সুবিধা ব্যবহার করলে দেখতে পায়।',
      'সেটিংস থেকে আপনি যেকোনো সময় প্রোফাইল লুকাতে এবং কাউকে ব্লক বা ইগনোর করতে পারেন।',
    ]},
    { h: '৪. অন্যদের সাথে শেয়ার', p: ['আমরা আপনার ব্যক্তিগত তথ্য বিক্রি করি না এবং কোনো বিজ্ঞাপন দেখাই না। শুধু যারা হেভেনলিম্যাচ চালাতে সাহায্য করে (হোস্টিং, ইমেইল ও এসএমএস, পেমেন্ট নিশ্চিতকরণ) তাদের গোপনীয়তার শর্তে, আইনের প্রয়োজনে, বা সদস্যদের নিরাপত্তা রক্ষায় তথ্য শেয়ার করা হয়।'] },
    { h: '৫. নিরাপত্তা', p: ['তথ্য HTTPS-এর মাধ্যমে যায়, পাসওয়ার্ড এনক্রিপ্ট করে রাখা হয় এবং অ্যাডমিন টুলে প্রবেশ সীমিত। কোনো ব্যবস্থাই শতভাগ নিরাপদ নয়, তাই শক্ত পাসওয়ার্ড দিন এবং কাউকে জানাবেন না।'] },
    { h: '৬. সংরক্ষণ ও মুছে ফেলা', p: [
      'আপনার অ্যাকাউন্ট সক্রিয় থাকা পর্যন্ত আমরা তথ্য রাখি। সেটিংস → অ্যাকাউন্ট ডিলিট থেকে, অথবা অ্যাপ ছাড়াই আমাদের "অ্যাকাউন্ট ডিলিট" পেজে অনুরোধ পাঠিয়ে যেকোনো সময় স্থায়ীভাবে অ্যাকাউন্ট মুছতে পারেন। মুছলে আপনার প্রোফাইল, ছবি ও ব্যক্তিগত পরিচয়ের তথ্য সঙ্গে সঙ্গে মুছে বা অজ্ঞাত করা হয়; এনক্রিপ্টেড ব্যাকআপ ৩০ দিনের মধ্যে মুছে যায়। আইন বা প্রতারণা প্রতিরোধের জন্য যতদিন দরকার, সীমিত রেকর্ড (যেমন পেমেন্ট রেকর্ড ও অভিযোগ) রাখা হতে পারে।',
    ]},
    { h: '৭. আপনার অধিকার', ul: ['প্রোফাইল ও বায়োডাটায় নিজের তথ্য দেখা ও সংশোধন।', 'প্রোফাইল লুকানো বা নিষ্ক্রিয় করা।', 'অ্যাকাউন্ট ও তথ্য মুছে ফেলা।', 'নিচের যোগাযোগ মাধ্যমে প্রশ্ন বা অভিযোগ জানানো।'] },
    { h: '৮. শিশু', p: ['হেভেনলিম্যাচ শুধু প্রাপ্তবয়স্কদের জন্য। সদস্যের বয়স অন্তত ১৮ হতে হবে। কম বয়সী কারো অ্যাকাউন্ট পেলে আমরা তা মুছে দিই।'] },
    { h: '৯. পরিবর্তন', p: ['নীতি বদলালে এই পেজ হালনাগাদ হবে এবং উপরে তারিখ দেওয়া থাকবে। বড় পরিবর্তন অ্যাপেও জানানো হবে।'] },
    { h: '১০. যোগাযোগ', p: ['এই নীতি নিয়ে প্রশ্ন থাকলে আমাদের ওয়েবসাইটের "যোগাযোগ" পেজ ব্যবহার করুন।'] },
  ],
}

export default function Privacy() {
  const { locale } = useTranslation()
  const d = locale === 'bn' ? BN : EN
  return <LegalDoc title={d.title} updated={d.updated} intro={d.intro} sections={d.s} />
}
