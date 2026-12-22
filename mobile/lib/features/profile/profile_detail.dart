import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';

class ProfileDetail extends StatefulWidget {
  final String id;
  const ProfileDetail({super.key, required this.id});
  @override
  State<ProfileDetail> createState() => _ProfileDetailState();
}

class _ProfileDetailState extends State<ProfileDetail> {
  bool sent = false, fav = false, unlocked = false;
  final _sc = ScrollController();
  double _off = 0;

  @override
  void initState() {
    super.initState();
    _sc.addListener(() => setState(() => _off = _sc.offset));
  }

  @override
  void dispose() {
    _sc.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final m = members.firstWhere((e) => e.id == widget.id, orElse: () => members.first);
    final islamic = m.mode == Mode.islamic;
    final collapsed = _off > 230;
    return Scaffold(
      body: Stack(children: [
        CustomScrollView(controller: _sc, slivers: [
          SliverAppBar(
            expandedHeight: 360,
            pinned: true,
            backgroundColor: Colors.white,
            surfaceTintColor: Colors.white,
            leading: _circle(Icons.arrow_back_rounded, () => context.pop()),
            title: AnimatedOpacity(opacity: collapsed ? 1 : 0, duration: const Duration(milliseconds: 200), child: Text(nameOf(m))),
            actions: [
              _circle(fav ? Icons.favorite_rounded : Icons.favorite_border_rounded, () => setState(() => fav = !fav), color: fav ? Hm.love400 : null),
              _circle(Icons.share_outlined, () {}),
              const SizedBox(width: 8),
            ],
            flexibleSpace: FlexibleSpaceBar(
              collapseMode: CollapseMode.parallax,
              background: Stack(fit: StackFit.expand, children: [
                Hero(tag: 'avatar-${m.id}', child: Avatar(m, size: 500, radius: 0, blurred: islamic)),
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(colors: [Colors.transparent, Color(0x99000000)], begin: Alignment.center, end: Alignment.bottomCenter),
                  ),
                ),
                if (islamic)
                  Positioned(
                    bottom: 76,
                    left: 0,
                    right: 0,
                    child: Center(
                      child: GestureDetector(
                        onTap: () => setState(() => unlocked = true),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
                          decoration: BoxDecoration(color: Colors.white.withValues(alpha: .95), borderRadius: BorderRadius.circular(24)),
                          child: Row(mainAxisSize: MainAxisSize.min, children: [
                            const Icon(Icons.lock_open_rounded, size: 17, color: Hm.emerald700),
                            const SizedBox(width: 6),
                            Text(unlocked ? t('interest_sent') : t('request_photo'),
                                style: const TextStyle(fontWeight: FontWeight.w700, color: Hm.emerald700)),
                          ]),
                        ),
                      ),
                    ),
                  ),
                Positioned(
                  left: 20,
                  right: 20,
                  bottom: 18,
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Flexible(child: Text(nameOf(m), style: const TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.w700))),
                      if (m.verified) const Padding(padding: EdgeInsets.only(left: 6), child: Icon(Icons.verified_rounded, color: Colors.white, size: 22)),
                      if (m.premium) const Padding(padding: EdgeInsets.only(left: 4), child: Icon(Icons.star_rounded, color: Hm.amber400, size: 24)),
                    ]),
                    const SizedBox(height: 4),
                    Row(children: [
                      Text(m.id, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, letterSpacing: .8)),
                      const SizedBox(width: 10),
                      ModeTag(m.mode),
                    ]),
                  ]),
                ),
              ]),
            ),
          ),
          SliverToBoxAdapter(child: _Body(m)),
          const SliverToBoxAdapter(child: SizedBox(height: 120)),
        ]),
        Positioned(
          left: 0,
          right: 0,
          bottom: 0,
          child: Container(
            padding: EdgeInsets.fromLTRB(16, 12, 16, 12 + MediaQuery.of(context).padding.bottom),
            decoration: BoxDecoration(
              color: Colors.white,
              boxShadow: [BoxShadow(color: Hm.primary900.withValues(alpha: .1), blurRadius: 24, offset: const Offset(0, -6))],
            ),
            child: Row(children: [
              Expanded(
                flex: 3,
                child: GradientButton(
                  sent ? t('interest_sent') : t('send_interest'),
                  icon: sent ? Icons.check_rounded : Icons.favorite_rounded,
                  gradient: sent ? const LinearGradient(colors: [Hm.emerald600, Hm.emerald700]) : Hm.loveGradient,
                  onTap: () => setState(() => sent = true),
                ),
              ),
              const SizedBox(width: 10),
              GestureDetector(
                onTap: () {
                  tap();
                  context.push('/chat/${m.id}');
                },
                child: Container(
                  width: 54,
                  height: 54,
                  decoration: BoxDecoration(border: Border.all(color: Hm.primary200, width: 1.6), borderRadius: BorderRadius.circular(16), color: Hm.primary50),
                  child: const Icon(Icons.chat_bubble_outline_rounded, color: Hm.primary700),
                ),
              ),
            ]),
          ),
        ),
      ]),
    );
  }

  Widget _circle(IconData i, VoidCallback f, {Color? color}) => Padding(
        padding: const EdgeInsets.all(5),
        child: GestureDetector(
          onTap: () {
            tap();
            f();
          },
          child: Container(
            decoration: BoxDecoration(color: Colors.white.withValues(alpha: .92), shape: BoxShape.circle),
            child: Icon(i, size: 21, color: color ?? Hm.ink),
          ),
        ),
      );
}

