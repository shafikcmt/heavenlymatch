import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../core/i18n.dart';
import '../core/theme.dart';
import '../data/mock.dart';
import 'common.dart';

/// Compact profile card (list view). Mirrors the website's MobileProfileCard:
/// photo, name + premium star, ID + mode tag, key facts, then actions.
class ProfileCard extends StatefulWidget {
  final Member m;
  final int index;
  final bool contacted;
  const ProfileCard(this.m, {super.key, this.index = 0, this.contacted = false});
  @override
  State<ProfileCard> createState() => _ProfileCardState();
}

class _ProfileCardState extends State<ProfileCard> {
  bool star = false, heart = false;

  @override
  Widget build(BuildContext context) {
    final m = widget.m;
    final facts = '${num2(m.age)} ${t('years')} · ${num2(m.height)} · ${t(m.maritalKey)}';
    return GestureDetector(
      onTap: () {
        tap();
        context.push('/profile/${m.id}');
      },
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 7),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(22),
          boxShadow: Hm.softShadow,
        ),
        child: Column(children: [
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Stack(children: [
              Hero(tag: 'avatar-${m.id}', child: Avatar(m, size: 92, blurred: m.mode == Mode.islamic)),
              if (m.isNew)
                Positioned(
                  left: 6,
                  top: 6,
                  child: Pill(t('new_badge'), bg: Hm.love600, fg: Colors.white),
                ),
            ]),
            const SizedBox(width: 14),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Flexible(
                    child: Text(nameOf(m),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: Hm.ink)),
                  ),
                  if (m.premium) const Padding(
                    padding: EdgeInsets.only(left: 5),
                    child: Icon(Icons.star_rounded, size: 18, color: Hm.amber500),
                  ),
                  if (m.verified) const Padding(
                    padding: EdgeInsets.only(left: 3),
                    child: Icon(Icons.verified_rounded, size: 16, color: Hm.primary500),
                  ),
                ]),
                const SizedBox(height: 3),
                Row(children: [
                  Text(m.id,
                      style: const TextStyle(
                          fontSize: 12.5, fontWeight: FontWeight.w700, color: Hm.primary700, letterSpacing: .6)),
                  const SizedBox(width: 8),
                  ModeTag(m.mode),
                ]),
                const SizedBox(height: 6),
                Text(facts, style: const TextStyle(fontSize: 13, color: Hm.slate500)),
                const SizedBox(height: 3),
                _fact(Icons.work_outline_rounded, isBn ? m.occupationBn : m.occupationEn),
                const SizedBox(height: 2),
                _fact(Icons.place_outlined, isBn ? m.locBn : m.locEn),
              ]),
            ),
          ]),
          const SizedBox(height: 12),
          Row(children: [
            Expanded(
              flex: 5,
              child: _pillButton(
                widget.contacted ? Icons.check_circle_outline_rounded : Icons.lock_open_rounded,
                widget.contacted ? t('contacted') : t('contact_now'),
                primary: !widget.contacted,
                onTap: () => context.push('/profile/${m.id}'),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              flex: 3,
              child: GestureDetector(
                onTap: () {
                  tap();
                  context.push('/chat/${m.id}');
                },
                child: Container(
                  height: 48,
                  decoration: BoxDecoration(
                    border: Border.all(color: Hm.slate200, width: 1.4),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                    const Icon(Icons.chat_bubble_outline_rounded, size: 17, color: Hm.slate500),
                    const SizedBox(height: 1),
                    Text(activeLabel(m.minsAgo),
                        style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w600,
                            color: m.minsAgo < 5 ? Hm.emerald600 : Hm.slate500)),
                  ]),
                ),
              ),
            ),
            const SizedBox(width: 8),
            _squareToggle(Icons.star_rounded, Icons.star_border_rounded, star, Hm.amber500,
                () => setState(() => star = !star)),
            const SizedBox(width: 8),
            _squareToggle(Icons.favorite_rounded, Icons.favorite_border_rounded, heart, Hm.love400,
                () => setState(() => heart = !heart)),
          ]),
        ]),
      ),
    ).animate().fadeIn(duration: 380.ms, delay: (60 * (widget.index % 6)).ms).slideY(begin: .06, end: 0, curve: Curves.easeOutCubic);
  }

  Widget _fact(IconData i, String s) => Row(children: [
        Icon(i, size: 15, color: Hm.slate400),
        const SizedBox(width: 6),
        Expanded(
            child: Text(s,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 13.5, color: Hm.ink))),
      ]);

  Widget _pillButton(IconData i, String s, {required bool primary, required VoidCallback onTap}) =>
      GestureDetector(
        onTap: () {
          tap();
          onTap();
        },
        child: Container(
          height: 48,
          decoration: BoxDecoration(
            color: primary ? Hm.primary50 : Hm.primary50,
            border: Border.all(color: primary ? Hm.primary200 : Hm.primary200, width: 1.2),
            borderRadius: BorderRadius.circular(14),
          ),
          child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
            Icon(i, size: 19, color: Hm.primary700),
            const SizedBox(width: 7),
            Flexible(
              child: Text(s,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: Hm.primary700)),
            ),
          ]),
        ),
      );

  Widget _squareToggle(IconData on, IconData off, bool v, Color c, VoidCallback f) => GestureDetector(
        onTap: () {
          tap();
          f();
        },
        child: Container(
          width: 48,
          height: 48,
          decoration: BoxDecoration(
            color: v ? c.withValues(alpha: .12) : Colors.white,
            border: Border.all(color: v ? c.withValues(alpha: .5) : Hm.slate200, width: 1.4),
            borderRadius: BorderRadius.circular(14),
          ),
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 220),
            transitionBuilder: (w, a) => ScaleTransition(scale: a, child: w),
            child: Icon(v ? on : off, key: ValueKey(v), size: 22, color: v ? c : Hm.slate500),
          ),
        ),
      );
}
