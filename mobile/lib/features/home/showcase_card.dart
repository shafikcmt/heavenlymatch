import 'package:flutter/scheduler.dart' show Ticker;
import 'package:material_ui/material_ui.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../widgets/common.dart';

/// "Our successful work": five pictures that keep moving from right to left.
/// The list is managed in Admin → Moving pictures; the five bundled drawings are used until it has loaded.
class ShowcaseCard extends StatefulWidget {
  const ShowcaseCard({super.key});
  @override
  State<ShowcaseCard> createState() => _ShowcaseCardState();
}

class _ShowcaseCardState extends State<ShowcaseCard> with SingleTickerProviderStateMixin {
  static const _bundled = <Map<String, dynamic>>[
    {'asset': 'wedding', 'title_bn': 'সফল বিয়ে', 'title_en': 'Successful weddings'},
    {'asset': 'photography', 'title_bn': 'ওয়েডিং ফটোগ্রাফি', 'title_en': 'Wedding photography'},
    {'asset': 'decor', 'title_bn': 'স্টেজ ও হলুদ ডেকোরেশন', 'title_en': 'Stage & holud decor'},
    {'asset': 'catering', 'title_bn': 'ক্যাটারিং', 'title_en': 'Catering'},
    {'asset': 'car', 'title_bn': 'বিয়ের গাড়ি', 'title_en': 'Wedding car'},
  ];
  static const _w = 230.0, _gap = 10.0, _speed = 32.0; // pixels per second

  static List<Map<String, dynamic>> _items = _bundled;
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
      final items = [for (final x in r['data'] as List) Map<String, dynamic>.from(x as Map)];
      if (mounted) setState(() => _items = items);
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
  Widget build(BuildContext context) {
    if (_items.isEmpty) return const SizedBox.shrink(); // all hidden in admin
    return SectionCard(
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
  }

  Widget _picture(Map<String, dynamic> it) {
    const blank = ColoredBox(color: Color(0xFFDCE8FF));
    final asset = it['asset'];
    return ClipRRect(
      borderRadius: BorderRadius.circular(16),
      child: Stack(fit: StackFit.expand, children: [
        if (asset != null)
          Image.asset('assets/showcase/$asset.jpg', fit: BoxFit.cover)
        else
          Image.network('${it['url']}', fit: BoxFit.cover, cacheWidth: 700, gaplessPlayback: true, errorBuilder: (_, _, _) => blank, loadingBuilder: (_, child, p) => p == null ? child : blank),
        Align(
          alignment: Alignment.bottomCenter,
          child: Container(
            width: double.infinity,
            padding: const EdgeInsets.fromLTRB(12, 18, 12, 8),
            decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Colors.transparent, Color(0xB3000000)])),
            child: Text('${isBn ? it['title_bn'] : it['title_en']}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 14, fontWeight: FontWeight.w700)),
          ),
        ),
      ]),
    );
  }
}
