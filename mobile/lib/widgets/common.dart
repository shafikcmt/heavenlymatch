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

/// Photo placeholder: gradient + silhouette. Islamic profiles are shown blurred
/// (privacy by default) until the viewer is granted access.
class Avatar extends StatelessWidget {
  final Member m;
  final double size;
  final double radius;
  final bool blurred;
  const Avatar(this.m, {super.key, this.size = 84, this.radius = 18, this.blurred = false});

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: SizedBox(
        width: size,
        height: size,
        child: Stack(fit: StackFit.expand, children: [
          DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(colors: m.tone, begin: Alignment.topLeft, end: Alignment.bottomRight),
            ),
          ),
          Positioned(
            bottom: -size * .08,
            left: size * .16,
            right: size * .16,
            child: Icon(m.female ? Icons.face_3_rounded : Icons.face_6_rounded,
                size: size * .78, color: Colors.white.withValues(alpha: blurred ? .35 : .92)),
          ),
          if (blurred)
            Center(child: Icon(Icons.lock_rounded, size: size * .28, color: Colors.white.withValues(alpha: .95))),
        ]),
      ),
    );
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
      decoration: BoxDecoration(
        color: islamic ? Hm.emerald50 : Hm.primary50,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        t(islamic ? 'mode_islamic' : 'mode_general'),
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w700,
          color: islamic ? Hm.emerald700 : Hm.primary700,
        ),
      ),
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
  const GradientButton(this.label,
      {super.key, this.onTap, this.icon, this.gradient = Hm.brandGradient, this.height = 54});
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
            borderRadius: BorderRadius.circular(16),
            boxShadow: widget.onTap == null
                ? null
                : [BoxShadow(color: Hm.primary700.withValues(alpha: .28), blurRadius: 16, offset: const Offset(0, 8))],
          ),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            if (widget.icon != null) ...[Icon(widget.icon, color: Colors.white, size: 20), const SizedBox(width: 8)],
            Text(widget.label,
                style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700)),
          ]),
        ),
      ),
    );
  }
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
          Expanded(
              child: Text(title,
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: Hm.ink))),
          if (action != null)
            GestureDetector(
              onTap: onAction,
              child: Text(action!,
                  style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Hm.primary600)),
            ),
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
  const Ring(this.value,
      {super.key, this.size = 64, this.stroke = 7, this.child, this.color = Colors.white, this.track = const Color(0x44FFFFFF)});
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

String activeLabel(int mins) {
  if (mins < 5) return t('online');
  if (mins < 60) return '${num2(mins)} ${t('min_ago')}';
  if (mins < 1440) return '${num2(mins ~/ 60)} ${t('hr_ago')}';
  return '${num2(mins ~/ 1440)} ${t('day_ago')}';
}

String nameOf(Member m) => isBn ? m.nameBn : m.nameEn;
