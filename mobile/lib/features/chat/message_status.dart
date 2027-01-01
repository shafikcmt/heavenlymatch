import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/live.dart';
import '../../widgets/common.dart';
import '../profile/profile_sections.dart' show Lang;

/// Same keys as the server's App\Services\MessageStatus::REACTIONS.
const _positive = ['like', 'love', 'interested', 'thinking'];
const _declines = ['declined_profession', 'declined_education', 'declined_age', 'declined_location', 'declined_other'];
const _emoji = {'like': '👍', 'love': '❤️', 'interested': '🤝', 'thinking': '🤔'};

const _rose50 = Color(0xFFFFF1F2);
const _rose700 = Color(0xFFBE123C);

bool isDecline(String? r) => r != null && r.startsWith('declined_');
String reactionLabel(String r) => Lang.t('dashboard', 'react_$r');

/// Emoji + label; a decline shows its reason only.
String reactionText(String r) => isDecline(r) ? reactionLabel(r) : '${_emoji[r] ?? '🙏'} ${reactionLabel(r)}';
Color reactionColor(String r) => isDecline(r) ? _rose700 : Hm.emerald700;

/// Lets the member react to a message they received. [onChanged] gets the saved reaction (null = removed).
Future<void> showReactionSheet(BuildContext context, {required int messageId, String? current, required ValueChanged<String?> onChanged}) async {
  await Lang.load();
  if (!context.mounted) return;
  tap();
  await showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(22))),
    builder: (_) => _ReactionSheet(messageId, current, onChanged),
  );
}

class _ReactionSheet extends StatefulWidget {
  final int messageId;
  final String? current;
  final ValueChanged<String?> onChanged;
  const _ReactionSheet(this.messageId, this.current, this.onChanged);
  @override
  State<_ReactionSheet> createState() => _ReactionSheetState();
}

class _ReactionSheetState extends State<_ReactionSheet> {
  bool busy = false;
  String? err;

  Future<void> _pick(String? r) async {
    if (busy) return;
    tap();
    setState(() {
      busy = true;
      err = null;
    });
    try {
      await LiveChat.react(widget.messageId, r);
      widget.onChanged(r);
      if (mounted) Navigator.pop(context);
    } on ApiException catch (e) {
      if (mounted) {
        setState(() {
          busy = false;
          err = e.message;
        });
      }
    }
  }

  Widget _option(String r, double w) {
    final sel = widget.current == r;
    return GestureDetector(
      onTap: () => _pick(r),
      child: Container(
        width: w,
        constraints: const BoxConstraints(minHeight: 48),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
        decoration: BoxDecoration(color: sel ? Hm.primary50 : Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: sel ? Hm.primary600 : Hm.slate200, width: sel ? 1.6 : 1)),
        child: Row(children: [
          if (_emoji[r] != null) ...[Text(_emoji[r]!, style: const TextStyle(fontSize: 21, height: 1.1)), const SizedBox(width: 8)],
          Expanded(child: Text(reactionLabel(r), style: const TextStyle(fontSize: 13.5, height: 1.3, fontWeight: FontWeight.w600, color: Color(0xFF334155)))),
        ]),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(16, 14, 16, 16 + MediaQuery.of(context).padding.bottom),
        child: LayoutBuilder(builder: (_, c) {
          final w = (c.maxWidth - 8) / 2;
          return Opacity(
            opacity: busy ? .5 : 1,
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Expanded(child: Text(Lang.t('dashboard', 'react_title'), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: Hm.ink))),
                IconButton(onPressed: () => Navigator.pop(context), icon: const Icon(Icons.close_rounded, color: Hm.slate400)),
              ]),
              const SizedBox(height: 6),
              Wrap(spacing: 8, runSpacing: 8, children: [for (final r in _positive) _option(r, w)]),
              const SizedBox(height: 16),
              Text(Lang.t('dashboard', 'react_decline_title'), style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Hm.stone500)),
              const SizedBox(height: 8),
              Wrap(spacing: 8, runSpacing: 8, children: [for (final r in _declines) _option(r, w)]),
              if (err != null) Padding(padding: const EdgeInsets.only(top: 12), child: Text(err!, style: const TextStyle(color: Hm.red))),
              if (widget.current != null) Center(child: TextButton(onPressed: () => _pick(null), child: Text(Lang.t('dashboard', 'react_remove'), style: const TextStyle(color: Hm.stone500, fontWeight: FontWeight.w600)))),
            ]),
          );
        }),
      );
}

const _readBlue = Color(0xFF0284C7);

/// "2:11 PM"-style time in the member's own time zone; older messages get the date too.
String msgTime(Object? iso) {
  final d = DateTime.tryParse('${iso ?? ''}')?.toLocal();
  if (d == null) return '';
  final h = d.hour % 12 == 0 ? 12 : d.hour % 12;
  final time = '$h:${d.minute.toString().padLeft(2, '0')} ${d.hour < 12 ? 'AM' : 'PM'}';
  final n = DateTime.now();
  return num2(d.year == n.year && d.month == n.month && d.day == n.day ? time : '${d.day}/${d.month}/${d.year}, $time');
}

/// WhatsApp-style ticks: one = sent, two grey = delivered, two blue = read.
class Ticks extends StatelessWidget {
  final bool delivered, read;
  final double size;
  const Ticks({super.key, required this.delivered, required this.read, this.size = 17});
  @override
  Widget build(BuildContext context) => Icon(read || delivered ? Icons.done_all_rounded : Icons.done_rounded, size: size, color: read ? _readBlue : Hm.stone500);
}

