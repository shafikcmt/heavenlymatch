import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/live.dart';
import '../wizard/education_section.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';
import '../../widgets/profile_card.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});
  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  List<Map<String, dynamic>> rows = [];
  bool loading = true;
  String? err;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final r = await LiveNotif.list();
      if (mounted) {
        setState(() {
          rows = r;
          err = null;
        });
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => err = e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  IconData _icon(String t) => switch (t) {
        'message' => Icons.chat_bubble_outline_rounded,
        'interest' || 'interest_reminder' || 'interest_accepted' => Icons.favorite_border_rounded,
        'contact' || 'contact_request' => Icons.phone_outlined,
        'membership' || 'payment' => Icons.workspace_premium_outlined,
        _ => Icons.notifications_none_rounded,
      };

  String _ago(String? iso) {
    final d = iso == null ? null : DateTime.tryParse(iso)?.toLocal();
    if (d == null) return '';
    final n = DateTime.now().difference(d);
    if (n.inMinutes < 1) return isBn ? 'এইমাত্র' : 'just now';
    if (n.inHours < 1) return isBn ? '${num2(n.inMinutes)} মিনিট আগে' : '${n.inMinutes} min ago';
    if (n.inDays < 1) return isBn ? '${num2(n.inHours)} ঘণ্টা আগে' : '${n.inHours} h ago';
    return isBn ? '${num2(n.inDays)} দিন আগে' : '${n.inDays} d ago';
  }

  Future<void> _tap(Map<String, dynamic> n) async {
    tap();
    if (n['read'] != true) {
      try {
        await LiveNotif.read(n['id'] as int);
        if (mounted) setState(() => n['read'] = true);
      } catch (_) {}
    }
    if (!mounted) return;
    final type = '${n['type']}';
    final from = n['from'];
    final url = n['action_url'] as String?;
    if (url == '/contact-requests') {
      context.push('/contact-requests');
    } else if (url != null && url.startsWith('/profile/')) {
      context.push(url);
    } else if (type == 'message') {
      context.push('/chat/${from ?? ''}');
    } else if (type.startsWith('interest')) {
      context.push('/interests');
    } else if (from is String && from.startsWith('HM')) {
      context.push('/profile/$from');
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          title: Text(t('notifications')),
          actions: [
            if (rows.any((r) => r['read'] != true))
              TextButton(
                onPressed: () async {
                  try {
                    await LiveNotif.readAll();
                    if (mounted) setState(() => rows = [for (final r in rows) {...r, 'read': true}]);
                  } catch (_) {}
                },
                child: Text(isBn ? 'সব পড়া হয়েছে' : 'Mark all read'),
              ),
          ],
        ),
        body: loading
            ? const Center(child: CircularProgressIndicator())
            : err != null
                ? Center(child: Column(mainAxisSize: MainAxisSize.min, children: [Text(err!, style: const TextStyle(color: Hm.stone500)), const SizedBox(height: 8), OutlinedButton(onPressed: _load, child: Text(isBn ? 'আবার চেষ্টা করুন' : 'Retry'))]))
                : rows.isEmpty
                    ? Center(child: Text(isBn ? 'কোনো নোটিফিকেশন নেই' : 'No notifications', style: const TextStyle(color: Hm.stone500)))
                    : RefreshIndicator(
                        onRefresh: _load,
                        child: ListView.builder(
                          padding: const EdgeInsets.all(16),
                          itemCount: rows.length,
                          itemBuilder: (_, i) {
                            final n = rows[i];
                            final unread = n['read'] != true;
                            return GestureDetector(
                              onTap: () => _tap(n),
                              child: Container(
                                margin: const EdgeInsets.only(bottom: 10),
                                padding: const EdgeInsets.all(14),
                                decoration: BoxDecoration(color: unread ? Hm.primary50 : Colors.white, borderRadius: BorderRadius.circular(18), boxShadow: unread ? null : Hm.softShadow),
                                child: Row(children: [
                                  Container(
                                    width: 44,
                                    height: 44,
                                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14)),
                                    child: Icon(_icon('${n['type']}'), color: Hm.primary700),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                      Text('${n['title']}', style: TextStyle(fontWeight: unread ? FontWeight.w700 : FontWeight.w500, height: 1.35)),
                                      if ('${n['body'] ?? ''}'.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 2), child: Text('${n['body']}', style: const TextStyle(fontSize: 13, color: Hm.stone500, height: 1.35))),
                                      const SizedBox(height: 3),
                                      Text(_ago(n['created_at'] as String?), style: const TextStyle(fontSize: 12, color: Hm.slate500)),
                                    ]),
                                  ),
                                  if (unread) Container(width: 9, height: 9, decoration: const BoxDecoration(color: Hm.love600, shape: BoxShape.circle)),
                                ]),
                              ).animate().fadeIn(delay: (40 * i).ms).slideY(begin: .08, end: 0),
                            );
                          },
                        ),
                      ),
      );
}

