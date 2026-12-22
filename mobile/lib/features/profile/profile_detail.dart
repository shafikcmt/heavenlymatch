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
  int tab = 0;

  @override
  Widget build(BuildContext context) {
    final m = members.firstWhere((e) => e.id == widget.id, orElse: () => members.first);
    final islamic = m.mode == Mode.islamic;
    return Scaffold(
      backgroundColor: Hm.bg,
      body: Stack(children: [
        CustomScrollView(slivers: [
          SliverToBoxAdapter(
            child: SizedBox(
              height: 430,
              child: Stack(fit: StackFit.expand, children: [
                Hero(tag: 'avatar-${m.id}', child: Avatar(m, size: 500, radius: 0, blurred: islamic)),
                const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(colors: [Color(0x66000000), Colors.transparent, Colors.transparent, Color(0x55000000)], stops: [0, .25, .7, 1], begin: Alignment.topCenter, end: Alignment.bottomCenter))),
                Positioned(top: MediaQuery.of(context).padding.top + 8, left: 12, child: _circle(Icons.arrow_back_rounded, () => context.pop())),
                Positioned(top: MediaQuery.of(context).padding.top + 8, right: 12, child: _circle(Icons.share_outlined, () {})),
                if (islamic)
                  Positioned(
                    bottom: 60,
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
                            Text(unlocked ? t('interest_sent') : t('request_photo'), style: const TextStyle(fontWeight: FontWeight.w700, color: Hm.emerald700)),
                          ]),
                        ),
                      ),
                    ),
                  ),
                Positioned(
                  right: 14,
                  bottom: 14,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
                    decoration: BoxDecoration(color: Colors.black.withValues(alpha: .6), borderRadius: BorderRadius.circular(20)),
                    child: Text('${num2(1)} / ${num2(3)}', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
                  ),
                ),
                Positioned(
                  bottom: 18,
                  left: 0,
                  right: 0,
                  child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                    for (var i = 0; i < 3; i++)
                      AnimatedContainer(duration: const Duration(milliseconds: 300), margin: const EdgeInsets.symmetric(horizontal: 3), width: i == 0 ? 24 : 7, height: 7, decoration: BoxDecoration(color: Colors.white.withValues(alpha: i == 0 ? 1 : .6), borderRadius: BorderRadius.circular(4))),
                  ]),
                ),
              ]),
            ),
          ),
          SliverToBoxAdapter(
            child: Container(
              color: Colors.white,
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 14),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Flexible(child: Text(nameOf(m), style: const TextStyle(fontSize: 27, fontWeight: FontWeight.w800, color: Hm.ink))),
                  if (m.verified) const Padding(padding: EdgeInsets.only(left: 6), child: Icon(Icons.verified_rounded, color: Hm.primary600, size: 22)),
                  if (m.premium) const Padding(padding: EdgeInsets.only(left: 4), child: Icon(Icons.star_rounded, color: Hm.amber500, size: 24)),
                ]),
                const SizedBox(height: 8),
                Row(children: [
                  Text(m.id, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, letterSpacing: .5)),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                      Text('${num2(88)}%', style: const TextStyle(color: Hm.primary700, fontWeight: FontWeight.w800, fontSize: 14)),
                      const SizedBox(height: 2),
                      TweenAnimationBuilder<double>(
                        tween: Tween(begin: 0, end: .88),
                        duration: const Duration(milliseconds: 1000),
                        curve: Curves.easeOutCubic,
                        builder: (_, v, _) => ClipRRect(borderRadius: BorderRadius.circular(8), child: LinearProgressIndicator(value: v, minHeight: 9, backgroundColor: Hm.slate100, valueColor: const AlwaysStoppedAnimation(Hm.primary600))),
                      ),
                      const SizedBox(height: 2),
                      Text(t('biodata_complete'), style: const TextStyle(fontSize: 12, color: Hm.stone500)),
                    ]),
                  ),
                ]),
              ]),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 0),
              child: Column(children: [
                Container(
                  padding: const EdgeInsets.all(7),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: Hm.primary200), boxShadow: [BoxShadow(color: Hm.primary700.withValues(alpha: .08), blurRadius: 14, offset: const Offset(0, 5))]),
                  child: Row(children: [
                    Expanded(child: SolidButton(t('contact_btn'), icon: Icons.phone_outlined, color: Hm.primary700, height: 52, onTap: () => _contact(context))),
                    const SizedBox(width: 7),
                    _sq(fav ? Icons.favorite_rounded : Icons.favorite_border_rounded, () => setState(() => fav = !fav), color: fav ? Hm.love400 : Hm.primary700),
                    const SizedBox(width: 7),
                    _sq(Icons.chat_bubble_outline_rounded, () => context.push('/chat/${m.id}')),
                    const SizedBox(width: 7),
                    _sq(Icons.more_vert_rounded, () {}),
                  ]),
                ),
                const SizedBox(height: 12),
                SolidButton(sent ? t('interest_sent') : t('send_interest'), color: sent ? Hm.emerald600 : Hm.magenta, height: 54, radius: 16, onTap: () => setState(() => sent = true)),
              ]),
            ),
          ),
          SliverPersistentHeader(pinned: true, delegate: _TabsDelegate(tab, (i) => setState(() => tab = i))),
          SliverToBoxAdapter(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 280),
              layoutBuilder: (cur, prev) => Stack(alignment: Alignment.topCenter, children: [...prev, ?cur]),
              child: KeyedSubtree(key: ValueKey(tab), child: _Body(m, tab)),
            ),
          ),
          const SliverToBoxAdapter(child: SizedBox(height: 40)),
        ]),
      ]),
    );
  }

  void _contact(BuildContext context) {
    tap();
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (_) => Container(
        padding: EdgeInsets.fromLTRB(20, 20, 20, 24 + MediaQuery.of(context).padding.bottom),
        decoration: const BoxDecoration(color: Colors.white, borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(t('contact_sec'), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
          const SizedBox(height: 12),
          Row(children: [const Icon(Icons.lock_rounded, color: Hm.slate400, size: 20), const SizedBox(width: 8), Expanded(child: Text(t('contact_locked'), style: const TextStyle(color: Hm.stone500)))]),
          const SizedBox(height: 16),
          SolidButton(t('unlock_contact'), color: Hm.primary700, onTap: () => Navigator.pop(context)),
        ]),
      ),
    );
  }

  Widget _sq(IconData i, VoidCallback f, {Color color = Hm.primary700}) => GestureDetector(
        onTap: () {
          tap();
          f();
        },
        child: Container(width: 52, height: 52, decoration: BoxDecoration(color: Hm.primary50, border: Border.all(color: Hm.primary200), borderRadius: BorderRadius.circular(14)), child: AnimatedSwitcher(duration: const Duration(milliseconds: 200), transitionBuilder: (w, a) => ScaleTransition(scale: a, child: w), child: Icon(i, key: ValueKey(i), color: color, size: 23))),
      );

  Widget _circle(IconData i, VoidCallback f) => GestureDetector(
        onTap: () {
          tap();
          f();
        },
        child: Container(width: 42, height: 42, decoration: BoxDecoration(color: Colors.white.withValues(alpha: .92), shape: BoxShape.circle), child: Icon(i, size: 22, color: Hm.ink)),
      );
}