class _Body extends StatelessWidget {
  final Member m;
  const _Body(this.m);

  @override
  Widget build(BuildContext context) {
    final chips = [
      (Icons.cake_outlined, '${num2(m.age)} ${t('years')}'),
      (Icons.height_rounded, num2(m.height)),
      (Icons.favorite_border_rounded, t(m.maritalKey)),
      (Icons.work_outline_rounded, isBn ? m.occupationBn : m.occupationEn),
    ];
    return Container(
      transform: Matrix4.translationValues(0, -22, 0),
      decoration: const BoxDecoration(color: Hm.bg, borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 0),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        SizedBox(
          height: 44,
          child: ListView(scrollDirection: Axis.horizontal, children: [
            for (final c in chips)
              Container(
                margin: const EdgeInsets.only(right: 8),
                padding: const EdgeInsets.symmetric(horizontal: 14),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(22), boxShadow: Hm.softShadow),
                child: Row(children: [
                  Icon(c.$1, size: 17, color: Hm.primary600),
                  const SizedBox(width: 6),
                  Text(c.$2, style: const TextStyle(fontWeight: FontWeight.w600)),
                ]),
              ),
          ]),
        ),
        const SizedBox(height: 16),
        _Card(t('general_info'), [
          ('বয়স / Age', '${num2(m.age)} ${t('years')}'),
          (t('height'), num2(m.height)),
          (t('marital'), t(m.maritalKey)),
          (isBn ? 'বর্তমান ঠিকানা' : 'Location', isBn ? m.locBn : m.locEn),
        ], 0),
        _Card(t('education_sec'), [(isBn ? 'সর্বোচ্চ ডিগ্রি' : 'Highest degree', isBn ? m.eduBn : m.eduEn)], 1),
        _Card(t('career'), [(t('occupation'), isBn ? m.occupationBn : m.occupationEn)], 2),
        _Card(t('family'), [
          (isBn ? 'পিতা' : 'Father', isBn ? 'জীবিত — ব্যবসায়ী' : 'Alive — Businessman'),
          (isBn ? 'মাতা' : 'Mother', isBn ? 'জীবিত — গৃহিণী' : 'Alive — Homemaker'),
          (isBn ? 'ভাই-বোন' : 'Siblings', isBn ? '১ ভাই, ১ বোন' : '1 brother, 1 sister'),
        ], 3),
        _Card(t('religion_sec'), [
          (isBn ? 'নামাজ' : 'Prayer', isBn ? 'নিয়মিত পাঁচ ওয়াক্ত' : 'Regular, five times'),
          (isBn ? 'পর্দা' : 'Hijab', isBn ? 'পর্দা মেনে চলেন' : 'Observes'),
        ], 4),
        _Card(t('hobbies'), [
          (isBn ? 'শখ' : 'Hobby', isBn ? 'বই পড়া, রান্না' : 'Reading, cooking'),
          (isBn ? 'পছন্দ-অপছন্দ' : 'Likes / dislikes', isBn ? 'শান্ত পরিবেশ পছন্দ' : 'Likes calm places'),
        ], 5, label: true),
        _ContactCard(),
        const SizedBox(height: 4),
        Center(
          child: TextButton.icon(
            onPressed: () {},
            icon: const Icon(Icons.flag_outlined, size: 18, color: Hm.slate500),
            label: Text(t('report'), style: const TextStyle(color: Hm.slate500)),
          ),
        ),
      ]),
    );
  }
}

