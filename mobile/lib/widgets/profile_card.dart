import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import 'package:share_plus/share_plus.dart';
import '../core/i18n.dart';
import '../features/chat/compose_sheet.dart';
import '../core/theme.dart';
import '../data/mock.dart';
import '../data/live.dart';
import '../core/api.dart';
import 'common.dart';

/// Compact profile card — same layout as the website's mobile card:
/// photo (letter avatar) with serial number, name + share, monospace ID,
/// facts, then [Send interest] [message + last active] [shortlist] [favorite].
class ProfileCard extends StatefulWidget {
  final Member m;
  final int index;
  final bool contacted;
  final bool showMode; // premium list shows General/Islamic next to the ID
  const ProfileCard(this.m, {super.key, this.index = 0, this.contacted = false, this.showMode = false});
  @override
  State<ProfileCard> createState() => _ProfileCardState();
}

/// Note under the "remind" button: how many reminders were sent and how long to wait,
/// or what to do after the fifth. Null when a reminder can be sent now.
String? remindNotice(int count, DateTime? until) {
  if (count >= 5) return t('remind_limit');
  final wait = until?.difference(DateTime.now());
  if (count < 1 || wait == null || wait.inSeconds <= 0) return null;
  final h = num2((wait.inMinutes / 60).ceil().clamp(1, 24));
  return isBn
      ? '${const ['১ম', '২য়', '৩য়', '৪র্থ'][count - 1]} বার রিমাইন্ড দেওয়া হয়েছে। $h ঘণ্টা অপেক্ষা করুন।'
      : '${const ['1st', '2nd', '3rd', '4th'][count - 1]} reminder sent. Please wait $h hours.';
}

