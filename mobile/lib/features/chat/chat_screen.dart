import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../../core/api.dart';
import 'compose_sheet.dart';
import 'message_status.dart';
import '../profile/profile_sections.dart' show Lang;
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/live.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';

class _Msg {
  final int id;
  final String text;
  final bool mine;
  final Object? at;
  bool read, delivered;
  String? reaction;
  _Msg(this.id, this.text, this.mine, {this.at, this.read = false, this.delivered = false, this.reaction});
  factory _Msg.from(Map x, String myId) => _Msg(x['id'] as int, '${x['body']}', x['sender_id'] == myId, at: x['created_at'], read: x['read_at'] != null, delivered: x['delivered'] == true, reaction: x['reaction'] as String?);
}

/// `id` is a conversation id, or a member registration id (HM…) which is resolved to one.
class ChatScreen extends StatefulWidget {
  final String id;
  const ChatScreen({super.key, required this.id});
  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _ctl = TextEditingController();
  final _sc = ScrollController();
  final List<_Msg> msgs = [];
  Member? m;
  int? cid;
  String myId = '';
  bool loading = true, sending = false;
  String? err;
  Map<String, dynamic>? offer;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _open();
  }

  @override
  void dispose() {
    _timer?.cancel();
    _ctl.dispose();
    _sc.dispose();
    super.dispose();
  }

  Future<void> _open() async {
    try {
      cid = int.tryParse(widget.id) ?? await LiveChat.idWith(widget.id);
      if (cid == null) {
        err = isBn ? 'এই সদস্যের সাথে এখনো কথোপকথন শুরু হয়নি। আগ্রহ গ্রহণ হলে চ্যাট চালু হবে।' : 'No conversation yet. Chat opens once an interest is accepted.';
        return;
      }
      await Lang.load();
      final r = await LiveChat.thread(cid!);
      myId = '${r['my_id']}';
      final o = Map<String, dynamic>.from(r['other']);
      m = Live.fromCard({...o, 'age': 0, 'is_premium': o['premium_tier'] != null});
      offer = r['chat_offer'] == null ? null : Map<String, dynamic>.from(r['chat_offer']);
      msgs
        ..clear()
        ..addAll([for (final x in r['messages'] as List) _Msg.from(x as Map, myId)]);
      _timer = Timer.periodic(const Duration(seconds: 5), (_) => _poll());
      _toEnd();
    } on ApiException catch (e) {
      err = e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message;
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<void> _poll() async {
    if (cid == null) return;
    try {
      final after = msgs.isEmpty ? 0 : msgs.last.id;
      final n = await LiveChat.poll(cid!, after);
      if (!mounted) return;
      final st = {for (final x in n.states) x['id'] as int: x};
      final changed = msgs.any((x) => st[x.id] != null && ((st[x.id]!['read_at'] != null) != x.read || (st[x.id]!['delivered'] == true) != x.delivered || st[x.id]!['reaction'] != x.reaction));
      if (n.messages.isEmpty && !changed) return;
      setState(() {
        for (final x in msgs) {
          final s = st[x.id];
          if (s == null) continue;
          x.read = s['read_at'] != null;
          x.delivered = s['delivered'] == true;
          x.reaction = s['reaction'] as String?;
        }
        msgs.addAll([for (final x in n.messages) _Msg.from(x, myId)]);
      });
      if (n.messages.isNotEmpty) _toEnd();
    } catch (_) {}
  }

  void _toEnd() => Future.delayed(const Duration(milliseconds: 80), () {
        if (_sc.hasClients) _sc.animateTo(_sc.position.maxScrollExtent + 120, duration: const Duration(milliseconds: 300), curve: Curves.easeOut);
      });

  Future<void> _reload() async {
    if (cid == null) return;
    final r = await LiveChat.thread(cid!);
    if (!mounted) return;
    setState(() => msgs
      ..clear()
      ..addAll([for (final x in r['messages'] as List) _Msg.from(x as Map, myId)]));
    _toEnd();
  }

  Future<void> _gift() async {
    if (m == null) return;
    tap();
    if (await showComposeSheet(context, m!)) await _reload();
  }

  Future<void> _send(String s) async {
    s = s.trim();
    if (s.isEmpty || sending || cid == null) return;
    tap();
    setState(() => sending = true);
    try {
      final r = await LiveChat.send(cid!, s);
      _ctl.clear();
      if (mounted) setState(() => msgs.add(_Msg(r['id'] as int, '${r['body']}', true, at: r['created_at'])));
      _toEnd();
    } on ApiException catch (e) {
      if (e.status == 402 && e.data is Map) {
        if (mounted) setState(() => offer = Map<String, dynamic>.from(e.data as Map));
      } else if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    } finally {
      if (mounted) setState(() => sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final quick = isBn
        ? ['আসসালামু আলাইকুম', 'আপনার বায়োডাটা ভালো লেগেছে', 'পরিবারকে জানাব', 'ধন্যবাদ']
        : ['Assalamu alaikum', 'I liked your biodata', 'I will inform my family', 'Thank you'];
    final mm = m;
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(icon: const Icon(Icons.arrow_back_rounded), onPressed: () => context.pop()),
        titleSpacing: 0,
        title: mm == null
            ? null
            : GestureDetector(
                onTap: () => context.push('/profile/${mm.id}'),
                child: Row(children: [
                  Avatar(mm, size: 40, radius: 20),
                  const SizedBox(width: 10),
                  Text(nameOf(mm), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                ]),
              ),
      ),
      body: loading
          ? const Center(child: CircularProgressIndicator())
          : err != null
              ? Center(child: Padding(padding: const EdgeInsets.all(24), child: Text(err!, textAlign: TextAlign.center, style: const TextStyle(color: Hm.stone500))))
              : Column(children: [
                  Expanded(
                    child: msgs.isEmpty
                        ? Center(child: Text(isBn ? 'প্রথম বার্তা পাঠান' : 'Send the first message', style: const TextStyle(color: Hm.stone500)))
                        : ListView.builder(
                            controller: _sc,
                            padding: const EdgeInsets.fromLTRB(14, 14, 14, 14),
                            itemCount: msgs.length,
                            itemBuilder: (_, i) => _Bubble(msgs[i], key: ValueKey(msgs[i].id), onReact: (r) => setState(() => msgs[i].reaction = r)),
                          ),
                  ),
                  if (offer != null)
                    _Offer('${offer!['message'] ?? t('chat_offer')}')
                  else ...[
                    SizedBox(
                      height: 40,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        itemCount: quick.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 8),
                        itemBuilder: (_, i) => ActionChip(
                          label: Text(quick[i], style: const TextStyle(fontSize: 13)),
                          backgroundColor: Hm.primary50,
                          side: BorderSide.none,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                          onPressed: () => _ctl.text = quick[i],
                        ),
                      ),
                    ),
                    Container(
                      padding: EdgeInsets.fromLTRB(12, 8, 8, 8 + MediaQuery.of(context).padding.bottom),
                      color: Colors.white,
                      child: Row(children: [
                        InkWell(
                          borderRadius: BorderRadius.circular(12),
                          onTap: _gift,
                          child: Padding(
                            padding: const EdgeInsets.fromLTRB(2, 2, 10, 2),
                            child: Column(mainAxisSize: MainAxisSize.min, children: [
                              const Icon(Icons.card_giftcard_rounded, size: 32, color: Hm.love600),
                              const SizedBox(height: 1),
                              Text(Lang.t('dashboard', 'compose_gift'), style: const TextStyle(fontSize: 10.5, height: 1.3, fontWeight: FontWeight.w600, color: Hm.love600)),
                            ]),
                          ),
                        ),
                        Expanded(
                          child: TextField(
                            controller: _ctl,
                            minLines: 1,
                            maxLines: 4,
                            maxLength: 2000,
                            buildCounter: (_, {required currentLength, required isFocused, maxLength}) => null,
                            style: const TextStyle(fontSize: 15),
                            decoration: InputDecoration(
                              isDense: true,
                              hintText: t('type_message'),
                              hintStyle: const TextStyle(fontSize: 15, color: Hm.stone500),
                              contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
                              focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(26), borderSide: const BorderSide(color: Hm.primary600, width: 1.4)),
                              border: OutlineInputBorder(borderRadius: BorderRadius.circular(26), borderSide: const BorderSide(color: Hm.slate200)),
                              enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(26), borderSide: const BorderSide(color: Hm.slate200)),
                            ),
                          ),
                        ),
                        const SizedBox(width: 6),
                        GestureDetector(
                          onTap: () => _send(_ctl.text),
                          child: Container(
                            width: 48,
                            height: 48,
                            decoration: const BoxDecoration(gradient: Hm.brandGradient, shape: BoxShape.circle),
                            child: sending ? const Padding(padding: EdgeInsets.all(14), child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Icon(Icons.send_rounded, color: Colors.white, size: 21),
                          ),
                        ),
                      ]),
                    ),
                  ],
                ]),
    );
  }
}

