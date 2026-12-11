import { apiClient } from '@/shared/api/client'

export const notificationsApi = {
  list: (unreadOnly: boolean, limit: number) =>
    apiClient.get('/notifications', { query: { unread_only: unreadOnly, limit } }),
  getUnreadCount: () => apiClient.get('/notifications/count'),
  markAsRead: (id: string) => apiClient.post('/notifications/{notification_id}/read', { path: { notification_id: id } }),
  markAllAsRead: () => apiClient.post('/notifications/read-all'),
}
