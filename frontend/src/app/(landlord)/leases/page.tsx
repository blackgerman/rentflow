'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus } from 'lucide-react'
import { ColumnDef } from '@tanstack/react-table'
import { differenceInDays, parseISO } from 'date-fns'
import { PageHeader } from '@/components/ui/page-header'
import { DataTable } from '@/components/ui/data-table'
import { Modal } from '@/components/ui/modal'
import { Badge, statusVariant } from '@/components/ui/badge'
import { useLeases, useCreateLease } from '@/hooks/use-leases'
import { useTenants } from '@/hooks/use-tenants'
import { useProperties } from '@/hooks/use-properties'
import { useToast } from '@/components/ui/toaster'
import { formatCurrency, formatDate } from '@/lib/utils'
import api from '@/lib/api'

const schema = z.object({
  tenant_id: z.string().min(1, 'Tenant is required'),
  unit_id: z.string().min(1, 'Unit is required'),
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().min(1, 'End date is required'),
  monthly_rent: z.coerce.number().min(1, 'Rent is required'),
  deposit_amount: z.coerce.number().min(0),
  rent_due_day: z.coerce.number().min(1).max(28),
})

type FormData = z.infer<typeof schema>

const STATUS_OPTIONS = ['', 'active', 'pending', 'expired', 'terminated']

export default function LeasesPage() {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState(false)
  const [units, setUnits] = useState<any[]>([])
  const { data, isLoading } = useLeases(page, status || undefined)
  const { data: tenantsData } = useTenants(1)
  const createLease = useCreateLease()
  const { toast } = useToast()

  const tenants = tenantsData?.data || []
  const leases = data?.data || []
  const total = data?.total

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { rent_due_day: 1 } })

  const watchPropertyId = watch('unit_id')

  const handlePropertyChange = async (propertyId: string) => {
    if (!propertyId) return
    try {
      const res = await api.get(`/properties/${propertyId}/units`)
      setUnits(res.data?.data || [])
    } catch {
      setUnits([])
    }
  }

  const columns: ColumnDef<any>[] = [
    { header: 'Tenant', cell: ({ row }) => row.original.tenant?.full_name || '—' },
    { header: 'Unit', cell: ({ row }) => row.original.unit?.unit_number || '—' },
    { header: 'Property', cell: ({ row }) => row.original.unit?.property?.name || '—' },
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
    {
      id: 'expiry',
      header: 'Days Until Expiry',
      cell: ({ row }) => {
        const endDate = row.original.end_date
        if (!endDate) return '—'
        const days = differenceInDays(parseISO(endDate), new Date())
        if (days < 0) return <span className="text-red-500">Expired</span>
        if (days <= 30) return <span className="text-amber-500">{days}d</span>
        return <span className="text-gray-600">{days}d</span>
      },
    },
  ]

  const onSubmit = async (data: FormData) => {
    try {
      await createLease.mutateAsync(data)
      toast({ title: 'Lease created', type: 'success' })
      reset()
      setOpen(false)
    } catch (err: any) {
      const message = err?.response?.data?.message || 'Failed to create lease'
      setError('root', { message })
    }
  }

  return (
    <div>
      <PageHeader
        title="Leases"
        breadcrumb="Management"
        action={
          <button
            onClick={() => setOpen(true)}
            className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus size={16} />
            New Lease
          </button>
        }
      />

      <div className="flex gap-2 mb-4">
        {STATUS_OPTIONS.map((s) => (
          <button
            key={s}
            onClick={() => { setStatus(s); setPage(1) }}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              status === s
                ? 'bg-primary-600 text-white border-primary-600'
                : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400'
            }`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">Loading...</div>
      ) : (
        <DataTable
          data={leases}
          columns={columns}
          total={total}
          page={page}
          onPageChange={setPage}
        />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="New Lease" className="max-w-xl">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {errors.root && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {errors.root.message}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tenant</label>
            <select
              {...register('tenant_id')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select tenant</option>
              {tenants.map((t: any) => (
                <option key={t.id} value={t.id}>{t.full_name}</option>
              ))}
            </select>
            {errors.tenant_id && (
              <p className="text-red-500 text-xs mt-1">{errors.tenant_id.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Property (to load units)</label>
            <select
              onChange={(e) => handlePropertyChange(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select property</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
            <select
              {...register('unit_id')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select unit</option>
              {units.map((u: any) => (
                <option key={u.id} value={u.id}>
                  Unit {u.unit_number} — {u.status}
                </option>
              ))}
            </select>
            {errors.unit_id && (
              <p className="text-red-500 text-xs mt-1">{errors.unit_id.message}</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <input
                type="date"
                {...register('start_date')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              {errors.start_date && (
                <p className="text-red-500 text-xs mt-1">{errors.start_date.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
              <input
                type="date"
                {...register('end_date')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              {errors.end_date && (
                <p className="text-red-500 text-xs mt-1">{errors.end_date.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Rent ($)</label>
              <input
                type="number"
                {...register('monthly_rent')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="1200"
                min="0"
                step="0.01"
              />
              {errors.monthly_rent && (
                <p className="text-red-500 text-xs mt-1">{errors.monthly_rent.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Deposit ($)</label>
              <input
                type="number"
                {...register('deposit_amount')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="1200"
                min="0"
                step="0.01"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rent Due Day</label>
              <input
                type="number"
                {...register('rent_due_day')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="1"
                min="1"
                max="28"
              />
              {errors.rent_due_day && (
                <p className="text-red-500 text-xs mt-1">{errors.rent_due_day.message}</p>
              )}
            </div>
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
              {isSubmitting ? 'Creating...' : 'Create Lease'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
