import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import '../core/i18n.dart';
import '../core/theme.dart';
import '../data/mock.dart';

/// Light haptic tap used on primary interactions.
void tap() => HapticFeedback.selectionClick();

class Logo extends StatelessWidget {
  final double height;
  const Logo({super.key, this.height = 34});
  @override
  Widget build(BuildContext context) =>
      Image.asset('assets/images/logo-horizontal.png', height: height, fit: BoxFit.contain);
}

/// Grey head-and-shoulders silhouette (same as the website's default avatar).
class Silhouette extends StatelessWidget {
  final double size;
  final Color bg, fg;
  final bool circle;
  const Silhouette({super.key, this.size = 40, this.bg = const Color(0xFFE2E8F0), this.fg = const Color(0xFF94A3B8), this.circle = true});
  @override
  Widget build(BuildContext context) => SizedBox(
        width: size,
        height: size,
        child: CustomPaint(painter: _SilPainter(bg, fg, circle)),
      );
}

class _SilPainter extends CustomPainter {
  final Color bg, fg;
  final bool circle;
  _SilPainter(this.bg, this.fg, this.circle);
  @override
  void paint(Canvas c, Size s) {
    final r = Offset.zero & s;
    c.save();
    c.clipPath(circle ? (Path()..addOval(r)) : (Path()..addRect(r)));
    c.drawRect(r, Paint()..color = bg);
    final p = Paint()..color = fg;
    c.drawCircle(Offset(s.width * .5, s.height * .38), s.width * .18, p);
    c.drawOval(Rect.fromCenter(center: Offset(s.width * .5, s.height * .84), width: s.width * .56, height: s.height * .36), p);
    c.restore();
  }

  @override
  bool shouldRepaint(_SilPainter o) => false;
}

/// Member photo placeholder: pastel gradient with the first letter (like the
/// website cards). Islamic members stay blurred (lock) until access is granted.
class Avatar extends StatelessWidget {
  final Member m;
  final double size;
  final double radius;
  final bool blurred;
  final double? height;
  const Avatar(this.m, {super.key, this.size = 84, this.radius = 18, this.blurred = false, this.height});

  @override
  Widget build(BuildContext context) {
    final h = height ?? size;
    final a = Color.lerp(m.tone.first, Colors.white, .78)!;
    final b = Color.lerp(m.tone.last, Colors.white, .72)!;
    final letterColor = Color.lerp(m.tone.first, m.tone.last, .35)!;
    final name = isBn ? m.nameBn : m.nameEn;
    final letter = name.replaceFirst(RegExp(r'^(মো\.|Md\.)\s*'), '').characters.first;
    final round = radius * 2 >= size && m.premium;
    final clipped = ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: SizedBox(
        width: size,
        height: h,
        child: Stack(alignment: Alignment.center, children: [
          DecoratedBox(
            decoration: BoxDecoration(gradient: LinearGradient(colors: [a, b], begin: Alignment.topLeft, end: Alignment.bottomRight)),
            child: const SizedBox.expand(),
          ),
          if (m.photoUrl != null && !blurred && !m.blurred)
            Positioned.fill(child: Image.network(m.photoUrl!, fit: BoxFit.cover, errorBuilder: (_, _, _) => Center(child: Text(letter, style: TextStyle(fontSize: size * .42, fontWeight: FontWeight.w700, color: letterColor)))))
          else if (blurred || m.blurred)
            Icon(Icons.lock_rounded, size: size * .34, color: letterColor.withValues(alpha: .7))
          else
            Text(letter, style: TextStyle(fontSize: size * .42, fontWeight: FontWeight.w700, color: letterColor)),
        ]),
      ),
    );
    // Premium members: tier crown sitting on top of round photos.
    if (!round) return clipped;
    return Stack(clipBehavior: Clip.none, children: [clipped, Positioned(top: -size * .2, left: size * .5 - size * .17, child: TierCrown(m.tier, size: size * .34))]);
  }
}

class ModeTag extends StatelessWidget {
  final Mode mode;
  const ModeTag(this.mode, {super.key});
  @override
  Widget build(BuildContext context) {
    final islamic = mode == Mode.islamic;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(color: islamic ? Hm.emerald50 : Hm.primary50, borderRadius: BorderRadius.circular(20)),
      child: Text(t(islamic ? 'mode_islamic' : 'mode_general'),
          style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: islamic ? Hm.emerald700 : Hm.primary700)),
    );
  }
}

