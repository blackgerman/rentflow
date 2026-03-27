'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus } from 'lucide-react'
import { ColumnDef } from '@tanstack/react-table'
import { PageHeader } from '@/components/ui/page-header'
import { DataTable } from '@/components/ui/data-table'
import { Modal } from '@/components/ui/modal'
import { Badge, statusVariant } from '@/components/ui/badge'
import { useProperties, useCreateProperty } from '@/hooks/use-properties'
import { useToast } from '@/components/ui/toaster'

const schema = z.object({
  name: z.string().min(2, 'Name is required'),
  address: z.string().min(5, 'Address is required'),
  city: z.string().min(2, 'City is required'),
  country: z.string().min(2, 'Country is required'),
  postal_code: z.string().min(3, 'Postal code is required'),
  property_type: z.string().min(1, 'Type is required'),
  total_units: z.coerce.number().min(1, 'Must have at least 1 unit'),
  description: z.string().optional(),
})

type FormData = z.infer<typeof schema>

export default function PropertiesPage() {
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const { data, isLoading } = useProperties(page)
  const createProperty = useCreateProperty()
  const { toast } = useToast()
  const router = useRouter()

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const properties = data?.data || []
  const total = data?.total

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'property_type', header: 'Type', cell: ({ getValue }) => <span className="capitalize">{getValue<string>()?.replace('_', ' ')}</span> },
    { accessorKey: 'total_units', header: 'Total Units' },
    {
      id: 'occupancy',
      header: 'Status',
      cell: ({ row }) => {
        const occupied = row.original.occupied_units ?? 0
        const total = row.original.total_units ?? 1
        const rate = Math.round((occupied / total) * 100)
        return <span className="text-sm">{rate}% occupied</span>
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <button
          onClick={() => router.push(`/properties/${row.original.id}`)}
          className="text-primary-600 hover:underline text-sm"
        >
          View
        </button>
      ),
    },
  ]

  const onSubmit = async (data: FormData) => {
    try {
      await createProperty.mutateAsync(data)
      toast({ title: 'Property created', type: 'success' })
      reset()
      setOpen(false)
    } catch (err: any) {
      const message = err?.response?.data?.message || 'Failed to create property'
      setError('root', { message })
    }
  }

  return (
    <div>
      <PageHeader
        title="Properties"
        breadcrumb="Management"
        action={
          <button
            onClick={() => setOpen(true)}
            className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus size={16} />
            Add Property
          </button>
        }
      />

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">Loading...</div>
      ) : (
        <DataTable
          data={properties}
          columns={columns}
          total={total}
          page={page}
          onPageChange={setPage}
        />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Add Property" className="max-w-xl">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {errors.root && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {errors.root.message}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Property Name</label>
              <input
                {...register('name')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Maple Street Apartments"
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              <input
                {...register('address')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="123 Main Street"
              />
              {errors.address && (
                <p className="text-red-500 text-xs mt-1">{errors.address.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
              <input
                {...register('city')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Montreal"
              />
              {errors.city && <p className="text-red-500 text-xs mt-1">{errors.city.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Postal Code</label>
              <input
                {...register('postal_code')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="H2X 1Y6"
              />
              {errors.postal_code && (
                <p className="text-red-500 text-xs mt-1">{errors.postal_code.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
              <input
                {...register('country')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Canada"
              />
              {errors.country && (
                <p className="text-red-500 text-xs mt-1">{errors.country.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select
                {...register('property_type')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Select type</option>
                <option value="apartment_building">Apartment Building</option>
                <option value="house">House</option>
                <option value="condo">Condo</option>
                <option value="commercial">Commercial</option>
              </select>
              {errors.property_type && (
                <p className="text-red-500 text-xs mt-1">{errors.property_type.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Total Units</label>
              <input
                type="number"
                {...register('total_units')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="12"
                min="1"
              />
              {errors.total_units && (
                <p className="text-red-500 text-xs mt-1">{errors.total_units.message}</p>
              )}
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description (optional)
              </label>
              <textarea
                {...register('description')}
                rows={3}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="Brief description..."
              />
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
              {isSubmitting ? 'Creating...' : 'Create Property'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
