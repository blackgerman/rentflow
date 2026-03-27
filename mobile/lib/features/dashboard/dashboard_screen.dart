import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:shimmer/shimmer.dart';
import 'package:intl/intl.dart';
import '../../core/api/api_client.dart';
import '../../core/theme/theme.dart';

final dashboardStatsProvider = FutureProvider((ref) async {
  final dio = ref.watch(dioProvider);
  final res = await dio.get('/landlord/stats');
  return res.data as Map<String, dynamic>;
});

final openMaintenanceProvider = FutureProvider((ref) async {
  final dio = ref.watch(dioProvider);
  final res = await dio.get('/maintenance?status=open&limit=5');
  return (res.data['data'] as List).cast<Map<String, dynamic>>();
});

final upcomingPaymentsProvider = FutureProvider((ref) async {
  final dio = ref.watch(dioProvider);
  final now = DateTime.now();
  final future = now.add(const Duration(days: 7));
  final fmt = DateFormat('yyyy-MM-dd');
  final res = await dio.get('/payments?status=pending&startDate=${fmt.format(now)}&endDate=${fmt.format(future)}&limit=5');
  return (res.data['data'] as List).cast<Map<String, dynamic>>();
});

final unitPaymentStatusProvider = FutureProvider((ref) async {
  final dio = ref.watch(dioProvider);
  final now = DateTime.now();
  final firstDay = DateTime(now.year, now.month, 1);
  final lastDay = DateTime(now.year, now.month + 1, 0);
  final fmt = DateFormat('yyyy-MM-dd');
  final res = await dio.get('/payments?startDate=${fmt.format(firstDay)}&endDate=${fmt.format(lastDay)}&limit=200');
  final payments = (res.data['data'] as List).cast<Map<String, dynamic>>();

  // Per unit, keep the worst status (late > pending > partial > paid)
  const statusRank = {'late': 0, 'pending': 1, 'partial': 2, 'paid': 3};
  final Map<String, Map<String, dynamic>> byUnit = {};
  for (final p in payments) {
    final unitNum = p['lease']?['unit']?['unit_number']?.toString() ?? '?';
    final propertyName = p['lease']?['unit']?['property']?['name'] as String? ?? '';
    final key = '$propertyName|$unitNum';
    final status = (p['status'] as String? ?? 'pending').toLowerCase();
    if (!byUnit.containsKey(key) ||
        (statusRank[status] ?? 99) < (statusRank[byUnit[key]!['status']] ?? 99)) {
      byUnit[key] = {
        'unit': unitNum,
        'property': propertyName,
        'tenant': p['tenant']?['full_name'] as String? ?? 'Unknown',
        'amount': p['amount'],
        'status': status,
        'due_date': p['due_date'],
      };
    }
  }

  final units = byUnit.values.toList()
    ..sort((a, b) =>
        (statusRank[a['status']] ?? 99).compareTo(statusRank[b['status']] ?? 99));
  return units;
});

