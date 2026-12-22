import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';

/// Dashboard — same section order as the website's mobile dashboard:
/// membership, referral, daily matches, general profiles, profile completion.
class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final cards = <Widget>[
      const _MembershipCard(),
      _CarouselCard(icon: Icons.auto_awesome_rounded, iconColor: Hm.love600, iconBg: Hm.love50, title: t('daily_matches'), list: members.take(5).toList(), onAll: () => context.go('/search?mode=matches')),
      _CarouselCard(icon: Icons.auto_awesome_outlined, iconColor: const Color(0xFF7C3AED), iconBg: const Color(0xFFF3EEFF), title: t('general_profiles'), list: members.where((m) => m.mode == Mode.general).toList(), onAll: () => context.go('/search?mode=general'), showMatch: true),
      _CarouselCard(icon: Icons.mosque_outlined, iconColor: Hm.emerald700, iconBg: Hm.emerald50, title: t('islamic_profiles'), list: members.where((m) => m.mode == Mode.islamic).toList(), onAll: () => context.go('/search?mode=islamic'), showMatch: true),
      const _CompletionCard(),
    ];
    return ListView(
      padding: const EdgeInsets.only(top: 10, bottom: 16),
      children: [
        for (var i = 0; i < cards.length; i++)
          cards[i].animate().fadeIn(duration: 420.ms, delay: (90 * i).ms).slideY(begin: .07, end: 0, curve: Curves.easeOutCubic),
      ],
    );
  }
}

class _MembershipCard extends StatelessWidget {
  const _MembershipCard();
  @override
  Widget build(BuildContext context) {
    return SectionCard(
      padding: const EdgeInsets.fromLTRB(14, 18, 14, 18),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: 48, height: 48, decoration: BoxDecoration(color: const Color(0xFFFFF8E1), borderRadius: BorderRadius.circular(16)), child: const Center(child: CrownIcon(color: Hm.amber500, size: 26))),
          const SizedBox(width: 14),
          Text(t('membership'), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
        ]),
        const SizedBox(height: 14),
        Row(children: [
          const Text('Diamond', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800, color: Hm.ink)),
          const SizedBox(width: 10),
          Pill(t('active'), bg: const Color(0xFFDCE8FF), fg: Hm.primary700),
        ]),
        const SizedBox(height: 14),
        Container(
          decoration: BoxDecoration(color: Hm.bg, borderRadius: BorderRadius.circular(18), border: Border.all(color: Hm.line)),
          child: Column(children: [
            _stat(num2(51), t('days_left'), '${t('expires')}: Feb 11, 2027', Hm.amber500.withValues(alpha: 1), const Color(0xFFB45309)),
            const Divider(height: 1, color: Hm.line),
            _stat(num2(40), t('contact_left'), '${num2(0)} / ${num2(40)} ${t('used')}', Hm.primary700, Hm.primary700),
          ]),
        ),
        const SizedBox(height: 14),
        _Referral(),
        const SizedBox(height: 10),
        GestureDetector(
          onTap: () {
            tap();
            context.go('/upgrade');
          },
          child: Container(
            height: 52,
            decoration: BoxDecoration(gradient: const LinearGradient(colors: [Color(0xFFF59E0B), Color(0xFFF97316)]), borderRadius: BorderRadius.circular(16)),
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

  Widget _stat(String n, String label, String side, Color nc, Color _) => Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        child: Row(crossAxisAlignment: CrossAxisAlignment.baseline, textBaseline: TextBaseline.alphabetic, children: [
          Text(n, style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800, color: nc == Hm.amber500 ? const Color(0xFFB45309) : nc)),
          const SizedBox(width: 6),
          Text(label, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600)),
          const Spacer(),
          Flexible(child: Text(side, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, color: Hm.stone500))),
        ]),
      );
}

class _Referral extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: const LinearGradient(colors: [Color(0xFF2B2494), Color(0xFF9D04A0)], begin: Alignment.topLeft, end: Alignment.bottomRight),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          const Icon(Icons.card_giftcard_rounded, color: Colors.white, size: 20),
          const SizedBox(width: 8),
          Text(t('referral_earn'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 16)),
        ]),
        const SizedBox(height: 8),
        Text(t('referral_desc'), style: const TextStyle(color: Colors.white, fontSize: 13.5, height: 1.5)),
        const SizedBox(height: 12),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(13),
          decoration: BoxDecoration(color: Colors.white.withValues(alpha: .18), borderRadius: BorderRadius.circular(12)),
          child: Text.rich(TextSpan(text: '${t('ref_code_label')}: ', style: const TextStyle(color: Colors.white), children: const [TextSpan(text: 'HM900001', style: TextStyle(fontWeight: FontWeight.w800))])),
        ),
        const SizedBox(height: 10),
        Row(children: [
          Expanded(child: _btn(Icons.copy_rounded, t('copy_link'), Colors.white, Hm.primary700, () {
            ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t('copied'))));
          })),
          const SizedBox(width: 10),
          Expanded(child: _btn(Icons.share_outlined, t('share'), const Color(0xFF1D68DC), Colors.white, () {})),
        ]),
        const SizedBox(height: 10),
        Center(
          child: GestureDetector(
            onTap: () => context.push('/referral'),
            child: Row(mainAxisSize: MainAxisSize.min, children: [Text(t('referral_details'), style: const TextStyle(color: Colors.white, decoration: TextDecoration.underline, decorationColor: Colors.white, fontSize: 13.5, fontWeight: FontWeight.w500)), const SizedBox(width: 4), const Icon(Icons.arrow_forward_rounded, size: 15, color: Colors.white)]),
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
          decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(12)),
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
  final bool showMatch;
  const _CarouselCard({required this.icon, required this.iconColor, required this.iconBg, required this.title, required this.list, required this.onAll, this.showMatch = false});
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
            itemBuilder: (_, i) => _Tile(list[i], showMatch),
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
