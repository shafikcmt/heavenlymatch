import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../core/api.dart';
import '../../data/live.dart';
import '../../data/mock.dart';
import '../../data/wizard_schema.dart';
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
      if (mounted) {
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

  @override
  void initState() {
    super.initState();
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
    return Scaffold(
      backgroundColor: Hm.bg,
      body: Stack(children: [
        CustomScrollView(controller: _sc, slivers: [
          SliverToBoxAdapter(
            child: SizedBox(
              height: 430,
              child: Stack(fit: StackFit.expand, children: [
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
                  right: 14,
                  bottom: 14,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
                    decoration: BoxDecoration(color: Colors.black.withValues(alpha: .6), borderRadius: BorderRadius.circular(20)),
                    child: Text('${num2(1)} / ${num2(3)}', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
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
              ]),
            ),
          ),
          SliverToBoxAdapter(
            child: Container(
              color: Colors.white,
              padding: const EdgeInsets.fromLTRB(12, 16, 12, 14),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Flexible(child: Text(nameOf(m), style: const TextStyle(fontSize: 27, fontWeight: FontWeight.w800, color: Hm.ink))),
                  if (m.verified) const Padding(padding: EdgeInsets.only(left: 6), child: Icon(Icons.verified_rounded, color: Hm.primary600, size: 22)),
                  if (m.premium) const Padding(padding: EdgeInsets.only(left: 4), child: Icon(Icons.star_rounded, color: Hm.amber500, size: 24)),
                ]),
                const SizedBox(height: 8),
                Row(children: [
                  Text(m.id, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, letterSpacing: .5)),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                      Text('${num2(88)}%', style: const TextStyle(color: Hm.primary700, fontWeight: FontWeight.w800, fontSize: 14)),
                      const SizedBox(height: 2),
                      TweenAnimationBuilder<double>(
                        tween: Tween(begin: 0, end: .88),
                        duration: const Duration(milliseconds: 1000),
                        curve: Curves.easeOutCubic,
                        builder: (_, v, _) => ClipRRect(borderRadius: BorderRadius.circular(8), child: LinearProgressIndicator(value: v, minHeight: 9, backgroundColor: Hm.slate100, valueColor: const AlwaysStoppedAnimation(Hm.primary600))),
                      ),
                      const SizedBox(height: 2),
                      Text(t('biodata_complete'), style: const TextStyle(fontSize: 12, color: Hm.stone500)),
                    ]),
                  ),
                ]),
              ]),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(10, 14, 10, 0),
              child: Column(children: [
                Container(
                  padding: const EdgeInsets.all(6),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: Hm.primary200), boxShadow: [BoxShadow(color: Hm.primary700.withValues(alpha: .08), blurRadius: 14, offset: const Offset(0, 5))]),
                  child: Row(children: [
                    Expanded(child: SolidButton(t('contact_btn'), icon: Icons.phone_outlined, color: Hm.primary700, height: 52, onTap: () => _contact(context))),
                    const SizedBox(width: 7),
                    _sq(fav ? Icons.favorite_rounded : Icons.favorite_border_rounded, _toggleShortlist, color: fav ? Hm.love400 : Hm.primary700),
                    const SizedBox(width: 7),
                    _sq(Icons.chat_bubble_outline_rounded, () => context.push('/chat/${bio?['conversationId'] ?? m.id}')),
                    const SizedBox(width: 7),
                    _sq(Icons.more_vert_rounded, () {}),
                  ]),
                ),
                const SizedBox(height: 12),
                SolidButton(sent ? t('interest_sent') : t('send_interest'), color: sent ? Hm.emerald600 : Hm.magenta, height: 54, radius: 16, onTap: sent ? null : _sendInterest),
              ]),
            ),
          ),
          SliverPersistentHeader(pinned: true, delegate: _TabsDelegate(active, _jump, _chipKeys, _chipSc, MediaQuery.of(context).padding.top)),
          SliverToBoxAdapter(child: _Body(m, _keys, bio, loadingBio, bioErr)),
          const SliverToBoxAdapter(child: SizedBox(height: 40)),
        ]),
      ]),
    );
  }

  void _snack(String m) {
    if (m.isNotEmpty && mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(m)));
  }

  Future<void> _sendInterest() async {
    tap();
    try {
      final msg = await LiveActions.sendInterest(widget.id);
      if (mounted) setState(() => sent = true);
      _snack(msg);
    } on ApiException catch (e) {
      _snack(e.message);
    }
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

  void _contact(BuildContext context) {
    tap();
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (_) => Container(
        padding: EdgeInsets.fromLTRB(20, 20, 20, 24 + MediaQuery.of(context).padding.bottom),
        decoration: const BoxDecoration(color: Colors.white, borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(t('contact_sec'), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
          const SizedBox(height: 12),
          Row(children: [const Icon(Icons.lock_rounded, color: Hm.slate400, size: 20), const SizedBox(width: 8), Expanded(child: Text(t('contact_locked'), style: const TextStyle(color: Hm.stone500)))]),
          const SizedBox(height: 16),
          SolidButton(t('unlock_contact'), color: Hm.primary700, onTap: () => Navigator.pop(context)),
        ]),
      ),
    );
  }

  Widget _sq(IconData i, VoidCallback f, {Color color = Hm.primary700}) => GestureDetector(
        onTap: () {
          tap();
          f();
        },
        child: Container(width: 52, height: 52, decoration: BoxDecoration(color: Hm.primary50, border: Border.all(color: Hm.primary200), borderRadius: BorderRadius.circular(14)), child: AnimatedSwitcher(duration: const Duration(milliseconds: 200), transitionBuilder: (w, a) => ScaleTransition(scale: a, child: w), child: Icon(i, key: ValueKey(i), color: color, size: 23))),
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
  final double top;
  _TabsDelegate(this.active, this.on, this.keys, this.sc, this.top);
  @override
  double get minExtent => 72 + top;
  @override
  double get maxExtent => 72 + top;
  @override
  bool shouldRebuild(_TabsDelegate o) => o.active != active || o.top != top;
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
      padding: EdgeInsets.fromLTRB(10, top + 8, 10, 8),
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

typedef _Row = (String, String?, int); // label, value, kind: 0 row, 1 sub-heading, 2 wide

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
    final secs = _realSections(Map<String, dynamic>.from(bio!['biodata'] ?? {}), m);
    return _frame(secs, keys);
  }

  static Widget _frame(List<(IconData, String, List<_Row>)> secs, List<GlobalKey> keys) {
    return Container(
      margin: const EdgeInsets.fromLTRB(10, 6, 10, 0),
      padding: const EdgeInsets.fromLTRB(14, 6, 14, 10),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(22), border: Border.all(color: Hm.primary200, width: 1.4)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        for (var i = 0; i < secs.length; i++) _Section(key: keys[i], icon: secs[i].$1, title: secs[i].$2, rows: secs[i].$3),
      ]),
    );
  }
}

