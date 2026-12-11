import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { notificationsApi } from './api'

const POLL_INTERVAL = 60000
const LIST_LIMIT = 20

export function useUnreadCount(pageVisible: boolean) {
  return useQuery({
    queryKey: queryKeys.notifications.unreadCount,
    queryFn: notificationsApi.getUnreadCount,
    refetchInterval: pageVisible ? POLL_INTERVAL : false,
    retry: 1,
    retryDelay: 5000,
  })
}

export function useNotificationList(open: boolean) {
  return useQuery({
    queryKey: queryKeys.notifications.list,
    queryFn: () => notificationsApi.list(false, LIST_LIMIT),
    enabled: open,
  })
}

function useInvalidateNotifications() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
  }
}

export function useMarkAsRead() {
  const onSuccess = useInvalidateNotifications()
  return useMutation({ mutationFn: (id: string) => notificationsApi.markAsRead(id), onSuccess })
}

export function useMarkAllAsRead() {
  const onSuccess = useInvalidateNotifications()
  return useMutation({ mutationFn: notificationsApi.markAllAsRead, onSuccess })
}