class FavoritesScreen extends StatefulWidget {
  const FavoritesScreen({super.key});
  @override
  State<FavoritesScreen> createState() => _FavoritesScreenState();
}

class _FavoritesScreenState extends State<FavoritesScreen> {
  List<Member> list = [];
  bool loading = true;
  String? err;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final r = await LiveActions.shortlist();
      if (mounted) {
        setState(() {
          list = r;
          err = null;
        });
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => err = e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(t('favorites'))),
        body: loading
            ? const Center(child: CircularProgressIndicator())
            : err != null
                ? Center(child: Column(mainAxisSize: MainAxisSize.min, children: [Text(err!, style: const TextStyle(color: Hm.stone500)), const SizedBox(height: 8), OutlinedButton(onPressed: _load, child: Text(isBn ? 'আবার চেষ্টা করুন' : 'Retry'))]))
                : list.isEmpty
                    ? Center(child: Text(isBn ? 'শর্টলিস্ট খালি' : 'Your shortlist is empty', style: const TextStyle(color: Hm.stone500)))
                    : RefreshIndicator(
                        onRefresh: _load,
                        child: ListView.builder(
                          padding: const EdgeInsets.only(top: 8, bottom: 24),
                          itemCount: list.length,
                          itemBuilder: (_, i) => ProfileCard(list[i], index: i),
                        ),
                      ),
      );
}

class ContactHistoryScreen extends StatelessWidget {
  const ContactHistoryScreen({super.key});
  @override
  Widget build(BuildContext context) => DefaultTabController(
        length: 2,
        child: Scaffold(
          appBar: AppBar(
            title: Text(t('contact_history')),
            bottom: TabBar(
              labelColor: Hm.primary700,
              indicatorColor: Hm.primary700,
              tabs: [Tab(text: isBn ? 'আমি দেখেছি' : 'I viewed'), Tab(text: isBn ? 'আমার দেখেছেন' : 'Viewed mine')],
            ),
          ),
          body: const TabBarView(children: [_HistoryList('mine'), _HistoryList('viewers')]),
        ),
      );
}

class _HistoryList extends StatefulWidget {
  final String box;
  const _HistoryList(this.box);
  @override
  State<_HistoryList> createState() => _HistoryListState();
}

class _HistoryListState extends State<_HistoryList> with AutomaticKeepAliveClientMixin {
  List<Member> list = [];
  bool loading = true;
  String? err;
  @override
  bool get wantKeepAlive => true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      await EduData.load();
      final r = await LiveContact.history(widget.box);
      if (mounted) {
        setState(() {
          list = [for (final x in r) Live.fromCard({...x, 'is_premium': false, 'blurred': false, 'age': x['age'] ?? 0})];
          err = null;
        });
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => err = e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    if (loading) return const Center(child: CircularProgressIndicator());
    if (err != null) {
      return Center(child: Column(mainAxisSize: MainAxisSize.min, children: [Text(err!, style: const TextStyle(color: Hm.stone500)), const SizedBox(height: 8), OutlinedButton(onPressed: _load, child: Text(isBn ? 'আবার চেষ্টা করুন' : 'Retry'))]));
    }
    if (list.isEmpty) return Center(child: Text(isBn ? 'কিছু নেই' : 'Nothing here yet', style: const TextStyle(color: Hm.stone500)));
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.builder(padding: const EdgeInsets.only(top: 8, bottom: 24), itemCount: list.length, itemBuilder: (_, i) => ProfileCard(list[i], index: i, contacted: widget.box == 'mine')),
    );
  }
}

/// Requests others made to see MY contact details (private profiles).
class ContactRequestsScreen extends StatefulWidget {
  const ContactRequestsScreen({super.key});
  @override
  State<ContactRequestsScreen> createState() => _ContactRequestsScreenState();
}

