import 'package:share_plus/share_plus.dart';
import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../chat/compose_sheet.dart';
import '../chat/message_status.dart';
import '../../core/api.dart';
import '../../data/live.dart';
import 'contact_sheet.dart';
import 'profile_sections.dart';
import '../../data/mock.dart';
import '../wizard/education_section.dart';
import '../../widgets/common.dart';

class ProfileDetail extends StatefulWidget {
  final String id;
  const ProfileDetail({super.key, required this.id});
  @override
  State<ProfileDetail> createState() => _ProfileDetailState();
}

class _ProfileDetailState extends State<ProfileDetail> {
  bool sent = false, fav = false, unlocked = false;
  bool get _contacted => bio?['contacted'] == true || Live.raw[widget.id]?['contacted'] == true;
  /// Contact already viewed (paid) by me: the details stay open on the page, free of charge.
  /// An accepted interest alone is also shown as "contacted" but must still be opened by hand.
  bool get _contactOpen => bio?['contactViewed'] == true;
  final _contactKey = GlobalKey();
  int active = 0;
  final _sc = ScrollController();
  final _chipSc = ScrollController();
  final _keys = List.generate(5, (_) => GlobalKey());
  final _chipKeys = List.generate(5, (_) => GlobalKey());
  bool _jumping = false;

  Map<String, dynamic>? bio;
  bool loadingBio = true;
  String? bioErr;

  Future<void> _loadBio() async {
    try {
      await EduData.load();
      final r = await Live.profile(widget.id);
      if (r['messageStatus'] is Map) Live.setLastMessage(widget.id, r['messageStatus']['last'] as Map?);
      if (mounted) {
        if (Live.cache[widget.id] == null || r['isOwnProfile'] == true) _seedFromBio(r);
        setState(() {
          bio = r;
          sent = r['interestSent'] == true;
          fav = r['isShortlisted'] == true;
        });
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => bioErr = e.status == 404 ? (isBn ? 'প্রোফাইল পাওয়া যায়নি' : 'Profile not found') : (e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message));
    } finally {
      if (mounted) setState(() => loadingBio = false);
    }
  }

  /// Own profile (or a profile opened without a list card): build the header from what we know
  /// instead of falling back to a sample member.
  void _seedFromBio(Map<String, dynamic> r) {
    final p = Map<String, dynamic>.from(r['profile'] ?? {});
    final b = Map<String, dynamic>.from(r['biodata'] ?? {});
    final own = r['isOwnProfile'] == true;
    final me = Api.me ?? const <String, dynamic>{};
    final bd = DateTime.tryParse('${b['birth_date'] ?? ''}');
    Live.fromCard({
      'registration_id': widget.id,
      'name': p['name'] ?? (own ? me['name'] : null) ?? '',
      'gender': p['gender'] ?? 'male',
      'platform_mode': p['platform_mode'] ?? 'general',
      'age': bd == null ? 0 : DateTime.now().difference(bd).inDays ~/ 365,
      'marital_status': b['marital_status'],
      'highest_qualification': b['highest_qualification'],
      'occupation': b['occupation'] ?? '',
      'district': b['district'],
      'division': b['division'],
      'height_cm': b['height_cm'],
      'is_premium': r['premium_tier'] != null,
      'premium_tier': r['premium_tier'],
      'completeness_score': b['completeness_score'] ?? 0,
      'photo_url': own ? me['photo_url'] : Live.cache[widget.id]?.photoUrl,
      'blurred': false,
    });
  }

