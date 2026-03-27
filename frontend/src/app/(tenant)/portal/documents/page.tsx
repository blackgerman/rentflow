'use client'
import { useQuery } from '@tanstack/react-query'
import { FileText, Download } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { formatDate } from '@/lib/utils'
import { useToast } from '@/components/ui/toaster'
import api from '@/lib/api'

const useTenantDocuments = () =>
  useQuery({
    queryKey: ['tenant-portal-documents'],
    queryFn: () => api.get('/tenant-portal/documents').then((r) => r.data),
  })

export default function TenantDocumentsPage() {
  const { data, isLoading } = useTenantDocuments()
  const { toast } = useToast()

  const docs = data?.data || []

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
      <PageHeader title="My Documents" breadcrumb="Tenant Portal" />

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">Loading...</div>
      ) : docs.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <FileText size={40} className="mx-auto mb-3 opacity-30" />
          <p>No documents available yet.</p>
          <p className="text-xs mt-1">Documents shared by your landlord will appear here.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
          {docs.map((doc: any) => (
            <div key={doc.id} className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-3">
                <FileText size={18} className="text-gray-400" />
                <div>
                  <p className="text-sm font-medium text-gray-900">{doc.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    <span className="capitalize">{doc.entity_type}</span>
                    {doc.file_size ? ` · ${Math.round(doc.file_size / 1024)} KB` : ''}
                    {' · '}
                    {formatDate(doc.created_at)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleDownload(doc)}
                className="text-primary-600 hover:text-primary-700 p-1 flex items-center gap-1.5 text-sm"
                title="Download"
              >
                <Download size={16} />
                <span className="hidden sm:inline">Download</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
