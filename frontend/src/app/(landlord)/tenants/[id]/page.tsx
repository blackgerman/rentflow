'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import * as Tabs from '@radix-ui/react-tabs'
import { ColumnDef } from '@tanstack/react-table'
import { PageHeader } from '@/components/ui/page-header'
import { DataTable } from '@/components/ui/data-table'
import { Badge, statusVariant } from '@/components/ui/badge'
import { useTenant, useTenantLeases, useTenantPayments } from '@/hooks/use-tenants'
import { formatCurrency, formatDate } from '@/lib/utils'

export default function TenantDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [paymentPage, setPaymentPage] = useState(1)
  const { data: tenant, isLoading } = useTenant(id)
  const { data: leasesData } = useTenantLeases(id)
  const { data: paymentsData } = useTenantPayments(id, paymentPage)

  const leases = leasesData?.data || []
  const payments = paymentsData?.data || []
  const paymentsTotal = paymentsData?.total

  const leaseColumns: ColumnDef<any>[] = [
    { accessorKey: 'unit.unit_number', header: 'Unit', cell: ({ row }) => row.original.unit?.unit_number || '—' },
    { accessorKey: 'property', header: 'Property', cell: ({ row }) => row.original.unit?.property?.name || '—' },
    { accessorKey: 'start_date', header: 'Start', cell: ({ getValue }) => formatDate(getValue<string>()) },
    { accessorKey: 'end_date', header: 'End', cell: ({ getValue }) => formatDate(getValue<string>()) },
    { accessorKey: 'monthly_rent', header: 'Rent', cell: ({ getValue }) => formatCurrency(getValue<number>()) },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => (
        <Badge variant={statusVariant(getValue<string>())}>{getValue<string>()}</Badge>
      ),
    },
  ]

  const paymentColumns: ColumnDef<any>[] = [
    { accessorKey: 'due_date', header: 'Due Date', cell: ({ getValue }) => formatDate(getValue<string>()) },
    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => formatCurrency(getValue<number>()) },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => (
        <Badge variant={statusVariant(getValue<string>())}>{getValue<string>()}</Badge>
      ),
    },
    { accessorKey: 'payment_method', header: 'Method', cell: ({ getValue }) => getValue<string>() || '—' },
    { accessorKey: 'paid_at', header: 'Paid At', cell: ({ getValue }) => formatDate(getValue<string>()) },
  ]

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 text-gray-400">Loading...</div>
    )
  }

  return (
    <div>
      <PageHeader title={tenant?.full_name || 'Tenant'} breadcrumb="Tenants / Detail" />
      <div className="bg-white rounded-lg border border-gray-200 p-5 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-xs text-gray-500">Email</p>
            <p className="font-medium text-gray-900 mt-0.5">{tenant?.email}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Phone</p>
            <p className="font-medium text-gray-900 mt-0.5">{tenant?.phone || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Emergency Contact</p>
            <p className="font-medium text-gray-900 mt-0.5">
              {tenant?.emergency_contact_name || '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Emergency Phone</p>
            <p className="font-medium text-gray-900 mt-0.5">
              {tenant?.emergency_contact_phone || '—'}
            </p>
          </div>
        </div>
      </div>

      <Tabs.Root defaultValue="leases">
        <Tabs.List className="flex gap-1 border-b border-gray-200 mb-6">
          {['leases', 'payments', 'documents'].map((tab) => (
            <Tabs.Trigger
              key={tab}
              value={tab}
              className="px-4 py-2 text-sm font-medium capitalize text-gray-500 data-[state=active]:text-primary-600 data-[state=active]:border-b-2 data-[state=active]:border-primary-600 -mb-px"
            >
              {tab}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="leases">
          <DataTable data={leases} columns={leaseColumns} />
        </Tabs.Content>

        <Tabs.Content value="payments">
          <DataTable
            data={payments}
            columns={paymentColumns}
            total={paymentsTotal}
            page={paymentPage}
            onPageChange={setPaymentPage}
          />
        </Tabs.Content>

        <Tabs.Content value="documents">
          <div className="text-sm text-gray-400 py-8 text-center">
            Documents for this tenant will appear here.
          </div>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  )
}
