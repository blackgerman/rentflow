import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:shimmer/shimmer.dart';
import '../../core/api/api_client.dart';
import '../../core/theme/theme.dart';

final paymentsFilterProvider = StateProvider<String?>((ref) => null);

final paymentsListProvider = FutureProvider.autoDispose((ref) async {
  final filter = ref.watch(paymentsFilterProvider);
  final dio = ref.watch(dioProvider);
  final params = filter != null ? '?status=$filter&limit=50' : '?limit=50';
  final res = await dio.get('/payments$params');
  return (res.data['data'] as List).cast<Map<String, dynamic>>();
});

class PaymentsScreen extends ConsumerWidget {
  const PaymentsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final filter = ref.watch(paymentsFilterProvider);
    final paymentsAsync = ref.watch(paymentsListProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Payments', style: TextStyle(fontWeight: FontWeight.bold)),
        actions: [IconButton(icon: const Icon(Icons.bar_chart), onPressed: () => context.push('/payments/chart'))],
      ),
      body: Column(children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(children: [
              _filterChip(ref, null, 'All', filter),
              const SizedBox(width: 8),
              _filterChip(ref, 'pending', 'Pending', filter),
              const SizedBox(width: 8),
              _filterChip(ref, 'late', 'Late', filter),
              const SizedBox(width: 8),
              _filterChip(ref, 'paid', 'Paid', filter),
            ]),
          ),
        ),
        Expanded(
          child: paymentsAsync.when(
            loading: () => Shimmer.fromColors(
              baseColor: Colors.grey[300]!,
              highlightColor: Colors.grey[100]!,
              child: ListView.builder(padding: const EdgeInsets.all(16), itemCount: 8, itemBuilder: (_, __) => Container(height: 64, margin: const EdgeInsets.only(bottom: 8), color: Colors.white)),
            ),
            error: (e, _) => Center(child: Text('Error: $e')),
            data: (payments) => _buildPaymentList(payments, ref),
          ),
        ),
      ]),
      floatingActionButton: FloatingActionButton(backgroundColor: kPrimary, foregroundColor: Colors.white, child: const Icon(Icons.add), onPressed: () {}),
    );
  }

  Widget _filterChip(WidgetRef ref, String? value, String label, String? current) {
    final selected = current == value;
    return FilterChip(
      label: Text(label),
      selected: selected,
      selectedColor: kPrimaryLight,
      checkmarkColor: kPrimary,
      labelStyle: TextStyle(color: selected ? kPrimary : Colors.grey[700], fontWeight: selected ? FontWeight.bold : FontWeight.normal),
      onSelected: (_) => ref.read(paymentsFilterProvider.notifier).state = value,
    );
  }

  Widget _buildPaymentList(List<Map<String, dynamic>> payments, WidgetRef ref) {
    if (payments.isEmpty) return const Center(child: Text('No payments found', style: TextStyle(color: Colors.grey)));
    final formatter = NumberFormat.currency(locale: 'fr_CA', symbol: 'CA\$');

    // Group by month
    final grouped = <String, List<Map<String, dynamic>>>{};
    for (final p in payments) {
      final month = (p['due_date'] as String?)?.substring(0, 7) ?? 'Unknown';
      grouped.putIfAbsent(month, () => []).add(p);
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: grouped.length,
      itemBuilder: (_, gi) {
        final month = grouped.keys.elementAt(gi);
        final monthPayments = grouped[month]!;
        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Padding(
            padding: const EdgeInsets.only(bottom: 8, top: 16),
            child: Text(month, style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.grey)),
          ),
          ...monthPayments.map((p) {
            final status = p['status'] as String? ?? 'pending';
            final statusColor = status == 'paid' ? kSuccess : status == 'late' ? kError : status == 'partial' ? kWarning : Colors.grey;
            return Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                title: Text(p['tenant']?['full_name'] as String? ?? 'Unknown', style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 14)),
                subtitle: Text('Unit ${p['lease']?['unit']?['unit_number'] ?? '?'} · ${p['due_date'] ?? ''}', style: const TextStyle(fontSize: 12)),
                trailing: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.end, children: [
                  Text(formatter.format(double.tryParse(p['amount']?.toString() ?? '0') ?? 0), style: const TextStyle(fontWeight: FontWeight.bold)),
                  Container(margin: const EdgeInsets.only(top: 2), padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2), decoration: BoxDecoration(color: statusColor.withOpacity(0.1), borderRadius: BorderRadius.circular(8)), child: Text(status, style: TextStyle(fontSize: 10, color: statusColor, fontWeight: FontWeight.w600))),
                ]),
              ),
            );
          }),
        ]);
      },
    );
  }
}
