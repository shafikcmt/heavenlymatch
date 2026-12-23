import 'package:flutter/services.dart' show Clipboard, ClipboardData;
import 'package:share_plus/share_plus.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../core/api.dart';
import '../profile/profile_sections.dart' show Lang;
import '../../data/live.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';

/// Dashboard — same section order as the website's mobile dashboard:
/// membership, referral, daily matches, general profiles, profile completion.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<Member> daily = [], general = [], islamic = [];
  bool loading = true;
  String? err;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    Lang.load().then((_) { if (mounted) setState(() {}); });
    LiveNotif.refreshCount();
    LiveChat.conversations().then((_) {}, onError: (_) {});
    Api.refreshMe().then((_) {
      if (mounted) setState(() {});
    });
    setState(() {
      loading = true;
      err = null;
    });
    try {
      final r = await Future.wait([Live.browse('all'), Live.browse('general'), Live.browse('islamic')]);
      if (!mounted) return;
      setState(() {
        daily = r[0].take(5).toList();
        general = r[1];
        islamic = r[2];
      });
    } on ApiException catch (e) {
      if (mounted) setState(() => err = e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final cards = <Widget>[
      const _StatusCard(),
      const MembershipCard(),
      SectionCard(padding: const EdgeInsets.all(12), child: _Referral()),
      const _ServicesCard(),
      if (loading)
        const Padding(padding: EdgeInsets.all(40), child: Center(child: CircularProgressIndicator()))
      else if (err != null)
        SectionCard(
          padding: const EdgeInsets.all(20),
          child: Column(children: [
            const Icon(Icons.wifi_off_rounded, size: 48, color: Hm.slate400),
            const SizedBox(height: 8),
            Text(err!, style: const TextStyle(color: Hm.stone500)),
            const SizedBox(height: 8),
            OutlinedButton(onPressed: _load, child: Text(isBn ? 'আবার চেষ্টা করুন' : 'Retry')),
          ]),
        )
      else ...[
        if (general.isNotEmpty) _CarouselCard(icon: Icons.auto_awesome_outlined, iconColor: const Color(0xFF7C3AED), iconBg: const Color(0xFFF3EEFF), title: t('general_profiles'), list: general, onAll: () => context.go('/search?mode=general')),
        if (islamic.isNotEmpty) _CarouselCard(icon: Icons.mosque_outlined, iconColor: Hm.emerald700, iconBg: Hm.emerald50, title: t('islamic_profiles'), list: islamic, onAll: () => context.go('/search?mode=islamic')),
      ],
      const _CompletionCard(),
    ];
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.only(top: 10, bottom: 16),
        children: [
          for (var i = 0; i < cards.length; i++)
            cards[i].animate().fadeIn(duration: 420.ms, delay: (90 * i).ms).slideY(begin: .07, end: 0, curve: Curves.easeOutCubic),
        ],
      ),
    );
  }
}

