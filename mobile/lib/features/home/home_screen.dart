import 'package:flutter/services.dart' show Clipboard, ClipboardData;
import 'package:share_plus/share_plus.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../core/api.dart';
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
    LiveNotif.refreshCount();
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
      MembershipCard(),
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
        if (daily.isNotEmpty) _CarouselCard(icon: Icons.auto_awesome_rounded, iconColor: Hm.love600, iconBg: Hm.love50, title: t('daily_matches'), list: daily, onAll: () => context.go('/search?mode=matches')),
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
    final total = (ms['plan_days'] is num && (ms['plan_days'] as num) > 0) ? (ms['plan_days'] as num).toInt() : 365;
    final frac = active ? (days / total).clamp(0.0, 1.0).toDouble() : 0.0;
    return SectionCard(
      padding: const EdgeInsets.all(14),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: 44, height: 44, decoration: BoxDecoration(color: const Color(0xFFFFF8E1), shape: BoxShape.circle), child: const Center(child: CrownIcon(color: Hm.amber500, size: 22))),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(t('membership'), style: const TextStyle(color: Hm.stone500, fontSize: 13, fontWeight: FontWeight.w600)),
              const SizedBox(height: 2),
              Row(children: [
                Flexible(child: Text(active ? (isBn ? 'প্রিমিয়াম সদস্য' : 'Premium member') : (isBn ? 'ফ্রি সদস্য' : 'Free member'), style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800, color: Hm.ink))),
                if (active) ...[const SizedBox(width: 8), Pill(t('active'), bg: const Color(0xFFE8F5E9), fg: const Color(0xFF2E7D32))],
              ]),
            ]),
          ),
          SizedBox(
            width: 64,
            height: 64,
            child: Stack(alignment: Alignment.center, children: [
              SizedBox.expand(child: CircularProgressIndicator(value: frac, strokeWidth: 5, strokeCap: StrokeCap.round, backgroundColor: Hm.slate100, color: Hm.primary600)),
              Column(mainAxisSize: MainAxisSize.min, children: [
                Text(num2(days), style: const TextStyle(color: Hm.ink, fontSize: 18, fontWeight: FontWeight.w800, height: 1)),
                Text(t('days_left'), style: const TextStyle(color: Hm.stone500, fontSize: 10)),
              ]),
            ]),
          ),
        ]),
        if (expText.isNotEmpty)
          Padding(
            padding: const EdgeInsets.fromLTRB(2, 12, 2, 0),
            child: Row(children: [
              const Icon(Icons.event_available_rounded, size: 16, color: Hm.stone500),
              const SizedBox(width: 6),
              Text('${t('expires')}: $expText', style: const TextStyle(fontSize: 13, color: Hm.stone500)),
            ]),
          ),
        if (active && c != null) ...[
          const SizedBox(height: 12),
          _contacts(c),
        ],
        const SizedBox(height: 14),
        _Referral(),
        const SizedBox(height: 12),
        GestureDetector(
          onTap: () {
            tap();
            context.go('/upgrade');
          },
          child: Container(
            height: 52,
            decoration: BoxDecoration(color: Hm.primary600, borderRadius: BorderRadius.circular(16)),
            child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              Text(t('manage_plan'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 16)),
              const SizedBox(width: 8),
              const Icon(Icons.arrow_outward_rounded, size: 18, color: Colors.white),
            ]),
          ),
        ),
      ]),
    );
  }

  Widget _contacts(Map<String, dynamic> c) {
    final unlimited = c['unlimited'] == true;
    final used = (c['used'] ?? 0) as int, limit = (c['limit'] ?? 0) as int, rem = (c['remaining'] ?? 0) as int, credits = (c['credits'] ?? 0) as int;
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: Hm.bg, borderRadius: BorderRadius.circular(16), border: Border.all(color: Hm.line)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: 38, height: 38, decoration: BoxDecoration(color: Colors.white, shape: BoxShape.circle, border: Border.all(color: Hm.line)), child: const Icon(Icons.contact_phone_outlined, color: Hm.stone500, size: 19)),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(isBn ? 'কনট্যাক্ট দেখা হয়েছে' : 'Contacts viewed', style: const TextStyle(fontSize: 13.5, color: Hm.stone500, fontWeight: FontWeight.w600)),
              Row(crossAxisAlignment: CrossAxisAlignment.baseline, textBaseline: TextBaseline.alphabetic, children: [
                Text(num2(used), style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800, color: Hm.ink, height: 1.15)),
                if (!unlimited && limit > 0) Text(' / ${num2(limit)}', style: const TextStyle(fontSize: 15, color: Hm.stone500, fontWeight: FontWeight.w600)),
              ]),
            ]),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(color: unlimited ? const Color(0xFFE8F5E9) : Hm.slate100, borderRadius: BorderRadius.circular(20)),
            child: Text(unlimited ? (isBn ? 'সীমাহীন' : 'Unlimited') : (isBn ? '${num2(rem)} বাকি' : '$rem left'), style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: unlimited ? const Color(0xFF2E7D32) : Hm.stone500)),
          ),
        ]),
        if (!unlimited && limit > 0) ...[
          const SizedBox(height: 12),
          ClipRRect(borderRadius: BorderRadius.circular(8), child: LinearProgressIndicator(value: (used / limit).clamp(0, 1).toDouble(), minHeight: 8, backgroundColor: Hm.slate100, color: Hm.primary600)),
        ],
        if (credits > 0)
          Padding(
            padding: const EdgeInsets.only(top: 10),
            child: Row(children: [
              const Icon(Icons.add_circle_outline_rounded, size: 15, color: Hm.stone500),
              const SizedBox(width: 6),
              Text(isBn ? 'অতিরিক্ত ক্রেডিট: ${num2(credits)}' : 'Extra credits: $credits', style: const TextStyle(fontSize: 12.5, color: Hm.stone500)),
            ]),
          ),
      ]),
    );
  }
}

