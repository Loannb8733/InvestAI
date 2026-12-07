import { useState } from 'react'
import { useCreateGoal } from '../goalMutations'

export function useGoalForm(onCreated: () => void) {
  const [goalType, setGoalType] = useState('asset')
  const [name, setName] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [deadlineDate, setDeadlineDate] = useState('')
  const [priority, setPriority] = useState('medium')
  const [strategyType, setStrategyType] = useState('moderate')
  const [color, setColor] = useState('#34d399')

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
    if (!name || !targetAmount) return
    createMutation.mutate({
      name,
      goal_type: goalType,
      target_amount: parseFloat(targetAmount),
      deadline_date: deadlineDate || undefined,
      priority,
      strategy_type: goalType === 'savings' ? 'conservative' : strategyType,
      color,
    })
  }

  return {
    goalType, setGoalType,
    name, setName,
    targetAmount, setTargetAmount,
    deadlineDate, setDeadlineDate,
    priority, setPriority,
    strategyType, setStrategyType,
    color, setColor,
    submit,
    isPending: createMutation.isPending,
  }
}

export type GoalForm = ReturnType<typeof useGoalForm>
