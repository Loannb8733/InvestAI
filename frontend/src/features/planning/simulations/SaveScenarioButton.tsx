import { Save } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function SaveScenarioButton({ onSave, disabled }: { onSave: () => void; disabled: boolean }) {
  return (
    <Button variant="outline" className="w-full" onClick={() => onSave()} disabled={disabled}>
      <Save className="mr-2 h-4 w-4" />
      Sauvegarder ce scénario
    </Button>
  )
}