class _Referral extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Hm.bg,
        border: Border.all(color: Hm.line),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          const Icon(Icons.card_giftcard_rounded, color: Hm.primary700, size: 20),
          const SizedBox(width: 8),
          Text(t('referral_earn'), style: const TextStyle(color: Hm.ink, fontWeight: FontWeight.w700, fontSize: 16)),
        ]),
        const SizedBox(height: 8),
        Text(t('referral_desc'), style: const TextStyle(color: Hm.stone500, fontSize: 13.5, height: 1.5)),
        const SizedBox(height: 12),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(13),
          decoration: BoxDecoration(color: Colors.white, border: Border.all(color: Hm.line), borderRadius: BorderRadius.circular(12)),
          child: Text.rich(TextSpan(text: '${t('ref_code_label')}: ', style: const TextStyle(color: Hm.stone500), children: [TextSpan(text: '${Api.me?['registration_id'] ?? ''}', style: TextStyle(fontWeight: FontWeight.w800, color: Hm.ink))])),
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
    return SectionCard(
      padding: const EdgeInsets.fromLTRB(14, 20, 14, 20),
      child: Column(children: [
        CardHeading(Icons.check_circle_outline_rounded, t('profile_completion')),
        const SizedBox(height: 22),
        Ring(.9, size: 150, stroke: 14, color: Hm.crimson, track: const Color(0xFFF1F5F9), child: Text('${num2(90)}%', style: const TextStyle(fontSize: 32, fontWeight: FontWeight.w800))),
        const SizedBox(height: 16),
        Text(t('complete_hint'), textAlign: TextAlign.center, style: const TextStyle(color: Hm.stone500, fontSize: 14, height: 1.5)),
        const SizedBox(height: 14),
        SolidButton(t('complete_now'), icon: Icons.edit_outlined, onTap: () => context.push('/wizard')),
      ]),
    );
  }
}
