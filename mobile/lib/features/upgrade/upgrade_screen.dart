import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';

/// Plans page — star header, renewal notice, current plan, period switch, plan cards.
class UpgradeScreen extends StatefulWidget {
  const UpgradeScreen({super.key});
  @override
  State<UpgradeScreen> createState() => _UpgradeScreenState();
}

class _UpgradeScreenState extends State<UpgradeScreen> {
  int period = 0; // 0:3m 1:6m 2:1y
  int sel = 1;
  String pay = 'bkash';

  int get _mult => const [1, 2, 4][period];

  @override
  Widget build(BuildContext context) {
    final p = plans[sel];
    final periods = [t('months3'), t('months6'), t('year1')];
    return Column(children: [
      Expanded(
        child: ListView(padding: const EdgeInsets.fromLTRB(16, 26, 16, 16), children: [
          Column(children: [
            const Icon(Icons.star_border_rounded, size: 50, color: Hm.amber400),
            const SizedBox(height: 14),
            Text(t('choose_plan'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 27, fontWeight: FontWeight.w800)),
            const SizedBox(height: 6),
            Text(t('choose_plan_sub'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 16, color: Hm.stone500)),
          ]).animate().fadeIn().slideY(begin: .1, end: 0),
          const SizedBox(height: 22),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(gradient: const LinearGradient(colors: [Color(0xFFFFFBEB), Color(0xFFFFF4E0)]), borderRadius: BorderRadius.circular(20), border: Border.all(color: const Color(0xFFFCD34D))),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Icon(Icons.card_giftcard_rounded, color: Color(0xFFD97706), size: 24),
              const SizedBox(width: 12),
              Expanded(child: Text(t('renew_notice'), style: const TextStyle(color: Color(0xFF78350F), fontWeight: FontWeight.w700, fontSize: 14.5, height: 1.55))),
            ]),
          ).animate().fadeIn(delay: 100.ms),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: Hm.primary50, borderRadius: BorderRadius.circular(20), border: Border.all(color: Hm.primary200)),
            child: Row(children: [
              const Icon(Icons.check_circle_outline_rounded, color: Hm.primary700, size: 26),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('Diamond — ${t('current_plan')}', style: const TextStyle(color: Hm.primary700, fontWeight: FontWeight.w800, fontSize: 16)),
                  Text(isBn ? '২০২৭-০২-১১ তারিখে মেয়াদ শেষ' : 'Expires 2027-02-11', style: const TextStyle(color: Hm.primary700, fontSize: 13.5)),
                ]),
              ),
            ]),
          ).animate().fadeIn(delay: 160.ms),
          const SizedBox(height: 20),
          Center(
            child: Container(
              padding: const EdgeInsets.all(5),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(30), border: Border.all(color: Hm.line)),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                for (var i = 0; i < 3; i++)
                  GestureDetector(
                    onTap: () {
                      tap();
                      setState(() => period = i);
                    },
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 240),
                      padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 12),
                      decoration: BoxDecoration(color: period == i ? Hm.primary700 : Colors.transparent, borderRadius: BorderRadius.circular(24)),
                      child: Text(periods[i], style: TextStyle(fontWeight: FontWeight.w700, color: period == i ? Colors.white : Hm.stone500)),
                    ),
                  ),
              ]),
            ),
          ),
          const SizedBox(height: 18),
          for (var i = 0; i < plans.length; i++) _planCard(i, periods[period]),
          Padding(padding: const EdgeInsets.fromLTRB(4, 8, 4, 10), child: Text(t('pay_with'), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
          Row(children: [
            for (final g in const [('bkash', 'বিকাশ', 'bKash', Color(0xFFE2136E)), ('nagad', 'নগদ', 'Nagad', Color(0xFFF37021))])
              Expanded(
                child: GestureDetector(
                  onTap: () => setState(() => pay = g.$1),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    margin: const EdgeInsets.only(right: 10),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    alignment: Alignment.center,
                    decoration: BoxDecoration(color: pay == g.$1 ? g.$4.withValues(alpha: .08) : Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: pay == g.$1 ? g.$4 : Hm.line, width: 1.8)),
                    child: Text(isBn ? g.$2 : g.$3, style: TextStyle(fontWeight: FontWeight.w700, color: g.$4, fontSize: 16)),
                  ),
                ),
              ),
          ]),
        ]),
      ),
      Container(
        padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
        decoration: BoxDecoration(color: Colors.white, border: const Border(top: BorderSide(color: Hm.line)), boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: .05), blurRadius: 14, offset: const Offset(0, -3))]),
        child: SolidButton('${t('subscribe')} ${t(p.key)} · ৳${num2(p.price * _mult)}', color: Hm.primary700, height: 54, radius: 16, onTap: () => ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t('demo_note'))))),
      ),
    ]);
  }

  Widget _planCard(int i, String per) {
    final pl = plans[i];
    final on = sel == i;
    return GestureDetector(
      onTap: () {
        tap();
        setState(() => sel = i);
      },
      child: Stack(clipBehavior: Clip.none, children: [
        AnimatedContainer(
          duration: const Duration(milliseconds: 250),
          width: double.infinity,
          margin: const EdgeInsets.only(bottom: 18, top: 10),
          padding: const EdgeInsets.fromLTRB(22, 24, 22, 20),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(28),
            border: Border.all(color: on ? (pl.popular ? const Color(0xFFFCD34D) : Hm.primary400) : Hm.line, width: 2.2),
            boxShadow: on ? [BoxShadow(color: Hm.primary700.withValues(alpha: .12), blurRadius: 22, offset: const Offset(0, 10))] : null,
          ),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Expanded(child: Text(t(pl.key), style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800))),
              if (on) Pill(t('current_plan'), bg: const Color(0xFFDCE8FF), fg: Hm.primary700),
            ]),
            const SizedBox(height: 14),
            Row(crossAxisAlignment: CrossAxisAlignment.baseline, textBaseline: TextBaseline.alphabetic, children: [
              Text('৳${num2(pl.price * _mult)}', style: const TextStyle(fontSize: 38, fontWeight: FontWeight.w800)),
              const SizedBox(width: 6),
              Text('/ $per', style: const TextStyle(color: Hm.slate400, fontSize: 14)),
            ]),
            const SizedBox(height: 14),
            for (final f in (isBn ? pl.featuresBn : pl.featuresEn))
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 5),
                child: Row(children: [
                  const Icon(Icons.check_circle_outline_rounded, size: 21, color: Hm.primary600),
                  const SizedBox(width: 10),
                  Expanded(child: Text(f, style: const TextStyle(fontSize: 15, color: Hm.stone500))),
                ]),
              ),
          ]),
        ),
        if (pl.popular)
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            child: Center(child: Container(padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 5), decoration: BoxDecoration(color: Hm.amber500, borderRadius: BorderRadius.circular(20)), child: Text(t('popular'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 13)))),
          ),
      ]).animate().fadeIn(delay: (90 * i).ms).slideY(begin: .06, end: 0),
    );
  }
}
