import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../widgets/common.dart';

/// Biodata builder: stepper with animated progress, one section per step.
class WizardScreen extends StatefulWidget {
  const WizardScreen({super.key});
  @override
  State<WizardScreen> createState() => _WizardScreenState();
}

class _WizardScreenState extends State<WizardScreen> {
  int step = 0;
  static const keys = ['w_basic', 'w_edu', 'w_career', 'w_family', 'w_religion', 'w_partner', 'w_contact', 'w_photo'];

  @override
  Widget build(BuildContext context) {
    final last = step == keys.length - 1;
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        title: Text(t('wizard_title')),
        leading: IconButton(icon: const Icon(Icons.close_rounded), onPressed: () => context.pop()),
      ),
      body: Column(children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 6, 20, 0),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Text('${t('step')} ${num2(step + 1)}/${num2(keys.length)}', style: const TextStyle(color: Hm.slate500, fontWeight: FontWeight.w600)),
              const Spacer(),
              Text('${num2(((step + 1) / keys.length * 100).round())}%', style: const TextStyle(color: Hm.primary700, fontWeight: FontWeight.w700)),
            ]),
            const SizedBox(height: 8),
            TweenAnimationBuilder<double>(
              tween: Tween(begin: 0, end: (step + 1) / keys.length),
              duration: const Duration(milliseconds: 450),
              curve: Curves.easeOutCubic,
              builder: (_, v, _) => ClipRRect(
                borderRadius: BorderRadius.circular(8),
                child: LinearProgressIndicator(value: v, minHeight: 8, backgroundColor: Hm.slate100, valueColor: const AlwaysStoppedAnimation(Hm.primary700)),
              ),
            ),
            const SizedBox(height: 14),
            SizedBox(
              height: 36,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: keys.length,
                separatorBuilder: (_, _) => const SizedBox(width: 6),
                itemBuilder: (_, i) => GestureDetector(
                  onTap: () => setState(() => step = i),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 220),
                    padding: const EdgeInsets.symmetric(horizontal: 13),
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: i == step ? Hm.primary700 : (i < step ? Hm.primary50 : Hm.slate100),
                      borderRadius: BorderRadius.circular(18),
                    ),
                    child: Row(children: [
                      if (i < step) const Padding(padding: EdgeInsets.only(right: 4), child: Icon(Icons.check_rounded, size: 14, color: Hm.primary700)),
                      Text(t(keys[i]), style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: i == step ? Colors.white : (i < step ? Hm.primary700 : Hm.slate500))),
                    ]),
                  ),
                ),
              ),
            ),
          ]),
        ),
        Expanded(
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 320),
            layoutBuilder: (cur, prev) => Stack(alignment: Alignment.topCenter, children: [...prev, ?cur]),
            transitionBuilder: (c, a) => FadeTransition(opacity: a, child: SlideTransition(position: Tween(begin: const Offset(.06, 0), end: Offset.zero).animate(a), child: c)),
            child: SingleChildScrollView(
              key: ValueKey(step),
              padding: const EdgeInsets.fromLTRB(20, 22, 20, 24),
              child: _stepBody(step),
            ),
          ),
        ),
        Container(
          padding: EdgeInsets.fromLTRB(20, 12, 20, 12 + MediaQuery.of(context).padding.bottom),
          decoration: const BoxDecoration(color: Colors.white, border: Border(top: BorderSide(color: Hm.slate100))),
          child: Row(children: [
            if (step > 0) ...[
              Expanded(
                child: OutlinedButton(
                  onPressed: () => setState(() => step--),
                  style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(54), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)), side: const BorderSide(color: Hm.slate200)),
                  child: Text(t('back')),
                ),
              ),
              const SizedBox(width: 12),
            ],
            Expanded(
              flex: 2,
              child: GradientButton(last ? t('submit_review') : t('next'), onTap: () {
                if (last) {
                  context.go('/home');
                } else {
                  setState(() => step++);
                }
              }),
            ),
          ]),
        ),
      ]),
    );
  }

  Widget _f(String label, {IconData? icon, TextInputType? kb, int lines = 1, String? hint}) => Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: TextField(
          keyboardType: kb,
          minLines: lines,
          maxLines: lines,
          decoration: InputDecoration(labelText: label, hintText: hint, prefixIcon: icon == null ? null : Icon(icon)),
        ),
      );

  Widget _chips(String title, List<String> o) => _ChipGroup(title: title, options: o);

  Widget _stepBody(int s) {
    switch (s) {
      case 0:
        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          _f(t('full_name'), icon: Icons.person_outline_rounded),
          _chips(isBn ? 'লিঙ্গ' : 'Gender', isBn ? ['পুরুষ', 'নারী'] : ['Male', 'Female']),
          _f(isBn ? 'জন্ম তারিখ' : 'Date of birth', icon: Icons.cake_outlined),
          _f(t('height'), icon: Icons.height_rounded),
          _chips(t('marital'), [t('unmarried'), t('divorced'), t('widowed')]),
          _f(isBn ? 'বর্তমান ঠিকানা' : 'Present address', icon: Icons.place_outlined),
        ]);
      case 1:
        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          _chips(isBn ? 'শিক্ষা পদ্ধতি' : 'Education system', isBn ? ['জেনারেল', 'মাদ্রাসা', 'ডিপ্লোমা'] : ['General', 'Madrasa', 'Diploma']),
          _f(isBn ? 'সর্বোচ্চ ডিগ্রি' : 'Highest degree', icon: Icons.school_outlined),
          _f(isBn ? 'প্রতিষ্ঠান' : 'Institution', icon: Icons.account_balance_outlined),
          _f(isBn ? 'ফলাফল / GPA' : 'Result / GPA', icon: Icons.grade_outlined),
        ]);
      case 2:
        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          _f(t('occupation'), icon: Icons.work_outline_rounded),
          _f(isBn ? 'প্রতিষ্ঠানের নাম' : 'Company', icon: Icons.business_outlined),
          _f(isBn ? 'পেশার বিবরণ' : 'About your work', lines: 4, hint: isBn ? 'কাজের ধরন লিখুন…' : 'Describe what you do…'),
        ]);
      case 3:
        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          _f(isBn ? 'পিতার পেশা' : "Father's occupation", icon: Icons.man_rounded),
          _f(isBn ? 'মাতার পেশা' : "Mother's occupation", icon: Icons.woman_rounded),
          _f(isBn ? 'ভাই কতজন' : 'Brothers', kb: TextInputType.number),
          _f(isBn ? 'বোন কতজন' : 'Sisters', kb: TextInputType.number),
          _chips(isBn ? 'পারিবারিক অবস্থা' : 'Family status', isBn ? ['মধ্যবিত্ত', 'উচ্চ মধ্যবিত্ত', 'ধনী'] : ['Middle', 'Upper middle', 'Wealthy']),
        ]);
      case 4:
        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          _chips(isBn ? 'নামাজ' : 'Prayer', isBn ? ['নিয়মিত', 'মাঝে মাঝে', 'চেষ্টা করছি'] : ['Regular', 'Sometimes', 'Trying']),
          _chips(isBn ? 'পর্দা' : 'Hijab/Modesty', isBn ? ['মেনে চলি', 'আংশিক', 'না'] : ['Observe', 'Partly', 'No']),
          _f(isBn ? 'শখ' : 'Hobby', lines: 2),
          _f(isBn ? 'পছন্দ-অপছন্দ' : 'Likes / dislikes', lines: 2),
          _f(isBn ? 'রুচিবোধ' : 'Taste', lines: 2),
          _f(isBn ? 'স্বপ্ন' : 'Dreams', lines: 2),
        ]);
      case 5:
        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          _chips(isBn ? 'পছন্দের বয়স' : 'Preferred age', ['১৮–২৫', '২৫–৩০', '৩০–৩৫', '৩৫+']),
          _chips(t('marital'), [t('unmarried'), t('divorced'), t('widowed')]),
          _f(isBn ? 'শিক্ষা' : 'Education', icon: Icons.school_outlined),
          _f(isBn ? 'অন্যান্য প্রত্যাশা' : 'Other expectations', lines: 4),
        ]);
      case 6:
        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          _chips(isBn ? 'যোগাযোগ কার মাধ্যমে' : 'Contact through', isBn ? ['নিজে', 'অভিভাবক', 'উভয়'] : ['Self', 'Guardian', 'Both']),
          _f(isBn ? 'মোবাইল নম্বর' : 'Mobile number', icon: Icons.phone_outlined, kb: TextInputType.phone),
          _f('WhatsApp', icon: Icons.chat_outlined, kb: TextInputType.phone),
          _f(isBn ? 'অভিভাবকের নম্বর' : 'Guardian number', icon: Icons.family_restroom_rounded, kb: TextInputType.phone),
        ]);
      default:
        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            for (var i = 0; i < 3; i++)
              Expanded(
                child: Container(
                  height: 120,
                  margin: EdgeInsets.only(right: i < 2 ? 10 : 0),
                  decoration: BoxDecoration(color: Hm.primary50, borderRadius: BorderRadius.circular(18), border: Border.all(color: Hm.primary200, width: 1.4)),
                  child: const Icon(Icons.add_a_photo_outlined, color: Hm.primary600, size: 30),
                ),
              ),
          ]),
          const SizedBox(height: 18),
          _chips(isBn ? 'ছবি কারা দেখবে' : 'Who can see photos', isBn ? ['সবাই', 'অনুমতি সাপেক্ষে', 'শুধু আমি'] : ['Everyone', 'On request', 'Only me']),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(color: Hm.emerald50, borderRadius: BorderRadius.circular(16)),
            child: Row(children: [
              const Icon(Icons.shield_outlined, color: Hm.emerald700),
              const SizedBox(width: 10),
              Expanded(child: Text(isBn ? 'আপনার অনুমতি ছাড়া ছবি কেউ দেখবে না।' : 'No one sees your photos without consent.', style: const TextStyle(color: Hm.emerald700))),
            ]),
          ),
        ]);
    }
  }
}

class _ChipGroup extends StatefulWidget {
  final String title;
  final List<String> options;
  const _ChipGroup({required this.title, required this.options});
  @override
  State<_ChipGroup> createState() => _ChipGroupState();
}

class _ChipGroupState extends State<_ChipGroup> {
  int? sel;
  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 18),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(widget.title, style: const TextStyle(fontWeight: FontWeight.w700, color: Hm.primary700, fontSize: 14.5)),
        const SizedBox(height: 8),
        Wrap(spacing: 8, runSpacing: 8, children: [
          for (var i = 0; i < widget.options.length; i++)
            ChoiceChip(
              label: Text(widget.options[i]),
              selected: sel == i,
              showCheckmark: false,
              selectedColor: Hm.primary700,
              labelStyle: TextStyle(color: sel == i ? Colors.white : Hm.ink, fontWeight: FontWeight.w600),
              side: const BorderSide(color: Hm.slate200),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
              onSelected: (_) {
                tap();
                setState(() => sel = i);
              },
            ),
        ]),
      ]),
    );
  }
}
