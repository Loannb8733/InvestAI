import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { InterestFrequency, ProjectStatus } from '../types'
import { STATUS_LABELS } from '../types'
import { INTEREST_FREQUENCY_LABELS, PLATFORMS, type ProjectForm } from './projectForm'

interface ProjectFormFieldsProps {
  form: ProjectForm
  setForm: (form: ProjectForm) => void
}

export default function ProjectFormFields({ form, setForm }: ProjectFormFieldsProps) {
  return (
    <>
      <div className="grid gap-2">
        <Label>Plateforme</Label>
        <Select value={form.platform} onValueChange={(v) => setForm({ ...form, platform: v })}>
          <SelectTrigger>
            <SelectValue placeholder="Choisir..." />
          </SelectTrigger>
          <SelectContent>
            {PLATFORMS.map((p) => (
              <SelectItem key={p} value={p}>{p}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label>Nom du projet</Label>
        <Input
          value={form.project_name}
          onChange={(e) => setForm({ ...form, project_name: e.target.value })}
          placeholder="Résidence Les Lilas - Paris 19"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label>Montant investi (€)</Label>
          <Input
            type="number"
            value={form.invested_amount}
            onChange={(e) => setForm({ ...form, invested_amount: e.target.value })}
            placeholder="500"
          />
        </div>
        <div className="grid gap-2">
          <Label>Taux annuel (%)</Label>
          <Input
            type="number"
            step="0.1"
            value={form.annual_rate}
            onChange={(e) => setForm({ ...form, annual_rate: e.target.value })}
            placeholder="9.5"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label>Durée (mois)</Label>
          <Input
            type="number"
            value={form.duration_months}
            onChange={(e) => setForm({ ...form, duration_months: e.target.value })}
            placeholder="24"
          />
        </div>
        <div className="grid gap-2">
          <Label>Remboursement</Label>
          <Select
            value={form.repayment_type}
            onValueChange={(v) => setForm({ ...form, repayment_type: v as 'in_fine' | 'amortizable' })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="in_fine">In Fine</SelectItem>
              <SelectItem value="amortizable">Amortissable</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {form.repayment_type === 'in_fine' && (
        <div className="grid gap-2">
          <Label>Fréquence des intérêts</Label>
          <Select
            value={form.interest_frequency}
            onValueChange={(v) => setForm({ ...form, interest_frequency: v as InterestFrequency })}
          >
            <SelectTrigger>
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
          <Label>Flat tax (%)</Label>
          <Input
            type="number"
            step="0.01"
            min="0"
            max="100"
            value={form.tax_rate}
            onChange={(e) => setForm({ ...form, tax_rate: e.target.value })}
            placeholder="30"
          />
        </div>
        {form.status === 'delayed' && (
          <div className="grid gap-2">
            <Label>Retard constaté (mois)</Label>
            <Input
              type="number"
              min="0"
              value={form.delay_months}
              onChange={(e) => setForm({ ...form, delay_months: e.target.value })}
              placeholder="0"
            />
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label>Date début</Label>
          <Input
            type="date"
            value={form.start_date}
            onChange={(e) => setForm({ ...form, start_date: e.target.value })}
          />
        </div>
        <div className="grid gap-2">
          <Label>Date fin estimée</Label>
          <Input
            type="date"
            value={form.estimated_end_date}
            onChange={(e) => setForm({ ...form, estimated_end_date: e.target.value })}
          />
        </div>
      </div>
      <div className="grid gap-2">
        <Label>Statut</Label>
        <Select
          value={form.status}
          onValueChange={(v) => setForm({ ...form, status: v as ProjectStatus })}
        >
          <SelectTrigger>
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
        <Label>Description (optionnel)</Label>
        <Textarea
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Division d'un ensemble immobilier en 5 lots..."
          rows={3}
        />
      </div>
      <div className="grid gap-2">
        <Label>URL du projet (optionnel)</Label>
        <Input
          value={form.project_url}
          onChange={(e) => setForm({ ...form, project_url: e.target.value })}
          placeholder="https://..."
        />
      </div>
    </>
  )
}
