import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../providers/auth_provider.dart';
import '../../features/auth/login_screen.dart';
import '../../features/dashboard/dashboard_screen.dart';
import '../../features/properties/properties_screen.dart';
import '../../features/properties/property_detail_screen.dart';
import '../../features/payments/payments_screen.dart';
import '../../features/payments/payment_chart_screen.dart';
import '../../features/maintenance/maintenance_screen.dart';
import '../../features/maintenance/maintenance_detail_screen.dart';

class _AuthNotifierListenable extends ChangeNotifier {
  _AuthNotifierListenable(this._ref) {
    _ref.listen<AuthState>(authProvider, (_, __) => notifyListeners());
  }
  final Ref _ref;
}

final routerProvider = Provider<GoRouter>((ref) {
  final listenable = _AuthNotifierListenable(ref);

  return GoRouter(
    initialLocation: '/login',
    refreshListenable: listenable,
    redirect: (context, state) {
      final authState = ref.read(authProvider);
      final loggedIn = authState.isLoggedIn;
      final isLoginPage = state.matchedLocation == '/login';
      if (!loggedIn && !isLoginPage) return '/login';
      if (loggedIn && isLoginPage) return '/dashboard';
      return null;
    },
    routes: [
      GoRoute(path: '/login', builder: (_, __) => const LoginScreen()),
      GoRoute(path: '/dashboard', builder: (_, __) => const DashboardScreen()),
      GoRoute(path: '/properties', builder: (_, __) => const PropertiesScreen()),
      GoRoute(path: '/properties/:id', builder: (_, state) => PropertyDetailScreen(propertyId: state.pathParameters['id']!)),
      GoRoute(path: '/payments', builder: (_, __) => const PaymentsScreen()),
      GoRoute(path: '/payments/chart', builder: (_, __) => const PaymentChartScreen()),
      GoRoute(path: '/maintenance', builder: (_, __) => const MaintenanceScreen()),
      GoRoute(path: '/maintenance/:id', builder: (_, state) => MaintenanceDetailScreen(requestId: state.pathParameters['id']!)),
    ],
  );
});
