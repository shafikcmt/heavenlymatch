import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:share_plus/share_plus.dart';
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
            IconButton(tooltip: t('who_viewed'), onPressed: () => context.push('/who-viewed'), icon: const Icon(Icons.visibility_outlined)),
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
  final int tab;
  const ContactHistoryScreen({super.key, this.tab = 0});
  @override
  Widget build(BuildContext context) => DefaultTabController(
        length: 2,
        initialIndex: tab.clamp(0, 1),
        child: Scaffold(
          appBar: AppBar(
            title: Text(t('contact_history')),
            bottom: TabBar(
              labelColor: Hm.primary700,
              indicatorColor: Hm.primary700,
              tabs: [Tab(text: isBn ? 'আমি যোগাযোগ করেছি' : 'I contacted'), Tab(text: isBn ? 'আমার সাথে যোগাযোগ করেছে' : 'Contacted me')],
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

class ReferralScreen extends StatefulWidget {
  const ReferralScreen({super.key});
  @override
  State<ReferralScreen> createState() => _ReferralScreenState();
}

class _ReferralScreenState extends State<ReferralScreen> {
  Map<String, dynamic>? d;
  String? err;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final r = await Api.get('/v1/referral');
      if (mounted) setState(() { d = Map<String, dynamic>.from(r); err = null; });
    } on ApiException catch (e) {
      if (mounted) setState(() => err = e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message);
    }
  }

  String _dg(Object v) => isBn ? '$v'.replaceAllMapped(RegExp(r'\d'), (m) => '০১২৩৪৫৬৭৮৯'[int.parse(m[0]!)]) : '$v';
  String _money(dynamic v) => '৳${_dg(num2((num.tryParse('$v') ?? 0).round()))}';
  void _copy(String v) {
    Clipboard.setData(ClipboardData(text: v));
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(isBn ? 'কপি হয়েছে' : 'Copied')));
  }

  @override
  Widget build(BuildContext context) {
    final x = d;
    return Scaffold(
      appBar: AppBar(title: Text(t('referral'))),
      body: x == null
          ? Center(child: err != null ? Padding(padding: const EdgeInsets.all(24), child: Text(err!, style: const TextStyle(color: Hm.stone500))) : const CircularProgressIndicator())
          : RefreshIndicator(onRefresh: _load, child: _body(x)),
    );
  }

  Widget _body(Map<String, dynamic> x) {
    final code = '${x['code']}', link = '${x['link']}';
    final tot = Map<String, dynamic>.from(x['totals'] ?? {});
    final members = [for (final m in (x['members'] as List? ?? [])) Map<String, dynamic>.from(m)];
    final earned = num.tryParse('${tot['earned'] ?? 0}') ?? 0, paid = num.tryParse('${tot['paid'] ?? 0}') ?? 0;
    final enabled = x['enabled'] == true;
    return ListView(padding: const EdgeInsets.all(16), children: [
      Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(gradient: Hm.loveGradient, borderRadius: BorderRadius.circular(26), boxShadow: [BoxShadow(color: Hm.love600.withValues(alpha: .3), blurRadius: 24, offset: const Offset(0, 10))]),
        child: Column(children: [
          const Icon(Icons.card_giftcard_rounded, size: 46, color: Colors.white),
          const SizedBox(height: 8),
          Text(isBn ? 'রেফারেলের মাধ্যমে আয় করুন' : 'Earn with referrals', style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          Text(
            enabled
                ? (isBn ? 'আপনার কোড বা লিংক দিয়ে কেউ প্রোফাইল তৈরি করে সদস্যপদ নিলে সদস্যপদের মূল্যের ${_dg(x['percent'])}% আপনি আয় করবেন।' : 'When someone creates a profile with your code or link and buys a membership, you earn ${x['percent']}% of the price.')
                : (isBn ? 'রেফারেল প্রোগ্রাম এখন বন্ধ আছে।' : 'The referral programme is currently paused.'),
            textAlign: TextAlign.center,
            style: const TextStyle(color: Colors.white, height: 1.5, fontSize: 13.5),
          ),
          const SizedBox(height: 16),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
            child: Row(children: [
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(isBn ? 'আপনার রেফার কোড' : 'Your referral code', style: const TextStyle(fontSize: 12, color: Hm.slate500)),
                Text(code, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800, letterSpacing: 2, color: Hm.love600)),
              ])),
              TextButton(onPressed: () => _copy(code), child: Text(isBn ? 'কোড কপি' : 'Copy code')),
            ]),
          ),
          const SizedBox(height: 10),
          Row(children: [
            Expanded(child: OutlinedButton.icon(onPressed: () => _copy(link), icon: const Icon(Icons.link_rounded, size: 18), label: Text(isBn ? 'লিংক কপি' : 'Copy link'), style: OutlinedButton.styleFrom(foregroundColor: Colors.white, side: const BorderSide(color: Colors.white70), minimumSize: const Size(0, 46)))),
            const SizedBox(width: 10),
            Expanded(child: OutlinedButton.icon(onPressed: () => SharePlus.instance.share(ShareParams(text: isBn ? 'হেভেনলি ম্যাচে বিয়ের জন্য প্রোফাইল তৈরি করুন — আমার রেফার কোড: $code\n$link' : 'Create your matrimony profile on HeavenlyMatch — my referral code: $code\n$link')), icon: const Icon(Icons.share_outlined, size: 18), label: Text(isBn ? 'শেয়ার করুন' : 'Share'), style: OutlinedButton.styleFrom(foregroundColor: Colors.white, side: const BorderSide(color: Colors.white70), minimumSize: const Size(0, 46)))),
          ]),
        ]),
      ),
      const SizedBox(height: 12),
      Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(color: const Color(0xFFFFFBEB), borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFFDE68A))),
        child: Text(
          isBn ? 'গুরুত্বপূর্ণ: আয় গণনা হবে শুধু তখনই যখন নতুন সদস্য আপনার লিংকে ক্লিক করে অথবা রেজিস্ট্রেশনের সময় আপনার কোড দেয়। প্রোফাইল তৈরির পর কোড যুক্ত করা যায় না।' : 'Important: earnings count only when the new member signs up through your link or enters your code during registration. A code cannot be added after the profile is created.',
          style: const TextStyle(color: Color(0xFF78350F), fontSize: 13, height: 1.5),
        ),
      ),
      const SizedBox(height: 14),
      Row(children: [
        for (final s in [(Icons.groups_outlined, isBn ? 'রেফার করেছেন' : 'Referred', _dg(tot['referred'] ?? 0)), (Icons.verified_outlined, isBn ? 'সদস্য হয়েছেন' : 'Became members', _dg(tot['members'] ?? 0)), (Icons.account_balance_wallet_outlined, isBn ? 'মোট আয়' : 'Total earned', _money(earned))])
          Expanded(
            child: Container(
              margin: const EdgeInsets.symmetric(horizontal: 4),
              padding: const EdgeInsets.symmetric(vertical: 14),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), boxShadow: Hm.softShadow),
              child: Column(children: [
                Icon(s.$1, size: 20, color: Hm.primary700),
                const SizedBox(height: 4),
                Text(s.$3, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: Hm.primary700)),
                Text(s.$2, textAlign: TextAlign.center, style: const TextStyle(color: Hm.slate500, fontSize: 12)),
              ]),
            ),
          ),
      ]),
      const SizedBox(height: 8),
      Center(child: Text('${isBn ? 'পরিশোধ হয়েছে' : 'Paid out'}: ${_money(paid)} · ${isBn ? 'বাকি' : 'Pending'}: ${_money(earned - paid)}', style: const TextStyle(color: Hm.slate500, fontSize: 12.5))),
      const SizedBox(height: 14),
      Container(
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), boxShadow: Hm.softShadow),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Padding(padding: const EdgeInsets.all(14), child: Text(isBn ? 'যাদের রেফার করেছেন' : 'Members you referred', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15))),
          if (members.isEmpty)
            Padding(padding: const EdgeInsets.fromLTRB(14, 6, 14, 22), child: Center(child: Text(isBn ? 'এখনো কেউ আপনার কোডে যুক্ত হননি।' : 'Nobody has joined with your code yet.', style: const TextStyle(color: Hm.slate400))))
          else
            for (final m in members)
              ListTile(
                title: Text('${m['name']}', style: const TextStyle(fontWeight: FontWeight.w600)),
                subtitle: Text('${m['registration_id']} · ${m['joined_at'] ?? ''}'),
                trailing: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.end, children: [
                  Text(m['is_member'] == true ? (isBn ? 'সদস্য হয়েছেন' : 'Member') : (isBn ? 'এখনো সদস্য নয়' : 'Not yet a member'), style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: m['is_member'] == true ? const Color(0xFF059669) : Hm.slate400)),
                  if ((num.tryParse('${m['commission']}') ?? 0) > 0) Text('+${_money(m['commission'])}', style: const TextStyle(fontWeight: FontWeight.w800, color: Hm.primary700)),
                ]),
              ),
        ]),
      ),
    ]);
  }
}

