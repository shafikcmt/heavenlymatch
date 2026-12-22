import 'dart:convert';
import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:heavenlymatch/core/api.dart';
import 'package:heavenlymatch/data/wizard_schema.dart';
import 'package:heavenlymatch/data/wizard_sync.dart';

/// Round-trips the real wizard through the live API:
/// load → map to local state → map back → save every step → server data must not change.
/// Run: flutter test test/wizard_sync_test.dart --dart-define=API_BASE=http://127.0.0.1:8000/api
void main() {
  test('wizard load → save round trip keeps the server biodata intact', () async {
    List<dynamic> j(String n) => jsonDecode(File('assets/data/$n.json').readAsStringSync());
    final sync = WizardSync(j('divisions'), j('districts'), j('upazilas'));
    await Api.login('demo.groom@heavenlymatch.test', 'password123');

    final before = Map<String, dynamic>.from((await Api.get('/v1/biodata/wizard/1'))['biodata']);
    final v = <String, dynamic>{};
    sync.load(before, v);
    expect(v['present_division'], isNotNull, reason: 'division name should map to a local id');

    for (final s in kSteps) {
      final body = sync.payload(s, v, (_) => true)..['save_draft'] = true;
      final r = await Api.post('/v1/biodata/wizard/${s.id}', body);
      expect(r['ok'], true, reason: 'step ${s.id}');
    }

    // Non-draft ("Save & next"): either accepted or a clear server validation message — never a crash.
    for (final s in kSteps) {
      final body = sync.payload(s, v, (_) => true)..['save_draft'] = false;
      try {
        final r = await Api.post('/v1/biodata/wizard/${s.id}', body);
        // ignore: avoid_print
        print('step ${s.id}: ok next=${r['next_step']} submitted=${r['submitted']} pct=${r['completeness']}');
      } on ApiException catch (e) {
        // ignore: avoid_print
        print('step ${s.id}: ${e.status} ${e.message}');
      }
    }

    final after = Map<String, dynamic>.from((await Api.get('/v1/biodata/wizard/1'))['biodata']);
    expect(after['current_division'], before['current_division'] ?? before['division'], reason: 'legacy address becomes the present address');
    for (final k in ['division', 'district', 'birth_date', 'marital_status', 'height_cm', 'highest_qualification', 'father_name', 'partner_age_min', 'guardian_mobile']) {
      expect('${after[k]}', '${before[k]}', reason: k);
    }
    expect((after['education_details'] as List).length, (before['education_details'] as List).length);
  });
}
