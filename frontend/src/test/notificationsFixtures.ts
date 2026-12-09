import type { InternalAxiosRequestConfig } from 'axios'
import { ok, type Handler } from './fakeServer'

export const NOW = new Date('2026-10-17T12:00:00Z')

type NotificationRow = {
  id: string
  type: string
  title: string
  message: string
  priority: 'low' | 'normal' | 'high' | 'urgent'
  is_read: boolean
  reference_type: string | null
  reference_id: string | null
  created_at: string
}

const ago = (seconds: number) => new Date(NOW.getTime() - seconds * 1000).toISOString().replace('.000Z', '+00:00')

export const uuid = (n: number) => `6f1c2a10-0000-4000-8000-${String(n).padStart(12, '0')}`

function row(n: number, title: string, seconds: number, fields: Partial<NotificationRow> = {}): NotificationRow {
  return {
    id: uuid(n),
    type: 'system',
    title,
    message: `Détail : ${title}`,
    priority: 'normal',
    is_read: false,
    reference_type: null,
    reference_id: null,
    created_at: ago(seconds),
    ...fields,
  }
}

const SEEDED: NotificationRow[] = [
  row(1, 'Alerte: BTC au-dessus de 60000', 300, {
    type: 'alert_triggered',
    priority: 'high',
    reference_type: 'alert',
    reference_id: '9b2e4c00-0000-4000-8000-000000000001',
  }),
  row(2, 'Rapport prêt', 1800, { type: 'report_ready' }),
  row(3, 'Maintenance', 3600, { is_read: true }),
]

export const DATED: NotificationRow[] = [
  row(10, 'Dans le futur', -300),
  row(11, 'Maintenant', 0),
  row(12, 'Il y a 59 secondes', 59),
  row(13, 'Il y a 1 minute', 60),
  row(14, 'Il y a 59 minutes', 3540),
  row(15, 'Il y a 1 heure', 3600),
  row(16, 'Il y a 23 heures 59', 86340),
  row(17, 'Il y a 1 jour', 86400),
  row(18, 'Il y a 45 jours', 3888000),
]

export const PRIORITIES: NotificationRow[] = [
  row(20, 'Urgente', 60, { priority: 'urgent', type: 'alert_triggered' }),
  row(21, 'Haute', 120, { priority: 'high' }),
  row(22, 'Normale', 180),
  row(23, 'Basse', 240, { priority: 'low', is_read: true }),
]

export function notificationsRoutes(seed: NotificationRow[] = SEEDED): Record<string, Handler> {
  const rows = seed.map((r) => ({ ...r }))
  const unread = () => rows.filter((r) => !r.is_read)
  const list = (config: InternalAxiosRequestConfig) => {
    const params = (config.params ?? {}) as { unread_only?: boolean; limit?: number }
    const source = params.unread_only ? unread() : rows
    return { status: 200, data: source.slice(0, params.limit ?? 50) }
  }
  const routes: Record<string, Handler> = {
    'GET /notifications': list,
    'GET /notifications/count': () => ({ status: 200, data: { unread_count: unread().length } }),
    'POST /notifications/read-all': () => {
      const marked = unread()
      for (const r of marked) r.is_read = true
      return { status: 200, data: { message: `${marked.length} notifications marked as read` } }
    },
    'POST /auth/logout': ok({ message: 'Déconnexion réussie' }),
  }
  for (const r of rows) {
    routes[`POST /notifications/${r.id}/read`] = () => {
      r.is_read = true
      return { status: 200, data: { message: 'Notification marked as read' } }
    }
  }
  return routes
}

export const unreadCount = (unread_count: number): Handler => ok({ unread_count })
