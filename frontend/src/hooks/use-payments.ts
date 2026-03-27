import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'

export const usePayments = (page = 1, filters?: Record<string, string>) => {
  const params = new URLSearchParams({ page: String(page), ...(filters || {}) })
  return useQuery({
    queryKey: ['payments', page, filters],
    queryFn: () => api.get(`/payments?${params}`).then((r) => r.data),
  })
}

export const usePaymentAnalytics = () =>
  useQuery({
    queryKey: ['payment-analytics'],
    queryFn: () => api.get('/payments/analytics').then((r) => r.data),
  })

export const useMarkPaid = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.patch(`/payments/${id}/mark-paid`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payments'] }),
  })
}

export const useCreatePayment = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: any) => api.post('/payments', data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payments'] }),
  })
}

export const useDeletePayment = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/payments/${id}`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payments'] }),
  })
}
