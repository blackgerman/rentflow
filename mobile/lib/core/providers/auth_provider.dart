import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../api/api_client.dart';
import 'package:dio/dio.dart';

class AuthState {
  final bool isLoggedIn;
  final bool isLoading;
  final Map<String, dynamic>? user;
  AuthState({this.isLoggedIn = false, this.isLoading = true, this.user});
  AuthState copyWith({bool? isLoggedIn, bool? isLoading, Map<String, dynamic>? user}) =>
      AuthState(isLoggedIn: isLoggedIn ?? this.isLoggedIn, isLoading: isLoading ?? this.isLoading, user: user ?? this.user);
}

class AuthNotifier extends StateNotifier<AuthState> {
  final Dio _dio;
  static const _storage = FlutterSecureStorage();

  AuthNotifier(this._dio) : super(AuthState()) {
    _init();
  }

  Future<void> _init() async {
    final token = await _storage.read(key: 'access_token');
    if (token != null) {
      try {
        final res = await _dio.get('/landlord/me');
        state = AuthState(isLoggedIn: true, isLoading: false, user: res.data);
      } catch (_) {
        await _storage.deleteAll();
        state = AuthState(isLoggedIn: false, isLoading: false);
      }
    } else {
      state = AuthState(isLoggedIn: false, isLoading: false);
    }
  }

  Future<void> login(String email, String password) async {
    final res = await _dio.post('/auth/login', data: {'email': email, 'password': password});
    await _storage.write(key: 'access_token', value: res.data['access_token']);
    await _storage.write(key: 'refresh_token', value: res.data['refresh_token']);
    state = AuthState(isLoggedIn: true, isLoading: false, user: res.data['user']);
  }

  Future<void> logout() async {
    await _storage.deleteAll();
    state = AuthState(isLoggedIn: false, isLoading: false);
  }
}

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  return AuthNotifier(ref.watch(dioProvider));
});