class _Bubble extends StatelessWidget {
  final _Msg m;
  final ValueChanged<String?> onReact;
  const _Bubble(this.m, {super.key, required this.onReact});
  @override
  Widget build(BuildContext context) {
    final r = m.reaction;
    final bubble = GestureDetector(
      onLongPress: m.mine ? null : () => showReactionSheet(context, messageId: m.id, current: r, onChanged: onReact),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * .78),
        decoration: BoxDecoration(
          gradient: m.mine ? Hm.brandGradient : null,
          color: m.mine ? null : Colors.white,
          borderRadius: BorderRadius.only(
            topLeft: const Radius.circular(20),
            topRight: const Radius.circular(20),
            bottomLeft: Radius.circular(m.mine ? 20 : 5),
            bottomRight: Radius.circular(m.mine ? 5 : 20),
          ),
          boxShadow: m.mine ? null : Hm.softShadow,
        ),
        child: Text(m.text, style: TextStyle(fontSize: 15, height: 1.35, color: m.mine ? Colors.white : Hm.ink)),
      ),
    );
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Column(crossAxisAlignment: m.mine ? CrossAxisAlignment.end : CrossAxisAlignment.start, children: [
        bubble,
        if (r != null) Padding(padding: const EdgeInsets.fromLTRB(4, 4, 4, 0), child: Text(reactionText(r), style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: reactionColor(r)))),
        if (m.mine)
          Padding(
            padding: const EdgeInsets.fromLTRB(4, 3, 4, 0),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              Text(msgTime(m.at), style: const TextStyle(fontSize: 11.5, color: Hm.stone500)),
              const SizedBox(width: 4),
              Semantics(label: tickLabel(delivered: m.delivered, read: m.read), child: Ticks(delivered: m.delivered, read: m.read)),
            ]),
          )
        else
          Row(mainAxisSize: MainAxisSize.min, children: [
            ReactButton(messageId: m.id, current: r, onChanged: onReact, quiet: true),
            const SizedBox(width: 6),
            Text(msgTime(m.at), style: const TextStyle(fontSize: 11.5, color: Hm.stone500)),
          ]),
      ]),
    ).animate().fadeIn(duration: 260.ms).slideY(begin: .2, end: 0).scale(begin: const Offset(.96, .96));
  }
}

class _Offer extends StatelessWidget {
  final String message;
  const _Offer(this.message);
  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.fromLTRB(16, 16, 16, 16 + MediaQuery.of(context).padding.bottom),
      decoration: BoxDecoration(
        color: const Color(0xFFFFF8E1),
        border: const Border(top: BorderSide(color: Color(0xFFFDE68A))),
        boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: .05), blurRadius: 12, offset: const Offset(0, -4))],
      ),
      child: Row(children: [
        const Icon(Icons.info_outline_rounded, color: Hm.amber500),
        const SizedBox(width: 10),
        Expanded(child: Text('$message\n${isBn ? 'চ্যাট কুপন/প্যাকেজ কেনা পরের ধাপে অ্যাপে আসবে — আপাতত ওয়েবসাইট থেকে কিনুন।' : 'Buying a chat pass is coming to the app — for now use the website.'}', style: const TextStyle(fontSize: 13.5, height: 1.4, color: Color(0xFF78350F)))),
      ]),
    );
  }
}