class _ContactRequestsScreenState extends State<ContactRequestsScreen> {
  List<Map<String, dynamic>> rows = [];
  bool loading = true;
  String? err;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final r = await LiveContact.requests();
      if (mounted) {
        setState(() {
          rows = r;
          err = null;
        });
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => err = e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<void> _answer(Map<String, dynamic> r, bool ok) async {
    try {
      final msg = await LiveContact.respond(r['id'] as int, ok);
      if (mounted && msg.isNotEmpty) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
      await _load();
    } on ApiException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(isBn ? 'যোগাযোগের অনুরোধ' : 'Contact requests')),
        body: loading
            ? const Center(child: CircularProgressIndicator())
            : err != null
                ? Center(child: Column(mainAxisSize: MainAxisSize.min, children: [Text(err!, style: const TextStyle(color: Hm.stone500)), const SizedBox(height: 8), OutlinedButton(onPressed: _load, child: Text(isBn ? 'আবার চেষ্টা করুন' : 'Retry'))]))
                : rows.isEmpty
                    ? Center(child: Text(isBn ? 'কোনো অনুরোধ নেই' : 'No requests', style: const TextStyle(color: Hm.stone500)))
                    : RefreshIndicator(
                        onRefresh: _load,
                        child: ListView.builder(
                          padding: const EdgeInsets.all(16),
                          itemCount: rows.length,
                          itemBuilder: (_, i) {
                            final r = rows[i];
                            final p = Map<String, dynamic>.from(r['requester']);
                            final pending = r['status'] == 'pending';
                            final label = {'pending': isBn ? 'অপেক্ষমাণ' : 'Pending', 'approved': isBn ? 'অনুমোদিত' : 'Approved', 'rejected': isBn ? 'প্রত্যাখ্যাত' : 'Rejected'}[r['status']] ?? '${r['status']}';
                            return Container(
                              margin: const EdgeInsets.only(bottom: 10),
                              padding: const EdgeInsets.all(14),
                              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), boxShadow: Hm.softShadow),
                              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                Row(children: [
                                  Expanded(child: GestureDetector(onTap: () => context.push('/profile/${p['registration_id']}'), child: Text('${p['name']}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)))),
                                  Text(label, style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: pending ? Hm.amber500 : Hm.stone500)),
                                ]),
                                const SizedBox(height: 4),
                                Text([if (p['age'] != null) '${num2(p['age'])} ${isBn ? 'বছর' : 'yrs'}', p['occupation'], p['district']].where((x) => x != null && '$x'.isNotEmpty).join(' · '), style: const TextStyle(color: Hm.stone500, fontSize: 13)),
                                if (pending) ...[
                                  const SizedBox(height: 10),
                                  Row(children: [
                                    Expanded(child: SolidButton(isBn ? 'অনুমোদন' : 'Approve', color: Hm.emerald600, height: 44, onTap: () => _answer(r, true))),
                                    const SizedBox(width: 10),
                                    Expanded(child: OutlinedButton(onPressed: () => _answer(r, false), style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(44), foregroundColor: Hm.red, side: const BorderSide(color: Hm.red), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14))), child: Text(isBn ? 'প্রত্যাখ্যান' : 'Reject'))),
                                  ]),
                                ],
                              ]),
                            );
                          },
                        ),
                      ),
      );
}

class ReferralScreen extends StatelessWidget {
  const ReferralScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(t('referral'))),
        body: ListView(padding: const EdgeInsets.all(16), children: [
          Container(
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(gradient: Hm.loveGradient, borderRadius: BorderRadius.circular(26), boxShadow: [BoxShadow(color: Hm.love600.withValues(alpha: .3), blurRadius: 24, offset: const Offset(0, 12))]),
            child: Column(children: [
              const Icon(Icons.card_giftcard_rounded, size: 52, color: Colors.white),
              const SizedBox(height: 10),
              Text(t('refer_title'), style: const TextStyle(color: Colors.white, fontSize: 21, fontWeight: FontWeight.w700)),
              const SizedBox(height: 4),
              Text(isBn ? 'প্রতিটি সফল নিবন্ধনে কমিশন পান' : 'Earn commission on every signup', style: const TextStyle(color: Colors.white70)),
              const SizedBox(height: 18),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
                child: Row(children: [
                  Expanded(child: Text('SHAFIQ16', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, letterSpacing: 2, color: Hm.love600))),
                  TextButton(
                    onPressed: () {
                      Clipboard.setData(const ClipboardData(text: 'SHAFIQ16'));
                      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t('copy'))));
                    },
                    child: Text(t('copy')),
                  ),
                ]),
              ),
            ]),
          ),
          const SizedBox(height: 18),
          Row(children: [
            for (final s in [('৫', isBn ? 'আমন্ত্রিত' : 'Invited'), ('৩', isBn ? 'যোগ দিয়েছেন' : 'Joined'), ('৳৩০০', isBn ? 'আয়' : 'Earned')])
              Expanded(
                child: Container(
                  margin: const EdgeInsets.symmetric(horizontal: 4),
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), boxShadow: Hm.softShadow),
                  child: Column(children: [
                    Text(isBn ? s.$1 : s.$1.replaceAll('৫', '5').replaceAll('৩', '3').replaceAll('০', '0'), style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: Hm.primary700)),
                    Text(s.$2, style: const TextStyle(color: Hm.slate500, fontSize: 12.5)),
                  ]),
                ),
              ),
          ]),
        ]),
      );
}