class DashboardScreen extends ConsumerWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final stats = ref.watch(dashboardStatsProvider);
    final maintenance = ref.watch(openMaintenanceProvider);
    final payments = ref.watch(upcomingPaymentsProvider);
    final unitStatus = ref.watch(unitPaymentStatusProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Dashboard', style: TextStyle(fontWeight: FontWeight.bold)),
        actions: [
          IconButton(icon: const Icon(Icons.notifications_outlined), onPressed: () {}),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(dashboardStatsProvider);
          ref.invalidate(openMaintenanceProvider);
          ref.invalidate(upcomingPaymentsProvider);
          ref.invalidate(unitPaymentStatusProvider);
        },
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            stats.when(
              loading: () => _shimmerGrid(),
              error: (e, _) => Text('Error: $e'),
              data: (data) => _kpiGrid(data),
            ),
            const SizedBox(height: 24),
            _sectionHeader('Rent Status This Month', onTap: () => context.push('/payments')),
            const SizedBox(height: 12),
            unitStatus.when(
              loading: () => _shimmerList(4),
              error: (e, _) => Text('Error: $e'),
              data: (units) => units.isEmpty
                  ? const Text('No payment data this month', style: TextStyle(color: Colors.grey))
                  : _unitStatusSection(units),
            ),
            const SizedBox(height: 24),
            const Text('Open Maintenance', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            maintenance.when(
              loading: () => _shimmerList(3),
              error: (e, _) => Text('Error: $e'),
              data: (list) => list.isEmpty
                  ? const Text('No open requests', style: TextStyle(color: Colors.grey))
                  : SizedBox(
                      height: 120,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: list.length,
                        separatorBuilder: (_, __) => const SizedBox(width: 12),
                        itemBuilder: (_, i) => _maintenanceCard(list[i], context),
                      ),
                    ),
            ),
            const SizedBox(height: 24),
            const Text('Upcoming Payments (7 days)', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            payments.when(
              loading: () => _shimmerList(3),
              error: (e, _) => Text('Error: $e'),
              data: (list) => list.isEmpty
                  ? const Text('No upcoming payments', style: TextStyle(color: Colors.grey))
                  : Column(children: list.map((p) => _paymentTile(p)).toList()),
            ),
          ],
        ),
      ),
    );
  }

  Widget _sectionHeader(String title, {VoidCallback? onTap}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        if (onTap != null)
          GestureDetector(
            onTap: onTap,
            child: const Text('See all', style: TextStyle(fontSize: 13, color: kPrimary)),
          ),
      ],
    );
  }

  Widget _unitStatusSection(List<Map<String, dynamic>> units) {
    final late = units.where((u) => u['status'] == 'late').toList();
    final pending = units.where((u) => u['status'] == 'pending').toList();
    final partial = units.where((u) => u['status'] == 'partial').toList();
    final paid = units.where((u) => u['status'] == 'paid').toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Summary bar
        _statusSummaryBar(units),
        const SizedBox(height: 16),
        if (late.isNotEmpty) ...[
          _statusGroupHeader('Late', late.length, kError),
          const SizedBox(height: 8),
          ...late.map((u) => _unitTile(u)),
          const SizedBox(height: 12),
        ],
        if (pending.isNotEmpty) ...[
          _statusGroupHeader('Pending', pending.length, kWarning),
          const SizedBox(height: 8),
          ...pending.map((u) => _unitTile(u)),
          const SizedBox(height: 12),
        ],
        if (partial.isNotEmpty) ...[
          _statusGroupHeader('Partial', partial.length, Colors.orange),
          const SizedBox(height: 8),
          ...partial.map((u) => _unitTile(u)),
          const SizedBox(height: 12),
        ],
        if (paid.isNotEmpty) ...[
          _statusGroupHeader('Paid', paid.length, kSuccess),
          const SizedBox(height: 8),
          ...paid.map((u) => _unitTile(u)),
        ],
      ],
    );
  }

  Widget _statusSummaryBar(List<Map<String, dynamic>> units) {
    final total = units.length;
    if (total == 0) return const SizedBox.shrink();

    final counts = <String, int>{
      'late': units.where((u) => u['status'] == 'late').length,
      'pending': units.where((u) => u['status'] == 'pending').length,
      'partial': units.where((u) => u['status'] == 'partial').length,
      'paid': units.where((u) => u['status'] == 'paid').length,
    };
    final colors = {'late': kError, 'pending': kWarning, 'partial': Colors.orange, 'paid': kSuccess};

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(4),
          child: Row(
            children: counts.entries
                .where((e) => e.value > 0)
                .map((e) => Expanded(
                      flex: e.value,
                      child: Container(height: 8, color: colors[e.key]),
                    ))
                .toList(),
          ),
        ),
        const SizedBox(height: 8),
        Row(
          children: counts.entries
              .where((e) => e.value > 0)
              .map((e) => Padding(
                    padding: const EdgeInsets.only(right: 16),
                    child: Row(children: [
                      Container(width: 8, height: 8, decoration: BoxDecoration(color: colors[e.key], shape: BoxShape.circle)),
                      const SizedBox(width: 4),
                      Text('${e.value} ${e.key}', style: TextStyle(fontSize: 11, color: Colors.grey[600])),
                    ]),
                  ))
              .toList(),
        ),
      ],
    );
  }

  Widget _statusGroupHeader(String label, int count, Color color) {
    return Row(children: [
      Container(width: 10, height: 10, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
      const SizedBox(width: 6),
      Text('$label ($count)', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: color)),
    ]);
  }

  Widget _unitTile(Map<String, dynamic> u) {
    final formatter = NumberFormat.currency(locale: 'fr_CA', symbol: 'CA\$');
    final amount = double.tryParse(u['amount']?.toString() ?? '0') ?? 0;
    final status = u['status'] as String;
    final statusColor = status == 'late' ? kError : status == 'paid' ? kSuccess : status == 'partial' ? Colors.orange : kWarning;

    return Card(
      margin: const EdgeInsets.only(bottom: 6),
      child: ListTile(
        dense: true,
        leading: Container(
          width: 36,
          height: 36,
          decoration: BoxDecoration(color: statusColor.withOpacity(0.1), borderRadius: BorderRadius.circular(8)),
          child: Center(child: Icon(
            status == 'late' ? Icons.warning_rounded : status == 'paid' ? Icons.check_circle : Icons.schedule,
            size: 18,
            color: statusColor,
          )),
        ),
        title: Text(u['tenant'] as String, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500)),
        subtitle: Text('${u['property']} · Unit ${u['unit']}', style: const TextStyle(fontSize: 11)),
        trailing: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.end, children: [
          Text(formatter.format(amount), style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
          Text(u['due_date'] as String? ?? '', style: TextStyle(fontSize: 10, color: Colors.grey[500])),
        ]),
      ),
    );
  }

  Widget _kpiGrid(Map<String, dynamic> data) {
    final formatter = NumberFormat.currency(locale: 'fr_CA', symbol: 'CA\$');
    final items = [
      {'label': 'Properties', 'value': '${data['total_properties'] ?? 0}', 'icon': Icons.apartment},
      {'label': 'Occupancy', 'value': '${data['occupancy_rate'] ?? 0}%', 'icon': Icons.people},
      {'label': 'Collected', 'value': formatter.format(double.tryParse(data['rent_collected_this_month']?.toString() ?? '0') ?? 0), 'icon': Icons.check_circle},
      {'label': 'Outstanding', 'value': formatter.format(double.tryParse(data['rent_outstanding']?.toString() ?? '0') ?? 0), 'icon': Icons.warning},
    ];
    return GridView.count(
      crossAxisCount: 2,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      crossAxisSpacing: 12,
      mainAxisSpacing: 12,
      childAspectRatio: 1.4,
      children: items.map((item) => Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
            Icon(item['icon'] as IconData, color: kPrimary, size: 24),
            Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(item['label'] as String, style: const TextStyle(fontSize: 12, color: Colors.grey)),
              Text(item['value'] as String, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            ]),
          ]),
        ),
      )).toList(),
    );
  }

  Widget _maintenanceCard(Map<String, dynamic> req, BuildContext context) {
    final priority = req['priority'] as String? ?? 'medium';
    final Color priorityColor = priority == 'urgent' ? kError : priority == 'high' ? kWarning : kPrimary;
    return SizedBox(
      width: 200,
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Container(width: 8, height: 8, decoration: BoxDecoration(color: priorityColor, shape: BoxShape.circle)),
            const SizedBox(height: 8),
            Text(req['title'] as String? ?? '', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13), maxLines: 2, overflow: TextOverflow.ellipsis),
            const Spacer(),
            Text(req['unit']?['property']?['name'] as String? ?? '', style: TextStyle(fontSize: 11, color: Colors.grey[500]), maxLines: 1, overflow: TextOverflow.ellipsis),
          ]),
        ),
      ),
    );
  }

  Widget _paymentTile(Map<String, dynamic> p) {
    final formatter = NumberFormat.currency(locale: 'fr_CA', symbol: 'CA\$');
    final amount = double.tryParse(p['amount']?.toString() ?? '0') ?? 0;
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: ListTile(
        title: Text(p['tenant']?['full_name'] as String? ?? 'Unknown', style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 14)),
        subtitle: Text(p['due_date'] as String? ?? '', style: const TextStyle(fontSize: 12)),
        trailing: Text(formatter.format(amount), style: const TextStyle(fontWeight: FontWeight.bold, color: kPrimary)),
      ),
    );
  }

  Widget _shimmerGrid() => Shimmer.fromColors(
    baseColor: Colors.grey[300]!,
    highlightColor: Colors.grey[100]!,
    child: GridView.count(
      crossAxisCount: 2,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      crossAxisSpacing: 12,
      mainAxisSpacing: 12,
      childAspectRatio: 1.4,
      children: List.generate(4, (_) => Container(decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12)))),
    ),
  );

  Widget _shimmerList(int count) => Shimmer.fromColors(
    baseColor: Colors.grey[300]!,
    highlightColor: Colors.grey[100]!,
    child: Column(children: List.generate(count, (_) => Container(height: 60, margin: const EdgeInsets.only(bottom: 8), decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(8))))),
  );
}