class Pill extends StatelessWidget {
  final String text;
  final Color bg, fg;
  final IconData? icon;
  const Pill(this.text, {super.key, this.bg = Hm.primary50, this.fg = Hm.primary700, this.icon});
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(20)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          if (icon != null) ...[Icon(icon, size: 12, color: fg), const SizedBox(width: 3)],
          Text(text, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: fg)),
        ]),
      );
}

class GradientButton extends StatefulWidget {
  final String label;
  final VoidCallback? onTap;
  final IconData? icon;
  final Gradient gradient;
  final double height;
  final double radius;
  const GradientButton(this.label,
      {super.key, this.onTap, this.icon, this.gradient = Hm.brandGradient, this.height = 54, this.radius = 16});
  @override
  State<GradientButton> createState() => _GradientButtonState();
}

class _GradientButtonState extends State<GradientButton> {
  bool _down = false;
  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTapDown: (_) => setState(() => _down = true),
      onTapCancel: () => setState(() => _down = false),
      onTapUp: (_) => setState(() => _down = false),
      onTap: widget.onTap == null
          ? null
          : () {
              tap();
              widget.onTap!();
            },
      child: AnimatedScale(
        scale: _down ? .97 : 1,
        duration: const Duration(milliseconds: 110),
        child: Container(
          height: widget.height,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            gradient: widget.onTap == null ? null : widget.gradient,
            color: widget.onTap == null ? Hm.slate200 : null,
            borderRadius: BorderRadius.circular(widget.radius),
            boxShadow: widget.onTap == null ? null : [BoxShadow(color: Hm.primary700.withValues(alpha: .22), blurRadius: 14, offset: const Offset(0, 6))],
          ),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            if (widget.icon != null) ...[Icon(widget.icon, color: Colors.white, size: 20), const SizedBox(width: 8)],
            Text(widget.label, style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700)),
          ]),
        ),
      ),
    );
  }
}

/// Solid (flat) button in the website's primary blue / magenta.
class SolidButton extends StatefulWidget {
  final String label;
  final VoidCallback? onTap;
  final IconData? icon;
  final Color color;
  final double height;
  final double radius;
  const SolidButton(this.label, {super.key, this.onTap, this.icon, this.color = Hm.primary600, this.height = 52, this.radius = 14});
  @override
  State<SolidButton> createState() => _SolidButtonState();
}

class _SolidButtonState extends State<SolidButton> {
  bool _down = false;
  @override
  Widget build(BuildContext context) => GestureDetector(
        onTapDown: (_) => setState(() => _down = true),
        onTapCancel: () => setState(() => _down = false),
        onTapUp: (_) => setState(() => _down = false),
        onTap: () {
          tap();
          widget.onTap?.call();
        },
        child: AnimatedScale(
          scale: _down ? .97 : 1,
          duration: const Duration(milliseconds: 110),
          child: Container(
            height: widget.height,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: widget.color, borderRadius: BorderRadius.circular(widget.radius)),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              if (widget.icon != null) ...[Icon(widget.icon, color: Colors.white, size: 19), const SizedBox(width: 8)],
              Flexible(child: Text(widget.label, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 15.5, fontWeight: FontWeight.w700))),
            ]),
          ),
        ),
      );
}

class SectionHeader extends StatelessWidget {
  final String title;
  final String? action;
  final VoidCallback? onAction;
  const SectionHeader(this.title, {super.key, this.action, this.onAction});
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 24, 20, 12),
        child: Row(children: [
          Expanded(child: Text(title, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: Hm.ink))),
          if (action != null)
            GestureDetector(onTap: onAction, child: Text(action!, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Hm.primary600))),
        ]),
      );
}

/// Circular progress ring (profile completion).
class Ring extends StatelessWidget {
  final double value; // 0..1
  final double size;
  final double stroke;
  final Widget? child;
  final Color color;
  final Color track;
  const Ring(this.value, {super.key, this.size = 64, this.stroke = 7, this.child, this.color = Colors.white, this.track = const Color(0x44FFFFFF)});
  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: value),
        duration: const Duration(milliseconds: 1100),
        curve: Curves.easeOutCubic,
        builder: (_, v, _) => SizedBox(
          width: size,
          height: size,
          child: CustomPaint(painter: _RingPainter(v, stroke, color, track), child: Center(child: child)),
        ),
      );
}

class _RingPainter extends CustomPainter {
  final double v, stroke;
  final Color color, track;
  _RingPainter(this.v, this.stroke, this.color, this.track);
  @override
  void paint(Canvas c, Size s) {
    final r = Rect.fromLTWH(stroke / 2, stroke / 2, s.width - stroke, s.height - stroke);
    final p = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round;
    c.drawArc(r, 0, math.pi * 2, false, p..color = track);
    c.drawArc(r, -math.pi / 2, math.pi * 2 * v, false, p..color = color);
  }

