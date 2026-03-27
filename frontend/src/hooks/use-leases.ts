import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'

export const useLeases = (page = 1, status?: string) =>
  useQuery({
    queryKey: ['leases', page, status],
    queryFn: () =>
      api.get(`/leases?page=${page}${status ? `&status=${status}` : ''}`).then((r) => r.data),
  })

export const useLease = (id: string) =>
  useQuery({
    queryKey: ['lease', id],
    queryFn: () => api.get(`/leases/${id}`).then((r) => r.data),
    enabled: !!id,
  })

export const useExpiringLeases = (days = 30) =>
  useQuery({
    queryKey: ['expiring-leases', days],
    queryFn: () => api.get(`/leases/expiring?days=${days}`).then((r) => r.data),
  })

export const useCreateLease = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: any) => api.post('/leases', data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leases'] }),
  })
}

export const useUpdateLease = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: any) => api.patch(`/leases/${id}`, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leases'] })
      qc.invalidateQueries({ queryKey: ['lease'] })
    },
  })
}
