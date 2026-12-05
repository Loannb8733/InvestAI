import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Calculator, Loader2 } from 'lucide-react'
import { useSaveTemplateStrategy, useSimulateStrategy } from '../mutations'
import { apiError, emptyForm, toParams, type SimulatorForm } from '../simulatorModel'
import type { Simulation } from '../types'
import SimulationPreview from './SimulationPreview'
import { CadenceFields, Field, RowsFields, TemplateField, TemplateParamsFields } from './SimulatorFields'

const today = () => new Date().toISOString().slice(0, 10)

export default function StrategySimulator({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [form, setForm] = useState<SimulatorForm>(() => emptyForm(today()))
  const [name, setName] = useState('')
  const [simulation, setSimulation] = useState<Simulation | null>(null)
  const [error, setError] = useState<string | null>(null)

  const update = (patch: Partial<SimulatorForm>) => {
    setForm((prev) => ({ ...prev, ...patch }))
    setSimulation(null)
    setError(null)
  }

  const close = (next: boolean) => {
    onOpenChange(next)
    if (!next) {
      setForm(emptyForm(today()))
      setName('')
      setSimulation(null)
      setError(null)
    }
  }

  const simulate = useSimulateStrategy()
  const save = useSaveTemplateStrategy(() => close(false))
  const showError = (e: unknown) => setError(apiError(e))

  const runSimulation = () =>
    simulate.mutate({ params: toParams(form), backtestStart: form.backtestStart }, { onSuccess: setSimulation, onError: showError })
  const runSave = () => save.mutate({ name: name.trim(), params: toParams(form) }, { onError: showError })

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Simulateur de stratégies</DialogTitle>
        </DialogHeader>
        <div className="space-y-5 py-2">
          <TemplateField form={form} update={update} />
          <TemplateParamsFields form={form} update={update} />
          <RowsFields form={form} update={update} />
          <CadenceFields form={form} update={update} />
          {error && (
            <p role="alert" className="text-sm text-loss">
              {error}
            </p>
          )}
          {simulation && <SimulationPreview simulation={simulation} />}
          {simulation && (
            <Field id="sim-name" label="Nom de la stratégie">
              <Input id="sim-name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)}>
            Annuler
          </Button>
          <Button variant={simulation ? 'outline' : 'default'} onClick={runSimulation} disabled={simulate.isPending}>
            {simulate.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Calculator className="h-4 w-4 mr-2" />}
            Calculer l’aperçu
          </Button>
          {simulation && (
            <Button onClick={runSave} disabled={!name.trim() || save.isPending}>
              {save.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Enregistrer la stratégie
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