class _Section extends StatelessWidget {
  final IconData icon;
  final String title;
  final List<_Row> rows;
  const _Section({super.key, required this.icon, required this.title, required this.rows});
  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 22, bottom: 6),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: 48, height: 48, decoration: const BoxDecoration(color: Hm.primary50, shape: BoxShape.circle), child: Icon(icon, color: Hm.primary700, size: 23)),
          const SizedBox(width: 12),
          Flexible(
            child: IntrinsicWidth(
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Text(title, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: Hm.primary700)),
                const SizedBox(height: 3),
                Container(height: 2.5, color: Hm.primary200),
              ]),
            ),
          ),
        ]),
        const SizedBox(height: 10),
        for (final r in rows) _line(r),
      ]).animate().fadeIn(duration: 380.ms),
    );
  }

  Widget _line(_Row r) {
    if (r.$3 == 1) {
      return Padding(
        padding: const EdgeInsets.only(top: 12, bottom: 4),
        child: Row(children: [
          Container(padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4), decoration: BoxDecoration(color: Hm.primary50, borderRadius: BorderRadius.circular(20)), child: Text(r.$1, style: const TextStyle(color: Hm.primary700, fontWeight: FontWeight.w800, fontSize: 14))),
          const SizedBox(width: 10),
          const Expanded(child: Divider(color: Hm.primary100)),
        ]),
      );
    }
    if (r.$3 == 2) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('${r.$1} :', style: const TextStyle(color: Hm.primary700, fontWeight: FontWeight.w600, fontSize: 14.5)),
          const SizedBox(height: 3),
          Text(r.$2 ?? '', style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w600, color: Hm.ink)),
        ]),
      );
    }
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 9),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        SizedBox(width: 132, child: Text(r.$1, style: const TextStyle(color: Hm.primary700, fontWeight: FontWeight.w600, fontSize: 14.5))),
        const Text(':  ', style: TextStyle(color: Hm.ink, fontWeight: FontWeight.w700)),
        Expanded(child: Text(r.$2 ?? '', style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700, color: Hm.ink))),
      ]),
    );
  }
}


