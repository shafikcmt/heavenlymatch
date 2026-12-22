import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';

class InboxScreen extends StatefulWidget {
  const InboxScreen({super.key});
  @override
  State<InboxScreen> createState() => _InboxScreenState();
}

class _InboxScreenState extends State<InboxScreen> {
  int tab = 0;
  @override
  Widget build(BuildContext context) {
    final tabs = ['tab_chats', 'tab_interests', 'tab_requests'];
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 14, 20, 12),
            child: Row(children: [Text(t('inbox_title'), style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w700))]),
          ),
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 16),
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(color: Hm.slate100, borderRadius: BorderRadius.circular(16)),
            child: Row(children: [
              for (var i = 0; i < tabs.length; i++)
                Expanded(
                  child: GestureDetector(
                    onTap: () {
                      tap();
                      setState(() => tab = i);
                    },
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 220),
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: tab == i ? Colors.white : Colors.transparent,
                        borderRadius: BorderRadius.circular(12),
                        boxShadow: tab == i ? Hm.softShadow : null,
                      ),
                      child: Text(t(tabs[i]), style: TextStyle(fontWeight: FontWeight.w700, color: tab == i ? Hm.primary700 : Hm.slate500)),
                    ),
                  ),
                ),
            ]),
          ),
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 24),
              itemCount: conversations.length,
              itemBuilder: (_, i) {
                final c = conversations[i];
                return GestureDetector(
                  onTap: () {
                    tap();
                    context.push('/chat/${c.with_.id}');
                  },
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), boxShadow: Hm.softShadow),
                    child: Row(children: [
                      Avatar(c.with_, size: 56, radius: 28, blurred: c.with_.mode == Mode.islamic),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Row(children: [
                            Flexible(child: Text(nameOf(c.with_), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16))),
                            const SizedBox(width: 6),
                            if (c.with_.minsAgo < 5) Container(width: 8, height: 8, decoration: const BoxDecoration(color: Hm.emerald600, shape: BoxShape.circle)),
                          ]),
                          const SizedBox(height: 3),
                          Text(isBn ? c.lastBn : c.lastEn, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13.5, color: c.unread > 0 ? Hm.ink : Hm.slate500, fontWeight: c.unread > 0 ? FontWeight.w600 : FontWeight.w400)),
                        ]),
                      ),
                      Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                        Text(activeLabel(c.with_.minsAgo), style: const TextStyle(fontSize: 11.5, color: Hm.slate500)),
                        const SizedBox(height: 6),
                        if (c.locked) const Icon(Icons.lock_rounded, size: 16, color: Hm.amber500)
                        else if (c.unread > 0)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                            decoration: BoxDecoration(color: Hm.primary700, borderRadius: BorderRadius.circular(12)),
                            child: Text(num2(c.unread), style: const TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w700)),
                          ),
                      ]),
                    ]),
                  ),
                ).animate().fadeIn(delay: (60 * i).ms).slideX(begin: .08, end: 0);
              },
            ),
          ),
        ]),
      ),
    );
  }
}
