import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';

class _Msg {
  final String text;
  final bool mine;
  final String? gift;
  _Msg(this.text, this.mine, {this.gift});
}

class ChatScreen extends StatefulWidget {
  final String id;
  const ChatScreen({super.key, required this.id});
  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _ctl = TextEditingController();
  final _sc = ScrollController();
  late Member m;
  late bool locked;
  final List<_Msg> msgs = [];

  @override
  void initState() {
    super.initState();
    m = members.firstWhere((e) => e.id == widget.id, orElse: () => members.first);
    locked = conversations.any((c) => c.with_.id == m.id && c.locked);
    msgs.addAll([
      _Msg(isBn ? 'আসসালামু আলাইকুম, আপনার বায়োডাটা দেখলাম।' : 'Assalamu alaikum, I saw your biodata.', false),
      if (!locked) _Msg(isBn ? 'ওয়ালাইকুম আসসালাম। জি, আপনার প্রোফাইলও ভালো লেগেছে।' : 'Wa alaikum assalam. Yes, I liked your profile too.', true),
    ]);
  }

  void _send(String s, {String? gift}) {
    if (s.trim().isEmpty && gift == null) return;
    tap();
    setState(() => msgs.add(_Msg(s, true, gift: gift)));
    _ctl.clear();
    Future.delayed(const Duration(milliseconds: 80), () {
      if (_sc.hasClients) _sc.animateTo(_sc.position.maxScrollExtent + 120, duration: const Duration(milliseconds: 300), curve: Curves.easeOut);
    });
  }

  @override
  Widget build(BuildContext context) {
    final quick = isBn
        ? ['আসসালামু আলাইকুম', 'আপনার বায়োডাটা ভালো লেগেছে', 'পরিবারকে জানাব', 'ধন্যবাদ']
        : ['Assalamu alaikum', 'I liked your biodata', 'I will inform my family', 'Thank you'];
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(icon: const Icon(Icons.arrow_back_rounded), onPressed: () => context.pop()),
        titleSpacing: 0,
        title: GestureDetector(
          onTap: () => context.push('/profile/${m.id}'),
          child: Row(children: [
            Avatar(m, size: 40, radius: 20, blurred: m.mode == Mode.islamic),
            const SizedBox(width: 10),
            Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(nameOf(m), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
              Text(activeLabel(m.minsAgo), style: TextStyle(fontSize: 11.5, color: m.minsAgo < 5 ? Hm.emerald600 : Hm.slate500)),
            ]),
          ]),
        ),
        actions: [IconButton(onPressed: () {}, icon: const Icon(Icons.more_vert_rounded))],
      ),
      body: Column(children: [
        Expanded(
          child: ListView.builder(
            controller: _sc,
            padding: const EdgeInsets.fromLTRB(14, 14, 14, 14),
            itemCount: msgs.length,
            itemBuilder: (_, i) => _Bubble(msgs[i]),
          ),
        ),
        if (locked) _Offer(onBuy: () => setState(() => locked = false)) else ...[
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
            padding: EdgeInsets.fromLTRB(8, 8, 8, 8 + MediaQuery.of(context).padding.bottom),
            color: Colors.white,
            child: Row(children: [
              IconButton(
                onPressed: () => _giftSheet(),
                icon: const Icon(Icons.card_giftcard_rounded, color: Hm.love600),
              ),
              Expanded(
                child: TextField(
                  controller: _ctl,
                  minLines: 1,
                  maxLines: 4,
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
                  child: const Icon(Icons.send_rounded, color: Colors.white, size: 21),
                ),
              ),
            ]),
          ),
        ],
      ]),
    );
  }

  void _giftSheet() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
      builder: (_) => Padding(
        padding: const EdgeInsets.all(20),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(t('send_gift'), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
          const SizedBox(height: 16),
          GridView.count(
            shrinkWrap: true,
            crossAxisCount: 4,
            mainAxisSpacing: 12,
            crossAxisSpacing: 12,
            childAspectRatio: .78,
            physics: const NeverScrollableScrollPhysics(),
            children: [
              for (final g in gifts)
                GestureDetector(
                  onTap: () {
                    Navigator.pop(context);
                    _send('', gift: g.emoji);
                  },
                  child: Container(
                    decoration: BoxDecoration(color: Hm.love50, borderRadius: BorderRadius.circular(18)),
                    child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                      Text(g.emoji, style: const TextStyle(fontSize: 34)),
                      const SizedBox(height: 4),
                      Text(isBn ? g.nameBn : g.nameEn, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                      const SizedBox(height: 3),
                      g.owned > 0
                          ? Text('${t('gift_owned')} ${num2(g.owned)}', style: const TextStyle(fontSize: 10.5, color: Hm.emerald700, fontWeight: FontWeight.w700))
                          : Text('${t('buy')} ৳${num2(g.price)}', style: const TextStyle(fontSize: 10.5, color: Hm.love600, fontWeight: FontWeight.w700)),
                    ]),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 10),
        ]),
      ),
    );
  }
}

class _Bubble extends StatelessWidget {
  final _Msg m;
  const _Bubble(this.m);
  @override
  Widget build(BuildContext context) {
    final big = m.gift != null;
    return Align(
      alignment: m.mine ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 4),
        padding: big ? const EdgeInsets.all(10) : const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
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
        child: big
            ? Text(m.gift!, style: const TextStyle(fontSize: 56))
            : Text(m.text, style: TextStyle(fontSize: 15, height: 1.35, color: m.mine ? Colors.white : Hm.ink)),
      ).animate().fadeIn(duration: 260.ms).slideY(begin: .2, end: 0).scale(begin: const Offset(.96, .96)),
    );
  }
}

class _Offer extends StatelessWidget {
  final VoidCallback onBuy;
  const _Offer({required this.onBuy});
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.fromLTRB(16, 16, 16, 16 + MediaQuery.of(context).padding.bottom),
      decoration: BoxDecoration(
        color: const Color(0xFFFFF8E1),
        border: const Border(top: BorderSide(color: Color(0xFFFDE68A))),
        boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: .05), blurRadius: 12, offset: const Offset(0, -4))],
      ),
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        Row(children: [
          const Icon(Icons.info_outline_rounded, color: Hm.amber500),
          const SizedBox(width: 10),
          Expanded(child: Text(t('chat_offer'), style: const TextStyle(fontSize: 13.5, height: 1.4, color: Color(0xFF78350F)))),
        ]),
        const SizedBox(height: 12),
        GradientButton(t('buy_chat_pass'), height: 48, gradient: const LinearGradient(colors: [Hm.amber500, Color(0xFFB45309)]), onTap: onBuy),
      ]),
    );
  }
}
