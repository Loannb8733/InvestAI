import { Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SCENARIO_KIND_META } from '../scenarios'
import type { ScenarioKind } from '../types'

interface Props {
  kind: ScenarioKind | null
  name: string
  setName: (name: string) => void
  close: () => void
  save: () => void
  isPending: boolean
}

export default function SaveScenarioDialog({ kind, name, setName, close, save, isPending }: Props) {
  return (
    <Dialog
      open={kind !== null}
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sauvegarder ce scénario</DialogTitle>
          <DialogDescription>
            Le scénario {kind ? SCENARIO_KIND_META[kind].label : ''} sera enregistré avec
            ses paramètres et ses résultats clés.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="scenario-name">Nom du scénario</Label>
          <Input
            id="scenario-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex. : Retraite à 45 ans"
            autoFocus
            maxLength={200}
            onKeyDown={(e) => {
              if (e.key === 'Enter') save()
            }}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            Annuler
          </Button>
          <Button onClick={save} disabled={!name.trim() || isPending}>
            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Enregistrer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
