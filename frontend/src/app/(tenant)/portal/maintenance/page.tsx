'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus } from 'lucide-react'
import { ColumnDef } from '@tanstack/react-table'
import { PageHeader } from '@/components/ui/page-header'
import { DataTable } from '@/components/ui/data-table'
import { Modal } from '@/components/ui/modal'
import { Badge, statusVariant } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import api from '@/lib/api'

const schema = z.object({
  title: z.string().min(3, 'Title is required'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  priority: z.string().min(1, 'Priority is required'),
  category: z.string().optional(),
})

type FormData = z.infer<typeof schema>

const useTenantMaintenance = (page = 1) =>
  useQuery({
    queryKey: ['tenant-portal-maintenance', page],
    queryFn: () => api.get(`/tenant-portal/maintenance?page=${page}`).then((r) => r.data),
  })

const useCreateTenantMaintenance = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: any) =>
      api.post('/tenant-portal/maintenance', data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tenant-portal-maintenance'] }),
  })
}

export default function TenantMaintenancePage() {
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const { data, isLoading } = useTenantMaintenance(page)
  const createRequest = useCreateTenantMaintenance()

  const requests = data?.data || []
  const total = data?.total

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'title', header: 'Title' },
    {
      accessorKey: 'priority',
      header: 'Priority',
      cell: ({ getValue }) => (
        <Badge variant={statusVariant(getValue<string>())}>{getValue<string>()}</Badge>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => (
        <Badge variant={statusVariant(getValue<string>())}>{getValue<string>()?.replace('_', ' ')}</Badge>
      ),
    },
    { accessorKey: 'category', header: 'Category', cell: ({ getValue }) => <span className="capitalize">{getValue<string>() || '—'}</span> },
    { accessorKey: 'created_at', header: 'Submitted', cell: ({ getValue }) => formatDate(getValue<string>()) },
  ]

  const onSubmit = async (data: FormData) => {
    try {
      await createRequest.mutateAsync(data)
      reset()
      setOpen(false)
    } catch (err: any) {
      const message = err?.response?.data?.message || 'Failed to submit request'
      setError('root', { message })
    }
  }

  return (
    <div>
      <PageHeader
        title="Maintenance Requests"
        breadcrumb="Tenant Portal"
        action={
          <button
            onClick={() => setOpen(true)}
            className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus size={16} />
            New Request
          </button>
        }
      />

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">Loading...</div>
      ) : (
        <DataTable
          data={requests}
          columns={columns}
          total={total}
          page={page}
          onPageChange={setPage}
        />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="New Maintenance Request">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {(errors as any).root && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {(errors as any).root.message}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input
              {...register('title')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Leaking faucet in bathroom"
            />
            {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              {...register('description')}
              rows={4}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Please describe the issue in detail, including when it started..."
            />
            {errors.description && (
              <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select
                {...register('priority')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Select priority</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent — needs immediate attention</option>
              </select>
              {errors.priority && (
                <p className="text-red-500 text-xs mt-1">{errors.priority.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category (optional)
              </label>
              <select
                {...register('category')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Select category</option>
                <option value="plumbing">Plumbing</option>
                <option value="electrical">Electrical</option>
                <option value="hvac">Heating / Cooling</option>
                <option value="appliances">Appliances</option>
                <option value="structural">Structural</option>
                <option value="other">Other</option>
              </select>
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
              {isSubmitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
