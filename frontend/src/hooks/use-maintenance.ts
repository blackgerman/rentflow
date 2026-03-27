import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'

export const useMaintenance = (page = 1, filters?: Record<string, string>) => {
  const params = new URLSearchParams({ page: String(page), ...(filters || {}) })
  return useQuery({
    queryKey: ['maintenance', page, filters],
    queryFn: () => api.get(`/maintenance?${params}`).then((r) => r.data),
  })
}

export const useMaintenanceRequest = (id: string) =>
  useQuery({
    queryKey: ['maintenance-request', id],
    queryFn: () => api.get(`/maintenance/${id}`).then((r) => r.data),
    enabled: !!id,
  })

export const useCreateMaintenance = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: any) => api.post('/maintenance', data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['maintenance'] }),
  })
}

export const useUpdateMaintenanceStatus = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/maintenance/${id}/status`, { status }).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance'] })
      qc.invalidateQueries({ queryKey: ['maintenance-request'] })
    },
  })
}
