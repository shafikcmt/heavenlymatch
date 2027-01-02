import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import 'package:share_plus/share_plus.dart';
import '../core/i18n.dart';
import '../features/chat/compose_sheet.dart';
import '../features/chat/message_status.dart' show MessageStateIcon, messageStateColor;
import '../core/theme.dart';
import '../data/mock.dart';
import '../data/live.dart';
import '../core/api.dart';
import 'common.dart';

/// Compact profile card — same layout as the website's mobile card:
/// photo (letter avatar) with serial number, name + share, monospace ID,
/// facts, then [Send interest + last active] [message + its state] [shortlist] [favorite].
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
      ? '${const ['একবার', '২য় বার', '৩য় বার', '৪র্থ বার'][count - 1]} আগ্রহ রিমাইন্ড দেওয়া হয়েছে। $h ঘণ্টা অপেক্ষা করুন।'
      : '${const ['1st', '2nd', '3rd', '4th'][count - 1]} interest reminder sent. Please wait $h hours.';
}

class _ProfileCardState extends State<ProfileCard> {
  late bool star, heart, sent;
  bool declined = false;
  int reminders = 0;
  DateTime? remindAt; // next reminder allowed
  bool _busy = false;
  /// My last message to them: sent, waiting, read, declined.
  String? get msgState => Live.raw[widget.m.id]?['message_state'] as String?;
  void _onMessage() {
    if (mounted) setState(() {});
  }

  // The reminder note appears after a tap on the button and goes away with the card.
  bool _noteOn = false;
  final _noteKey = GlobalKey();
  ScrollPosition? _pos;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // Another tab or a full page is on top: the card is out of sight.
    if (!TickerMode.valuesOf(context).enabled) _noteOn = false;
    final p = Scrollable.maybeOf(context)?.position;
    if (p != _pos) {
      _pos?.isScrollingNotifier.removeListener(_onScrollState);
      _pos = p?..isScrollingNotifier.addListener(_onScrollState);
    }
  }

  @override
  void dispose() {
    Live.messageStates.removeListener(_onMessage);
    _pos?.isScrollingNotifier.removeListener(_onScrollState);
    super.dispose();
  }

  /// When a scroll ends with the card out of view, drop the note. A card above the view gets
  /// shorter by the note's height, so the offset is corrected to keep the visible cards still.
  void _onScrollState() {
    if (!_noteOn || _pos?.isScrollingNotifier.value != false) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || !_noteOn) return;
      final box = context.findRenderObject() as RenderBox?;
      final view = Scrollable.maybeOf(context)?.context.findRenderObject() as RenderBox?;
      if (box == null || view == null || !box.attached || !view.attached) return;
      final top = box.localToGlobal(Offset.zero, ancestor: view).dy;
      final above = top + box.size.height <= 0;
      if (!above && top < view.size.height) return;
      if (above) _pos?.correctBy(-(_noteKey.currentContext?.size?.height ?? 0));
      setState(() => _noteOn = false);
    });
    WidgetsBinding.instance.ensureVisualUpdate();
  }

  @override
  void initState() {
    super.initState();
    final r = Live.raw[widget.m.id] ?? const {};
    Live.messageStates.addListener(_onMessage);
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
      if (remindNotice(reminders, remindAt) != null) {
        setState(() => _noteOn = true);
        return;
      }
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
            _noteOn = true;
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
    final note = _noteOn && sent && !widget.contacted ? remindNotice(reminders, remindAt) : null;
    final facts = '${num2(m.age)} ${t('years')} · ${num2(m.height)} · ${t(m.maritalKey)}';
    return GestureDetector(
      onTap: () {
        tap();
        context.push('/profile/${m.id}');
      },
      child: Container(
        margin: const EdgeInsets.fromLTRB(12, 0, 12, 8),
        padding: const EdgeInsets.fromLTRB(10, 10, 10, 6),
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
                  Expanded(child: _OneLineName(nameOf(m))),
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
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Expanded(
              flex: 5,
              child: widget.contacted
                  ? _contacted()
                  : _interestBtn(declined ? (isBn ? 'আগ্রহ প্রত্যাখ্যান' : 'Interest declined') : sent ? t('interest_remind') : t('send_interest'), declined ? const Color(0xFFDC2626) : sent ? const Color(0xFF0F766E) : Hm.magenta),
            ),
            const SizedBox(width: 8),
            GestureDetector(
              onTap: () async {
                tap();
                await showComposeSheet(context, m); // it keeps the message state up to date
              },
              // The message sign itself is the button: a speech bubble with the tick and state inside.
              child: CustomPaint(
                painter: const _BubblePainter(),
                child: Container(
                  width: 92,
                  height: _btnH + _BubblePainter.tail,
                  padding: const EdgeInsets.fromLTRB(7, 0, 7, _BubblePainter.tail),
                  alignment: Alignment.center,
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      if (msgState != null) Padding(padding: const EdgeInsets.only(right: 4), child: MessageStateIcon(msgState!, size: 16)),
                      Text(t('msg_state_${msgState ?? 'none'}'), maxLines: 1, style: TextStyle(fontSize: 13.5, height: 1.25, fontWeight: FontWeight.w700, color: messageStateColor(msgState))),
                    ]),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 8),
            _sq(Icons.star_rounded, Icons.star_border_rounded, star, Hm.amber500, () => _toggle(true)),
            const SizedBox(width: 8),
            _sq(Icons.favorite_rounded, Icons.favorite_border_rounded, heart, Hm.love400, () => _toggle(false)),
          ]),
          if (note != null)
            Padding(
              key: _noteKey,
              padding: const EdgeInsets.only(top: 8),
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
                decoration: BoxDecoration(color: const Color(0xFFFFFBEB), borderRadius: BorderRadius.circular(10)),
                // Always one line: the text shrinks on narrow phones.
                child: FittedBox(fit: BoxFit.scaleDown, child: Text(note, maxLines: 1, style: const TextStyle(fontSize: 12.5, height: 1.35, fontWeight: FontWeight.w600, color: Color(0xFF92400E)))),
              ),
            ),
        ]),
      ),
    ).animate().fadeIn(duration: 380.ms, delay: (60 * (widget.index % 6)).ms).slideY(begin: .06, end: 0, curve: Curves.easeOutCubic);
  }

  /// All four boxes share this height; only the bubble's tail hangs below it.
  static const double _btnH = 38;

  /// Last active, small, below the button's label. Hidden when the server did not send it.
  Widget _active(Color c) => widget.m.minsAgo == Member.activeUnknown
      ? const SizedBox.shrink()
      : Text(activeLabel(widget.m.minsAgo, prefix: true), maxLines: 1, style: TextStyle(fontSize: 10, height: 1.25, fontWeight: FontWeight.w500, color: c));

  Widget _interestBtn(String label, Color color) => GestureDetector(
        onTap: () {
          tap();
          _interest();
        },
        child: Container(
          height: _btnH,
          padding: const EdgeInsets.symmetric(horizontal: 6),
          alignment: Alignment.center,
          decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(11)),
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              Text(label, maxLines: 1, style: const TextStyle(color: Colors.white, fontSize: 15, height: 1.25, fontWeight: FontWeight.w700)),
              _active(Colors.white),
            ]),
          ),
        ),
      );

  Widget _contacted() => Container(
        height: _btnH,
        padding: const EdgeInsets.symmetric(horizontal: 6),
        alignment: Alignment.center,
        decoration: BoxDecoration(color: Hm.primary50, border: Border.all(color: Hm.primary200, width: 1.4), borderRadius: BorderRadius.circular(11)),
        child: FittedBox(
          fit: BoxFit.scaleDown,
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Row(mainAxisSize: MainAxisSize.min, children: [
              const Icon(Icons.check_circle_outline_rounded, size: 17, color: Hm.primary700),
              const SizedBox(width: 5),
              Text(t('contacted'), maxLines: 1, style: const TextStyle(fontWeight: FontWeight.w700, height: 1.25, color: Hm.primary700, fontSize: 14)),
            ]),
            _active(Hm.stone500),
          ]),
        ),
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
          width: 42,
          height: _btnH,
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

