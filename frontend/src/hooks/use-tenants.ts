import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'

export const useTenants = (page = 1) =>
  useQuery({
    queryKey: ['tenants', page],
    queryFn: () => api.get(`/tenants?page=${page}`).then((r) => r.data),
  })

export const useTenant = (id: string) =>
  useQuery({
    queryKey: ['tenant', id],
    queryFn: () => api.get(`/tenants/${id}`).then((r) => r.data),
    enabled: !!id,
  })

export const useTenantLeases = (id: string) =>
  useQuery({
    queryKey: ['tenant-leases', id],
    queryFn: () => api.get(`/tenants/${id}/leases`).then((r) => r.data),
    enabled: !!id,
  })

export const useTenantPayments = (id: string, page = 1) =>
  useQuery({
    queryKey: ['tenant-payments', id, page],
    queryFn: () => api.get(`/tenants/${id}/payments?page=${page}`).then((r) => r.data),
    enabled: !!id,
  })

export const useCreateTenant = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: any) => api.post('/tenants', data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tenants'] }),
  })
}

export const useUpdateTenant = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: any) => api.patch(`/tenants/${id}`, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tenants'] })
      qc.invalidateQueries({ queryKey: ['tenant'] })
    },
  })
}
