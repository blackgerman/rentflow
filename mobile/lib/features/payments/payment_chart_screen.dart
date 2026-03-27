import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:fl_chart/fl_chart.dart';
import 'package:intl/intl.dart';
import 'package:shimmer/shimmer.dart';
import '../../core/api/api_client.dart';
import '../../core/theme/theme.dart';

final paymentAnalyticsProvider = FutureProvider.autoDispose((ref) async {
  final dio = ref.watch(dioProvider);
  final res = await dio.get('/payments/analytics');
  return (res.data as List).cast<Map<String, dynamic>>();
});

class PaymentChartScreen extends ConsumerWidget {
  const PaymentChartScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final analyticsAsync = ref.watch(paymentAnalyticsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Revenue Analytics', style: TextStyle(fontWeight: FontWeight.bold))),
      body: analyticsAsync.when(
        loading: () => Shimmer.fromColors(
          baseColor: Colors.grey[300]!,
          highlightColor: Colors.grey[100]!,
          child: Column(children: [Container(height: 80, margin: const EdgeInsets.all(16), color: Colors.white), Container(height: 240, margin: const EdgeInsets.all(16), color: Colors.white)]),
        ),
        error: (e, _) => Center(child: Text('Error: $e')),
        data: (data) {
          if (data.isEmpty) return const Center(child: Text('No data'));

          final formatter = NumberFormat.currency(locale: 'fr_CA', symbol: 'CA\$');
          double totalCollected = 0;
          double totalPending = 0;
          double totalLate = 0;
          for (final m in data) {
            totalCollected += double.tryParse(m['collected']?.toString() ?? '0') ?? 0;
            totalPending += double.tryParse(m['pending']?.toString() ?? '0') ?? 0;
            totalLate += double.tryParse(m['late']?.toString() ?? '0') ?? 0;
          }
          final collectionRate = totalCollected + totalPending + totalLate > 0
              ? (totalCollected / (totalCollected + totalPending + totalLate) * 100).toStringAsFixed(1)
              : '0.0';

          return SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              // KPI chips
              Wrap(spacing: 8, runSpacing: 8, children: [
                _chip('Collected YTD', formatter.format(totalCollected), kSuccess),
                _chip('Outstanding', formatter.format(totalPending), kWarning),
                _chip('Late', formatter.format(totalLate), kError),
                _chip('Collection Rate', '$collectionRate%', kPrimary),
              ]),
              const SizedBox(height: 24),
              const Text('Last 12 Months', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
              const SizedBox(height: 12),
              SizedBox(
                height: 260,
                child: BarChart(
                  BarChartData(
                    barGroups: data.asMap().entries.map((e) {
                      final c = double.tryParse(e.value['collected']?.toString() ?? '0') ?? 0;
                      final p = double.tryParse(e.value['pending']?.toString() ?? '0') ?? 0;
                      return BarChartGroupData(x: e.key, barRods: [
                        BarChartRodData(toY: c, color: kPrimary, width: 12, borderRadius: BorderRadius.circular(3)),
                        BarChartRodData(toY: p, color: kWarning, width: 12, borderRadius: BorderRadius.circular(3)),
                      ], barsSpace: 4);
                    }).toList(),
                    borderData: FlBorderData(show: false),
                    gridData: const FlGridData(show: true, drawVerticalLine: false),
                    titlesData: FlTitlesData(
                      leftTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, reservedSize: 50, getTitlesWidget: (v, _) => Text(formatter.format(v), style: const TextStyle(fontSize: 9)))),
                      bottomTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, getTitlesWidget: (v, _) {
                        final idx = v.toInt();
                        if (idx < 0 || idx >= data.length) return const SizedBox();
                        return Text((data[idx]['month'] as String?)?.substring(5) ?? '', style: const TextStyle(fontSize: 9));
                      })),
                      topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                      rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 8),
              Row(children: [
                _legend('Collected', kPrimary),
                const SizedBox(width: 16),
                _legend('Pending', kWarning),
              ]),
            ]),
          );
        },
      ),
    );
  }

  Widget _chip(String label, String value, Color color) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
    decoration: BoxDecoration(color: color.withOpacity(0.1), borderRadius: BorderRadius.circular(8), border: Border.all(color: color.withOpacity(0.3))),
    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text(label, style: TextStyle(fontSize: 10, color: color)),
      Text(value, style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: color)),
    ]),
  );

  Widget _legend(String label, Color color) => Row(mainAxisSize: MainAxisSize.min, children: [
    Container(width: 12, height: 12, color: color),
    const SizedBox(width: 4),
    Text(label, style: const TextStyle(fontSize: 12)),
  ]);
}