String tickLabel({required bool delivered, required bool read}) => Lang.t('dashboard', read ? 'msg_read' : delivered ? 'msg_delivered' : 'msg_sent');

/// My last message to a member: ticks (sent, delivered, read) and their reaction.
/// Used in the compose sheet and on the profile.
class MyMessageStatus extends StatelessWidget {
  final Map<String, dynamic> last;
  const MyMessageStatus(this.last, {super.key});

  @override
  Widget build(BuildContext context) {
    final read = last['read_at'] != null, delivered = last['delivered'] == true;
    final r = last['reaction'] as String?;
    final dec = isDecline(r);
    final body = '${last['body'] ?? ''}'.trim();
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(12, 9, 12, 9),
      decoration: BoxDecoration(color: dec ? _rose50 : r != null ? Hm.emerald50 : read ? const Color(0xFFF0F9FF) : Hm.slate50, borderRadius: BorderRadius.circular(12)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(Lang.t('dashboard', 'msg_mine'), style: const TextStyle(fontSize: 12, color: Hm.stone500)),
        if (body.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 2), child: Text(body, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13.5, color: Color(0xFF334155), height: 1.35))),
        const SizedBox(height: 6),
        Row(children: [
          Ticks(delivered: delivered, read: read, size: 19),
          const SizedBox(width: 6),
          Flexible(child: Text(tickLabel(delivered: delivered, read: read), style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: read ? _readBlue : Hm.stone500))),
          Text('  ·  ${msgTime(last['read_at'] ?? last['created_at'])}', style: const TextStyle(fontSize: 12.5, color: Hm.stone500)),
        ]),
        if (r != null)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Text(Lang.t('dashboard', dec ? 'msg_declined' : 'msg_reacted').replaceAll(':reaction', reactionText(r)), style: TextStyle(fontSize: 14, height: 1.35, fontWeight: FontWeight.w700, color: reactionColor(r))),
          ),
      ]),
    );
  }
}

/// Profile page: the state of our messages, right below the name and action buttons.
class MessageStatusCard extends StatelessWidget {
  final Map<String, dynamic> status;
  final String name;
  final VoidCallback onCompose, onChanged;
  const MessageStatusCard(this.status, {super.key, required this.name, required this.onCompose, required this.onChanged});

  static bool has(Map<String, dynamic>? s) => s != null && (s['last'] != null || s['received'] != null);

  @override
  Widget build(BuildContext context) {
    String l(String k) => Lang.t('dashboard', k);
    final last = status['last'] as Map?;
    final rec = status['received'] as Map?;
    final mine = rec?['reaction'] as String?;
    void openChat() {
      tap();
      context.push('/chat/${status['conversation_id']}').then((_) => onChanged());
    }

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: Hm.primary200)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        if (last != null) MyMessageStatus(Map<String, dynamic>.from(last)),
        if (rec != null) ...[
          if (last != null) const SizedBox(height: 8),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.fromLTRB(12, 9, 12, 9),
            decoration: BoxDecoration(color: Hm.primary50, borderRadius: BorderRadius.circular(12)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(l('msg_theirs').replaceAll(':name', name), style: const TextStyle(fontSize: 12, color: Hm.stone500)),
              const SizedBox(height: 2),
              if (rec['body'] == null)
                GestureDetector(onTap: openChat, child: Text(l('msg_new'), style: const TextStyle(fontSize: 14, height: 1.4, fontWeight: FontWeight.w700, color: Hm.primary700)))
              else ...[
                Text('${rec['body']}'.trim(), maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13.5, color: Color(0xFF334155), height: 1.35)),
                if (mine != null) Padding(padding: const EdgeInsets.only(top: 6), child: Text(l('react_mine').replaceAll(':reaction', reactionText(mine)), style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: reactionColor(mine)))),
                const SizedBox(height: 8),
                ReactButton(messageId: rec['id'] as int, current: mine, onChanged: (_) => onChanged()),
              ],
            ]),
          ),
        ],
        const SizedBox(height: 10),
        Row(children: [
          Expanded(child: SolidButton(l('msg_send_again'), icon: Icons.mail_outline_rounded, color: Hm.primary700, height: 40, radius: 12, onTap: onCompose)),
          const SizedBox(width: 8),
          TextButton(onPressed: openChat, child: Text(l('msg_open_chat'), style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: Hm.primary700))),
        ]),
      ]),
    );
  }
}

class ReactButton extends StatelessWidget {
  final int messageId;
  final String? current;
  final ValueChanged<String?> onChanged;
  final bool quiet; // chat: small grey text, so the message itself stands out
  const ReactButton({super.key, required this.messageId, this.current, required this.onChanged, this.quiet = false});
  @override
  Widget build(BuildContext context) => GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => showReactionSheet(context, messageId: messageId, current: current, onChanged: onChanged),
        child: Container(
          padding: quiet ? const EdgeInsets.fromLTRB(4, 5, 6, 8) : const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
          decoration: quiet ? null : BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: Hm.primary200)),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            Icon(Icons.add_reaction_outlined, size: quiet ? 14 : 16, color: quiet ? Hm.stone500 : Hm.primary700),
            SizedBox(width: quiet ? 4 : 6),
            Text(Lang.t('dashboard', current == null ? 'react_btn' : 'react_change'), style: TextStyle(fontSize: quiet ? 11 : 12.5, fontWeight: quiet ? FontWeight.w400 : FontWeight.w700, color: quiet ? Hm.stone500 : Hm.primary700)),
          ]),
        ),
      );
}