/// Speech bubble outline with its tail at the bottom left, like the chat icon.
class _BubblePainter extends CustomPainter {
  static const double tail = 7;
  const _BubblePainter();

  @override
  void paint(Canvas canvas, Size size) {
    const i = .9, r = Radius.circular(10);
    final right = size.width - i, bottom = size.height - tail - i;
    final p = Path()
      ..moveTo(i, 10 + i)
      ..arcToPoint(const Offset(10 + i, i), radius: r)
      ..lineTo(right - 10, i)
      ..arcToPoint(Offset(right, 10 + i), radius: r)
      ..lineTo(right, bottom - 10)
      ..arcToPoint(Offset(right - 10, bottom), radius: r)
      ..lineTo(10, bottom)
      ..lineTo(i, size.height - i)
      ..close();
    canvas.drawPath(p, Paint()..color = Colors.white);
    canvas.drawPath(
      p,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.6
        ..strokeJoin = StrokeJoin.round
        ..color = Hm.slate400,
    );
  }

  @override
  bool shouldRepaint(_BubblePainter old) => false;
}

/// A name that always takes one line, so every card keeps the same height: slightly smaller
/// letters when it is long, then "…". The full name is on the profile page.
class _OneLineName extends StatelessWidget {
  final String name;
  const _OneLineName(this.name);

  @override
  Widget build(BuildContext context) {
    final scaler = MediaQuery.textScalerOf(context);
    TextStyle style(double size) => DefaultTextStyle.of(context).style.merge(TextStyle(fontSize: size, height: 1.2, fontWeight: FontWeight.w700, color: Hm.ink));
    return SizedBox(
      // Fixed height: the card asks for intrinsic heights, which LayoutBuilder cannot answer.
      height: (scaler.scale(17) * 1.2).ceilToDouble() + 1,
      child: LayoutBuilder(builder: (_, box) {
        var size = 17.0;
        for (; size > 14; size -= .5) {
          final p = TextPainter(text: TextSpan(text: name, style: style(size)), maxLines: 1, textDirection: TextDirection.ltr, textScaler: scaler)..layout();
          final fits = p.width <= box.maxWidth;
          p.dispose();
          if (fits) break;
        }
        return Align(alignment: Alignment.centerLeft, child: Text(name, maxLines: 1, softWrap: false, overflow: TextOverflow.ellipsis, style: style(size)));
      }),
    );
  }
}
