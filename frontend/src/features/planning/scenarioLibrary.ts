import { useMemo, useState } from 'react'
import { toast } from '@/hooks/use-toast'
import { useSavedScenarios } from './queries'
import { buildScenarioPayload, type SimulationSnapshot } from './scenarioPayload'
import { scenarioKindOf } from './scenarios'
import { useDeleteScenario, useSaveScenario } from './simulationMutations'
import type { SavedScenario, ScenarioKind } from './types'

export function useScenarioLibrary(snapshot: SimulationSnapshot) {
  const [saveKind, setSaveKind] = useState<ScenarioKind | null>(null)
  const [scenarioName, setScenarioName] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [deleteTarget, setDeleteTarget] = useState<SavedScenario | null>(null)

  const { data, isLoading, error, refetch } = useSavedScenarios()
  const scenarios = useMemo(() => data ?? [], [data])

  const closeSave = () => {
    setSaveKind(null)
    setScenarioName('')
  }
  const saveMutation = useSaveScenario(closeSave)
  const deleteMutation = useDeleteScenario((id) => {
    setSelectedIds((prev) => prev.filter((s) => s !== id))
    setDeleteTarget(null)
  })

  const save = () => {
    if (!saveKind) return
    const name = scenarioName.trim()
    if (!name) return
    const payload = buildScenarioPayload(saveKind, name, snapshot)
    if (!payload) {
      toast({ variant: 'destructive', title: 'Scénario non enregistré', description: 'Lance d’abord un calcul avant de sauvegarder.' })
      return
    }
    saveMutation.mutate(payload)
  }

  const toggle = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id)
      if (prev.length >= 2) return prev
      return [...prev, id]
    })
  }

  const firstSelectedKind = useMemo(() => {
    if (selectedIds.length === 0) return null
    const first = scenarios.find((s) => s.id === selectedIds[0])
    return first ? scenarioKindOf(first) : null
  }, [selectedIds, scenarios])

  const comparison = useMemo(() => {
    if (selectedIds.length !== 2) return null
    const a = scenarios.find((s) => s.id === selectedIds[0])
    const b = scenarios.find((s) => s.id === selectedIds[1])
    if (!a || !b) return null
    const kind = scenarioKindOf(a)
    if (kind !== scenarioKindOf(b)) return null
    return { a, b, kind }
  }, [selectedIds, scenarios])

  return {
    list: { scenarios, isLoading, error, refetch, selectedIds, firstSelectedKind, toggle, onDelete: setDeleteTarget },
    comparison,
    saveDialog: {
      kind: saveKind,
      open: setSaveKind,
      name: scenarioName,
      setName: setScenarioName,
      close: closeSave,
      save,
      isPending: saveMutation.isPending,
    },
    deleteDialog: {
      target: deleteTarget,
      close: () => setDeleteTarget(null),
      confirm: () => deleteTarget && deleteMutation.mutate(deleteTarget.id),
      isPending: deleteMutation.isPending,
    },
  }
}