class MembershipCard extends StatelessWidget {
  const MembershipCard({super.key});
  @override
  Widget build(BuildContext context) {
    final ms = (Api.me?['membership'] as Map?) ?? const {};
    final exp = DateTime.tryParse('${ms['expires'] ?? ''}');
    final active = ms['status'] == 'active' && exp != null && exp.isAfter(DateTime.now());
    final days = exp == null ? 0 : exp.difference(DateTime.now()).inDays.clamp(0, 9999);
    final expText = exp == null ? '' : '${exp.year}-${exp.month.toString().padLeft(2, '0')}-${exp.day.toString().padLeft(2, '0')}';
    final c = ms['contacts'] is Map ? Map<String, dynamic>.from(ms['contacts'] as Map) : null;
    final unlimited = c?['unlimited'] == true;
    final used = (c?['used'] ?? 0) as int, limit = (c?['limit'] ?? 0) as int, rem = (c?['remaining'] ?? 0) as int;
    final planName = '${ms['plan_name'] ?? ''}'.trim();
    Widget stat(Widget big, String label, String right, {bool top = false}) => Container(
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 7),
          decoration: BoxDecoration(border: top ? const Border(top: BorderSide(color: Hm.line)) : null),
          child: Row(crossAxisAlignment: CrossAxisAlignment.baseline, textBaseline: TextBaseline.alphabetic, children: [
            big,
            const SizedBox(width: 6),
            Expanded(child: Text(label, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600, color: Hm.ink))),
            Text(right, style: const TextStyle(fontSize: 12.5, color: Hm.stone500)),
          ]),
        );
    return SectionCard(
      padding: const EdgeInsets.fromLTRB(18, 16, 18, 18),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: 40, height: 40, decoration: BoxDecoration(color: const Color(0xFFFFF8E1), borderRadius: BorderRadius.circular(12)), child: const Center(child: CrownIcon(color: Hm.amber500, size: 22))),
          const SizedBox(width: 12),
          Text(t('membership'), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Hm.ink)),
        ]),
        const SizedBox(height: 14),
        Wrap(crossAxisAlignment: WrapCrossAlignment.center, spacing: 10, runSpacing: 6, children: [
          Text(active ? (planName.isNotEmpty ? planName : (isBn ? 'প্রিমিয়াম সদস্য' : 'Premium member')) : (isBn ? 'ফ্রি সদস্য' : 'Free member'), style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: Hm.ink)),
          if (active) Pill(t('active'), bg: Hm.primary50, fg: Hm.primary700),
        ]),
        if (active && expText.isNotEmpty) ...[
          const SizedBox(height: 14),
          Container(
            decoration: BoxDecoration(color: Hm.bg, borderRadius: BorderRadius.circular(16), border: Border.all(color: Hm.line)),
            child: Column(children: [
              stat(Text(num2(days), style: const TextStyle(fontSize: 21, height: 1.15, fontWeight: FontWeight.w800, color: Color(0xFFB45309))), isBn ? 'দিন বাকি' : 'days left', isBn ? 'মেয়াদ: ${_fmtDate(exp)} পর্যন্ত' : 'Valid until ${_fmtDate(exp)}'),
              if (c != null)
                stat(
                  Text(unlimited ? '∞' : num2(rem), style: const TextStyle(fontSize: 21, height: 1.15, fontWeight: FontWeight.w800, color: Hm.primary700)),
                  isBn ? 'যোগাযোগ দেখা বাকি' : 'contact views left',
                  unlimited ? (isBn ? 'সীমাহীন' : 'Unlimited') : (isBn ? '${num2(used)} / ${num2(limit)} ব্যবহৃত' : '$used / $limit used'),
                  top: true,
                ),
            ]),
          ),
        ],
        const SizedBox(height: 14),
        GestureDetector(
          onTap: () {
            tap();
            context.go('/upgrade');
          },
          child: Align(
            alignment: Alignment.center,
            child: Container(
              height: 38,
              padding: const EdgeInsets.symmetric(horizontal: 22),
              decoration: BoxDecoration(color: Hm.primary600, borderRadius: BorderRadius.circular(12)),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                Text(t('manage_plan'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 14)),
                const SizedBox(width: 7),
                const Icon(Icons.arrow_outward_rounded, size: 16, color: Colors.white),
              ]),
            ),
          ),
        ),
      ]),
    );
  }

  static String _fmtDate(DateTime d) {
    const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const bn = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];
    return '${num2(d.day)} ${(isBn ? bn : m)[d.month - 1]} ${num2(d.year)}';
  }
}

/// Referral card: open by default; the title is a centred button that opens the full referral page.
class _Referral extends StatelessWidget {
  @override
  Widget build(BuildContext context) => _ReferralBody();
}