class _TabsDelegate extends SliverPersistentHeaderDelegate {
  final int tab;
  final ValueChanged<int> on;
  _TabsDelegate(this.tab, this.on);
  @override
  double get minExtent => 72;
  @override
  double get maxExtent => 72;
  @override
  bool shouldRebuild(_TabsDelegate o) => o.tab != tab;
  @override
  Widget build(BuildContext context, double shrink, bool overlaps) {
    final items = [(Icons.person_outline_rounded, t('general_info')), (Icons.school_outlined, t('edu_career')), (Icons.groups_outlined, t('family'))];
    return Container(
      color: Hm.bg,
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 8),
      child: Container(
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(28), boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: .08), blurRadius: 14, offset: const Offset(0, 4))]),
        child: Row(children: [
          for (var i = 0; i < items.length; i++)
            Expanded(
              child: GestureDetector(
                onTap: () {
                  tap();
                  on(i);
                },
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 240),
                  margin: const EdgeInsets.all(5),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: tab == i ? Hm.primary700 : Colors.transparent, borderRadius: BorderRadius.circular(22)),
                  child: Row(mainAxisSize: MainAxisSize.min, children: [
                    Icon(items[i].$1, size: 17, color: tab == i ? Colors.white : Hm.stone500),
                    const SizedBox(width: 5),
                    Flexible(child: Text(items[i].$2, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: tab == i ? Colors.white : Hm.ink))),
                  ]),
                ),
              ),
            ),
        ]),
      ),
    );
  }
}

