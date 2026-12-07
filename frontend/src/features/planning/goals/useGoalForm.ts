import { useState, type Dispatch, type SetStateAction } from 'react'
import { useAuthStore } from '@/stores/authStore'
import { useCreateGoal } from '../goalMutations'
import type { GoalKind, GoalPriority, GoalStrategy } from '../types'

function formProblem(name: string, rawAmount: string) {
  const amountMissing = rawAmount.trim() === ''
  const missing = [name.trim() ? '' : 'le nom', amountMissing ? 'le montant cible' : ''].filter(Boolean)
  const invalid = !amountMissing && !(parseFloat(rawAmount) > 0)
  const sentences = [missing.length > 0 ? `Il manque ${missing.join(' et ')}.` : '', invalid ? 'Le montant cible est invalide.' : '']
  return sentences.filter(Boolean).join(' ') || null
}

export function useGoalForm(onCreated: () => void) {
  const currency = useAuthStore((s) => s.user?.preferredCurrency || 'EUR')
  const [goalType, setGoalType] = useState<GoalKind>('asset')
  const [name, setName] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [deadlineDate, setDeadlineDate] = useState('')
  const [priority, setPriority] = useState<GoalPriority>('medium')
  const [strategyType, setStrategyType] = useState<GoalStrategy>('moderate')
  const [color, setColor] = useState('#34d399')
  const [missing, setMissing] = useState<string | null>(null)
  const edit = <T,>(set: Dispatch<SetStateAction<T>>) => (value: T) => {
    setMissing(null)
    set(value)
  }

  const createMutation = useCreateGoal(() => {
    onCreated()
    setGoalType('asset')
    setName('')
    setTargetAmount('')
    setDeadlineDate('')
    setPriority('medium')
    setStrategyType('moderate')
  })

  const submit = () => {
    const problem = formProblem(name, targetAmount)
    setMissing(problem)
    if (problem) return
    createMutation.mutate({
      name,
      goal_type: goalType,
      target_amount: parseFloat(targetAmount),
      currency,
      deadline_date: deadlineDate || undefined,
      priority,
      strategy_type: goalType === 'savings' ? 'conservative' : strategyType,
      color,
    })
  }

  return {
    currency,
    goalType, setGoalType: edit(setGoalType),
    name, setName: edit(setName),
    targetAmount, setTargetAmount: edit(setTargetAmount),
    deadlineDate, setDeadlineDate: edit(setDeadlineDate),
    priority, setPriority: edit(setPriority),
    strategyType, setStrategyType: edit(setStrategyType),
    color, setColor: edit(setColor),
    missing,
    clearMessage: () => setMissing(null),
    submit,
    isPending: createMutation.isPending,
  }
}

export type GoalForm = ReturnType<typeof useGoalForm>