// ── real data → sections ─────────────────────────────────────────────────────
Map<String, Fld>? _schemaIdx;
Map<String, Fld> get _fldByKey => _schemaIdx ??= {for (final st in kSteps) for (final f in st.fields) if (f.key.isNotEmpty) f.key: f};

const _extraLabels = <String, (String, String)>{
  'nationality': ('জাতীয়তা', 'Nationality'),
  'diet': ('খাদ্যাভ্যাস', 'Diet'),
  'smoking': ('ধূমপান', 'Smoking'),
  'watch_entertainment': ('বিনোদন পছন্দ', 'Entertainment'),
  'fiqh': ('ফিকহ / চিন্তাধারা', 'Fiqh'),
  'partner_district': ('পছন্দের জেলা', 'Preferred district'),
  'partner_districts': ('পছন্দের জেলা', 'Preferred districts'),
  'partner_division': ('পছন্দের বিভাগ', 'Preferred division'),
  'partner_complexion': ('পছন্দের গায়ের রঙ', 'Preferred complexion'),
  'highest_qualification': ('সর্বোচ্চ যোগ্যতা', 'Highest qualification'),
};

String? _fmt(String key, dynamic v) {
  if (v == null) return null;
  if (v is bool) return v ? t('yes') : null;
  if (v is List) {
    if (v.isEmpty) return null;
    if (v.first is Map) return null;
    return v.join(', ');
  }
  var s = '$v'.trim();
  if (s.isEmpty || s == '0' && key != 'brothers' && key != 'sisters') return null;
  final f = _fldByKey[key];
  if (f != null && f.opt.isNotEmpty) {
    final o = kOpts[f.opt]?.where((o) => o.v == s).firstOrNull;
    if (o != null) return isBn ? o.bn : o.en;
  }
  if (key == 'complexion' || key == 'partner_complexion') {
    final o = kOpts['complexion']!.where((o) => o.v == s).firstOrNull;
    if (o != null) return isBn ? o.bn : o.en;
  }
  if (key == 'height_cm' || key == 'partner_height_cm_min' || key == 'partner_height_cm_max') {
    final cm = num.tryParse(s);
    if (cm != null) {
      final inch = (cm / 2.54).round();
      return '${inch ~/ 12}\'${inch % 12}" (${num2(cm)} cm)';
    }
  }
  if (key == 'weight_kg') return '${num2(num.tryParse(s) ?? 0)} kg';
  if (key == 'monthly_income' || key.startsWith('partner_income')) return '৳${num2(num.tryParse(s) ?? 0)}';
  if (key == 'highest_qualification') {
    final k = 'lvl_$s';
    final x = EduData.str(k);
    return x == k ? s : x;
  }
  if (key.endsWith('_date')) return s.length >= 10 ? s.substring(0, 10) : s;
  if (RegExp(r'^[a-z_]+$').hasMatch(s) && s.contains('_')) {
    // enum-like value not in a map, e.g. halal_only
    return s.split('_').map((w) => w.isEmpty ? w : '${w[0].toUpperCase()}${w.substring(1)}').join(' ');
  }
  return s;
}

List<_Row> _rows(Map<String, dynamic> b, List<String> keys, {Set<String> wide = const {}}) {
  final out = <_Row>[];
  for (final k in keys) {
    final v = _fmt(k, b[k]);
    if (v == null) continue;
    final f = _fldByKey[k];
    final lab = f != null ? (isBn ? f.bn : f.en) : (_extraLabels[k] != null ? (isBn ? _extraLabels[k]!.$1 : _extraLabels[k]!.$2) : k);
    final isWide = wide.contains(k) || v.length > 26;
    out.add((lab, v, isWide ? 2 : 0));
  }
  return out;
}

_Row _subHead(String bn, String en) => (isBn ? bn : en, null, 1);

