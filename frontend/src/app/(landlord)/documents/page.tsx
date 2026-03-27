'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, FileText, Download, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { Modal } from '@/components/ui/modal'
import { useToast } from '@/components/ui/toaster'
import { formatDate } from '@/lib/utils'
import api from '@/lib/api'

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  entity_type: z.string().min(1, 'Entity type is required'),
  entity_id: z.string().min(1, 'Entity ID is required'),
})

type FormData = z.infer<typeof schema>

const useDocuments = () =>
  useQuery({
    queryKey: ['documents'],
    queryFn: () => api.get('/documents').then((r) => r.data),
  })

const useUploadDocument = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (formData: FormData & { file: File }) => {
      const fd = new globalThis.FormData()
      fd.append('file', formData.file)
      fd.append('name', formData.name)
      fd.append('entity_type', formData.entity_type)
      fd.append('entity_id', formData.entity_id)
      return api.post('/documents', fd, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['documents'] }),
  })
}

const useDeleteDocument = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/documents/${id}`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['documents'] }),
  })
}

const ENTITY_TYPES = ['property', 'unit', 'tenant', 'lease']

export default function DocumentsPage() {
  const [open, setOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const { data, isLoading } = useDocuments()
  const uploadDocument = useUploadDocument()
  const deleteDocument = useDeleteDocument()
  const { toast } = useToast()

  const docs = data?.data || []

  // Group by entity_type
  const grouped = docs.reduce((acc: Record<string, any[]>, doc: any) => {
    const key = doc.entity_type || 'other'
    if (!acc[key]) acc[key] = []
    acc[key].push(doc)
    return acc
  }, {})

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormData) => {
    if (!selectedFile) {
      setError('root', { message: 'Please select a file' })
      return
    }
    try {
      await uploadDocument.mutateAsync({ ...data, file: selectedFile })
      toast({ title: 'Document uploaded', type: 'success' })
      reset()
      setSelectedFile(null)
      setOpen(false)
    } catch (err: any) {
      const message = err?.response?.data?.message || 'Upload failed'
      setError('root', { message })
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this document?')) return
    try {
      await deleteDocument.mutateAsync(id)
      toast({ title: 'Document deleted', type: 'success' })
    } catch {
      toast({ title: 'Failed to delete document', type: 'error' })
    }
  }

  const handleDownload = async (doc: any) => {
    try {
      const res = await api.get(`/documents/${doc.id}/download`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = doc.file_name || doc.name
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast({ title: 'Download failed', type: 'error' })
    }
  }

  return (
    <div>
      <PageHeader
        title="Documents"
        breadcrumb="Management"
        action={
          <button
            onClick={() => setOpen(true)}
            className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus size={16} />
            Upload Document
          </button>
        }
      />

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">Loading...</div>
      ) : docs.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <FileText size={40} className="mx-auto mb-3 opacity-30" />
          <p>No documents yet. Upload your first document.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped).map(([entityType, entityDocs]) => (
            <div key={entityType}>
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 capitalize">
                {entityType}
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
                {(entityDocs as any[]).map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-3">
                      <FileText size={18} className="text-gray-400" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">{doc.name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {doc.file_size ? `${Math.round(doc.file_size / 1024)} KB · ` : ''}
                          {formatDate(doc.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleDownload(doc)}
                        className="text-primary-600 hover:text-primary-700 p-1"
                        title="Download"
                      >
                        <Download size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(doc.id)}
                        className="text-red-500 hover:text-red-700 p-1"
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Upload Document">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {errors.root && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {errors.root.message}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Document Name</label>
            <input
              {...register('name')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Lease Agreement 2024"
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Entity Type</label>
            <select
              {...register('entity_type')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select entity type</option>
              {ENTITY_TYPES.map((t) => (
                <option key={t} value={t} className="capitalize">
                  {t}
                </option>
              ))}
            </select>
            {errors.entity_type && (
              <p className="text-red-500 text-xs mt-1">{errors.entity_type.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Entity ID</label>
            <input
              {...register('entity_id')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="UUID of the property, tenant, lease, etc."
            />
            {errors.entity_id && (
              <p className="text-red-500 text-xs mt-1">{errors.entity_id.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">File</label>
            <input
              type="file"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 file:mr-3 file:border-0 file:bg-primary-50 file:text-primary-700 file:rounded file:px-2 file:py-1 file:text-xs"
            />
            {!selectedFile && isSubmitting && (
              <p className="text-red-500 text-xs mt-1">Please select a file</p>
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
              {isSubmitting ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
