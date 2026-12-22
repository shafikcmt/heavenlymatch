import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Saved login (Remember me). Stored in the platform keystore, not plain prefs.
class Session {
  static const _s = FlutterSecureStorage();

  static Future<(String, String)?> load() async {
    try {
      final e = await _s.read(key: 'email');
      final p = await _s.read(key: 'pass');
      if (e == null || p == null || e.isEmpty) return null;
      return (e, p);
    } catch (_) {
      return null;
    }
  }

  static Future<void> save(String? email, String? pass) async {
    try {
      if (email == null || pass == null || email.isEmpty) {
        await _s.delete(key: 'email');
        await _s.delete(key: 'pass');
      } else {
        await _s.write(key: 'email', value: email);
        await _s.write(key: 'pass', value: pass);
      }
    } catch (_) {}
  }

  static Future<String?> loadToken() async {
    try {
      return await _s.read(key: 'token');
    } catch (_) {
      return null;
    }
  }

  static Future<void> saveToken(String? token) async {
    try {
      if (token == null) {
        await _s.delete(key: 'token');
      } else {
        await _s.write(key: 'token', value: token);
      }
    } catch (_) {}
  }
}