class PhotosScreen extends StatefulWidget {
  const PhotosScreen({super.key});
  @override
  State<PhotosScreen> createState() => _PhotosScreenState();
}

class _PhotosScreenState extends State<PhotosScreen> {
  List<Map<String, dynamic>> photos = [];
  List<Map<String, dynamic>> requests = [];
  String visibility = 'members_only';
  int max = 6;
  bool loading = true, busy = false;
  String? err;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final r = await Api.get('/v1/photos');
      if (mounted) {
        setState(() {
          photos = [for (final x in r['photos'] as List) Map<String, dynamic>.from(x)];
          requests = [for (final x in (r['requests'] as List? ?? [])) Map<String, dynamic>.from(x)];
          visibility = '${r['visibility'] ?? 'members_only'}';
          max = (r['max'] ?? 6) as int;
          err = null;
        });
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => err = e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  void _snack(String m) {
    if (m.isNotEmpty && mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(m)));
  }

  Future<void> _run(Future<dynamic> Function() f) async {
    setState(() => busy = true);
    try {
      final r = await f();
      if (r is Map) _snack('${r['message'] ?? ''}');
      await _load();
    } on ApiException catch (e) {
      _snack(e.message);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> _add() async {
    final f = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 2400, imageQuality: 88);
    if (f == null) return;
    final bytes = await f.readAsBytes();
    await _run(() => Api.upload('/v1/photos', 'photo', bytes, f.name));
  }

  @override
  Widget build(BuildContext context) {
    final vis = [('public', isBn ? 'সবার জন্য' : 'Public'), ('members_only', isBn ? 'শুধু সদস্য' : 'Members only'), ('blurred', isBn ? 'ঝাপসা' : 'Blurred')];
    return Scaffold(
      appBar: AppBar(title: Text(t('my_photos'))),
      body: loading
          ? const Center(child: CircularProgressIndicator())
          : err != null
              ? Center(child: Column(mainAxisSize: MainAxisSize.min, children: [Text(err!, style: const TextStyle(color: Hm.stone500)), const SizedBox(height: 8), OutlinedButton(onPressed: _load, child: Text(isBn ? 'আবার চেষ্টা করুন' : 'Retry'))]))
              : ListView(padding: const EdgeInsets.all(16), children: [
                  if (requests.isNotEmpty) ...[
                    Text(isBn ? 'ছবি দেখার অনুরোধ' : 'Photo requests', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                    const SizedBox(height: 8),
                    for (final q in requests)
                      Container(
                        margin: const EdgeInsets.only(bottom: 8),
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(color: Hm.primary50, borderRadius: BorderRadius.circular(14)),
                        child: Row(children: [
                          Expanded(child: Text('${q['requester_name']}', style: const TextStyle(fontWeight: FontWeight.w700))),
                          TextButton(onPressed: busy ? null : () => _run(() => Api.post('/v1/photos/requests/${q['id']}/respond', {'action': 'denied'})), child: Text(isBn ? 'না' : 'Deny')),
                          FilledButton(onPressed: busy ? null : () => _run(() => Api.post('/v1/photos/requests/${q['id']}/respond', {'action': 'granted'})), child: Text(isBn ? 'অনুমতি' : 'Allow')),
                        ]),
                      ),
                    const SizedBox(height: 10),
                  ],
                  Text(isBn ? 'কারা আপনার ছবি দেখতে পারবে' : 'Who can see your photos', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                  const SizedBox(height: 8),
                  Row(children: [
                    for (final o in vis)
                      Expanded(
                        child: GestureDetector(
                          onTap: busy ? null : () => _run(() => Api.put('/v1/photos/visibility', {'photo_visibility': o.$1})),
                          child: Container(
                            margin: const EdgeInsets.only(right: 8),
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            alignment: Alignment.center,
                            decoration: BoxDecoration(color: visibility == o.$1 ? Hm.primary50 : Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: visibility == o.$1 ? Hm.primary600 : Hm.line, width: 1.5)),
                            child: Text(o.$2, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5)),
                          ),
                        ),
                      ),
                  ]),
                  const SizedBox(height: 18),
                  Text('${isBn ? 'আমার ছবি' : 'My photos'} (${num2(photos.length)}/${num2(max)})', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                  const SizedBox(height: 8),
                  GridView.count(
                    padding: EdgeInsets.zero,
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    crossAxisCount: 2,
                    mainAxisSpacing: 12,
                    crossAxisSpacing: 12,
                    children: [
                      for (final p in photos)
                        ClipRRect(
                          borderRadius: BorderRadius.circular(20),
                          child: Stack(fit: StackFit.expand, children: [
                            Image.network('${p['url']}', fit: BoxFit.cover, errorBuilder: (_, _, _) => Container(color: Hm.slate100, child: const Icon(Icons.broken_image_outlined))),
                            if (p['is_primary'] == true) Positioned(left: 8, top: 8, child: Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3), decoration: BoxDecoration(color: Hm.primary700, borderRadius: BorderRadius.circular(10)), child: Text(isBn ? 'প্রধান' : 'Main', style: const TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w700)))),
                            Positioned(
                              right: 4,
                              top: 4,
                              child: PopupMenuButton<String>(
                                icon: const CircleAvatar(radius: 15, backgroundColor: Colors.black54, child: Icon(Icons.more_horiz_rounded, size: 18, color: Colors.white)),
                                onSelected: (a) {
                                  final i = p['index'];
                                  if (a == 'primary') _run(() => Api.put('/v1/photos/$i/primary'));
                                  if (a == 'delete') _run(() => Api.delete('/v1/photos/$i'));
                                },
                                itemBuilder: (_) => [
                                  if (p['is_primary'] != true) PopupMenuItem(value: 'primary', child: Text(isBn ? 'প্রধান ছবি করুন' : 'Make main')),
                                  PopupMenuItem(value: 'delete', child: Text(isBn ? 'মুছে ফেলুন' : 'Delete')),
                                ],
                              ),
                            ),
                          ]),
                        ),
                      if (photos.length < max)
                        GestureDetector(
                          onTap: busy ? null : _add,
                          child: Container(
                            decoration: BoxDecoration(color: Hm.primary50, borderRadius: BorderRadius.circular(20), border: Border.all(color: Hm.primary200, width: 1.6)),
                            child: busy ? const Center(child: CircularProgressIndicator()) : const Icon(Icons.add_a_photo_outlined, size: 34, color: Hm.primary600),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(isBn ? 'JPG/PNG/WebP, সর্বোচ্চ ৪ MB, কমপক্ষে ২০০×২০০ পিক্সেল।' : 'JPG/PNG/WebP, up to 4 MB, at least 200×200 px.', style: const TextStyle(color: Hm.stone500, fontSize: 12.5)),
                ]),
    );
  }
}

class SettingsScreen extends StatefulWidget {
  final String? section;
  const SettingsScreen({super.key, this.section});
  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  final _privacyKey = GlobalKey();

  void _goSection() {
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      if (!mounted) return;
      switch (widget.section) {
        case 'privacy':
          final c = _privacyKey.currentContext;
          if (c != null) Scrollable.ensureVisible(c, duration: const Duration(milliseconds: 300));
        case 'password':
          _password();
        case 'delete':
          _delete();
        case 'account':
          launchUrl(Uri.parse('https://heavenlymatch.net/settings/account'), mode: LaunchMode.externalApplication);
      }
    });
  }

  bool hide = false, loaded = false;
  List<Map<String, dynamic>> blocked = [], ignored = [];

  @override
  void initState() {
    super.initState();
    _goSection();
    _load();
  }

  Future<void> _load() async {
    try {
      final r = await Api.get('/v1/settings');
      if (!mounted) return;
      setState(() {
        hide = r['user']?['hidden'] == true;
        blocked = [for (final x in (r['blocked'] as List? ?? [])) Map<String, dynamic>.from(x)];
        ignored = [for (final x in (r['ignored'] as List? ?? [])) Map<String, dynamic>.from(x)];
        loaded = true;
      });
    } on ApiException {
      if (mounted) setState(() => loaded = true);
    }
  }

  void _snack(String m) => ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(m)));

  Future<bool> _call(Future<dynamic> Function() f) async {
    try {
      final r = await f();
      if (r is Map && '${r['message'] ?? ''}'.isNotEmpty) _snack('${r['message']}');
      return true;
    } on ApiException catch (e) {
      _snack(e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message);
      return false;
    }
  }

  Future<void> _toggleHide(bool v) async {
    final ok = await _call(() => Api.post('/v1/settings/visibility', {'action': v ? 'hide' : 'show'}));
    if (ok) setState(() => hide = v);
  }

  Future<void> _unmark(Map<String, dynamic> p) async {
    if (await _call(() => Api.delete('/v1/settings/mark/${p['registration_id']}'))) _load();
  }

  Future<List<String>?> _ask(String title, List<String> labels, {String ok = 'OK', bool danger = false}) {
    final cs = [for (final _ in labels) TextEditingController()];
    return showDialog<List<String>>(
      context: context,
      builder: (c) => AlertDialog(
        title: Text(title),
        content: Column(mainAxisSize: MainAxisSize.min, children: [
          for (var i = 0; i < labels.length; i++) TextField(controller: cs[i], obscureText: true, decoration: InputDecoration(labelText: labels[i])),
        ]),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c), child: Text(isBn ? 'বাতিল' : 'Cancel')),
          TextButton(onPressed: () => Navigator.pop(c, [for (final x in cs) x.text]), child: Text(ok, style: TextStyle(color: danger ? Colors.red : Hm.primary700))),
        ],
      ),
    );
  }

  Future<void> _password() async {
    final v = await _ask(isBn ? 'পাসওয়ার্ড পরিবর্তন' : 'Change password', [isBn ? 'বর্তমান পাসওয়ার্ড' : 'Current password', isBn ? 'নতুন পাসওয়ার্ড' : 'New password', isBn ? 'নতুন পাসওয়ার্ড আবার' : 'Confirm new password'], ok: isBn ? 'সেভ' : 'Save');
    if (v == null) return;
    await _call(() => Api.put('/v1/settings/password', {'current_password': v[0], 'password': v[1], 'password_confirmation': v[2]}));
  }

  Future<void> _delete() async {
    final v = await _ask(isBn ? 'অ্যাকাউন্ট মুছুন' : 'Delete account', [isBn ? 'নিশ্চিত করতে পাসওয়ার্ড দিন' : 'Enter password to confirm'], ok: isBn ? 'মুছে ফেলুন' : 'Delete', danger: true);
    if (v == null) return;
    if (await _call(() => Api.delete('/v1/settings/account', {'password': v[0]}))) {
      await Api.logout();
      if (mounted) context.go('/login');
    }
  }

  Widget _people(String title, List<Map<String, dynamic>> l) => l.isEmpty
      ? const SizedBox.shrink()
      : Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Padding(padding: const EdgeInsets.only(top: 8, bottom: 2), child: Text(title, style: const TextStyle(fontWeight: FontWeight.w700, color: Hm.stone500))),
          for (final p in l)
            ListTile(contentPadding: EdgeInsets.zero, dense: true, title: Text('${p['name']}'), subtitle: Text('${p['registration_id']}'), trailing: TextButton(onPressed: () => _unmark(p), child: Text(isBn ? 'আনব্লক' : 'Remove'))),
        ]);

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
          _group(key: _privacyKey, t('privacy'), [
            if (!loaded) const Padding(padding: EdgeInsets.all(8), child: LinearProgressIndicator()),
            SwitchListTile(contentPadding: EdgeInsets.zero, value: hide, activeThumbColor: Hm.primary700, onChanged: loaded ? _toggleHide : null, title: Text(isBn ? 'আমার প্রোফাইল লুকান' : 'Hide my profile')),
            _people(isBn ? 'ব্লক করা' : 'Blocked', blocked),
            _people(isBn ? 'উপেক্ষা করা' : 'Ignored', ignored),
          ]),
          _group(isBn ? 'সহায়তা ও তথ্য' : 'Help & info', [
            for (final x in [
              ('how-it-works', isBn ? 'কীভাবে কাজ করে' : 'How it works'),
              ('pricing', isBn ? 'প্ল্যান ও মূল্য' : 'Plans & pricing'),
              ('blog', isBn ? 'ব্লগ ও পরামর্শ' : 'Blog & tips'),
              ('about', isBn ? 'আমাদের সম্পর্কে' : 'About us'),
              ('contact', isBn ? 'যোগাযোগ ও সাপোর্ট' : 'Contact & support'),
            ])
              ListTile(contentPadding: EdgeInsets.zero, onTap: () => launchUrl(Uri.parse('https://heavenlymatch.net/${x.$1}'), mode: LaunchMode.externalApplication), title: Text(x.$2), trailing: const Icon(Icons.open_in_new_rounded, size: 18)),
          ]),
          _group(isBn ? 'নিরাপত্তা' : 'Security', [
            ListTile(contentPadding: EdgeInsets.zero, onTap: () => launchUrl(Uri.parse('https://heavenlymatch.net/privacy'), mode: LaunchMode.externalApplication), title: Text(isBn ? 'গোপনীয়তা নীতি' : 'Privacy policy'), trailing: const Icon(Icons.open_in_new_rounded, size: 18)),
            ListTile(contentPadding: EdgeInsets.zero, onTap: () => launchUrl(Uri.parse('https://heavenlymatch.net/terms'), mode: LaunchMode.externalApplication), title: Text(isBn ? 'শর্তাবলী' : 'Terms'), trailing: const Icon(Icons.open_in_new_rounded, size: 18)),
            ListTile(contentPadding: EdgeInsets.zero, onTap: _password, title: Text(isBn ? 'পাসওয়ার্ড পরিবর্তন' : 'Change password'), trailing: const Icon(Icons.chevron_right_rounded)),
            ListTile(contentPadding: EdgeInsets.zero, onTap: _delete, title: Text(t('delete_account'), style: const TextStyle(color: Colors.red)), trailing: const Icon(Icons.chevron_right_rounded, color: Colors.red)),
          ]),
          const SizedBox(height: 10),
          Center(child: Text('HeavenlyMatch', style: const TextStyle(color: Hm.slate400, fontSize: 12.5))),
        ]),
      );

  Widget _group(String title, List<Widget> children, {Key? key}) => Container(
        key: key,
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


/// Who viewed my profile — same list (and free-plan limit) as the website.
class WhoViewedScreen extends StatefulWidget {
  const WhoViewedScreen({super.key});
  @override
  State<WhoViewedScreen> createState() => _WhoViewedScreenState();
}

class _WhoViewedScreenState extends State<WhoViewedScreen> {
  List<Map<String, dynamic>> rows = [];
  bool loading = true, premium = false;
  int total = 0;
  String? err;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final r = await Api.get('/v1/who-viewed');
      if (mounted) {
        setState(() {
          rows = [for (final x in r['data'] as List) Map<String, dynamic>.from(x)];
          premium = r['is_premium'] == true;
          total = (r['total'] ?? 0) as int;
          err = null;
        });
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => err = e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  String _ago(String? iso) {
    final d = DateTime.tryParse(iso ?? '');
    if (d == null) return '';
    final m = DateTime.now().toUtc().difference(d.toUtc()).inMinutes;
    if (m < 60) return isBn ? '${num2(m < 1 ? 1 : m)} মিনিট আগে' : '${m < 1 ? 1 : m}m ago';
    if (m < 1440) return isBn ? '${num2(m ~/ 60)} ঘণ্টা আগে' : '${m ~/ 60}h ago';
    return isBn ? '${num2(m ~/ 1440)} দিন আগে' : '${m ~/ 1440}d ago';
  }

  String _age(String? bd) {
    final d = DateTime.tryParse(bd ?? '');
    if (d == null) return '';
    final n = DateTime.now();
    var a = n.year - d.year;
    if (n.month < d.month || (n.month == d.month && n.day < d.day)) a--;
    return isBn ? '${num2(a)} বছর' : '$a yrs';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(isBn ? 'কারা আমার প্রোফাইল দেখেছেন' : 'Who viewed my profile')),
      body: loading
          ? const Center(child: CircularProgressIndicator())
          : err != null
              ? Center(child: Column(mainAxisSize: MainAxisSize.min, children: [Text(err!, style: const TextStyle(color: Hm.stone500)), const SizedBox(height: 8), OutlinedButton(onPressed: _load, child: Text(isBn ? 'আবার চেষ্টা করুন' : 'Retry'))]))
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView(padding: const EdgeInsets.all(12), children: [
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: Hm.line)),
                      child: Row(children: [
                        const Icon(Icons.visibility_outlined, color: Hm.primary700),
                        const SizedBox(width: 10),
                        Expanded(child: Text(isBn ? 'মোট ${num2(total)} বার আপনার প্রোফাইল দেখা হয়েছে' : 'Your profile was viewed $total times', style: const TextStyle(fontWeight: FontWeight.w600))),
                      ]),
                    ),
                    const SizedBox(height: 10),
                    if (rows.isEmpty)
                      Padding(padding: const EdgeInsets.all(40), child: Center(child: Text(isBn ? 'এখনও কেউ দেখেননি' : 'No views yet', style: const TextStyle(color: Hm.stone500))))
                    else
                      for (final r in rows)
                        Container(
                          margin: const EdgeInsets.only(bottom: 8),
                          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: Hm.line)),
                          child: ListTile(
                            onTap: () => context.push('/profile/${r['registration_id']}'),
                            leading: CircleAvatar(backgroundColor: r['gender'] == 'male' ? Hm.primary50 : Hm.love50, child: Text('${r['name']}'.isEmpty ? '?' : '${r['name']}'.characters.first, style: TextStyle(fontWeight: FontWeight.w800, color: r['gender'] == 'male' ? Hm.primary700 : Hm.love600))),
                            title: Text('${r['name']}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700)),
                            subtitle: Text([_age(r['birth_date'] as String?), r['district'], r['occupation']].where((x) => x != null && '$x'.isNotEmpty).join(' · '), maxLines: 1, overflow: TextOverflow.ellipsis),
                            trailing: Text(_ago(r['viewed_at'] as String?), style: const TextStyle(fontSize: 12, color: Hm.stone500)),
                          ),
                        ),
                    if (!premium && total > rows.length)
                      Padding(
                        padding: const EdgeInsets.only(top: 6),
                        child: Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(color: Hm.primary50, borderRadius: BorderRadius.circular(16), border: Border.all(color: Hm.primary200)),
                          child: Text(isBn ? 'ফ্রি সদস্য হিসেবে সর্বশেষ ${num2(rows.length)} জন দেখতে পাচ্ছেন। সবাইকে দেখতে প্রিমিয়াম প্ল্যান নিন।' : 'Free members see the latest ${rows.length} viewers. Get a premium plan to see everyone.', style: const TextStyle(color: Hm.primary700, height: 1.4)),
                        ),
                      ),
                  ]),
                ),
    );
  }
}
