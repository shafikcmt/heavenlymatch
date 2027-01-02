import 'package:material_ui/material_ui.dart';

enum Mode { general, islamic }

class Member {
  final String id;
  final String nameBn, nameEn;
  final bool female;
  final int age;
  final String height; // e.g. 5'4"
  final String maritalKey; // unmarried | divorced
  final String occupationBn, occupationEn;
  final String locBn, locEn;
  final String eduBn, eduEn;
  final Mode mode;
  final bool premium, verified, isNew;
  final String? tier; // gold | diamond | platinum
  final int match;
  static const activeUnknown = 99999; // last-active time not sent by the server
  final int minsAgo;
  final List<Color> tone;
  final String? photoUrl;
  final bool blurred;
  const Member({
    required this.id,
    required this.nameBn,
    required this.nameEn,
    required this.female,
    required this.age,
    required this.height,
    this.maritalKey = 'unmarried',
    required this.occupationBn,
    required this.occupationEn,
    required this.locBn,
    required this.locEn,
    required this.eduBn,
    required this.eduEn,
    this.mode = Mode.general,
    this.premium = false,
    this.tier,
    this.verified = true,
    this.isNew = false,
    required this.match,
    required this.minsAgo,
    required this.tone,
    this.photoUrl,
    this.blurred = false,
  });
}

const _blue = [Color(0xFF4D8AEE), Color(0xFF02359E)];
const _pink = [Color(0xFF8DB4F5), Color(0xFF0A47B8)];
const _teal = [Color(0xFF5EEAD4), Color(0xFF0F766E)];
const _sand = [Color(0xFFFCD34D), Color(0xFFB45309)];
const _violet = [Color(0xFFA78BFA), Color(0xFF5B21B6)];

/// Sample members used until the live API is connected.
const members = <Member>[
  Member(id: 'HM000124', nameBn: 'ফাতেমা আক্তার', nameEn: 'Fatema Akter', female: true, age: 24, height: '5\'3"', occupationBn: 'শিক্ষিকা', occupationEn: 'Teacher', locBn: 'ঢাকা', locEn: 'Dhaka', eduBn: 'স্নাতকোত্তর', eduEn: 'Masters', mode: Mode.islamic, premium: true, isNew: true, match: 92, minsAgo: 3, tone: _teal),
  Member(id: 'HM000131', nameBn: 'তাসনিম জাহান', nameEn: 'Tasnim Jahan', female: true, age: 26, height: '5\'2"', occupationBn: 'সফটওয়্যার ইঞ্জিনিয়ার', occupationEn: 'Software Engineer', locBn: 'চট্টগ্রাম', locEn: 'Chattogram', eduBn: 'স্নাতক (CSE)', eduEn: 'B.Sc. (CSE)', premium: true, match: 88, minsAgo: 42, tone: _pink),
  Member(id: 'HM000142', nameBn: 'মো. রাকিব হাসান', nameEn: 'Md. Rakib Hasan', female: false, age: 29, height: '5\'8"', occupationBn: 'ব্যাংকার', occupationEn: 'Banker', locBn: 'সিলেট', locEn: 'Sylhet', eduBn: 'এমবিএ', eduEn: 'MBA', isNew: true, match: 85, minsAgo: 180, tone: _blue),
  Member(id: 'HM000156', nameBn: 'নুসরাত ইয়াসমিন', nameEn: 'Nusrat Yasmin', female: true, age: 23, height: '5\'1"', occupationBn: 'চিকিৎসক', occupationEn: 'Doctor', locBn: 'রাজশাহী', locEn: 'Rajshahi', eduBn: 'এমবিবিএস', eduEn: 'MBBS', mode: Mode.islamic, match: 90, minsAgo: 10, tone: _violet),
  Member(id: 'HM000163', nameBn: 'আব্দুল্লাহ আল মামুন', nameEn: 'Abdullah Al Mamun', female: false, age: 31, height: '5\'9"', occupationBn: 'ব্যবসায়ী', occupationEn: 'Businessman', locBn: 'ঢাকা', locEn: 'Dhaka', eduBn: 'স্নাতক', eduEn: 'Graduate', mode: Mode.islamic, premium: true, match: 81, minsAgo: 1500, tone: _sand),
  Member(id: 'HM000177', nameBn: 'সাদিয়া ইসলাম', nameEn: 'Sadia Islam', female: true, age: 27, height: '5\'4"', maritalKey: 'divorced', occupationBn: 'ব্যাংকার', occupationEn: 'Banker', locBn: 'খুলনা', locEn: 'Khulna', eduBn: 'স্নাতকোত্তর', eduEn: 'Masters', match: 77, minsAgo: 7, tone: _pink),
  Member(id: 'HM000188', nameBn: 'মো. তানভীর আহমেদ', nameEn: 'Md. Tanvir Ahmed', female: false, age: 28, height: '5\'10"', occupationBn: 'ইঞ্জিনিয়ার', occupationEn: 'Engineer', locBn: 'গাজীপুর', locEn: 'Gazipur', eduBn: 'বিএসসি (EEE)', eduEn: 'B.Sc. (EEE)', premium: true, isNew: true, match: 84, minsAgo: 55, tone: _blue),
  Member(id: 'HM000195', nameBn: 'মারিয়া সুলতানা', nameEn: 'Maria Sultana', female: true, age: 25, height: '5\'3"', occupationBn: 'ফার্মাসিস্ট', occupationEn: 'Pharmacist', locBn: 'কুমিল্লা', locEn: 'Cumilla', eduBn: 'বি.ফার্ম', eduEn: 'B.Pharm', mode: Mode.islamic, match: 86, minsAgo: 20, tone: _teal),
];