class _ReferralBody extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final code = '${Api.me?['registration_id'] ?? ''}';
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Hm.bg,
        border: Border.all(color: Hm.line),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        GestureDetector(
          onTap: () {
            tap();
            context.push('/referral');
          },
          child: Container(
            height: 46,
            decoration: BoxDecoration(color: Hm.primary600, borderRadius: BorderRadius.circular(13)),
            child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              const Icon(Icons.card_giftcard_rounded, color: Colors.white, size: 20),
              const SizedBox(width: 8),
              Text(t('referral_earn'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 15)),
            ]),
          ),
        ),
        const SizedBox(height: 8),
        Text(t('referral_desc'), style: const TextStyle(color: Hm.stone500, fontSize: 13.5, height: 1.5)),
        const SizedBox(height: 12),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.fromLTRB(13, 4, 4, 4),
          decoration: BoxDecoration(color: Colors.white, border: Border.all(color: Hm.line), borderRadius: BorderRadius.circular(12)),
          child: Row(children: [
            Expanded(child: Text.rich(TextSpan(text: '${t('ref_code_label')}: ', style: const TextStyle(color: Hm.stone500), children: [TextSpan(text: code, style: const TextStyle(fontWeight: FontWeight.w800, color: Hm.ink))]))),
            TextButton.icon(
              onPressed: () {
                tap();
                Clipboard.setData(ClipboardData(text: code));
                ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(isBn ? 'রেফার কোড কপি হয়েছে' : 'Referral code copied')));
              },
              icon: const Icon(Icons.copy_rounded, size: 17),
              label: Text(isBn ? 'কপি' : 'Copy'),
            ),
          ]),
        ),
        const SizedBox(height: 10),
        Row(children: [
          Expanded(child: _btn(Icons.copy_rounded, t('copy_link'), Colors.white, Hm.primary700, () {
            Clipboard.setData(ClipboardData(text: 'https://heavenlymatch.net/register?ref=${Api.me?['registration_id'] ?? ''}'));
            ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t('copied'))));
          })),
          const SizedBox(width: 10),
          Expanded(child: _btn(Icons.share_outlined, t('share'), Hm.primary600, Colors.white, () => SharePlus.instance.share(ShareParams(text: isBn ? 'হেভেনলি ম্যাচে বিয়ের জন্য প্রোফাইল তৈরি করুন — আমার রেফার কোড: ${Api.me?['registration_id'] ?? ''}\nhttps://heavenlymatch.net/register?ref=${Api.me?['registration_id'] ?? ''}' : 'Create your matrimony profile on HeavenlyMatch — my referral code: ${Api.me?['registration_id'] ?? ''}\nhttps://heavenlymatch.net/register?ref=${Api.me?['registration_id'] ?? ''}')))),
        ]),
        const SizedBox(height: 10),
        Center(
          child: GestureDetector(
            onTap: () => context.push('/referral'),
            child: Row(mainAxisSize: MainAxisSize.min, children: [Text(t('referral_details'), style: const TextStyle(color: Hm.primary700, decoration: TextDecoration.underline, decorationColor: Hm.primary700, fontSize: 13.5, fontWeight: FontWeight.w500)), const SizedBox(width: 4), const Icon(Icons.arrow_forward_rounded, size: 15, color: Hm.primary700)]),
          ),
        ),
      ]),
    );
  }

  Widget _btn(IconData i, String s, Color bg, Color fg, VoidCallback f) => GestureDetector(
        onTap: () {
          tap();
          f();
        },
        child: Container(
          height: 48,
          decoration: BoxDecoration(color: bg, border: Border.all(color: bg == Colors.white ? Hm.line : bg), borderRadius: BorderRadius.circular(12)),
          child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
            Icon(i, size: 18, color: fg),
            const SizedBox(width: 7),
            Text(s, style: TextStyle(color: fg, fontWeight: FontWeight.w700)),
          ]),
        ),
      );
}

class _CarouselCard extends StatelessWidget {
  final IconData icon;
  final Color iconColor, iconBg;
  final String title;
  final List<Member> list;
  final VoidCallback onAll;
  const _CarouselCard({required this.icon, required this.iconColor, required this.iconBg, required this.title, required this.list, required this.onAll});
  @override
  Widget build(BuildContext context) {
    return SectionCard(
      padding: const EdgeInsets.fromLTRB(0, 18, 0, 14),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14),
          child: Row(children: [
            Container(width: 40, height: 40, decoration: BoxDecoration(color: iconBg, borderRadius: BorderRadius.circular(13)), child: Icon(icon, color: iconColor, size: 21)),
            const SizedBox(width: 12),
            Expanded(child: Text(title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700))),
            GestureDetector(onTap: onAll, child: Row(children: [Text(t('see_all'), style: const TextStyle(color: Hm.primary700, fontWeight: FontWeight.w700, fontSize: 13.5)), const SizedBox(width: 3), const Icon(Icons.arrow_forward_rounded, size: 15, color: Hm.primary700)])),
          ]),
        ),
        const SizedBox(height: 14),
        SizedBox(
          height: 186,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 14),
            itemCount: list.length,
            separatorBuilder: (_, _) => const SizedBox(width: 12),
            itemBuilder: (_, i) => _Tile(list[i], false),
          ),
        ),
        Padding(
          padding: const EdgeInsets.only(top: 10),
          child: Center(child: Text(t('swipe_more'), style: const TextStyle(fontSize: 12, color: Hm.slate400))),
        ),
      ]),
    );
  }
}

