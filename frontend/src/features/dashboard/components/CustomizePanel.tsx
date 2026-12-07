import type { DragEvent, ReactNode } from 'react'
import { Eye, EyeOff, GripVertical, RotateCcw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { WIDGET_LABELS, type WidgetId } from '../layout'

export function DraggableWidget({
  id,
  index,
  children,
  onDragStart,
  onDrop,
}: {
  id: WidgetId
  index: number
  children: ReactNode
  onDragStart: (index: number) => void
  onDrop: (index: number) => void
}) {
  return (
    <div
      draggable
      onDragStart={() => onDragStart(index)}
      onDragOver={(e: DragEvent) => e.preventDefault()}
      onDrop={() => onDrop(index)}
      className="group relative"
      data-widget={id}
    >
      <div className="absolute -left-6 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-60 transition-opacity cursor-grab active:cursor-grabbing print:hidden">
        <GripVertical className="h-5 w-5 text-muted-foreground" />
      </div>
      {children}
    </div>
  )
}

export default function CustomizePanel({
  visibleWidgets,
  hiddenWidgets,
  onToggle,
  onReset,
  onClose,
}: {
  visibleWidgets: readonly WidgetId[]
  hiddenWidgets: readonly WidgetId[]
  onToggle: (id: WidgetId) => void
  onReset: () => void
  onClose: () => void
}) {
  const allIds = [...visibleWidgets, ...hiddenWidgets]
  return (
    <Card elevation="floating" className="absolute right-0 top-12 z-50 w-72">
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-sm">Personnaliser le tableau de bord</CardTitle>
        <Button variant="ghost" size="sm" onClick={onClose} className="h-6 w-6 p-0 tap-target" aria-label="Fermer le panneau de personnalisation">
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {allIds.map((id) => {
          const isHidden = hiddenWidgets.includes(id)
          return (
            <button
              key={id}
              onClick={() => onToggle(id)}
              className="flex items-center justify-between w-full px-2 py-1.5 rounded hover:bg-muted transition-colors text-sm"
            >
              <span className={isHidden ? 'text-muted-foreground' : ''}>{WIDGET_LABELS[id]}</span>
              {isHidden ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-gain" />}
            </button>
          )
        })}
        <div className="pt-2 border-t">
          <Button variant="ghost" size="sm" onClick={onReset} className="w-full text-xs">
            <RotateCcw className="h-3 w-3 mr-1" />
            Réinitialiser
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
