import { motion } from 'motion/react'
import { AlertTriangle, Bell, Calendar } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { kpiVariants } from '../motion'
import type { AttentionItem } from '../types'

function AttentionIcon({ type }: { type: AttentionItem['type'] }) {
  if (type === 'redflag') return <AlertTriangle className="h-4 w-4 text-loss shrink-0 mt-0.5" strokeWidth={1.5} />
  if (type === 'alert') return <Bell className="h-4 w-4 text-warning shrink-0 mt-0.5" strokeWidth={1.5} />
  return <Calendar className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" strokeWidth={1.5} />
}

export default function AttentionCard({ items }: { items: AttentionItem[] }) {
  return (
    <motion.div variants={kpiVariants}>
      <Card elevation="raised">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Points d'Attention
          </CardTitle>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">Aucune alerte en cours</p>
          ) : (
            <div className="space-y-3">
              {items.map((item, i) => (
                <motion.div
                  key={`${item.type}:${item.title}:${item.detail}`}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.07, type: 'spring', duration: 0.4, bounce: 0.1 }}
                  className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 border border-border/30"
                >
                  <AttentionIcon type={item.type} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{item.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{item.detail}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}
