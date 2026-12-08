import { useId } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { InterestFrequency, ProjectStatus } from '../types'
import { STATUS_LABELS } from '../types'
import { currencySymbol } from '@/lib/utils'
import { INTEREST_FREQUENCY_LABELS, PLATFORMS, fieldErrors, type ProjectForm } from './projectForm'
import { useMoney } from '../useMoney'

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {message}
    </p>
  )
}

interface ProjectFormFieldsProps {
  form: ProjectForm
  setForm: (form: ProjectForm) => void
}

export default function ProjectFormFields({ form, setForm }: ProjectFormFieldsProps) {
  const base = useId()
  const id = (field: string) => `${base}-${field}`
  const { currency } = useMoney()
  const errors = fieldErrors(form)
  const invalid = (field: keyof ProjectForm) => (errors[field] ? { 'aria-invalid': true, 'aria-describedby': id(`${field}-error`) } : {})
  const error = (field: keyof ProjectForm) => <FieldError id={id(`${field}-error`)} message={errors[field]} />
  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor={id('platform')}>Plateforme</Label>
        <Select value={form.platform} onValueChange={(v) => setForm({ ...form, platform: v })}>
          <SelectTrigger id={id('platform')}>
            <SelectValue placeholder="Choisir…" />
          </SelectTrigger>
          <SelectContent>
            {PLATFORMS.map((p) => (
              <SelectItem key={p} value={p}>{p}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor={id('project_name')}>Nom du projet</Label>
        <Input id={id('project_name')}
          value={form.project_name}
          onChange={(e) => setForm({ ...form, project_name: e.target.value })}
          placeholder="Résidence Les Lilas - Paris 19"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor={id('invested_amount')}>{`Montant investi (${currencySymbol(currency)})`}</Label>
          <Input id={id('invested_amount')} {...invalid('invested_amount')}
            type="number"
            value={form.invested_amount}
            onChange={(e) => setForm({ ...form, invested_amount: e.target.value })}
            placeholder="500"
          />
          {error('invested_amount')}
        </div>
        <div className="grid gap-2">
          <Label htmlFor={id('annual_rate')}>Taux annuel (%)</Label>
          <Input id={id('annual_rate')} {...invalid('annual_rate')}
            type="number"
            step="0.1"
            value={form.annual_rate}
            onChange={(e) => setForm({ ...form, annual_rate: e.target.value })}
            placeholder="9.5"
          />
          {error('annual_rate')}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor={id('duration_months')}>Durée (mois)</Label>
          <Input id={id('duration_months')} {...invalid('duration_months')}
            type="number"
            value={form.duration_months}
            onChange={(e) => setForm({ ...form, duration_months: e.target.value })}
            placeholder="24"
          />
          {error('duration_months')}
        </div>
        <div className="grid gap-2">
          <Label htmlFor={id('repayment_type')}>Remboursement</Label>
          <Select
            value={form.repayment_type}
            onValueChange={(v) => setForm({ ...form, repayment_type: v as 'in_fine' | 'amortizable' })}
          >
            <SelectTrigger id={id('repayment_type')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="in_fine">In fine</SelectItem>
              <SelectItem value="amortizable">Amortissable</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {form.repayment_type === 'in_fine' && (
        <div className="grid gap-2">
          <Label htmlFor={id('interest_frequency')}>Fréquence des intérêts</Label>
          <Select
            value={form.interest_frequency}
            onValueChange={(v) => setForm({ ...form, interest_frequency: v as InterestFrequency })}
          >
            <SelectTrigger id={id('interest_frequency')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(INTEREST_FREQUENCY_LABELS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div className={`grid ${form.status === 'delayed' ? 'grid-cols-2' : ''} gap-4`}>
        <div className="grid gap-2">
          <Label htmlFor={id('tax_rate')}>Flat tax (%)</Label>
          <Input id={id('tax_rate')} {...invalid('tax_rate')}
            type="number"
            step="0.01"
            min="0"
            max="100"
            value={form.tax_rate}
            onChange={(e) => setForm({ ...form, tax_rate: e.target.value })}
            placeholder="30"
          />
          {error('tax_rate')}
        </div>
        {form.status === 'delayed' && (
          <div className="grid gap-2">
            <Label htmlFor={id('delay_months')}>Retard constaté (mois)</Label>
            <Input id={id('delay_months')} {...invalid('delay_months')}
              type="number"
              min="0"
              value={form.delay_months}
              onChange={(e) => setForm({ ...form, delay_months: e.target.value })}
              placeholder="0"
            />
          {error('delay_months')}
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor={id('start_date')}>Date début</Label>
          <Input id={id('start_date')}
            type="date"
            value={form.start_date}
            onChange={(e) => setForm({ ...form, start_date: e.target.value })}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor={id('estimated_end_date')}>Date fin estimée</Label>
          <Input id={id('estimated_end_date')}
            type="date"
            value={form.estimated_end_date}
            onChange={(e) => setForm({ ...form, estimated_end_date: e.target.value })}
          />
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor={id('status')}>Statut</Label>
        <Select
          value={form.status}
          onValueChange={(v) => setForm({ ...form, status: v as ProjectStatus })}
        >
          <SelectTrigger id={id('status')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(STATUS_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor={id('description')}>Description (optionnel)</Label>
        <Textarea id={id('description')}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Division d'un ensemble immobilier en 5 lots…"
          rows={3}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={id('project_url')}>URL du projet (optionnel)</Label>
        <Input id={id('project_url')}
          value={form.project_url}
          onChange={(e) => setForm({ ...form, project_url: e.target.value })}
          placeholder="https://…"
        />
      </div>
    </>
  )
}
