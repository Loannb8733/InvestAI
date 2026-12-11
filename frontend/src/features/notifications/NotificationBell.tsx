import { useState } from 'react'
import { usePageVisibility } from '@/hooks/usePageVisibility'
import { Bell, Check, CheckCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { formatTime, priorityColor } from './format'
import { useMarkAllAsRead, useMarkAsRead, useNotificationList, useUnreadCount } from './queries'

export default function NotificationBell() {
  const [open, setOpen] = useState(false)
  const pageVisible = usePageVisibility()

  const { data: countData } = useUnreadCount(pageVisible)
  const { data: notifications } = useNotificationList(open)
  const markReadMutation = useMarkAsRead()
  const markAllReadMutation = useMarkAllAsRead()

  const unreadCount = countData?.unread_count ?? 0

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={unreadCount > 0 ? `Notifications (${unreadCount} non lues)` : 'Notifications'}>
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h4 className="font-semibold text-sm">Notifications</h4>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => markAllReadMutation.mutate()}
            >
              <CheckCheck className="h-3 w-3 mr-1" />
              Tout lire
            </Button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {notifications && notifications.length > 0 ? (
            notifications.map((n) => (
              <div
                key={n.id}
                className={cn(
                  'flex items-start gap-3 px-4 py-3 border-b last:border-0 hover:bg-muted/50 transition-colors',
                  !n.is_read && 'bg-muted/30'
                )}
              >
                <div className="flex-1 min-w-0">
                  <p className={cn('text-sm font-medium truncate', priorityColor(n.priority))}>
                    {n.title}
                  </p>
                  <p className="text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">{formatTime(n.created_at)}</p>
                </div>
                {!n.is_read && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 shrink-0"
                    onClick={() => markReadMutation.mutate(n.id)}
                    aria-label="Marquer comme lu"
                  >
                    <Check className="h-3 w-3" />
                  </Button>
                )}
              </div>
            ))
          ) : (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Aucune notification
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