  @override
  void initState() {
    super.initState();
    if (Live.cache[widget.id] == null && widget.id == '${Api.me?['registration_id']}') {
      _seedFromBio({'isOwnProfile': true, 'profile': {'name': Api.me?['name'], 'gender': Api.me?['gender']}, 'biodata': {}, 'premium_tier': Api.me?['premium_tier']});
    }
    _loadBio();
    _sc.addListener(() => WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _spy();
    }));
  }

  @override
  void dispose() {
    _sc.dispose();
    _chipSc.dispose();
    super.dispose();
  }

  /// Biodata completeness. Members opened from the inbox have no list card, so the profile's own value wins.
  int _complete(Member m) => ((bio?['biodata'] as Map?)?['completeness_score'] as num?)?.toInt() ?? m.match;

  static const double _photoH = 430;
  double get _barBottom => MediaQuery.of(context).padding.top + 72;

  void _spy() {
    if (_jumping) return;
    var cur = 0;
    for (var i = 0; i < _keys.length; i++) {
      final ctx = _keys[i].currentContext;
      if (ctx == null) continue;
      final y = (ctx.findRenderObject() as RenderBox).localToGlobal(Offset.zero).dy;
      if (y <= _barBottom + 40) cur = i;
    }
    if (cur != active) {
      setState(() => active = cur);
      _centerChip(cur);
    }
  }

  /// Slides the horizontal tab strip so chip [i] sits in the middle (never touches the page scroll).
  void _centerChip(int i) {
    final c = _chipKeys[i].currentContext;
    if (c == null || !_chipSc.hasClients) return;
    final box = c.findRenderObject() as RenderBox;
    final stripBox = _chipSc.position.context.storageContext.findRenderObject() as RenderBox;
    final dx = box.localToGlobal(Offset.zero, ancestor: stripBox).dx;
    final target = (_chipSc.offset + dx + box.size.width / 2 - stripBox.size.width / 2).clamp(0.0, _chipSc.position.maxScrollExtent);
    _chipSc.animateTo(target, duration: const Duration(milliseconds: 260), curve: Curves.easeOut);
  }

  Future<void> _jump(int i) async {
    final ctx = _keys[i].currentContext;
    if (ctx == null) return;
    tap();
    setState(() => active = i);
    _jumping = true;
    final y = (ctx.findRenderObject() as RenderBox).localToGlobal(Offset.zero).dy;
    final target = (_sc.offset + y - _barBottom - 8).clamp(0.0, _sc.position.maxScrollExtent);
    await _sc.animateTo(target, duration: const Duration(milliseconds: 450), curve: Curves.easeOutCubic);
    _jumping = false;
    if (!mounted) return;
    _centerChip(i);
  }

  @override
  Widget build(BuildContext context) {
    final m = Live.cache[widget.id] ?? members.firstWhere((e) => e.id == widget.id, orElse: () => members.first);
    final islamic = m.mode == Mode.islamic;
    final pad = MediaQuery.of(context).padding.top;
    return Scaffold(
      backgroundColor: Hm.bg,
      body: Stack(children: [
        CustomScrollView(controller: _sc, slivers: [
          // Keeps the status-bar strip free for the pinned tabs. Clear over the photo, filled once the photo is gone.
          PinnedHeaderSliver(
            child: ListenableBuilder(
              listenable: _sc,
              builder: (_, _) => Container(height: pad, color: _sc.hasClients && _sc.offset >= _photoH - pad ? Hm.bg : null),
            ),
          ),
          SliverToBoxAdapter(
            child: SizedBox(
              height: _photoH - pad,
              // The photo reaches up behind the status bar.
              child: Stack(clipBehavior: Clip.none, children: [Positioned(top: -pad, left: 0, right: 0, height: _photoH, child: Stack(fit: StackFit.expand, children: [
                Hero(tag: 'avatar-${m.id}', child: Avatar(m, size: 500, radius: 0, blurred: islamic)),
                const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(colors: [Color(0x66000000), Colors.transparent, Colors.transparent, Color(0x55000000)], stops: [0, .25, .7, 1], begin: Alignment.topCenter, end: Alignment.bottomCenter))),
                Positioned(top: MediaQuery.of(context).padding.top + 8, left: 12, child: _circle(Icons.arrow_back_rounded, () => context.pop())),
                Positioned(top: MediaQuery.of(context).padding.top + 8, right: 12, child: _circle(Icons.share_outlined, () {})),
                if (islamic)
                  Positioned(
                    bottom: 60,
                    left: 0,
                    right: 0,
                    child: Center(
                      child: GestureDetector(
                        onTap: () => setState(() => unlocked = true),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
                          decoration: BoxDecoration(color: Colors.white.withValues(alpha: .95), borderRadius: BorderRadius.circular(24)),
                          child: Row(mainAxisSize: MainAxisSize.min, children: [
                            const Icon(Icons.lock_open_rounded, size: 17, color: Hm.emerald700),
                            const SizedBox(width: 6),
                            Text(unlocked ? t('interest_sent') : t('request_photo'), style: const TextStyle(fontWeight: FontWeight.w700, color: Hm.emerald700)),
                          ]),
                        ),
                      ),
                    ),
                  ),
                Positioned(
                  bottom: 18,
                  left: 0,
                  right: 0,
                  child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                    for (var i = 0; i < 3; i++)
                      AnimatedContainer(duration: const Duration(milliseconds: 300), margin: const EdgeInsets.symmetric(horizontal: 3), width: i == 0 ? 24 : 7, height: 7, decoration: BoxDecoration(color: Colors.white.withValues(alpha: i == 0 ? 1 : .6), borderRadius: BorderRadius.circular(4))),
                  ]),
                ),
              ]))]),
            ),
          ),
          SliverToBoxAdapter(
            child: Container(
              color: Colors.white,
              padding: const EdgeInsets.fromLTRB(12, 6, 12, 4),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Flexible(child: Text(nameOf(m), style: const TextStyle(fontSize: 25, height: 1.15, fontWeight: FontWeight.w800, color: Hm.ink))),
                  if (m.verified) const Padding(padding: EdgeInsets.only(left: 6), child: Icon(Icons.verified_rounded, color: Hm.primary600, size: 22)),
                  if (m.premium || bio?['premium_tier'] != null) Padding(padding: const EdgeInsets.only(left: 6), child: TierCrown('${bio?['premium_tier'] ?? m.tier ?? 'gold'}', size: 26)),
                ]),
                const SizedBox(height: 2),
                Row(children: [
                  Text(m.id, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, letterSpacing: .5)),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                      Text('${num2(_complete(m))}%', style: const TextStyle(color: Hm.primary700, fontWeight: FontWeight.w800, fontSize: 14)),
                      const SizedBox(height: 0),
                      TweenAnimationBuilder<double>(
                        tween: Tween(begin: 0, end: (_complete(m) / 100).clamp(0, 1).toDouble()),
                        duration: const Duration(milliseconds: 1000),
                        curve: Curves.easeOutCubic,
                        builder: (_, v, _) => ClipRRect(borderRadius: BorderRadius.circular(8), child: LinearProgressIndicator(value: v, minHeight: 8, backgroundColor: Hm.slate100, valueColor: const AlwaysStoppedAnimation(Hm.primary600))),
                      ),
                      const SizedBox(height: 1),
                      Text(t('biodata_complete'), style: const TextStyle(fontSize: 11.5, height: 1.1, color: Hm.stone500)),
                    ]),
                  ),
                ]),
              ]),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(10, 6, 10, 0),
              child: Column(children: [
                Container(
                  padding: const EdgeInsets.all(4),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: Hm.primary200), boxShadow: [BoxShadow(color: Hm.primary700.withValues(alpha: .08), blurRadius: 14, offset: const Offset(0, 5))]),
                  child: bio?['isOwnProfile'] == true || widget.id == '${Api.me?['registration_id']}'
                      ? SolidButton(isBn ? 'বায়োডাটা সম্পাদনা করুন' : 'Edit biodata', icon: Icons.edit_outlined, color: Hm.primary700, height: 40, radius: 14, onTap: () => context.push('/wizard'))
                      : Row(children: [
                    Expanded(child: SolidButton(_contacted ? t('contacted') : t('contact_btn'), icon: _contacted ? Icons.check_circle_outline_rounded : Icons.phone_outlined, color: Hm.primary700, height: 36, radius: 11, onTap: () => _contact(context))),
                    const SizedBox(width: 6),
                    _sq(fav ? Icons.favorite_rounded : Icons.favorite_border_rounded, _toggleShortlist, color: fav ? Hm.love400 : Hm.primary700),
                    const SizedBox(width: 6),
                    _sq(Icons.chat_bubble_outline_rounded, () => _compose(m)),
                    const SizedBox(width: 6),
                    _sq(Icons.more_vert_rounded, _more),
                  ]),
                ),
              ]),
            ),
          ),
          if (MessageStatusLine.has(_msgStatus))
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(10, 8, 10, 0),
                child: MessageStatusLine(_msgStatus!, onReturn: _loadBio),
              ),
            ),
          SliverPersistentHeader(pinned: true, delegate: _TabsDelegate(active, _jump, _chipKeys, _chipSc)),
          SliverToBoxAdapter(child: _Body(m, _keys, bio, loadingBio, bioErr)),
          if (bio != null) SliverToBoxAdapter(child: _bottomBlock(context)),
          const SliverToBoxAdapter(child: SizedBox(height: 40)),
        ]),
      ]),
    );
  }

  void _snack(String m) {
    if (m.isNotEmpty && mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(m)));
  }

  Future<void> _toggleShortlist() async {
    tap();
    try {
      final r = await LiveActions.toggleShortlist(widget.id);
      if (mounted) setState(() => fav = r.$1);
      _snack(r.$2);
    } on ApiException catch (e) {
      _snack(e.message);
    }
  }

  Future<void> _more() async {
    tap();
    if (widget.id == '${Api.me?['registration_id']}') return;
    final a = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (_) => SafeArea(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          const SizedBox(height: 8),
          ListTile(leading: const Icon(Icons.flag_outlined, color: Hm.primary700), title: Text(Lang.t('dashboard', 'report_profile')), onTap: () => Navigator.pop(context, 'report')),
          ListTile(leading: const Icon(Icons.visibility_off_outlined, color: Hm.stone500), title: Text(isBn ? 'উপেক্ষা করুন' : 'Ignore'), onTap: () => Navigator.pop(context, 'ignore')),
          ListTile(leading: const Icon(Icons.block_rounded, color: Hm.red), title: Text(isBn ? 'ব্লক করুন' : 'Block', style: const TextStyle(color: Hm.red)), onTap: () => Navigator.pop(context, 'block')),
          const SizedBox(height: 8),
        ]),
      ),
    );
    if (a == null || !mounted) return;
    if (a == 'report') return _report();
    final ok = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: Text(a == 'block' ? (isBn ? 'ব্লক করবেন?' : 'Block this member?') : (isBn ? 'উপেক্ষা করবেন?' : 'Ignore this member?')),
        content: Text(a == 'block' ? (isBn ? 'ব্লক করলে আপনারা একে অপরকে দেখতে বা বার্তা পাঠাতে পারবেন না। সেটিংস থেকে খোলা যাবে।' : 'You will not see or message each other. You can undo it in Settings.') : (isBn ? 'এই সদস্য আপনার তালিকায় আর আসবে না। সেটিংস থেকে ফেরানো যাবে।' : 'This member will no longer appear in your lists. You can undo it in Settings.')),
        actions: [TextButton(onPressed: () => Navigator.pop(context, false), child: Text(isBn ? 'বাতিল' : 'Cancel')), TextButton(onPressed: () => Navigator.pop(context, true), child: Text(isBn ? 'নিশ্চিত' : 'Confirm'))],
      ),
    );
    if (ok != true) return;
    try {
      final r = await Api.post('/v1/settings/mark/$a', {'target_id': widget.id});
      _snack('${r['message'] ?? ''}');
      if (mounted && context.canPop()) context.pop();
    } on ApiException catch (e) {
      _snack(e.message);
    }
  }

  Future<void> _report() async {
    String? reason;
    final ctl = TextEditingController();
    const reasons = [('fake_profile', 'report_reason_fake'), ('inappropriate_photos', 'report_reason_photo'), ('harassment', 'report_reason_harassment'), ('spam', 'report_reason_spam'), ('scam', 'report_reason_scam'), ('underage', 'report_reason_underage'), ('other', 'report_reason_other')];
    final send = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, set) => Padding(
          padding: EdgeInsets.fromLTRB(18, 16, 18, 16 + MediaQuery.of(ctx).viewInsets.bottom),
          child: SingleChildScrollView(
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(Lang.t('dashboard', 'report_profile'), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
              const SizedBox(height: 10),
              Wrap(spacing: 8, runSpacing: 8, children: [
                for (final r in reasons)
                  ChoiceChip(label: Text(Lang.t('dashboard', r.$2)), selected: reason == r.$1, onSelected: (_) => set(() => reason = r.$1)),
              ]),
              const SizedBox(height: 12),
              TextField(controller: ctl, maxLines: 3, maxLength: 1000, decoration: InputDecoration(hintText: Lang.t('dashboard', 'report_detail_ph'))),
              const SizedBox(height: 8),
              SolidButton(Lang.t('dashboard', 'report_submit'), color: Hm.primary600, height: 48, onTap: reason == null ? null : () => Navigator.pop(ctx, true)),
            ]),
          ),
        ),
      ),
    );
    final text = ctl.text.trim();
    ctl.dispose();
    if (send != true || reason == null) return;
    try {
      final r = await Api.post('/v1/report/${widget.id}', {'reason': reason, if (text.isNotEmpty) 'description': text});
      _snack('${r['message'] ?? ''}');
    } on ApiException catch (e) {
      _snack(e.message);
    }
  }

  /// Same as the website's profile bottom: contact button + verification & safety card.
  Widget _bottomBlock(BuildContext context) {
    final own = widget.id == '${Api.me?['registration_id']}';
    final tr = Map<String, dynamic>.from((bio?['profileTrust'] as Map?) ?? const {});
    String l(String k) => Lang.t('dashboard', k);
    final chips = [
      if (tr['isIdentityVerified'] == true) (Icons.verified_user_outlined, l('trust_id_verified')),
      if (tr['isEmailVerified'] == true) (Icons.mail_outline_rounded, l('trust_email_verified')),
      if (tr['biodataApproved'] == true) (Icons.check_circle_outline_rounded, l('trust_profile_approved')),
      if (tr['isPremium'] == true) (Icons.star_outline_rounded, l('trust_premium')),
    ];
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 16, 12, 0),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (!own && _contactOpen) ContactDetailsCard(widget.id, key: _contactKey)
        else if (!own) SolidButton(_contacted ? t('contacted') : t('contact_btn'), icon: _contacted ? Icons.check_circle_outline_rounded : Icons.phone_outlined, color: Hm.primary700, height: 54, radius: 16, onTap: () => _contact(context)),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: const Color(0xFFF3F7FF), borderRadius: BorderRadius.circular(20), border: Border.all(color: Hm.primary200.withValues(alpha: .7))),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              const Icon(Icons.shield_outlined, color: Hm.primary700, size: 22),
              const SizedBox(width: 10),
              Text(l('trust_safety_title'), style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w800, color: Hm.ink)),
            ]),
            if (chips.isNotEmpty) ...[
              const SizedBox(height: 12),
              Wrap(spacing: 8, runSpacing: 8, children: [
                for (final c in chips)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24), border: Border.all(color: Hm.primary200)),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      Icon(c.$1, size: 17, color: Hm.primary700),
                      const SizedBox(width: 6),
                      Text(c.$2, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: Hm.primary700)),
                    ]),
                  ),
              ]),
            ],
            if (!own) ...[
              const SizedBox(height: 12),
              for (final k in const ['safety_tip_financial', 'safety_tip_respectful', 'safety_tip_guardian', 'safety_tip_report'])
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Padding(padding: const EdgeInsets.only(top: 7), child: Container(width: 6, height: 6, decoration: const BoxDecoration(color: Hm.primary500, shape: BoxShape.circle))),
                    const SizedBox(width: 10),
                    Expanded(child: Text(l(k), style: const TextStyle(fontSize: 14, height: 1.5, color: Hm.stone500))),
                  ]),
                ),
            ],
          ]),
        ),
      ]),
    );
  }

  void _contact(BuildContext context) {
    tap();
    final open = _contactKey.currentContext;
    if (_contactOpen && open != null) {
      Scrollable.ensureVisible(open, duration: const Duration(milliseconds: 450), curve: Curves.easeOutCubic, alignment: .3);
      return;
    }
    showContactSheet(context, widget.id, onRevealed: () {
      if (mounted) setState(() => bio = {...?bio, 'contactViewed': true, 'contacted': true});
    });
  }

  Map<String, dynamic>? get _msgStatus => bio?['messageStatus'] is Map ? Map<String, dynamic>.from(bio!['messageStatus'] as Map) : null;

  Future<void> _compose(Member m) async {
    tap();
    if (await showComposeSheet(context, m, chatId: _msgStatus?['conversation_id'] ?? bio?['conversationId'])) await _loadBio();
  }

  Widget _sq(IconData i, VoidCallback f, {Color color = Hm.primary700}) => GestureDetector(
        onTap: () {
          tap();
          f();
        },
        child: Container(width: 44, height: 36, decoration: BoxDecoration(color: Hm.primary50, border: Border.all(color: Hm.primary200), borderRadius: BorderRadius.circular(12)), child: AnimatedSwitcher(duration: const Duration(milliseconds: 200), transitionBuilder: (w, a) => ScaleTransition(scale: a, child: w), child: Icon(i, key: ValueKey(i), color: color, size: 21))),
      );

  Widget _circle(IconData i, VoidCallback f) => GestureDetector(
        onTap: () {
          tap();
          f();
        },
        child: Container(width: 42, height: 42, decoration: BoxDecoration(color: Colors.white.withValues(alpha: .92), shape: BoxShape.circle), child: Icon(i, size: 22, color: Hm.ink)),
      );
}