String placeName(Member m) => m.locBn;

class Conversation {
  final Member with_;
  final String lastBn, lastEn;
  final int unread;
  final bool locked; // other side messaged, I need a chat pass
  const Conversation(this.with_, this.lastBn, this.lastEn, {this.unread = 0, this.locked = false});
}

final conversations = <Conversation>[
  Conversation(members[0], 'আসসালামু আলাইকুম, আপনার বায়োডাটা দেখলাম।', 'Assalamu alaikum, I saw your biodata.', unread: 2, locked: true),
  Conversation(members[3], 'ইনশাআল্লাহ, পরিবারের সাথে কথা বলে জানাব।', 'Insha Allah, I will talk to my family and let you know.'),
  Conversation(members[1], 'ধন্যবাদ আগ্রহ জানানোর জন্য।', 'Thank you for showing interest.', unread: 1),
  Conversation(members[7], 'আপনার সময় কখন সুবিধা হবে?', 'When would be a good time for you?'),
];

class Plan {
  final String key;
  final int price;
  final List<String> featuresBn, featuresEn;
  final bool popular;
  final List<Color> tone;
  const Plan(this.key, this.price, this.featuresBn, this.featuresEn, this.tone, {this.popular = false});
}

const plans = <Plan>[
  Plan('plan_silver', 499, ['১০টি যোগাযোগ ক্রেডিট', 'সীমাহীন আগ্রহ পাঠানো', 'বিজ্ঞাপনমুক্ত'], ['10 contact credits', 'Unlimited interests', 'Ad-free'], [Color(0xFF94A3B8), Color(0xFF475569)]),
  Plan('plan_gold', 999, ['৩০টি যোগাযোগ ক্রেডিট', 'প্রোফাইল বুস্ট ×২', 'কে দেখেছে জানুন', 'অগ্রাধিকার সহায়তা'], ['30 contact credits', 'Profile boost ×2', 'See who viewed you', 'Priority support'], [Color(0xFFFBBF24), Color(0xFFB45309)], popular: true),
  Plan('plan_platinum', 1999, ['৮০টি যোগাযোগ ক্রেডিট', 'প্রিমিয়াম ব্যাজ', 'ব্যক্তিগত ম্যাচমেকার', 'সব সুবিধা'], ['80 contact credits', 'Premium badge', 'Personal matchmaker', 'All benefits'], [Color(0xFF4D8AEE), Color(0xFF02359E)]),
];

class GiftItem {
  final String emoji;
  final String nameBn, nameEn;
  final int price;
  final int owned;
  const GiftItem(this.emoji, this.nameBn, this.nameEn, this.price, this.owned);
}

const gifts = <GiftItem>[
  GiftItem('🌹', 'গোলাপ', 'Rose', 20, 2),
  GiftItem('🍫', 'চকোলেট', 'Chocolate', 30, 0),
  GiftItem('💍', 'আংটি', 'Ring', 50, 1),
  GiftItem('🧸', 'টেডি', 'Teddy', 40, 0),
];

class NotifItem {
  final IconData icon;
  final String bn, en;
  final String when;
  final bool unread;
  const NotifItem(this.icon, this.bn, this.en, this.when, {this.unread = false});
}

const notifs = <NotifItem>[
  NotifItem(Icons.favorite_rounded, 'ফাতেমা আক্তার আপনার প্রতি আগ্রহ জানিয়েছেন', 'Fatema Akter sent you an interest', '৫ মিনিট', unread: true),
  NotifItem(Icons.verified_rounded, 'আপনার বায়োডাটা অনুমোদিত হয়েছে', 'Your biodata was approved', '২ ঘণ্টা', unread: true),
  NotifItem(Icons.photo_camera_rounded, 'একজন সদস্য আপনার ছবি দেখার অনুমতি চেয়েছেন', 'A member requested your photo access', '১ দিন'),
  NotifItem(Icons.card_giftcard_rounded, 'আপনি একটি গোলাপ উপহার পেয়েছেন', 'You received a rose gift', '২ দিন'),
];
