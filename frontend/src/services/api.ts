import { http as api } from '@/shared/api/http'

// Notifications API
export const notificationsApi = {
  list: async (unreadOnly: boolean = false, limit: number = 50) => {
    const response = await api.get('/notifications', { params: { unread_only: unreadOnly, limit } })
    return response.data
  },

  getUnreadCount: async () => {
    const response = await api.get('/notifications/count')
    return response.data
  },

  markAsRead: async (id: string) => {
    const response = await api.post(`/notifications/${id}/read`)
    return response.data
  },

  markAllAsRead: async () => {
    const response = await api.post('/notifications/read-all')
    return response.data
  },

}