class _TabsDelegate extends SliverPersistentHeaderDelegate {
  final int active;
  final Future<void> Function(int) on;
  final List<GlobalKey> keys;
  final ScrollController sc;
  _TabsDelegate(this.active, this.on, this.keys, this.sc);
  @override
  double get minExtent => 62;
  @override
  double get maxExtent => 62;
  @override
  bool shouldRebuild(_TabsDelegate o) => o.active != active;
  @override
  Widget build(BuildContext context, double shrink, bool overlaps) {
    final items = [
      (Icons.person_outline_rounded, t('general_info')),
      (Icons.school_outlined, t('edu_career')),
      (Icons.groups_outlined, t('family')),
      (Icons.menu_book_outlined, isBn ? 'ধর্ম ও জীবনধারা' : 'Religion & lifestyle'),
      (Icons.volunteer_activism_outlined, isBn ? 'বিবাহ ও প্রত্যাশা' : 'Marriage & expectations'),
    ];
    return Container(
      color: Hm.bg.withValues(alpha: overlaps ? 1 : 1),
      padding: const EdgeInsets.fromLTRB(10, 8, 10, 6),
      child: Container(
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(28), boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: .10), blurRadius: 14, offset: const Offset(0, 4))]),
        child: ListView.builder(
          controller: sc,
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.all(5),
          itemCount: items.length,
          itemBuilder: (_, i) => GestureDetector(
            key: keys[i],
            behavior: HitTestBehavior.opaque,
            onTap: () => on(i),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 240),
              curve: Curves.easeOutCubic,
              margin: const EdgeInsets.only(right: 4),
              padding: const EdgeInsets.symmetric(horizontal: 16),
              alignment: Alignment.center,
              decoration: BoxDecoration(color: active == i ? Hm.primary700 : Colors.transparent, borderRadius: BorderRadius.circular(22)),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                Icon(items[i].$1, size: 17, color: active == i ? Colors.white : Hm.stone500),
                const SizedBox(width: 6),
                Text(items[i].$2, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: active == i ? Colors.white : Hm.ink)),
              ]),
            ),
          ),
        ),
      ),
    );
  }
}


