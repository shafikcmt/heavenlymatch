import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';
import '../../widgets/profile_card.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: CustomScrollView(slivers: [
          SliverToBoxAdapter(child: _Header()),
          SliverToBoxAdapter(child: _CompletionCard()),
          SliverToBoxAdapter(child: SectionHeader(t('daily_matches'), action: t('see_all'), onAction: () => context.go('/search'))),
          SliverToBoxAdapter(
            child: SizedBox(
              height: 236,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 20),
                itemCount: 5,
                separatorBuilder: (_, _) => const SizedBox(width: 14),
                itemBuilder: (_, i) => _MatchTile(members[i], i),
              ),
            ),
          ),
          SliverToBoxAdapter(child: SectionHeader(t('browse_by'))),
          SliverToBoxAdapter(child: _Categories()),
          SliverToBoxAdapter(child: SectionHeader(t('new_members'), action: t('see_all'), onAction: () => context.go('/search'))),
          SliverList.builder(
            itemCount: 4,
            itemBuilder: (_, i) => ProfileCard(members[(i + 2) % members.length], index: i),
          ),
          const SliverToBoxAdapter(child: SizedBox(height: 24)),
        ]),
      ),
    );
  }
}

class _Header extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      color: Colors.white,
      padding: const EdgeInsets.fromLTRB(20, 8, 12, 8),
      child: Row(children: [
        const Logo(height: 32),
        const Spacer(),
        _RoundIcon(Icons.favorite_border_rounded, () => context.push('/favorites')),
        const SizedBox(width: 6),
        _RoundIcon(Icons.notifications_none_rounded, () => context.push('/notifications'), dot: true),
      ]),
    );
  }
}

class _RoundIcon extends StatelessWidget {
  final IconData icon;
  final VoidCallback onTap;
  final bool dot;
  const _RoundIcon(this.icon, this.onTap, {this.dot = false});
  @override
  Widget build(BuildContext context) => GestureDetector(
        onTap: () {
          tap();
          onTap();
        },
        child: Container(
          width: 44,
          height: 44,
          decoration: BoxDecoration(color: Colors.white, shape: BoxShape.circle, boxShadow: Hm.softShadow),
          child: Stack(alignment: Alignment.center, children: [
            Icon(icon, size: 23, color: Hm.ink),
            if (dot)
              Positioned(
                right: 11,
                top: 11,
                child: Container(
                  width: 9,
                  height: 9,
                  decoration: BoxDecoration(color: Hm.love600, shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 1.6)),
                ),
              ),
          ]),
        ),
      );
}

class _CompletionCard extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 18, 16, 0),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: Hm.brandGradient,
        borderRadius: BorderRadius.circular(26),
        boxShadow: [BoxShadow(color: Hm.primary700.withValues(alpha: .3), blurRadius: 24, offset: const Offset(0, 12))],
      ),
      child: Row(children: [
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(t('hello'), style: const TextStyle(color: Colors.white70, fontSize: 14)),
            const SizedBox(height: 2),
            Text(isBn ? 'শফিকুল ইসলাম' : 'Shafiqul Islam',
                style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w700)),
            const SizedBox(height: 14),
            GestureDetector(
              onTap: () => context.push('/wizard'),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20)),
                child: Row(mainAxisSize: MainAxisSize.min, children: [
                  Text(t('complete_now'), style: const TextStyle(color: Hm.primary700, fontWeight: FontWeight.w700, fontSize: 13.5)),
                  const SizedBox(width: 4),
                  const Icon(Icons.arrow_forward_rounded, size: 16, color: Hm.primary700),
                ]),
              ),
            ),
          ]),
        ),
        Ring(.68,
            size: 88,
            stroke: 9,
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              Text('${num2(68)}%', style: const TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w700)),
              Text(t('profile_complete'), style: const TextStyle(color: Colors.white70, fontSize: 8.5)),
            ])),
      ]),
    ).animate().fadeIn(duration: 450.ms).slideY(begin: .08, end: 0);
  }
}

class _MatchTile extends StatelessWidget {
  final Member m;
  final int i;
  const _MatchTile(this.m, this.i);
  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () {
        tap();
        context.push('/profile/${m.id}');
      },
      child: Container(
        width: 176,
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24), boxShadow: Hm.softShadow),
        child: Column(children: [
          Padding(
            padding: const EdgeInsets.all(8),
            child: Stack(children: [
              Avatar(m, size: 158, radius: 18, blurred: m.mode == Mode.islamic),
              Positioned(
                right: 8,
                top: 8,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14)),
                  child: Row(mainAxisSize: MainAxisSize.min, children: [
                    const Icon(Icons.favorite_rounded, size: 12, color: Hm.love400),
                    const SizedBox(width: 3),
                    Text('${num2(m.match)}%',
                        style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Hm.love600)),
                  ]),
                ),
              ),
            ]),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(nameOf(m), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15)),
              Text('${num2(m.age)} ${t('years')} · ${isBn ? m.locBn : m.locEn}',
                  style: const TextStyle(fontSize: 12.5, color: Hm.slate500)),
            ]),
          ),
        ]),
      ),
    ).animate().fadeIn(delay: (80 * i).ms, duration: 420.ms).slideX(begin: .15, end: 0, curve: Curves.easeOutCubic);
  }
}

class _Categories extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final items = [
      (Icons.public_rounded, 'general_profiles', Hm.primary700, Hm.primary50, 'general'),
      (Icons.nightlight_round, 'islamic_profiles', Hm.emerald700, Hm.emerald50, 'islamic'),
      (Icons.workspace_premium_rounded, 'premium_members', Hm.amber500, const Color(0xFFFFF8E1), 'premium'),
    ];
    return SizedBox(
      height: 112,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 20),
        itemCount: items.length,
        separatorBuilder: (_, _) => const SizedBox(width: 12),
        itemBuilder: (_, i) {
          final it = items[i];
          return GestureDetector(
            onTap: () {
              tap();
              context.go('/search?mode=${it.$5}');
            },
            child: Container(
              width: 138,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(color: it.$4, borderRadius: BorderRadius.circular(22)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                Icon(it.$1, size: 30, color: it.$3),
                Text(t(it.$2), style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14, color: it.$3)),
              ]),
            ),
          );
        },
      ),
    );
  }
}
