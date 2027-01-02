import 'package:flutter/scheduler.dart' show Ticker;
import 'package:material_ui/material_ui.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../widgets/common.dart';

/// "Our successful work": five pictures that keep moving from right to left.
/// The pictures come from Admin → Settings → Branding; a drawing stands in for a missing one.
class ShowcaseCard extends StatefulWidget {
  const ShowcaseCard({super.key});
  @override
  State<ShowcaseCard> createState() => _ShowcaseCardState();
}

class _ShowcaseCardState extends State<ShowcaseCard> with SingleTickerProviderStateMixin {
  // Keys match AdminSettingsController::SHOWCASE_KEYS.
  static const _items = <(String, String, String, IconData, List<Color>)>[
    ('work_wedding', 'সফল বিয়ে', 'Successful weddings', Icons.favorite_rounded, [Color(0xFFBE185D), Color(0xFFF472B6)]),
    ('work_photography', 'ওয়েডিং ফটোগ্রাফি', 'Wedding photography', Icons.photo_camera_rounded, [Color(0xFF02359E), Color(0xFF4D8AEE)]),
    ('work_decor', 'স্টেজ ও হলুদ ডেকোরেশন', 'Stage & holud decor', Icons.celebration_rounded, [Color(0xFFB45309), Color(0xFFFBBF24)]),
    ('work_catering', 'ক্যাটারিং', 'Catering', Icons.restaurant_rounded, [Color(0xFF0F766E), Color(0xFF34D399)]),
    ('work_car', 'বিয়ের গাড়ি', 'Wedding car', Icons.directions_car_rounded, [Color(0xFF5B21B6), Color(0xFFA78BFA)]),
  ];
  static const _w = 230.0, _gap = 10.0, _speed = 32.0; // pixels per second

  static Map<String, String> _urls = {};
  final _sc = ScrollController();
  late final Ticker _ticker = createTicker(_move);
  Duration _last = Duration.zero;
  bool _held = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final still = MediaQuery.disableAnimationsOf(context);
    if (!still && !_ticker.isActive) {
      _last = Duration.zero;
      _ticker.start();
    } else if (still && _ticker.isActive) {
      _ticker.stop();
    }
  }

  Future<void> _load() async {
    if (Api.token == null) return;
    try {
      final r = await Api.get('/v1/showcase');
      final urls = {for (final x in r['data'] as List) if (x['url'] != null) '${x['key']}': '${x['url']}'};
      if (mounted) setState(() => _urls = urls);
    } catch (_) {
      // Older server or no connection: the drawings stay.
    }
  }

  void _move(Duration now) {
    final dt = (now - _last).inMicroseconds / 1e6;
    _last = now;
    // A finger on the strip, or its after-swing, has priority.
    if (_held || !_sc.hasClients || dt <= 0 || dt > .5 || _sc.position.isScrollingNotifier.value) return;
    _sc.jumpTo(_sc.offset + _speed * dt);
  }

  @override
  void dispose() {
    _ticker.dispose();
    _sc.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => SectionCard(
        padding: const EdgeInsets.fromLTRB(0, 16, 0, 16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14),
            child: CardHeading(Icons.workspace_premium_outlined, isBn ? 'আমাদের সফল কার্যক্রম' : 'Our successful work', color: const Color(0xFFBE185D), bg: const Color(0xFFFDF2F8)),
          ),
          const SizedBox(height: 14),
          SizedBox(
            height: 150,
            child: Listener(
              onPointerDown: (_) => _held = true,
              onPointerUp: (_) => _held = false,
              onPointerCancel: (_) => _held = false,
              child: ListView.builder(
                controller: _sc,
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.only(left: 14),
                itemExtent: _w + _gap,
                itemBuilder: (_, i) => Padding(padding: const EdgeInsets.only(right: _gap), child: _picture(_items[i % _items.length])),
              ),
            ),
          ),
        ]),
      );

  Widget _picture((String, String, String, IconData, List<Color>) it) {
    final url = _urls[it.$1];
    final drawing = _Drawing(it.$4, it.$5);
    return ClipRRect(
      borderRadius: BorderRadius.circular(16),
      child: Stack(fit: StackFit.expand, children: [
        if (url == null)
          drawing
        else
          Image.network(url, fit: BoxFit.cover, cacheWidth: 700, errorBuilder: (_, _, _) => drawing, loadingBuilder: (_, child, p) => p == null ? child : drawing),
        Align(
          alignment: Alignment.bottomCenter,
          child: Container(
            width: double.infinity,
            padding: const EdgeInsets.fromLTRB(12, 18, 12, 8),
            decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Colors.transparent, Color(0xB3000000)])),
            child: Text(isBn ? it.$2 : it.$3, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 14, fontWeight: FontWeight.w700)),
          ),
        ),
      ]),
    );
  }
}

class _Drawing extends StatelessWidget {
  final IconData icon;
  final List<Color> colors;
  const _Drawing(this.icon, this.colors);
  @override
  Widget build(BuildContext context) => DecoratedBox(
        decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: colors)),
        child: Stack(children: [
          for (final (x, y, r) in const [(-30.0, -34.0, 100.0), (168.0, -26.0, 84.0), (150.0, 78.0, 110.0), (14.0, 92.0, 46.0)])
            Positioned(left: x, top: y, child: Container(width: r, height: r, decoration: BoxDecoration(shape: BoxShape.circle, color: Colors.white.withValues(alpha: .12)))),
          Align(
            alignment: const Alignment(0, -.35),
            child: Container(
              width: 66,
              height: 66,
              decoration: BoxDecoration(shape: BoxShape.circle, color: Colors.white.withValues(alpha: .22), border: Border.all(color: Colors.white.withValues(alpha: .6), width: 1.5)),
              child: Icon(icon, size: 34, color: Colors.white),
            ),
          ),
        ]),
      );
}