class PhotosScreen extends StatelessWidget {
  const PhotosScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(t('my_photos'))),
        body: GridView.count(
          padding: const EdgeInsets.all(16),
          crossAxisCount: 2,
          mainAxisSpacing: 12,
          crossAxisSpacing: 12,
          children: [
            for (var i = 0; i < 3; i++) ClipRRect(borderRadius: BorderRadius.circular(20), child: Avatar(members[2 + i], size: 200, radius: 20)),
            Container(
              decoration: BoxDecoration(color: Hm.primary50, borderRadius: BorderRadius.circular(20), border: Border.all(color: Hm.primary200, width: 1.6)),
              child: const Icon(Icons.add_a_photo_outlined, size: 34, color: Hm.primary600),
            ),
          ],
        ),
      );
}

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});
  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  bool push = true, hide = false;
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(t('settings'))),
        body: ListView(padding: const EdgeInsets.all(16), children: [
          _group(t('language'), [
            Row(children: [
              for (final l in const [('bn', 'বাংলা'), ('en', 'English')])
                Expanded(
                  child: GestureDetector(
                    onTap: () {
                      tap();
                      lang.value = l.$1;
                    },
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 200),
                      margin: const EdgeInsets.only(right: 8),
                      padding: const EdgeInsets.symmetric(vertical: 13),
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: lang.value == l.$1 ? Hm.primary700 : Hm.slate50,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Text(l.$2, style: TextStyle(fontWeight: FontWeight.w700, color: lang.value == l.$1 ? Colors.white : Hm.ink)),
                    ),
                  ),
                ),
            ]),
          ]),
          _group(t('privacy'), [
            SwitchListTile(contentPadding: EdgeInsets.zero, value: hide, activeThumbColor: Hm.primary700, onChanged: (v) => setState(() => hide = v), title: Text(isBn ? 'আমার প্রোফাইল লুকান' : 'Hide my profile')),
            ListTile(contentPadding: EdgeInsets.zero, title: Text(isBn ? 'ব্লক করা তালিকা' : 'Blocked list'), trailing: const Icon(Icons.chevron_right_rounded)),
          ]),
          _group(t('notifications'), [
            SwitchListTile(contentPadding: EdgeInsets.zero, value: push, activeThumbColor: Hm.primary700, onChanged: (v) => setState(() => push = v), title: Text(isBn ? 'পুশ নোটিফিকেশন' : 'Push notifications')),
          ]),
          _group(t('help'), [
            ListTile(contentPadding: EdgeInsets.zero, title: Text(isBn ? 'গোপনীয়তা নীতি' : 'Privacy policy'), trailing: const Icon(Icons.chevron_right_rounded)),
            ListTile(contentPadding: EdgeInsets.zero, title: Text(isBn ? 'শর্তাবলী' : 'Terms'), trailing: const Icon(Icons.chevron_right_rounded)),
            ListTile(contentPadding: EdgeInsets.zero, title: Text(t('delete_account'), style: const TextStyle(color: Colors.red)), trailing: const Icon(Icons.chevron_right_rounded, color: Colors.red)),
          ]),
          const SizedBox(height: 10),
          Center(child: Text('HeavenlyMatch 1.0.0', style: const TextStyle(color: Hm.slate400, fontSize: 12.5))),
        ]),
      );

  Widget _group(String title, List<Widget> children) => Container(
        margin: const EdgeInsets.only(bottom: 14),
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), boxShadow: Hm.softShadow),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(title, style: const TextStyle(fontWeight: FontWeight.w700, color: Hm.primary700, fontSize: 15.5)),
          const SizedBox(height: 8),
          Material(type: MaterialType.transparency, child: Column(children: children)),
        ]),
      );
}
