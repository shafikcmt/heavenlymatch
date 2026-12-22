import 'package:flutter_test/flutter_test.dart';
import 'package:heavenlymatch/core/i18n.dart';
import 'package:heavenlymatch/features/profile/profile_sections.dart';
import 'package:heavenlymatch/features/wizard/education_section.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  for (final l in ['en', 'bn']) {
    test('no raw keys as labels ($l)', () async {
      lang.value = l;
      await Lang.load();
      await EduData.load();
      final b = <String, dynamic>{'marital_status': 'divorced', 'has_children': true, 'health_status': 'minor_condition'};
      for (final g in ['male', 'female']) {
        for (final m in ['islamic', 'general']) {
          final bad = <String>[];
          for (final s in buildSections({'gender': g, 'platform_mode': m, 'profile_created_for': 'self'}, {...b, 'about_me': 'x'}, 30)) {
            if (RegExp(r'^[a-z0-9_]+$').hasMatch(s.$2)) bad.add(s.$2);
            for (final i in s.$3) {
              if (RegExp(r'^[a-z0-9_]+$').hasMatch(i.label)) bad.add(i.label);
            }
          }
          expect(bad, isEmpty, reason: '$l $g $m: $bad');
        }
      }
    });
  }
}
