'use client'
import { Building2, TrendingUp, CreditCard, AlertTriangle } from 'lucide-react'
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
import { KpiCard } from '@/components/ui/kpi-card'
import { Badge, statusVariant } from '@/components/ui/badge'
import { PageHeader } from '@/components/ui/page-header'
import { useDashboardStats } from '@/hooks/use-dashboard'
import { usePaymentAnalytics } from '@/hooks/use-payments'
import { useMaintenance } from '@/hooks/use-maintenance'
import { usePayments } from '@/hooks/use-payments'
import { formatCurrency, formatDate } from '@/lib/utils'

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useDashboardStats()
  const { data: analytics } = usePaymentAnalytics()
  const { data: maintenanceData } = useMaintenance(1, { status: 'open', limit: '5' })
  const today = new Date()
  const nextWeek = new Date(today)
  nextWeek.setDate(today.getDate() + 7)
  const { data: paymentsData } = usePayments(1, {
    due_after: today.toISOString().split('T')[0],
    due_before: nextWeek.toISOString().split('T')[0],
    status: 'pending',
  })

  const chartData = Array.isArray(analytics) ? analytics : []
  const maintenance = maintenanceData?.data || []
  const upcomingPayments = paymentsData?.data || []

  return (
    <div>
      <PageHeader title="Dashboard" breadcrumb="Overview" />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KpiCard
          label="Total Properties"
          value={statsLoading ? '...' : stats?.total_properties ?? 0}
          icon={Building2}
        />
        <KpiCard
          label="Occupancy Rate"
          value={statsLoading ? '...' : `${stats?.occupancy_rate ?? 0}%`}
          icon={TrendingUp}
          deltaPositive={(stats?.occupancy_rate ?? 0) >= 80}
        />
        <KpiCard
          label="Collected This Month"
          value={statsLoading ? '...' : formatCurrency(stats?.rent_collected_this_month ?? 0)}
          icon={CreditCard}
          deltaPositive
        />
        <KpiCard
          label="Outstanding Rent"
          value={statsLoading ? '...' : formatCurrency(stats?.rent_outstanding ?? 0)}
          icon={AlertTriangle}
          deltaPositive={false}
        />
      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Revenue — Last 12 Months</h2>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: any) => formatCurrency(v)} />
              <Legend />
              <Bar dataKey="collected" name="Collected" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              <Bar dataKey="pending" name="Pending" fill="#F59E0B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
            No revenue data available yet
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Open Maintenance Requests */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Open Maintenance Requests</h2>
          {maintenance.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">No open requests</p>
          ) : (
            <div className="space-y-3">
              {maintenance.slice(0, 5).map((req: any) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">{req.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {req.unit?.unit_number} · {req.property?.name}
                    </p>
                  </div>
                  <Badge variant={statusVariant(req.priority || req.status)}>
                    {req.priority || req.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Payments */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">
            Payments Due — Next 7 Days
          </h2>
          {upcomingPayments.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">No payments due soon</p>
          ) : (
            <div className="space-y-3">
              {upcomingPayments.slice(0, 5).map((payment: any) => (
                <div
                  key={payment.id}
                  className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {payment.tenant?.full_name}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Due {formatDate(payment.due_date)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-gray-900">
                    {formatCurrency(payment.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
