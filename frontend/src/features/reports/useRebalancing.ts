import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from '@/hooks/use-toast'
import { queryKeys } from '@/lib/queryKeys'
import { failed } from '@/shared/api/notify'
import { useAuthStore } from '@/stores/authStore'
import { rebalancing, saveBlob, today } from './mutations'
import { useRebalancingTargets } from './queries'
import type { Allocations, RebalancingData } from './types'

export const CATEGORY_KEYS = ['L1', 'L2', 'DeFi', 'Stable', 'Meme', 'Other'] as const

type Targets = Record<string, number>

const DEFAULT_TARGETS: Targets = {
  L1: 50,
  L2: 10,
  DeFi: 15,
  Stable: 15,
  Meme: 5,
  Other: 5,
}

function toAllocations(targets: Targets): Allocations {
  const allocations: Allocations = {}
  for (const [k, v] of Object.entries(targets)) {
    if (v > 0) allocations[k] = v / 100
  }
  return allocations
}

function toPercents(saved: Allocations): Targets {
  const pct: Targets = Object.fromEntries(CATEGORY_KEYS.map((k) => [k, 0]))
  for (const [k, v] of Object.entries(saved)) pct[k] = Math.round(v * 100)
  return pct
}

const keyOf = (targets: Targets) => JSON.stringify(Object.entries(toAllocations(targets)).sort())

export function useRebalancing() {
  const queryClient = useQueryClient()
  const currency = useAuthStore((state) => state.user?.preferredCurrency) || 'EUR'
  const saved = useRebalancingTargets()
  const savedTargets = useMemo(() => (saved.data?.targets ? toPercents(saved.data.targets) : null), [saved.data])
  const [typed, setTyped] = useState<Targets | null>(null)
  const [typedBeforeLoad, setTypedBeforeLoad] = useState(false)
  const [result, setResult] = useState<{ data: RebalancingData; key: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [saving, setSaving] = useState(false)

  const targets = typed ?? savedTargets ?? DEFAULT_TARGETS
  const currentKey = keyOf(targets)
  const data = result?.key === currentKey ? result.data : null
  const totalPct = useMemo(() => Object.values(targets).reduce((s, v) => s + v, 0), [targets])
  const isValid = Math.abs(totalPct - 100) <= 1
  const late = typedBeforeLoad && savedTargets !== null && keyOf(savedTargets) !== currentKey

  const updateTarget = (key: string, value: number) => {
    if (typed === null && saved.isPending) setTypedBeforeLoad(true)
    setTyped((prev) => ({ ...(prev ?? targets), [key]: Math.max(0, Math.min(100, value)) }))
  }

  const restoreSaved = () => {
    setTyped(savedTargets)
    setTypedBeforeLoad(false)
  }

  const handleSaveTargets = async () => {
    if (!isValid) return
    setSaving(true)
    try {
      await rebalancing.saveTargets(toAllocations(targets))
      setTypedBeforeLoad(false)
      queryClient.invalidateQueries({ queryKey: queryKeys.reports.rebalancingTargets })
      queryClient.invalidateQueries({ queryKey: queryKeys.reports.rebalancingDrift })
      toast({ title: 'Allocation cible enregistrée', description: 'Le tableau de bord suit désormais tes écarts par rapport à cette cible.' })
    } catch (error) {
      failed('Cible non enregistrée')(error)
    } finally {
      setSaving(false)
    }
  }

  const handleCompute = async () => {
    if (!isValid) return
    setLoading(true)
    try {
      setResult({ data: await rebalancing.compute(toAllocations(targets)), key: currentKey })
    } catch (error) {
      failed('Rééquilibrage non calculé')(error)
    } finally {
      setLoading(false)
    }
  }

  const handleExportPDF = async () => {
    setExporting(true)
    try {
      const blob = await rebalancing.exportPdf(toAllocations(targets))
      saveBlob(blob, `rapport_reequilibrage_${today()}.pdf`)
      toast({ title: 'Rapport PDF téléchargé' })
    } catch (error) {
      failed('PDF non exporté')(error)
    } finally {
      setExporting(false)
    }
  }

  return {
    targets,
    totalPct,
    isValid,
    updateTarget,
    data,
    stale: result !== null && data === null,
    unavailable: saved.isError,
    late,
    restoreSaved,
    currency,
    loading,
    saving,
    exporting,
    handleSaveTargets,
    handleCompute,
    handleExportPDF,
  }
}
