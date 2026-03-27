'use client'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { TrendingUp, CreditCard, AlertTriangle, DollarSign } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { KpiCard } from '@/components/ui/kpi-card'
import { usePaymentAnalytics } from '@/hooks/use-payments'
import { formatCurrency, formatDate } from '@/lib/utils'

export default function PaymentAnalyticsPage() {
  const { data: analytics, isLoading } = usePaymentAnalytics()

  const kpis = analytics?.summary || {}
  const monthlyData = analytics?.monthly_breakdown || []

  return (
    <div>
      <PageHeader title="Payment Analytics" breadcrumb="Payments / Analytics" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KpiCard
          label="Total Collected (YTD)"
          value={isLoading ? '...' : formatCurrency(kpis.total_collected ?? 0)}
          icon={DollarSign}
          deltaPositive
        />
        <KpiCard
          label="Total Pending"
          value={isLoading ? '...' : formatCurrency(kpis.total_pending ?? 0)}
          icon={CreditCard}
        />
        <KpiCard
          label="Total Late"
          value={isLoading ? '...' : formatCurrency(kpis.total_late ?? 0)}
          icon={AlertTriangle}
          deltaPositive={false}
        />
        <KpiCard
          label="Collection Rate"
          value={isLoading ? '...' : `${kpis.collection_rate ?? 0}%`}
          icon={TrendingUp}
          deltaPositive={(kpis.collection_rate ?? 0) >= 90}
        />
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Monthly Revenue Breakdown</h2>
        {monthlyData.length > 0 ? (
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis
                tick={{ fontSize: 12 }}
                tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip formatter={(v: any) => formatCurrency(v)} />
              <Legend />
              <Bar dataKey="collected" name="Collected" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              <Bar dataKey="pending" name="Pending" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              <Bar dataKey="late" name="Late" fill="#EF4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
            No analytics data available
          </div>
        )}
      </div>

      {monthlyData.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">Monthly Breakdown Table</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Month</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Collected</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Pending</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Late</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {monthlyData.map((row: any) => {
                  const rowTotal = (row.collected || 0) + (row.pending || 0) + (row.late || 0)
                  const rate = rowTotal > 0 ? Math.round(((row.collected || 0) / rowTotal) * 100) : 0
                  return (
                    <tr key={row.month} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">{row.month}</td>
                      <td className="px-4 py-3 text-right text-green-600">{formatCurrency(row.collected || 0)}</td>
                      <td className="px-4 py-3 text-right text-amber-600">{formatCurrency(row.pending || 0)}</td>
                      <td className="px-4 py-3 text-right text-red-600">{formatCurrency(row.late || 0)}</td>
                      <td className="px-4 py-3 text-right font-medium">{formatCurrency(rowTotal)}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={rate >= 90 ? 'text-green-600' : rate >= 70 ? 'text-amber-600' : 'text-red-600'}>
                          {rate}%
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
