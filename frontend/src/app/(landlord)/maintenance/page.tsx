'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus } from 'lucide-react'
import { ColumnDef } from '@tanstack/react-table'
import { PageHeader } from '@/components/ui/page-header'
import { DataTable } from '@/components/ui/data-table'
import { Modal } from '@/components/ui/modal'
import { Badge, statusVariant } from '@/components/ui/badge'
import {
  useMaintenance,
  useCreateMaintenance,
  useMaintenanceRequest,
  useUpdateMaintenanceStatus,
} from '@/hooks/use-maintenance'
import { useToast } from '@/components/ui/toaster'
import { formatDate } from '@/lib/utils'

const schema = z.object({
  title: z.string().min(3, 'Title is required'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  priority: z.string().min(1, 'Priority is required'),
  unit_id: z.string().optional(),
  category: z.string().optional(),
})

type FormData = z.infer<typeof schema>

const STATUS_CHIPS = ['', 'open', 'in_progress', 'resolved', 'closed']

export default function MaintenancePage() {
  const [page, setPage] = useState(1)
  const [activeStatus, setActiveStatus] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)

  const filters = activeStatus ? { status: activeStatus } : {}
  const { data, isLoading } = useMaintenance(page, filters)
  const createMaintenance = useCreateMaintenance()
  const updateStatus = useUpdateMaintenanceStatus()
  const { toast } = useToast()

  const { data: detail } = useMaintenanceRequest(detailId || '')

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
    { header: 'Unit', cell: ({ row }) => row.original.unit?.unit_number || '—' },
    { header: 'Property', cell: ({ row }) => row.original.unit?.property?.name || row.original.property?.name || '—' },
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
    { accessorKey: 'created_at', header: 'Created', cell: ({ getValue }) => formatDate(getValue<string>()) },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <button
          onClick={() => setDetailId(row.original.id)}
          className="text-primary-600 hover:underline text-sm"
        >
          View
        </button>
      ),
    },
  ]

  const onSubmit = async (data: FormData) => {
    try {
      await createMaintenance.mutateAsync(data)
      toast({ title: 'Request created', type: 'success' })
      reset()
      setCreateOpen(false)
    } catch (err: any) {
      const message = err?.response?.data?.message || 'Failed to create request'
      setError('root', { message })
    }
  }

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await updateStatus.mutateAsync({ id, status })
      toast({ title: 'Status updated', type: 'success' })
    } catch {
      toast({ title: 'Failed to update status', type: 'error' })
    }
  }

  return (
    <div>
      <PageHeader
        title="Maintenance"
        breadcrumb="Management"
        action={
          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus size={16} />
            New Request
          </button>
        }
      />

      {/* Filter chips */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {STATUS_CHIPS.map((s) => (
          <button
            key={s}
            onClick={() => { setActiveStatus(s); setPage(1) }}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              activeStatus === s
                ? 'bg-primary-600 text-white border-primary-600'
                : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400'
            }`}
          >
            {s ? s.replace('_', ' ') : 'All'}
          </button>
        ))}
      </div>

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

      {/* Create Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New Maintenance Request">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {errors.root && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {errors.root.message}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input
              {...register('title')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Leaking faucet"
            />
            {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              {...register('description')}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Describe the issue in detail..."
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
                <option value="urgent">Urgent</option>
              </select>
              {errors.priority && (
                <p className="text-red-500 text-xs mt-1">{errors.priority.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category (optional)</label>
              <select
                {...register('category')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Select category</option>
                <option value="plumbing">Plumbing</option>
                <option value="electrical">Electrical</option>
                <option value="hvac">HVAC</option>
                <option value="appliances">Appliances</option>
                <option value="structural">Structural</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Unit ID (optional)</label>
            <input
              {...register('unit_id')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Unit UUID"
            />
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Creating...' : 'Create Request'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={!!detailId}
        onClose={() => setDetailId(null)}
        title="Maintenance Request Detail"
        className="max-w-xl"
      >
        {detail ? (
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-gray-900">{detail.title}</h3>
              <p className="text-sm text-gray-500 mt-1">{detail.description}</p>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-gray-500">Priority</p>
                <Badge variant={statusVariant(detail.priority)} className="mt-1">
                  {detail.priority}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-gray-500">Status</p>
                <Badge variant={statusVariant(detail.status)} className="mt-1">
                  {detail.status?.replace('_', ' ')}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-gray-500">Unit</p>
                <p className="font-medium mt-0.5">{detail.unit?.unit_number || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Category</p>
                <p className="font-medium mt-0.5 capitalize">{detail.category || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Created</p>
                <p className="font-medium mt-0.5">{formatDate(detail.created_at)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Updated</p>
                <p className="font-medium mt-0.5">{formatDate(detail.updated_at)}</p>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Update Status</label>
              <select
                value={detail.status}
                onChange={(e) => handleStatusChange(detail.id, e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center py-8 text-gray-400">Loading...</div>
        )}
      </Modal>
    </div>
  )
}