class _Tile extends StatelessWidget {
  final Member m;
  final bool showMatch;
  const _Tile(this.m, this.showMatch);
  @override
  Widget build(BuildContext context) {
    final bg = m.female ? const Color(0xFFFCE7F3) : const Color(0xFFE0ECFF);
    return GestureDetector(
      onTap: () {
        tap();
        context.push('/profile/${m.id}');
      },
      child: Container(
        width: 150,
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), border: Border.all(color: Hm.line)),
        clipBehavior: Clip.antiAlias,
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Container(
            height: 98,
            width: double.infinity,
            color: bg,
            child: Stack(alignment: Alignment.center, children: [
              Hero(tag: "tile-${m.id}-$showMatch", child: Silhouette(size: 98, bg: bg, fg: m.female ? const Color(0xFFF9A8D4) : const Color(0xFF93B4F5), circle: false)),
              if (showMatch)
                Positioned(
                  right: 8,
                  top: 8,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(color: Colors.white.withValues(alpha: .92), borderRadius: BorderRadius.circular(12)),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      const Icon(Icons.favorite_rounded, size: 12, color: Hm.primary700),
                      const SizedBox(width: 3),
                      Text(num2(m.match), style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Hm.primary700)),
                    ]),
                  ),
                ),
            ]),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 0),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('${nameOf(m)}, ${num2(m.age)}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15)),
              const SizedBox(height: 2),
              Text(isBn ? m.locBn : m.locEn, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, color: Hm.slate400)),
            ]),
          ),
        ]),
      ),
    );
  }
}

class _CompletionCard extends StatelessWidget {
  const _CompletionCard();
  @override
  Widget build(BuildContext context) {
    final me = Api.me ?? const {};
    final pct = ((me['completeness'] ?? 0) as num).toInt().clamp(0, 100);
    final color = pct >= 80 ? Hm.emerald600 : pct >= 50 ? Hm.amber500 : Hm.primary600;
    return SectionCard(
      padding: const EdgeInsets.fromLTRB(14, 20, 14, 20),
      child: Column(children: [
        CardHeading(Icons.check_circle_outline_rounded, t('profile_completion')),
        const SizedBox(height: 22),
        Ring(pct / 100, size: 150, stroke: 14, color: color, track: const Color(0xFFF1F5F9), child: Text('${num2(pct)}%', style: const TextStyle(fontSize: 32, fontWeight: FontWeight.w800))),
        const SizedBox(height: 16),
        Text(pct >= 100 ? (isBn ? 'আপনার বায়োডাটা সম্পূর্ণ' : 'Your biodata is complete') : t('complete_hint'), textAlign: TextAlign.center, style: const TextStyle(color: Hm.stone500, fontSize: 14, height: 1.5)),
        if (pct < 100) ...[
          const SizedBox(height: 14),
          SolidButton(t('complete_now'), icon: Icons.edit_outlined, onTap: () => context.push('/wizard')),
        ],
      ]),
    );
  }
}

/// Greeting + account-state card, same states as the website dashboard
/// (pending review / needs update with admin's reason / hidden).
class _StatusCard extends StatelessWidget {
  const _StatusCard();
  @override
  Widget build(BuildContext context) {
    final me = Api.me ?? const {};
    final status = '${me['biodata_status'] ?? ''}';
    final hidden = me['hidden'] == true;
    String l(String k) => Lang.t('dashboard', k);
    (Color, Color, IconData, String, String, String?)? st;
    if (hidden) {
      st = (const Color(0xFFF8FAFC), Hm.slate500, Icons.visibility_off_outlined, l('state_hidden_title'), l('state_hidden_note'), null);
    } else if (status == 'pending') {
      st = (const Color(0xFFF0F9FF), const Color(0xFF0369A1), Icons.hourglass_top_rounded, l('state_pending_title'), l('state_pending_note'), null);
    } else if (status == 'rejected') {
      st = (const Color(0xFFFEF2F2), const Color(0xFFB91C1C), Icons.error_outline_rounded, l('state_rejected_title'), l('state_rejected_note'), '${me['rejection_reason'] ?? ''}');
    }
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        if (st != null) ...[
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(color: st.$1, borderRadius: BorderRadius.circular(16), border: Border.all(color: st.$2.withValues(alpha: .25))),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Icon(st.$3, color: st.$2, size: 22),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(st.$4, style: TextStyle(fontWeight: FontWeight.w700, color: st.$2, fontSize: 14.5)),
                  const SizedBox(height: 4),
                  Text(st.$5, style: TextStyle(color: st.$2.withValues(alpha: .9), fontSize: 13, height: 1.45)),
                  if (st.$6 != null && st.$6!.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Container(padding: const EdgeInsets.all(10), decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(10)), child: Text(st.$6!, style: const TextStyle(color: Hm.ink, fontSize: 13.5, height: 1.4))),
                    const SizedBox(height: 8),
                    GestureDetector(onTap: () => context.push('/wizard'), child: Text(l('state_rejected_cta'), style: TextStyle(color: st.$2, fontWeight: FontWeight.w800, decoration: TextDecoration.underline))),
                  ],
                ]),
              ),
            ]),
          ),
        ],
      ]),
    );
  }
}


