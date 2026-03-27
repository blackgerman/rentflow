import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'

export const useDashboardStats = () =>
  useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get('/landlord/stats').then((r) => r.data),
  })

export const useNotifications = (page = 1) =>
  useQuery({
    queryKey: ['notifications', page],
    queryFn: () => api.get(`/notifications?page=${page}`).then((r) => r.data),
  })
