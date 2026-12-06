import LegalDoc from '@/components/legal/LegalDoc'
import { useTranslation } from '@/lib/i18n'

const EN = {
  title: 'Terms of Service', updated: 'Last updated: 6 December 2026',
  intro: 'These terms govern your use of HeavenlyMatch. By creating an account you agree to them.',
  s: [
    { h: '1. Eligibility', p: ['You must be at least 18 years old and legally free to marry under the law that applies to you. You may create an account only for yourself, or for a family member with their knowledge and consent.'] },
    { h: '2. Honest information', ul: ['Everything in your biodata, photos and verification must be true, current and your own.', 'Do not impersonate anyone or create more than one account for the same person.', 'We may reject, edit or remove biodata that is incomplete, false or breaks these terms.'] },
    { h: '3. Respectful conduct', ul: ['No harassment, abuse, threats, hate speech or unwanted repeated contact.', 'No nudity, offensive or illegal content, and no photos of other people without permission.', 'Never ask for money, gifts or financial information from other members, and never send money to someone you have not met with your family.', 'No spam, advertising, scraping, or attempts to hack or disrupt the service.', 'Use the Report and Block tools if someone breaks these rules.'] },
    { h: '4. Contact and meetings', p: ['HeavenlyMatch helps families get introduced; it does not guarantee a marriage, and we do not verify every statement made by members. Please involve your guardians, meet in public places and make your own enquiries before any decision.'] },
    { h: '5. Paid plans and gifts', ul: ['Paid membership plans unlock features such as viewing contact details within the stated limit. Prices and limits are shown on the plans page.', 'Gift emojis are sent to other members in messages and are bought separately.', 'Payments are confirmed by our team after you submit the transaction details. Approved purchases are non-transferable and generally non-refundable, except where the law requires, or where we made an error.'] },
    { h: '6. Your content', p: ['You keep ownership of what you upload, and give us permission to store and show it to other members as your settings allow, only to run the service.'] },
    { h: '7. Suspension and deletion', p: ['We may warn, limit, suspend or remove accounts that break these terms or put members at risk. You can delete your account at any time from Settings or on our Delete Account page.'] },
    { h: '8. Liability', p: ['The service is provided as is. To the extent the law allows, HeavenlyMatch is not responsible for the conduct of members, for the accuracy of their information, or for losses arising from decisions you make after meeting through the service.'] },
    { h: '9. Changes and contact', p: ['We may update these terms and will show the date above; continued use means you accept the update. Questions: use the Contact page on our website.'] },
  ],
}
const BN = {
  title: 'সেবার শর্তাবলি', updated: 'সর্বশেষ হালনাগাদ: ৬ ডিসেম্বর ২০২৬',
  intro: 'এই শর্তাবলি হেভেনলিম্যাচ ব্যবহারের নিয়ম ঠিক করে। অ্যাকাউন্ট খুললে আপনি এগুলোতে সম্মত হচ্ছেন।',
  s: [
    { h: '১. যোগ্যতা', p: ['আপনার বয়স অন্তত ১৮ হতে হবে এবং প্রযোজ্য আইনে বিয়ের জন্য আপনি বাধাহীন হতে হবে। অ্যাকাউন্ট শুধু নিজের জন্য, অথবা পরিবারের সদস্যের জানা ও সম্মতিতে তার জন্য খোলা যাবে।'] },
    { h: '২. সঠিক তথ্য', ul: ['বায়োডাটা, ছবি ও যাচাইয়ের সব তথ্য সত্য, হালনাগাদ ও আপনার নিজের হতে হবে।', 'অন্যের পরিচয় নেওয়া বা একই ব্যক্তির একাধিক অ্যাকাউন্ট খোলা যাবে না।', 'অসম্পূর্ণ, মিথ্যা বা শর্তভঙ্গকারী বায়োডাটা আমরা বাতিল, সম্পাদনা বা মুছে দিতে পারি।'] },
    { h: '৩. শিষ্ট আচরণ', ul: ['হয়রানি, গালিগালাজ, হুমকি, ঘৃণামূলক কথা বা বারবার অনাকাঙ্ক্ষিত যোগাযোগ নিষিদ্ধ।', 'নগ্নতা, আপত্তিকর বা অবৈধ কনটেন্ট এবং অন্যের অনুমতি ছাড়া তার ছবি দেওয়া নিষিদ্ধ।', 'অন্য সদস্যের কাছে টাকা, উপহার বা আর্থিক তথ্য চাইবেন না, এবং পরিবারসহ সাক্ষাৎ হয়নি এমন কাউকে টাকা পাঠাবেন না।', 'স্প্যাম, বিজ্ঞাপন, তথ্য চুরি করা বা সেবায় হ্যাকিং ও বিঘ্ন ঘটানো নিষিদ্ধ।', 'কেউ নিয়ম ভাঙলে রিপোর্ট ও ব্লক সুবিধা ব্যবহার করুন।'] },
    { h: '৪. যোগাযোগ ও সাক্ষাৎ', p: ['হেভেনলিম্যাচ পরিবারগুলোর পরিচয় করিয়ে দিতে সাহায্য করে; বিয়ের নিশ্চয়তা দেয় না এবং সদস্যদের সব বক্তব্য যাচাই করে না। সিদ্ধান্তের আগে অভিভাবকদের যুক্ত করুন, জনসমক্ষে দেখা করুন এবং নিজে খোঁজখবর নিন।'] },
    { h: '৫. পেইড প্ল্যান ও গিফট', ul: ['পেইড মেম্বারশিপে নির্ধারিত সীমার মধ্যে যোগাযোগের তথ্য দেখার মতো সুবিধা পাওয়া যায়। দাম ও সীমা প্ল্যান পেজে দেখানো আছে।', 'গিফট ইমোজি মেসেজের মাধ্যমে অন্য সদস্যকে পাঠানো যায় এবং আলাদাভাবে কিনতে হয়।', 'আপনি ট্রানজেকশনের তথ্য জমা দিলে আমাদের দল পেমেন্ট নিশ্চিত করে। অনুমোদিত ক্রয় হস্তান্তরযোগ্য নয় এবং সাধারণত ফেরতযোগ্য নয়, তবে আইনে বাধ্য হলে বা আমাদের ভুল হলে ব্যতিক্রম।'] },
    { h: '৬. আপনার কনটেন্ট', p: ['আপনার আপলোড করা কনটেন্টের মালিকানা আপনারই থাকে। সেবা চালানোর জন্য, আপনার সেটিং অনুযায়ী, তা সংরক্ষণ ও অন্য সদস্যদের দেখানোর অনুমতি আপনি আমাদের দেন।'] },
    { h: '৭. স্থগিত ও মুছে ফেলা', p: ['শর্ত ভাঙলে বা সদস্যদের ঝুঁকিতে ফেললে আমরা সতর্ক, সীমিত, স্থগিত বা অ্যাকাউন্ট মুছে দিতে পারি। আপনি যেকোনো সময় সেটিংস বা আমাদের "অ্যাকাউন্ট ডিলিট" পেজ থেকে অ্যাকাউন্ট মুছতে পারেন।'] },
    { h: '৮. দায়', p: ['সেবা "যেমন আছে" ভিত্তিতে দেওয়া হয়। আইন যতটুকু অনুমতি দেয়, সদস্যদের আচরণ, তাদের তথ্যের সঠিকতা, বা সেবার মাধ্যমে দেখা হওয়ার পর আপনার নেওয়া সিদ্ধান্তে ক্ষতির দায় হেভেনলিম্যাচের নয়।'] },
    { h: '৯. পরিবর্তন ও যোগাযোগ', p: ['আমরা শর্ত হালনাগাদ করতে পারি, উপরে তারিখ থাকবে; ব্যবহার চালিয়ে গেলে হালনাগাদে সম্মত ধরা হবে। প্রশ্নের জন্য ওয়েবসাইটের "যোগাযোগ" পেজ ব্যবহার করুন।'] },
  ],
}
export default function Terms() {
  const { locale } = useTranslation()
  const d = locale === 'bn' ? BN : EN
  return <LegalDoc title={d.title} updated={d.updated} intro={d.intro} sections={d.s} />
}
