import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';

class UpgradeScreen extends StatefulWidget {
  const UpgradeScreen({super.key});
  @override
  State<UpgradeScreen> createState() => _UpgradeScreenState();
}

class _UpgradeScreenState extends State<UpgradeScreen> {
  int sel = 1;
  String pay = 'bkash';
  @override
  Widget build(BuildContext context) {
    final p = plans[sel];
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(children: [
          Expanded(
            child: ListView(padding: const EdgeInsets.fromLTRB(16, 14, 16, 16), children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(4, 0, 4, 14),
                child: Text(t('choose_plan'), style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w700)),
              ),
              Container(
                padding: const EdgeInsets.all(16),
                margin: const EdgeInsets.only(bottom: 16),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), boxShadow: Hm.softShadow),
                child: Row(children: [
                  const Icon(Icons.workspace_premium_outlined, color: Hm.slate500),
                  const SizedBox(width: 10),
                  Text('${t('current_plan')}: ', style: const TextStyle(color: Hm.slate500)),
                  Text(t('plan_free'), style: const TextStyle(fontWeight: FontWeight.w700)),
                ]),
              ),
              for (var i = 0; i < plans.length; i++)
                GestureDetector(
                  onTap: () {
                    tap();
                    setState(() => sel = i);
                  },
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 250),
                    margin: const EdgeInsets.only(bottom: 14),
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(24),
                      border: Border.all(color: sel == i ? plans[i].tone.last : Colors.transparent, width: 2.2),
                      boxShadow: sel == i ? [BoxShadow(color: plans[i].tone.last.withValues(alpha: .25), blurRadius: 22, offset: const Offset(0, 10))] : Hm.softShadow,
                    ),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Row(children: [
                        Container(
                          width: 46,
                          height: 46,
                          decoration: BoxDecoration(gradient: LinearGradient(colors: plans[i].tone), borderRadius: BorderRadius.circular(14)),
                          child: const Icon(Icons.workspace_premium_rounded, color: Colors.white),
                        ),
                        const SizedBox(width: 12),
                        Expanded(child: Text(t(plans[i].key), style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700))),
                        if (plans[i].popular) Pill(t('popular'), bg: Hm.love100, fg: Hm.love600),
                      ]),
                      const SizedBox(height: 12),
                      Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                        Text('৳${num2(plans[i].price)}', style: TextStyle(fontSize: 30, fontWeight: FontWeight.w700, color: plans[i].tone.last)),
                        Text(t('per_month'), style: const TextStyle(color: Hm.slate500, height: 2)),
                      ]),
                      const SizedBox(height: 10),
                      for (final f in (isBn ? plans[i].featuresBn : plans[i].featuresEn))
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 3),
                          child: Row(children: [
                            Icon(Icons.check_circle_rounded, size: 18, color: plans[i].tone.last),
                            const SizedBox(width: 8),
                            Text(f, style: const TextStyle(fontSize: 14.5)),
                          ]),
                        ),
                    ]),
                  ),
                ).animate().fadeIn(delay: (90 * i).ms).slideY(begin: .08, end: 0),
              Padding(
                padding: const EdgeInsets.fromLTRB(4, 8, 4, 10),
                child: Text(t('pay_with'), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
              ),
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
                        decoration: BoxDecoration(
                          color: pay == g.$1 ? g.$4.withValues(alpha: .08) : Colors.white,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: pay == g.$1 ? g.$4 : Hm.slate200, width: 1.8),
                        ),
                        child: Text(isBn ? g.$2 : g.$3, style: TextStyle(fontWeight: FontWeight.w700, color: g.$4, fontSize: 16)),
                      ),
                    ),
                  ),
              ]),
            ]),
          ),
          Container(
            padding: EdgeInsets.fromLTRB(16, 12, 16, 12),
            decoration: BoxDecoration(color: Colors.white, boxShadow: [BoxShadow(color: Hm.primary900.withValues(alpha: .08), blurRadius: 18, offset: const Offset(0, -4))]),
            child: GradientButton('${t('subscribe')} · ৳${num2(p.price)}', gradient: LinearGradient(colors: p.tone), onTap: () => ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t('demo_note'))))),
          ),
        ]),
      ),
    );
  }
}
