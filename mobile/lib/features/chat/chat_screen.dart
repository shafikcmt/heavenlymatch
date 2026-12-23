import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/live.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';

class _Msg {
  final int id;
  final String text;
  final bool mine;
  _Msg(this.id, this.text, this.mine);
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
      final r = await LiveChat.thread(cid!);
      myId = '${r['my_id']}';
      final o = Map<String, dynamic>.from(r['other']);
      m = Live.fromCard({...o, 'age': 0, 'is_premium': false});
      offer = r['chat_offer'] == null ? null : Map<String, dynamic>.from(r['chat_offer']);
      msgs
        ..clear()
        ..addAll([for (final x in r['messages'] as List) _Msg(x['id'] as int, '${x['body']}', x['sender_id'] == myId)]);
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
      if (n.isNotEmpty && mounted) {
        setState(() => msgs.addAll([for (final x in n) _Msg(x['id'] as int, '${x['body']}', false)]));
        _toEnd();
      }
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
      ..addAll([for (final x in r['messages'] as List) _Msg(x['id'] as int, '${x['body']}', x['sender_id'] == myId)]));
    _toEnd();
  }

  Future<void> _gift() async {
    if (m == null) return;
    tap();
    List<Map<String, dynamic>> gifts;
    try {
      final r = await Api.get('/v1/gifts');
      gifts = [for (final g in r['gifts'] as List) Map<String, dynamic>.from(g)];
    } on ApiException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      return;
    }
    if (!mounted) return;
    final pick = await showModalBottomSheet<int>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (_) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(18),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(isBn ? 'উপহার পাঠান' : 'Send a gift', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
            const SizedBox(height: 4),
            Text(isBn ? 'যে উপহার আপনার আছে সেগুলো পাঠানো যায়। নতুন উপহার ওয়েবসাইট থেকে কিনুন।' : 'You can send gifts you own. Buy new ones on the website.', style: const TextStyle(color: Hm.stone500, fontSize: 13)),
            const SizedBox(height: 14),
            Wrap(spacing: 10, runSpacing: 10, children: [
              for (final g in gifts)
                GestureDetector(
                  onTap: (g['owned'] as int) > 0 ? () => Navigator.pop(context, g['id'] as int) : null,
                  child: Opacity(
                    opacity: (g['owned'] as int) > 0 ? 1 : .4,
                    child: Container(
                      width: 92,
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      decoration: BoxDecoration(color: Hm.bg, borderRadius: BorderRadius.circular(16), border: Border.all(color: Hm.line)),
                      child: Column(children: [
                        Text('${g['emoji']}', style: const TextStyle(fontSize: 30)),
                        const SizedBox(height: 4),
                        Text(isBn ? '${g['name_bn']}' : '${g['name_en']}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600)),
                        Text('× ${num2(g['owned'])}', style: const TextStyle(fontSize: 12, color: Hm.stone500)),
                      ]),
                    ),
                  ),
                ),
            ]),
          ]),
        ),
      ),
    );
    if (pick == null) return;
    setState(() => sending = true);
    try {
      await Api.post('/v1/compose/send', {'target_id': m!.id, 'gift_id': pick});
      await _reload();
    } on ApiException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    } finally {
      if (mounted) setState(() => sending = false);
    }
  }

  Future<void> _send(String s) async {
    s = s.trim();
    if (s.isEmpty || sending || cid == null) return;
    tap();
    setState(() => sending = true);
    try {
      final r = await LiveChat.send(cid!, s);
      _ctl.clear();
      if (mounted) setState(() => msgs.add(_Msg(r['id'] as int, '${r['body']}', true)));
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
                            itemBuilder: (_, i) => _Bubble(msgs[i]),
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
                        IconButton(onPressed: _gift, icon: const Icon(Icons.card_giftcard_rounded, color: Hm.love600)),
                        Expanded(
                          child: TextField(
                            controller: _ctl,
                            minLines: 1,
                            maxLines: 4,
                            maxLength: 2000,
                            buildCounter: (_, {required currentLength, required isFocused, maxLength}) => null,
                            decoration: InputDecoration(
                              hintText: t('type_message'),
                              contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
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
  const _Bubble(this.m);
  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: m.mine ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 4),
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
      ).animate().fadeIn(duration: 260.ms).slideY(begin: .2, end: 0).scale(begin: const Offset(.96, .96)),
    );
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