class _Body extends StatelessWidget {
  final Member m;
  final List<GlobalKey> keys;
  final Map<String, dynamic>? bio;
  final bool loading;
  final String? err;
  const _Body(this.m, this.keys, this.bio, this.loading, this.err);

  @override
  Widget build(BuildContext context) {
    if (bio == null) {
      return Container(
        margin: const EdgeInsets.fromLTRB(10, 6, 10, 0),
        padding: const EdgeInsets.all(40),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(22), border: Border.all(color: Hm.primary200, width: 1.4)),
        child: Center(child: loading ? const CircularProgressIndicator() : Text(err ?? '', style: const TextStyle(color: Hm.stone500))),
      );
    }
    if (!Lang.ready || !EduData.ready) {
      Lang.load().then((_) => EduData.load());
      return const Padding(padding: EdgeInsets.all(40), child: Center(child: CircularProgressIndicator()));
    }
    final b = Map<String, dynamic>.from(bio!['biodata'] ?? {});
    final p = Map<String, dynamic>.from(bio!['profile'] ?? {});
    final bd = DateTime.tryParse('${b['birth_date'] ?? ''}');
    final age = bd == null ? null : (DateTime.now().difference(bd).inDays ~/ 365.25);
    final secs = buildSections(p, b, age);
    final header = ProfileTypeHeader(
      islamic: p['platform_mode'] == 'islamic',
      onShare: () {
        SharePlus.instance.share(ShareParams(text: 'https://heavenlymatch.net/profile/${m.id}', subject: '${p['name'] ?? ''} — HeavenlyMatch'));
      },
    );
    return _frame(secs, keys, header, b['about_me'] as String?);
  }

  static Widget _frame(List<DSection> secs, List<GlobalKey> keys, Widget header, String? about) {
    return Container(
      margin: const EdgeInsets.fromLTRB(10, 6, 10, 0),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFB4CBF2))),
      clipBehavior: Clip.antiAlias,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        header,
        Padding(
          padding: const EdgeInsets.fromLTRB(14, 6, 14, 10),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            if (about != null && about.trim().isNotEmpty) ...[
              Padding(padding: const EdgeInsets.only(top: 10, bottom: 4), child: Text(Lang.t('dashboard', 'profile_section_about'), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: Color(0xFF0F172A)))),
              Text(about, style: const TextStyle(fontSize: 15, height: 1.55, color: Color(0xFF334155))),
            ],
            for (var i = 0; i < secs.length; i++) DetailSection(key: keys[i], icon: secs[i].$1, title: secs[i].$2, items: secs[i].$3),
          ]),
        ),
      ]),
    );
  }
}