List<(IconData, String, List<_Row>)> _realSections(Map<String, dynamic> b, Member m) {
  String l(String bn, String en) => isBn ? bn : en;
  final addr = [b['village_area'], b['upazila'], b['district'], b['division'], b['residing_country']].whereType<String>().where((x) => x.isNotEmpty).join(', ');
  final general = <_Row>[
    (l('বয়স', 'Age'), '${num2(m.age)} ${t('years')}', 0),
    ..._rows(b, ['marital_status', 'height_cm', 'weight_kg', 'complexion', 'blood_group', 'health_status', 'nationality']),
    if (addr.isNotEmpty) (l('ঠিকানা', 'Address'), addr, 2),
    ..._rows(b, ['grew_up_in']),
  ];
  // education records (list of maps or JSON string handled loosely)
  final recs = <_Row>[];
  final ed = b['education_details'];
  if (ed is List) {
    for (final r in ed) {
      if (r is! Map) continue;
      final lv = '${r['level'] ?? ''}';
      final k = 'lvl_$lv';
      final label = EduData.str(k) == k ? lv : EduData.str(k);
      final txt = [r['subject'], r['board_university'], r['passing_year'], r['result_value'], r['result_point']].where((x) => x != null && '$x'.isNotEmpty).join(' · ');
      if (txt.isNotEmpty || label.isNotEmpty) recs.add((label, txt, 2));
    }
  }
  final courses = <_Row>[];
  final tc = b['training_courses'];
  if (tc is List) {
    for (final c in tc) {
      if (c is Map && '${c['name'] ?? ''}'.isNotEmpty) courses.add((l('কোর্স', 'Course'), [c['name'], c['institute'], c['duration'], c['year'], c['result']].where((x) => x != null && '$x'.isNotEmpty).join(' · '), 2));
    }
  }
  final career = <_Row>[
    _subHead('শিক্ষা', 'Education'),
    if (recs.isEmpty) ..._rows(b, ['highest_qualification']) else ...recs,
    ..._rows(b, ['other_education']),
    ...courses,
    _subHead('পেশা', 'Occupation'),
    ..._rows(b, ['occupation', 'monthly_income', 'profession_details', 'future_career_plan']),
  ];
  final family = _rows(b, ['father_name', 'father_profession', 'mother_name', 'mother_profession', 'brothers', 'sisters', 'family_financial_status', 'home_ownership', 'family_assets_details', 'relatives_details', 'family_special_note']);
  final religion = <_Row>[
    _subHead('ধর্ম', 'Religion'),
    ..._rows(b, ['religion', 'sect', 'fiqh', 'prayers_info', 'quran_recitation', 'hijab_info', 'niqab_since', 'beard_info', 'beard_since', 'clothing_style', 'pants_above_ankle', 'purdah_details', 'family_religious_condition']),
    _subHead('জীবনধারা', 'Lifestyle'),
    ..._rows(b, ['diet', 'smoking', 'hobbies', 'watch_entertainment']),
  ];
  final marriage = <_Row>[
    _subHead('বিবাহ', 'Marriage'),
    ..._rows(b, ['marriage_thoughts', 'marriage_timeline', 'guardian_agree', 'residence_after_marriage', 'wife_in_veil', 'wife_study_allowed', 'wife_job_allowed', 'wants_to_work', 'continue_study', 'continue_job', 'children_count', 'divorce_reason', 'spouse_death_reason']),
    _subHead('প্রত্যাশা', 'Expectations'),
    if (b['partner_age_min'] != null || b['partner_age_max'] != null) (l('পছন্দের বয়স', 'Preferred age'), '${num2(b['partner_age_min'] ?? '')} – ${num2(b['partner_age_max'] ?? '')} ${t('years')}', 0),
    ..._rows(b, ['partner_height_cm_min', 'partner_height_cm_max', 'partner_marital_status', 'partner_education', 'partner_economic_status', 'partner_family_type', 'partner_deen_practice', 'partner_district', 'partner_special_qualities', 'partner_deal_breakers', 'partner_expectations']),
  ];
  List<_Row> clean(List<_Row> r) {
    // drop sub-headings with no rows under them
    final o = <_Row>[];
    for (var i = 0; i < r.length; i++) {
      if (r[i].$3 == 1 && (i + 1 >= r.length || r[i + 1].$3 == 1)) continue;
      o.add(r[i]);
    }
    return o;
  }

  return [
    (Icons.person_outline_rounded, t('general_info'), general),
    (Icons.school_outlined, t('edu_career'), clean(career)),
    (Icons.groups_outlined, t('family'), family),
    (Icons.menu_book_outlined, l('ধর্ম ও জীবনধারা', 'Religion & lifestyle'), clean(religion)),
    (Icons.volunteer_activism_outlined, l('বিবাহ ও প্রত্যাশা', 'Marriage & expectations'), clean(marriage)),
  ];
}
