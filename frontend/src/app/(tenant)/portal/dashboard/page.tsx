'use client'
import { useQuery } from '@tanstack/react-query'
import { CreditCard, FileText, Home, Calendar } from 'lucide-react'
import { Badge, statusVariant } from '@/components/ui/badge'
import { PageHeader } from '@/components/ui/page-header'
import { formatCurrency, formatDate } from '@/lib/utils'
import api from '@/lib/api'

const useTenantDashboard = () =>
  useQuery({
    queryKey: ['tenant-dashboard'],
    queryFn: () => api.get('/tenant-portal/dashboard').then((r) => r.data),
  })

export default function TenantDashboardPage() {
  const { data, isLoading } = useTenantDashboard()

  const activeLease = data?.active_lease
  const nextPayment = data?.next_payment

  return (
    <div>
      <PageHeader title="My Dashboard" breadcrumb="Tenant Portal" />

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">Loading...</div>
      ) : (
        <div className="space-y-6">
          {/* Active Lease Card */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Home size={18} className="text-primary-600" />
              <h2 className="text-base font-semibold text-gray-900">Active Lease</h2>
            </div>
            {activeLease ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-xs text-gray-500">Unit</p>
                  <p className="font-medium text-gray-900 mt-0.5">
                    {activeLease.unit?.unit_number || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Property</p>
                  <p className="font-medium text-gray-900 mt-0.5">
                    {activeLease.unit?.property?.name || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Monthly Rent</p>
                  <p className="font-medium text-gray-900 mt-0.5">
                    {formatCurrency(activeLease.monthly_rent)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Status</p>
                  <Badge variant={statusVariant(activeLease.status)} className="mt-0.5">
                    {activeLease.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Start Date</p>
                  <p className="font-medium text-gray-900 mt-0.5">
                    {formatDate(activeLease.start_date)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">End Date</p>
                  <p className="font-medium text-gray-900 mt-0.5">
                    {formatDate(activeLease.end_date)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Rent Due Day</p>
                  <p className="font-medium text-gray-900 mt-0.5">
                    Day {activeLease.rent_due_day} of each month
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-400">No active lease found.</p>
            )}
          </div>

          {/* Next Payment Card */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <CreditCard size={18} className="text-primary-600" />
              <h2 className="text-base font-semibold text-gray-900">Next Payment Due</h2>
            </div>
            {nextPayment ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-3xl font-bold text-gray-900">
                    {formatCurrency(nextPayment.amount)}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    Due on {formatDate(nextPayment.due_date)}
                  </p>
                  <Badge variant={statusVariant(nextPayment.status)} className="mt-2">
                    {nextPayment.status}
                  </Badge>
                </div>
                {nextPayment.status === 'pending' && (
                  <div className="text-right">
                    <p className="text-xs text-gray-500 mb-2">
                      Payment type: {nextPayment.payment_type}
                    </p>
                    <p className="text-xs text-gray-400">
                      Contact your landlord to make a payment.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-400">No upcoming payments.</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