  @override
  bool shouldRepaint(_RingPainter o) => o.v != v;
}

/// Outline crown (the upgrade tab icon on the website).
class CrownIcon extends StatelessWidget {
  final double size;
  final Color color;
  final bool filled;
  const CrownIcon({super.key, this.size = 25, required this.color, this.filled = false});
  @override
  Widget build(BuildContext context) => SizedBox(width: size, height: size, child: CustomPaint(painter: _CrownPainter(color, filled)));
}

class _CrownPainter extends CustomPainter {
  final Color color;
  final bool filled;
  _CrownPainter(this.color, this.filled);
  @override
  void paint(Canvas c, Size s) {
    final w = s.width, h = s.height;
    final path = Path()
      ..moveTo(w * .12, h * .78)
      ..lineTo(w * .06, h * .3)
      ..lineTo(w * .3, h * .5)
      ..lineTo(w * .5, h * .2)
      ..lineTo(w * .7, h * .5)
      ..lineTo(w * .94, h * .3)
      ..lineTo(w * .88, h * .78)
      ..close();
    final p = Paint()
      ..color = color
      ..style = filled ? PaintingStyle.fill : PaintingStyle.stroke
      ..strokeWidth = w * .075
      ..strokeJoin = StrokeJoin.round
      ..strokeCap = StrokeCap.round;
    c.drawPath(path, p);
    c.drawLine(Offset(w * .14, h * .9), Offset(w * .86, h * .9), p..style = PaintingStyle.stroke);
  }

  @override
  bool shouldRepaint(_CrownPainter o) => o.color != color || o.filled != filled;
}

/// White card with the website's soft border + radius, used for dashboard sections.
class SectionCard extends StatelessWidget {
  final Widget child;
  final EdgeInsets padding;
  final EdgeInsets margin;
  final double radius;
  const SectionCard({super.key, required this.child, this.padding = const EdgeInsets.all(20), this.margin = const EdgeInsets.only(bottom: 10), this.radius = 0});
  @override
  Widget build(BuildContext context) => Container(
        margin: margin,
        padding: padding,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(radius),
          border: Border.symmetric(horizontal: BorderSide(color: Hm.line.withValues(alpha: .8))),
        ),
        child: child,
      );
}

/// Icon in a soft rounded square + title (dashboard section heading).
class CardHeading extends StatelessWidget {
  final IconData icon;
  final String title;
  final Color color;
  final Color bg;
  final Widget? trailing;
  const CardHeading(this.icon, this.title, {super.key, this.color = Hm.primary700, this.bg = Hm.primary50, this.trailing});
  @override
  Widget build(BuildContext context) => Row(children: [
        Container(width: 40, height: 40, decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(13)), child: Icon(icon, color: color, size: 21)),
        const SizedBox(width: 12),
        Expanded(child: Text(title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: Hm.ink))),
        ?trailing,
      ]);
}

/// [prefix] puts "Active" before the time, for places where a bare "9 days ago" could be misread.
String activeLabel(int mins, {bool prefix = false}) {
  if (mins < 5) return t('online');
  if (prefix) return '${isBn ? 'সক্রিয়:' : 'Active:'} ${activeLabel(mins)}';
  if (mins < 60) return '${num2(mins)} ${t('min_ago')}';
  if (mins < 1440) return '${num2(mins ~/ 60)} ${t('hr_ago')}';
  return '${num2(mins ~/ 1440)} ${t('day_ago')}';
}

String nameOf(Member m) => isBn ? m.nameBn : m.nameEn;


/// Membership tier look: gold / diamond / platinum (unknown active plans count as gold).
({Color color, String bn, String en}) tierStyle(String? tier) => switch (tier) {
      'platinum' => (color: const Color(0xFF6B7A99), bn: 'প্ল্যাটিনাম সদস্য', en: 'Platinum member'),
      'diamond' => (color: const Color(0xFF1AA3E8), bn: 'ডায়মন্ড সদস্য', en: 'Diamond member'),
      _ => (color: const Color(0xFFE0A100), bn: 'গোল্ড সদস্য', en: 'Gold member'),
    };

/// Crown badge for premium members; colour tells the plan category. Used beside names and above round photos.
class TierCrown extends StatelessWidget {
  final String? tier;
  final double size;
  const TierCrown(this.tier, {super.key, this.size = 20});
  @override
  Widget build(BuildContext context) {
    final st = tierStyle(tier);
    return Tooltip(message: isBn ? st.bn : st.en, child: CrownIcon(color: st.color, size: size, filled: true));
  }
}
