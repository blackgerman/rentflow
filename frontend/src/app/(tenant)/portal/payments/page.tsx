'use client'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ColumnDef } from '@tanstack/react-table'
import { PageHeader } from '@/components/ui/page-header'
import { DataTable } from '@/components/ui/data-table'
import { Badge, statusVariant } from '@/components/ui/badge'
import { formatCurrency, formatDate } from '@/lib/utils'
import api from '@/lib/api'

const useTenantPayments = (page = 1) =>
  useQuery({
    queryKey: ['tenant-portal-payments', page],
    queryFn: () => api.get(`/tenant-portal/payments?page=${page}`).then((r) => r.data),
  })

export default function TenantPaymentsPage() {
  const [page, setPage] = useState(1)
  const { data, isLoading } = useTenantPayments(page)

  const payments = data?.data || []
  const total = data?.total

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'due_date', header: 'Due Date', cell: ({ getValue }) => formatDate(getValue<string>()) },
    { accessorKey: 'payment_type', header: 'Type', cell: ({ getValue }) => <span className="capitalize">{getValue<string>()?.replace('_', ' ')}</span> },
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
    { accessorKey: 'notes', header: 'Notes', cell: ({ getValue }) => getValue<string>() || '—' },
  ]

  return (
    <div>
      <PageHeader title="My Payments" breadcrumb="Tenant Portal" />
      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">Loading...</div>
      ) : (
        <DataTable
          data={payments}
          columns={columns}
          total={total}
          page={page}
          onPageChange={setPage}
        />
      )}
    </div>
  )
}