class _Body extends StatelessWidget {
  final Member m;
  final int tab;
  const _Body(this.m, this.tab);

  @override
  Widget build(BuildContext context) {
    final List<Widget> secs;
    if (tab == 0) {
      secs = [
        _Card(Icons.person_outline_rounded, t('general_info'), [
          (isBn ? 'বয়স' : 'Age', '${num2(m.age)} ${t('years')}'),
          (t('height'), num2(m.height)),
          (isBn ? 'ওজন' : 'Weight', '${num2(55)} kg'),
          (isBn ? 'গায়ের রং' : 'Complexion', isBn ? 'ফর্সা' : 'Fair'),
          (isBn ? 'রক্তের গ্রুপ' : 'Blood group', 'O+'),
          (t('marital'), t(m.maritalKey)),
          (isBn ? 'জাতীয়তা' : 'Nationality', isBn ? 'বাংলাদেশি' : 'Bangladeshi'),
        ], 0),
        _Card(Icons.place_outlined, isBn ? 'ঠিকানা' : 'Address', [
          (isBn ? 'বর্তমান ঠিকানা' : 'Present', '${isBn ? m.locBn : m.locEn}, ${isBn ? 'বাংলাদেশ' : 'Bangladesh'}'),
          (isBn ? 'স্থায়ী ঠিকানা' : 'Permanent', isBn ? m.locBn : m.locEn),
        ], 1),
      ];
    } else if (tab == 1) {
      secs = [
        _Card(Icons.school_outlined, t('education_sec'), [(isBn ? 'শিক্ষাগত যোগ্যতা' : 'Education', isBn ? m.eduBn : m.eduEn)], 0),
        _Card(Icons.work_outline_rounded, t('career'), [(t('occupation'), isBn ? m.occupationBn : m.occupationEn), (isBn ? 'মাসিক আয়' : 'Monthly income', '${num2(35000)} ৳')], 1),
      ];
    } else {
      secs = [
        _Card(Icons.groups_outlined, t('family'), [
          (isBn ? 'পিতা' : 'Father', isBn ? 'জীবিত — ব্যবসায়ী' : 'Alive — Businessman'),
          (isBn ? 'মাতা' : 'Mother', isBn ? 'জীবিত — গৃহিণী' : 'Alive — Homemaker'),
          (isBn ? 'ভাই-বোন' : 'Siblings', isBn ? '১ ভাই, ১ বোন' : '1 brother, 1 sister'),
        ], 0),
        _Card(Icons.mosque_outlined, t('religion_sec'), [
          (isBn ? 'নামাজ' : 'Prayer', isBn ? 'নিয়মিত পাঁচ ওয়াক্ত' : 'Regular, five times'),
          (isBn ? 'পর্দা' : 'Hijab', isBn ? 'পর্দা মেনে চলেন' : 'Observes'),
        ], 1),
        _Card(Icons.interests_outlined, t('hobbies'), [(isBn ? 'শখ' : 'Hobby', isBn ? 'বই পড়া, রান্না' : 'Reading, cooking')], 2),
      ];
    }
    return Padding(padding: const EdgeInsets.fromLTRB(16, 6, 16, 0), child: Column(children: secs));
  }
}

class _Card extends StatelessWidget {
  final IconData icon;
  final String title;
  final List<(String, String)> rows;
  final int i;
  const _Card(this.icon, this.title, this.rows, this.i);
  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(22), border: Border.all(color: Hm.primary100), boxShadow: Hm.softShadow),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: 42, height: 42, decoration: const BoxDecoration(color: Hm.primary50, shape: BoxShape.circle), child: Icon(icon, color: Hm.primary700, size: 21)),
          const SizedBox(width: 12),
          Text(title, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: Hm.primary700)),
        ]),
        const SizedBox(height: 8),
        Container(height: 2, width: 90, margin: const EdgeInsets.only(left: 54), color: Hm.primary200),
        const SizedBox(height: 10),
        for (final r in rows)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 9),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              SizedBox(width: 128, child: Text(r.$1, style: const TextStyle(color: Hm.primary700, fontWeight: FontWeight.w600, fontSize: 14.5))),
              const Text(':  ', style: TextStyle(color: Hm.slate400)),
              Expanded(child: Text(r.$2, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600, color: Hm.ink))),
            ]),
          ),
      ]),
    ).animate().fadeIn(delay: (70 * i).ms, duration: 380.ms).slideY(begin: .05, end: 0);
  }
}
