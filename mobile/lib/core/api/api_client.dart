import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

// Android emulator  → 10.0.2.2
// iOS simulator     → 127.0.0.1
// Real device       → your Mac's LAN IP (e.g. 10.0.0.98)
const String apiBaseUrl = 'http://10.0.0.98:3001/api';

const _storage = FlutterSecureStorage();

Dio createDio() {
  final dio = Dio(BaseOptions(
    baseUrl: apiBaseUrl,
    connectTimeout: const Duration(seconds: 10),
    receiveTimeout: const Duration(seconds: 10),
    headers: {'Content-Type': 'application/json'},
  ));

  dio.interceptors.add(InterceptorsWrapper(
    onRequest: (options, handler) async {
      final token = await _storage.read(key: 'access_token');
      if (token != null) {
        options.headers['Authorization'] = 'Bearer $token';
      }
      return handler.next(options);
    },
    onError: (error, handler) async {
      if (error.response?.statusCode == 401) {
        try {
          final refreshToken = await _storage.read(key: 'refresh_token');
          if (refreshToken == null) throw Exception('No refresh token');

          final refreshDio = Dio(BaseOptions(baseUrl: apiBaseUrl, connectTimeout: const Duration(seconds: 10)));
          final res = await refreshDio.post('/auth/refresh', data: {'refresh_token': refreshToken});

          await _storage.write(key: 'access_token', value: res.data['access_token']);
          await _storage.write(key: 'refresh_token', value: res.data['refresh_token']);

          final opts = error.requestOptions;
          opts.headers['Authorization'] = 'Bearer ${res.data['access_token']}';
          final response = await dio.fetch(opts);
          return handler.resolve(response);
        } catch (_) {
          await _storage.deleteAll();
          // Navigate to login — handled by router redirect
        }
      }
      return handler.next(error);
    },
  ));

  return dio;
}

final dioProvider = Provider<Dio>((ref) => createDio());