/// "Heavenly Services": wedding-related vendors shown as an advert block on the dashboard.
class _ServicesCard extends StatelessWidget {
  const _ServicesCard();
  static const _items = <(IconData, String, String, Color)>[
    (Icons.photo_camera_outlined, 'ওয়েডিং ফটোগ্রাফি', 'Wedding Photography', Color(0xFF0A47B8)),
    (Icons.videocam_outlined, 'ভিডিওগ্রাফি', 'Videography', Color(0xFF7C3AED)),
    (Icons.event_available_outlined, 'ইভেন্ট ম্যানেজমেন্ট', 'Event Management', Color(0xFF0E9F6E)),
    (Icons.celebration_outlined, 'স্টেজ ও হলুদ ডেকোরেশন', 'Stage & Holud Decor', Color(0xFFE0A100)),
    (Icons.lightbulb_outline_rounded, 'আলোকসজ্জা', 'Lighting', Color(0xFFF59E0B)),
    (Icons.apartment_rounded, 'কমিউনিটি সেন্টার / হল', 'Community Centre / Hall', Color(0xFF0369A1)),
    (Icons.restaurant_outlined, 'ক্যাটারিং', 'Catering', Color(0xFFDC2626)),
    (Icons.brush_outlined, 'ব্রাইডাল মেকআপ', 'Bridal Makeup', Color(0xFFDB2777)),
    (Icons.spa_outlined, 'মেহেদি আর্টিস্ট', 'Mehndi Artist', Color(0xFF15803D)),
    (Icons.checkroom_outlined, 'বিয়ের পোশাক', 'Wedding Wear', Color(0xFF9333EA)),
    (Icons.diamond_outlined, 'গহনা', 'Jewellery', Color(0xFFCA8A04)),
    (Icons.menu_book_outlined, 'কাজী / নিকাহ রেজিস্ট্রার', 'Kazi / Nikah Registrar', Color(0xFF475569)),
    (Icons.directions_car_outlined, 'বিয়ের গাড়ি ভাড়া', 'Wedding Car Rental', Color(0xFF0891B2)),
    (Icons.mail_outline_rounded, 'বিয়ের কার্ড', 'Wedding Cards', Color(0xFFEA580C)),
  ];

  void _open(BuildContext context, String name) {
    tap();
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(22))),
      builder: (_) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 22, 20, 28),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          const Icon(Icons.storefront_outlined, size: 40, color: Hm.primary700),
          const SizedBox(height: 10),
          Text(name, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Hm.ink), textAlign: TextAlign.center),
          const SizedBox(height: 8),
          Text(
            isBn ? 'এই সার্ভিসের সেরা প্রতিষ্ঠানগুলোর বিজ্ঞাপন খুব শীঘ্রই এখানে আসছে।' : 'Ads from top providers of this service are coming here very soon.',
            textAlign: TextAlign.center,
            style: const TextStyle(color: Hm.stone500, height: 1.5),
          ),
        ]),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return SectionCard(
      padding: const EdgeInsets.fromLTRB(14, 18, 14, 14),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: 40, height: 40, decoration: BoxDecoration(color: Hm.primary50, borderRadius: BorderRadius.circular(13)), child: const Icon(Icons.storefront_rounded, color: Hm.primary700, size: 22)),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(isBn ? 'হেভেনলি সার্ভিস' : 'Heavenly Services', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: Hm.ink)),
              Text(isBn ? 'আপনার বিয়ের সব আয়োজন এক জায়গায়' : 'Everything for your wedding, in one place', style: const TextStyle(fontSize: 12.5, color: Hm.stone500)),
            ]),
          ),
        ]),
        const SizedBox(height: 14),
        GridView.count(
          crossAxisCount: 3,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 10,
          crossAxisSpacing: 10,
          childAspectRatio: 1.02,
          children: [
            for (final it in _items)
              GestureDetector(
                onTap: () => _open(context, isBn ? it.$2 : it.$3),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 8),
                  decoration: BoxDecoration(color: it.$4.withValues(alpha: .07), borderRadius: BorderRadius.circular(14), border: Border.all(color: it.$4.withValues(alpha: .18))),
                  child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                    Container(width: 40, height: 40, decoration: BoxDecoration(color: Colors.white, shape: BoxShape.circle), child: Icon(it.$1, color: it.$4, size: 22)),
                    const SizedBox(height: 7),
                    Text(isBn ? it.$2 : it.$3, textAlign: TextAlign.center, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, height: 1.2, fontWeight: FontWeight.w700, color: Hm.ink)),
                  ]),
                ),
              ),
          ],
        ),
      ]),
    );
  }
}
