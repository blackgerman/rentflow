'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Download, CheckCircle, Trash2 } from 'lucide-react'
import { ColumnDef } from '@tanstack/react-table'
import { PageHeader } from '@/components/ui/page-header'
import { DataTable } from '@/components/ui/data-table'
import { Modal } from '@/components/ui/modal'
import { Badge, statusVariant } from '@/components/ui/badge'
import { usePayments, useMarkPaid, useCreatePayment, useDeletePayment } from '@/hooks/use-payments'
import { useToast } from '@/components/ui/toaster'
import { formatCurrency, formatDate } from '@/lib/utils'
import api from '@/lib/api'

const schema = z.object({
  lease_id: z.string().min(1, 'Lease is required'),
  amount: z.coerce.number().min(0.01, 'Amount is required'),
  due_date: z.string().min(1, 'Due date is required'),
  payment_type: z.string().min(1, 'Type is required'),
})

type FormData = z.infer<typeof schema>

export default function PaymentsPage() {
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [open, setOpen] = useState(false)
  const { data, isLoading } = usePayments(page, filters)
  const markPaid = useMarkPaid()
  const createPayment = useCreatePayment()
  const deletePayment = useDeletePayment()
  const { toast } = useToast()

  const payments = data?.data || []
  const total = data?.total

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const handleMarkPaid = async (id: string) => {
    try {
      await markPaid.mutateAsync(id)
      toast({ title: 'Payment marked as paid', type: 'success' })
    } catch {
      toast({ title: 'Failed to mark payment', type: 'error' })
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this payment?')) return
    try {
      await deletePayment.mutateAsync(id)
      toast({ title: 'Payment deleted', type: 'success' })
    } catch {
      toast({ title: 'Failed to delete payment', type: 'error' })
    }
  }

  const handleExport = async () => {
    try {
      const res = await api.get('/payments/export', { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `payments-${new Date().toISOString().split('T')[0]}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast({ title: 'Export failed', type: 'error' })
    }
  }

  const columns: ColumnDef<any>[] = [
    { header: 'Tenant', cell: ({ row }) => row.original.tenant?.full_name || row.original.lease?.tenant?.full_name || '—' },
    { header: 'Unit', cell: ({ row }) => row.original.unit?.unit_number || row.original.lease?.unit?.unit_number || '—' },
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
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          {row.original.status !== 'paid' && (
            <button
              onClick={() => handleMarkPaid(row.original.id)}
              className="text-green-600 hover:text-green-700 p-1"
              title="Mark as paid"
            >
              <CheckCircle size={16} />
            </button>
          )}
          <button
            onClick={() => handleDelete(row.original.id)}
            className="text-red-500 hover:text-red-700 p-1"
            title="Delete"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ]

  const onSubmit = async (data: FormData) => {
    try {
      await createPayment.mutateAsync(data)
      toast({ title: 'Payment created', type: 'success' })
      reset()
      setOpen(false)
    } catch (err: any) {
      const message = err?.response?.data?.message || 'Failed to create payment'
      setError('root', { message })
    }
  }

  return (
    <div>
      <PageHeader
        title="Payments"
        breadcrumb="Finance"
        action={
          <div className="flex gap-2">
            <button
              onClick={handleExport}
              className="flex items-center gap-2 border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              <Download size={16} />
              Export CSV
            </button>
            <button
              onClick={() => setOpen(true)}
              className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              <Plus size={16} />
              Add Payment
            </button>
          </div>
        }
      />

      {/* Filters */}
      <div className="flex gap-3 mb-4 flex-wrap">
        <select
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="late">Late</option>
          <option value="partial">Partial</option>
        </select>
        <input
          type="date"
          value={filters.due_after || ''}
          onChange={(e) => setFilters((f) => ({ ...f, due_after: e.target.value }))}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          placeholder="From date"
        />
        <input
          type="date"
          value={filters.due_before || ''}
          onChange={(e) => setFilters((f) => ({ ...f, due_before: e.target.value }))}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          placeholder="To date"
        />
        {Object.keys(filters).some((k) => filters[k]) && (
          <button
            onClick={() => setFilters({})}
            className="text-sm text-gray-500 hover:text-gray-700 underline"
          >
            Clear filters
          </button>
        )}
      </div>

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

      <Modal open={open} onClose={() => setOpen(false)} title="Add Payment">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {errors.root && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {errors.root.message}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Lease ID</label>
            <input
              {...register('lease_id')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Lease UUID"
            />
            {errors.lease_id && (
              <p className="text-red-500 text-xs mt-1">{errors.lease_id.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($)</label>
            <input
              type="number"
              step="0.01"
              {...register('amount')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="1200.00"
            />
            {errors.amount && (
              <p className="text-red-500 text-xs mt-1">{errors.amount.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
            <input
              type="date"
              {...register('due_date')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            {errors.due_date && (
              <p className="text-red-500 text-xs mt-1">{errors.due_date.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Type</label>
            <select
              {...register('payment_type')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select type</option>
              <option value="rent">Rent</option>
              <option value="deposit">Deposit</option>
              <option value="late_fee">Late Fee</option>
              <option value="utility">Utility</option>
              <option value="other">Other</option>
            </select>
            {errors.payment_type && (
              <p className="text-red-500 text-xs mt-1">{errors.payment_type.message}</p>
            )}
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Creating...' : 'Create Payment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
