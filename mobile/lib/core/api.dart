import 'dart:convert';
import 'dart:io';
import 'session.dart';

class ApiException implements Exception {
  final int status;
  final String message;
  final dynamic data;
  ApiException(this.status, this.message, [this.data]);
  @override
  String toString() => message;
}

/// Thin JSON client for the Laravel backend (Sanctum bearer token).
/// Base URL can be overridden at build time: --dart-define=API_BASE=http://10.0.2.2:8000/api
class Api {
  static const base = String.fromEnvironment('API_BASE', defaultValue: 'https://heavenlymatch.net/api');
  static String? token;
  static Map<String, dynamic>? me;

  static Future<dynamic> _send(String method, String path, {Map<String, dynamic>? query, Object? body}) async {
    final uri = Uri.parse('$base$path').replace(queryParameters: query?.map((k, v) => MapEntry(k, '$v')));
    final c = HttpClient()..connectionTimeout = const Duration(seconds: 15);
    try {
      final req = await c.openUrl(method, uri);
      req.headers.set('Accept', 'application/json');
      if (token != null) req.headers.set('Authorization', 'Bearer $token');
      if (body != null) {
        req.headers.set('Content-Type', 'application/json');
        req.add(utf8.encode(jsonEncode(body)));
      }
      final res = await req.close().timeout(const Duration(seconds: 30));
      final text = await res.transform(utf8.decoder).join();
      dynamic json;
      try {
        json = text.isEmpty ? null : jsonDecode(text);
      } catch (_) {}
      if (res.statusCode >= 400) {
        if (res.statusCode == 401 && token != null) {
          token = null;
          await Session.saveToken(null);
        }
        var msg = json is Map && json['message'] is String ? json['message'] as String : 'Error ${res.statusCode}';
        if (json is Map && json['errors'] is Map) {
          final first = (json['errors'] as Map).values.first;
          if (first is List && first.isNotEmpty) msg = '${first.first}';
        }
        throw ApiException(res.statusCode, msg, json);
      }
      return json;
    } on SocketException {
      throw ApiException(0, 'No internet connection');
    } on HandshakeException {
      throw ApiException(0, 'Secure connection failed');
    } finally {
      c.close();
    }
  }

  static Future<dynamic> get(String path, {Map<String, dynamic>? query}) => _send('GET', path, query: query);
  static Future<dynamic> delete(String path, [Object? body]) => _send('DELETE', path, body: body);
  static Future<dynamic> put(String path, [Object? body]) => _send('PUT', path, body: body ?? {});

  /// multipart/form-data upload of one file.
  static Future<dynamic> upload(String path, String field, List<int> bytes, String filename) async {
    final boundary = '----hm${DateTime.now().microsecondsSinceEpoch}';
    final head = '--$boundary\r\nContent-Disposition: form-data; name="$field"; filename="$filename"\r\nContent-Type: ${filename.toLowerCase().endsWith('.png') ? 'image/png' : filename.toLowerCase().endsWith('.webp') ? 'image/webp' : 'image/jpeg'}\r\n\r\n';
    final tail = '\r\n--$boundary--\r\n';
    final c = HttpClient()..connectionTimeout = const Duration(seconds: 15);
    try {
      final req = await c.openUrl('POST', Uri.parse('$base$path'));
      req.headers.set('Accept', 'application/json');
      if (token != null) req.headers.set('Authorization', 'Bearer $token');
      req.headers.set('Content-Type', 'multipart/form-data; boundary=$boundary');
      req.add(utf8.encode(head));
      req.add(bytes);
      req.add(utf8.encode(tail));
      final res = await req.close().timeout(const Duration(minutes: 2));
      final text = await res.transform(utf8.decoder).join();
      dynamic json;
      try {
        json = text.isEmpty ? null : jsonDecode(text);
      } catch (_) {}
      if (res.statusCode >= 400) {
        var msg = json is Map && json['message'] is String ? json['message'] as String : 'Error ${res.statusCode}';
        if (json is Map && json['errors'] is Map) {
          final first = (json['errors'] as Map).values.first;
          if (first is List && first.isNotEmpty) msg = '${first.first}';
        }
        throw ApiException(res.statusCode, msg, json);
      }
      return json;
    } on SocketException {
      throw ApiException(0, 'No internet connection');
    } finally {
      c.close();
    }
  }
  static Future<dynamic> post(String path, [Object? body]) => _send('POST', path, body: body ?? {});

  static Future<void> login(String email, String password) async {
    final r = await post('/auth/login', {'email': email, 'password': password});
    token = r['token'] as String;
    me = Map<String, dynamic>.from(r);
    await Session.saveToken(token);
  }

  /// Re-read the member summary (plan, contact quota …) after something changed it.
  static Future<void> refreshMe() async {
    try {
      me = Map<String, dynamic>.from(await get('/auth/me'));
    } on ApiException {
      // keep the previous summary
    }
  }

  /// Restore a saved token; returns false when none / expired.
  static Future<bool> restore() async {
    token = await Session.loadToken();
    if (token == null) return false;
    try {
      me = Map<String, dynamic>.from(await get('/auth/me'));
      return true;
    } on ApiException catch (e) {
      if (e.status == 401) return false;
      return true; // offline: keep the token, screens show their own error state
    }
  }

  static Future<void> logout() async {
    try {
      await post('/auth/logout');
    } catch (_) {}
    token = null;
    me = null;
    await Session.saveToken(null);
  }
}
