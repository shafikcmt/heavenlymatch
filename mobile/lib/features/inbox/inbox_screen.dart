import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';

/// "বার্তা" — one white rounded panel: title, search, conversation rows.
class InboxScreen extends StatefulWidget {
  const InboxScreen({super.key});
  @override
  State<InboxScreen> createState() => _InboxScreenState();
}

class _InboxScreenState extends State<InboxScreen> {
  String q = '';
  @override
  Widget build(BuildContext context) {
    final list = conversations.where((c) => q.isEmpty || nameOf(c.with_).toLowerCase().contains(q.toLowerCase())).toList();
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 16, 16, 12),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(26), border: Border.all(color: Hm.line), boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: .03), blurRadius: 12, offset: const Offset(0, 4))]),
      clipBehavior: Clip.antiAlias,
      child: Column(children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(18, 18, 18, 12),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(t('inbox_title'), style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
            const SizedBox(height: 12),
            TextField(
              onChanged: (v) => setState(() => q = v),
              decoration: InputDecoration(
                hintText: t('search_chats'),
                hintStyle: const TextStyle(color: Hm.slate400),
                prefixIcon: const Icon(Icons.search_rounded, color: Hm.stone500),
                filled: true,
                fillColor: Hm.bg,
                contentPadding: const EdgeInsets.symmetric(vertical: 13),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: const BorderSide(color: Hm.line)),
                enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: const BorderSide(color: Hm.line)),
              ),
            ),
          ]),
        ),
        const Divider(height: 1, color: Hm.line),
        Expanded(
          child: list.isEmpty
              ? Center(child: Text(t('no_chats'), style: const TextStyle(color: Hm.slate400, fontSize: 15)))
              : ListView.separated(
                  padding: EdgeInsets.zero,
                  itemCount: list.length,
                  separatorBuilder: (_, _) => const Divider(height: 1, indent: 82, color: Hm.slate100),
                  itemBuilder: (_, i) {
                    final c = list[i];
                    return InkWell(
                      onTap: () {
                        tap();
                        context.push('/chat/${c.with_.id}');
                      },
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                        child: Row(children: [
                          Stack(children: [
                            Avatar(c.with_, size: 54, radius: 27, blurred: c.with_.mode == Mode.islamic),
                            if (c.with_.minsAgo < 5) Positioned(right: 0, bottom: 0, child: Container(width: 13, height: 13, decoration: BoxDecoration(color: Hm.emerald600, shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 2)))),
                          ]),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text(nameOf(c.with_), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
                              const SizedBox(height: 3),
                              Text(isBn ? c.lastBn : c.lastEn, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13.5, color: c.unread > 0 ? Hm.ink : Hm.stone500, fontWeight: c.unread > 0 ? FontWeight.w600 : FontWeight.w400)),
                            ]),
                          ),
                          Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                            Text(activeLabel(c.with_.minsAgo), style: const TextStyle(fontSize: 11.5, color: Hm.stone500)),
                            const SizedBox(height: 6),
                            if (c.locked)
                              const Icon(Icons.lock_rounded, size: 16, color: Hm.amber500)
                            else if (c.unread > 0)
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                                decoration: BoxDecoration(color: Hm.red, borderRadius: BorderRadius.circular(12)),
                                child: Text(num2(c.unread), style: const TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w700)),
                              )
                            else
                              const SizedBox(height: 16),
                          ]),
                        ]),
                      ),
                    ).animate().fadeIn(delay: (60 * i).ms).slideX(begin: .06, end: 0);
                  },
                ),
        ),
      ]),
    );
  }
}
