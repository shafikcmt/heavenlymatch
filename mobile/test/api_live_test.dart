import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:heavenlymatch/core/api.dart';
import 'package:heavenlymatch/data/live.dart';

/// Needs a running backend: flutter test test/api_live_test.dart --dart-define=API_BASE=http://127.0.0.1:8000/api
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('login + browse + profile against the real API', () async {
    HttpOverrides.global = null;
    await Api.login('demo.groom@heavenlymatch.test', 'password123');
    expect(Api.token, isNotNull);
    final list = await Live.browse('general');
    expect(list, isNotEmpty);
    final m = list.first;
    final p = await Live.profile(m.id);
    expect(p['biodata'], isA<Map>());
    // ignore: avoid_print
    print('OK ${list.length} members, first=${m.id} ${m.nameEn} ${m.age} ${m.height} ${m.eduEn} / ${m.locEn}');
    expect(() => Api.login('demo.groom@heavenlymatch.test', 'wrong'), throwsA(isA<ApiException>()));
  });
}
