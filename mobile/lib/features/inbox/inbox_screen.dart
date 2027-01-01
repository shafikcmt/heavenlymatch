import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../chat/message_status.dart' show Ticks;
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../core/api.dart';
import '../../data/live.dart';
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
  List<Map<String, dynamic>> rows = [];
  String myId = '';
  bool loading = true;
  String? err;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final r = await LiveChat.conversations();
      if (mounted) {
        setState(() {
          rows = r.rows;
          myId = r.myId;
          err = null;
        });
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => err = e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Member _m(Map<String, dynamic> c) {
    final o = Map<String, dynamic>.from(c['other'] ?? {});
    return Live.fromCard({...o, 'age': 0, 'is_premium': o['premium_tier'] != null, 'blurred': false});
  }

  String _ago(String? iso) {
    final d = iso == null ? null : DateTime.tryParse(iso)?.toLocal();
    if (d == null) return '';
    final n = DateTime.now().difference(d);
    if (n.inMinutes < 1) return isBn ? 'এইমাত্র' : 'now';
    if (n.inHours < 1) return isBn ? '${num2(n.inMinutes)} মি.' : '${n.inMinutes}m';
    if (n.inDays < 1) return isBn ? '${num2(n.inHours)} ঘ.' : '${n.inHours}h';
    return isBn ? '${num2(n.inDays)} দিন' : '${n.inDays}d';
  }

  @override
  Widget build(BuildContext context) {
    final list = rows.where((c) => q.isEmpty || '${(c['other'] as Map?)?['name']}'.toLowerCase().contains(q.toLowerCase())).toList();
    return Container(
      margin: const EdgeInsets.only(top: 8),
      decoration: BoxDecoration(color: Colors.white, border: Border.symmetric(horizontal: BorderSide(color: Hm.line))),
      clipBehavior: Clip.antiAlias,
      child: Column(children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(14, 16, 14, 12),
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
          child: loading
              ? const Center(child: CircularProgressIndicator())
              : err != null
                  ? Center(child: Column(mainAxisSize: MainAxisSize.min, children: [Text(err!, style: const TextStyle(color: Hm.stone500)), const SizedBox(height: 8), OutlinedButton(onPressed: _load, child: Text(isBn ? 'আবার চেষ্টা করুন' : 'Retry'))]))
                  : list.isEmpty
              ? Center(child: Text(t('no_chats'), style: const TextStyle(color: Hm.slate400, fontSize: 15)))
              : RefreshIndicator(onRefresh: _load, child: ListView.separated(
                  padding: EdgeInsets.zero,
                  itemCount: list.length,
                  separatorBuilder: (_, _) => const Divider(height: 1, indent: 82, color: Hm.slate100),
                  itemBuilder: (_, i) {
                    final c = list[i];
                    final w = _m(c);
                    final last = c['last_message'] as Map?;
                    final unread = (c['unread_count'] ?? 0) as int;
                    return InkWell(
                      onTap: () async {
                        tap();
                        await context.push('/chat/${c['id']}');
                        _load();
                      },
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                        child: Row(children: [
                          Stack(children: [
                            Avatar(w, size: 54, radius: 27),
                                          ]),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text(w.nameBn.isEmpty ? '${(c['other'] as Map?)?['name']}' : nameOf(w), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
                              const SizedBox(height: 3),
                              Row(children: [
                                if (last != null && last['sender_id'] == '${Api.me?['registration_id']}') ...[Ticks(delivered: last['delivered'] == true, read: last['read_at'] != null, size: 16), const SizedBox(width: 4)],
                                Expanded(child: Text('${last?['body'] ?? ''}', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13.5, color: unread > 0 ? Hm.ink : Hm.stone500, fontWeight: unread > 0 ? FontWeight.w600 : FontWeight.w400))),
                              ]),
                            ]),
                          ),
                          Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                            Text(_ago(last?['created_at'] as String? ?? c['updated_at'] as String?), style: const TextStyle(fontSize: 11.5, color: Hm.stone500)),
                            const SizedBox(height: 6),
                            if (unread > 0)
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                                decoration: BoxDecoration(color: Hm.red, borderRadius: BorderRadius.circular(12)),
                                child: Text(num2(unread), style: const TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w700)),
                              )
                            else
                              const SizedBox(height: 16),
                          ]),
                        ]),
                      ),
                    ).animate().fadeIn(delay: (60 * i).ms).slideX(begin: .06, end: 0);
                  },
                )),
        ),
      ]),
    );
  }
}