class _ProfileCardState extends State<ProfileCard> {
  late bool star, heart, sent;
  bool declined = false;
  int reminders = 0;
  DateTime? remindAt; // next reminder allowed
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    final r = Live.raw[widget.m.id] ?? const {};
    star = r['is_shortlisted'] == true;
    heart = r['is_favorite'] == true;
    sent = r['interest_sent'] == true;
    declined = r['interest_status'] == 'declined';
    reminders = (r['interest_reminders'] ?? 0) as int;
    remindAt = DateTime.tryParse('${r['interest_cooldown'] ?? ''}');
  }

  /// Keep the list data in step, so the card is right again after it scrolls away and back.
  void _remember(Map<String, dynamic> v) => Live.raw[widget.m.id] = {...?Live.raw[widget.m.id], ...v};

  void _toast(String m) {
    if (m.isEmpty || !mounted) return;
    ScaffoldMessenger.of(context)..hideCurrentSnackBar()..showSnackBar(SnackBar(content: Text(m), behavior: SnackBarBehavior.floating));
  }

  Future<void> _interest() async {
    if (_busy) return;
    if (sent) {
      // Already sent (or declined): the same box offers a reminder.
      _busy = true;
      try {
        final r = await LiveActions.remind(widget.m.id);
        final ok = r['ok'] == true;
        _remember({'interest_reminders': r['count'], 'interest_cooldown': r['cooldown_until'], if (ok) 'interest_status': 'pending'});
        if (mounted) {
          setState(() {
            if (ok) declined = false;
            reminders = r['count'] as int;
            remindAt = DateTime.tryParse('${r['cooldown_until'] ?? ''}');
          });
        }
      } on ApiException catch (e) {
        _toast(e.message);
      } finally {
        _busy = false;
      }
      return;
    }
    _busy = true;
    setState(() => sent = true);
    try {
      _toast(await LiveActions.sendInterest(widget.m.id));
      _remember({'interest_sent': true, 'interest_status': 'pending'});
    } on ApiException catch (e) {
      if (mounted) setState(() => sent = false);
      _toast(e.message);
    } finally {
      _busy = false;
    }
  }

  Future<void> _toggle(bool shortlist) async {
    final before = shortlist ? star : heart;
    setState(() => shortlist ? star = !before : heart = !before);
    try {
      if (shortlist) {
        final (now, msg) = await LiveActions.toggleShortlist(widget.m.id);
        if (mounted) setState(() => star = now);
        _toast(msg);
      } else {
        final r = await Api.post('/v1/favorites/toggle', {'target_id': widget.m.id});
        if (mounted) setState(() => heart = r['favorite'] == true);
        _toast('${r['message'] ?? ''}');
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => shortlist ? star = before : heart = before);
      _toast(e.message);
    }
  }

  @override
  Widget build(BuildContext context) {
    final m = widget.m;
    final note = sent && !widget.contacted ? remindNotice(reminders, remindAt) : null;
    final facts = '${num2(m.age)} ${t('years')} · ${num2(m.height)} · ${t(m.maritalKey)}';
    return GestureDetector(
      onTap: () {
        tap();
        context.push('/profile/${m.id}');
      },
      child: Container(
        margin: const EdgeInsets.fromLTRB(12, 0, 12, 8),
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: Hm.line),
          boxShadow: [BoxShadow(color: Hm.primary900.withValues(alpha: .04), blurRadius: 12, offset: const Offset(0, 4))],
        ),
        child: Column(children: [
          IntrinsicHeight(child: ConstrainedBox(constraints: const BoxConstraints(minHeight: 116), child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Stack(children: [
              Hero(tag: 'avatar-${m.id}', child: Avatar(m, size: 92, height: double.infinity, radius: 16, blurred: m.mode == Mode.islamic)),
              if (m.isNew)
                Positioned(left: 6, top: 6, child: Pill(t('new_badge'), bg: Hm.magenta, fg: Colors.white)),
            ]),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                // Membership label on its own line above the name, with a small gap.
                if (m.premium) Builder(builder: (_) {
                  final st = tierStyle(m.tier);
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 3),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      Text((isBn ? st.bn : st.en).toUpperCase(), style: TextStyle(fontSize: 11, height: 1.3, fontWeight: FontWeight.w700, letterSpacing: .5, color: st.color)),
                      const SizedBox(width: 4),
                      CrownIcon(color: st.color, size: 12, filled: true),
                    ]),
                  );
                }),
                Row(children: [
                  Expanded(child: Text(nameOf(m), maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 17, height: 1.2, fontWeight: FontWeight.w700, color: Hm.ink))),
                  GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: () {
                      tap();
                      SharePlus.instance.share(ShareParams(text: 'https://heavenlymatch.net/profile/${m.id}', subject: '${nameOf(m)} — HeavenlyMatch'));
                    },
                    child: Padding(padding: EdgeInsets.fromLTRB(14, m.premium ? 0 : 6, 2, m.premium ? 0 : 6), child: const Icon(Icons.share_outlined, size: 21, color: Hm.primary600)),
                  ),
                ]),
                const SizedBox(height: 3),
                Row(children: [
                  Text(m.id, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: Hm.primary700, letterSpacing: .4)),
                  if (widget.showMode) ...[const SizedBox(width: 8), ModeTag(m.mode)],
                ]),
                SizedBox(height: m.premium ? 3 : 6),
                Text(facts, style: const TextStyle(fontSize: 14, color: Hm.ink)),
                SizedBox(height: m.premium ? 2 : 4),
                _fact(Icons.work_outline_rounded, isBn ? m.occupationBn : m.occupationEn),
                const SizedBox(height: 3),
                _fact(Icons.place_outlined, '${isBn ? m.locBn : m.locEn}${isBn ? ', বাংলাদেশ' : ', Bangladesh'}'),
              ]),
            ),
          ]))),
          const SizedBox(height: 8),
          Row(children: [
            Expanded(
              flex: 5,
              child: widget.contacted
                  ? _contacted()
                  : SolidButton(declined ? (isBn ? 'আগ্রহ প্রত্যাখ্যান' : 'Interest declined') : sent ? t('interest_remind') : t('send_interest'), color: declined ? const Color(0xFFDC2626) : sent ? const Color(0xFFD97706) : Hm.magenta, height: 38, radius: 11, onTap: _interest),
            ),
            const SizedBox(width: 8),
            GestureDetector(
              onTap: () {
                tap();
                showComposeSheet(context, m);
              },
              child: Container(
                width: 74,
                height: 38,
                decoration: BoxDecoration(border: Border.all(color: Hm.line, width: 1.2), borderRadius: BorderRadius.circular(11)),
                child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  const Icon(Icons.chat_bubble_outline_rounded, size: 18, color: Hm.stone500),
                  const SizedBox(height: 1),
                  Text(activeLabel(m.minsAgo), maxLines: 1, style: TextStyle(fontSize: 9, fontWeight: FontWeight.w500, color: m.minsAgo < 5 ? Hm.emerald600 : Hm.stone500)),
                ]),
              ),
            ),
            const SizedBox(width: 8),
            _sq(Icons.star_rounded, Icons.star_border_rounded, star, Hm.amber500, () => _toggle(true)),
            const SizedBox(width: 8),
            _sq(Icons.favorite_rounded, Icons.favorite_border_rounded, heart, Hm.love400, () => _toggle(false)),
          ]),
          if (note != null)
            Container(
              width: double.infinity,
              margin: const EdgeInsets.only(top: 8),
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(color: const Color(0xFFFFFBEB), borderRadius: BorderRadius.circular(10)),
              child: Text(note, style: const TextStyle(fontSize: 12.5, height: 1.35, fontWeight: FontWeight.w600, color: Color(0xFF92400E))),
            ),
        ]),
      ),
    ).animate().fadeIn(duration: 380.ms, delay: (60 * (widget.index % 6)).ms).slideY(begin: .06, end: 0, curve: Curves.easeOutCubic);
  }

  Widget _contacted() => Container(
        height: 38,
        decoration: BoxDecoration(color: Hm.primary50, border: Border.all(color: Hm.primary200, width: 1.4), borderRadius: BorderRadius.circular(11)),
        child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
          const Icon(Icons.check_circle_outline_rounded, size: 19, color: Hm.primary700),
          const SizedBox(width: 6),
          Flexible(child: Text(t('contacted'), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700, color: Hm.primary700, fontSize: 14))),
        ]),
      );

  Widget _fact(IconData i, String s) => Row(children: [
        Icon(i, size: 17, color: Hm.slate400),
        const SizedBox(width: 7),
        Expanded(child: Text(s, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14.5, color: Hm.stone500))),
      ]);

  Widget _sq(IconData on, IconData off, bool v, Color c, VoidCallback f) => GestureDetector(
        onTap: () {
          tap();
          f();
        },
        child: Container(
          width: 44,
          height: 38,
          decoration: BoxDecoration(
            color: v ? c.withValues(alpha: .12) : Colors.white,
            border: Border.all(color: v ? c.withValues(alpha: .5) : Hm.line, width: 1.4),
            borderRadius: BorderRadius.circular(11),
          ),
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 220),
            transitionBuilder: (w, a) => ScaleTransition(scale: a, child: w),
            child: Icon(v ? on : off, key: ValueKey(v), size: 23, color: v ? c : Hm.stone500),
          ),
        ),
      );
}
