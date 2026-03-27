import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'

export const useProperties = (page = 1) =>
  useQuery({
    queryKey: ['properties', page],
    queryFn: () => api.get(`/properties?page=${page}`).then((r) => r.data),
  })

export const useProperty = (id: string) =>
  useQuery({
    queryKey: ['property', id],
    queryFn: () => api.get(`/properties/${id}`).then((r) => r.data),
    enabled: !!id,
  })

export const usePropertyUnits = (id: string) =>
  useQuery({
    queryKey: ['property-units', id],
    queryFn: () => api.get(`/properties/${id}/units`).then((r) => r.data),
    enabled: !!id,
  })

export const usePropertyStats = (id: string) =>
  useQuery({
    queryKey: ['property-stats', id],
    queryFn: () => api.get(`/properties/${id}/stats`).then((r) => r.data),
    enabled: !!id,
  })

export const useCreateProperty = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: any) => api.post('/properties', data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['properties'] }),
  })
}

export const useUpdateProperty = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: any) =>
      api.patch(`/properties/${id}`, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['properties'] })
      qc.invalidateQueries({ queryKey: ['property'] })
    },
  })
}

export const useDeleteProperty = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/properties/${id}`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['properties'] }),
  })
}