class _Card extends StatelessWidget {
  final String title;
  final List<(String, String)> rows;
  final int i;
  final bool label;
  const _Card(this.title, this.rows, this.i, {this.label = false});
  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), boxShadow: Hm.softShadow),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: 4, height: 18, decoration: BoxDecoration(gradient: Hm.brandGradient, borderRadius: BorderRadius.circular(4))),
          const SizedBox(width: 8),
          Text(title, style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700, color: Hm.primary700)),
        ]),
        const SizedBox(height: 12),
        for (final r in rows)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 5),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              SizedBox(width: 118, child: Text(r.$1, style: TextStyle(color: label ? Hm.primary700 : Hm.slate500, fontWeight: label ? FontWeight.w600 : FontWeight.w400, fontSize: 14))),
              const Text(': ', style: TextStyle(color: Hm.slate400)),
              Expanded(child: Text(r.$2, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w500, color: Hm.ink))),
            ]),
          ),
      ]),
    ).animate().fadeIn(delay: (70 * i).ms, duration: 380.ms).slideY(begin: .06, end: 0);
  }
}

class _ContactCard extends StatefulWidget {
  @override
  State<_ContactCard> createState() => _ContactCardState();
}

class _ContactCardState extends State<_ContactCard> {
  bool open = false;
  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), boxShadow: Hm.softShadow),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(t('contact_sec'), style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700, color: Hm.primary700)),
        const SizedBox(height: 10),
        AnimatedCrossFade(
          duration: const Duration(milliseconds: 300),
          crossFadeState: open ? CrossFadeState.showSecond : CrossFadeState.showFirst,
          firstChild: Column(children: [
            Row(children: [
              const Icon(Icons.lock_rounded, color: Hm.slate400, size: 20),
              const SizedBox(width: 8),
              Expanded(child: Text(t('contact_locked'), style: const TextStyle(color: Hm.slate500, fontSize: 13.5))),
            ]),
            const SizedBox(height: 12),
            GradientButton(t('unlock_contact'), height: 48, onTap: () => setState(() => open = true)),
          ]),
          secondChild: Column(children: const [
            _ContactRow(Icons.phone_rounded, '01XXXXXXXXX'),
            _ContactRow(Icons.chat_rounded, 'WhatsApp: 01XXXXXXXXX'),
          ]),
        ),
      ]),
    );
  }
}

class _ContactRow extends StatelessWidget {
  final IconData i;
  final String s;
  const _ContactRow(this.i, this.s);
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: Row(children: [Icon(i, color: Hm.emerald600), const SizedBox(width: 10), Text(s, style: const TextStyle(fontWeight: FontWeight.w600))]),
      );
}
