import { useEffect, useState } from 'react'
import api from '../services/api'
import { TextField, SelectField, TextAreaField } from './FormFields'
import Button from './Button'
import { MILESTONE_STATUSES } from '../data/milestoneConstants'

const DATE_KEYS = [
  'planned_start_date',
  'planned_completion_date',
  'actual_start_date',
  'actual_completion_date',
]

function MilestoneUpdateForm({ milestone, staff, onSubmit, onCancel, submitting }) {
  const [form, setForm] = useState({
    name: milestone.name,
    weight: Number(milestone.weight),
    planned_start_date: milestone.planned_start_date ?? '',
    planned_completion_date: milestone.planned_completion_date ?? '',
    actual_start_date: milestone.actual_start_date ?? '',
    actual_completion_date: milestone.actual_completion_date ?? '',
    assigned_employee_id: milestone.assigned_employee_id ?? '',
    status: milestone.status,
    progress_percent: milestone.progress_percent,
    remarks: milestone.remarks ?? '',
  })
  const [errors, setErrors] = useState({})
  const [people, setPeople] = useState([])

  useEffect(() => {
    if (!staff) return undefined
    let cancelled = false
    api
      .get('/users/options')
      .then((res) => {
        if (!cancelled) setPeople(res.data)
      })
      .catch(() => {
        if (!cancelled) setPeople([])
      })
    return () => {
      cancelled = true
    }
  }, [staff])

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function handleSubmit(e) {
    e.preventDefault()
    const newErrors = {}
    const progress = Number(form.progress_percent)
    if (form.progress_percent === '' || !Number.isInteger(progress) || progress < 0 || progress > 100) {
      newErrors.progress_percent = 'Enter a whole number from 0 to 100.'
    }
    if (staff) {
      if (!form.name.trim()) newErrors.name = 'Name is required.'
      if (form.weight === '' || Number(form.weight) < 0) newErrors.weight = 'Weight cannot be negative.'
      if (
        form.planned_start_date &&
        form.planned_completion_date &&
        form.planned_completion_date < form.planned_start_date
      ) {
        newErrors.planned_completion_date = 'Cannot be before the planned start.'
      }
      if (
        form.actual_start_date &&
        form.actual_completion_date &&
        form.actual_completion_date < form.actual_start_date
      ) {
        newErrors.actual_completion_date = 'Cannot be before the actual start.'
      }
    }
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    // Send only what changed, so the backend can fill in the rest correctly.
    const changes = {}
    if (staff) {
      if (form.name.trim() !== milestone.name) changes.name = form.name.trim()
      if (Number(form.weight) !== Number(milestone.weight)) changes.weight = Number(form.weight)
      for (const key of DATE_KEYS) {
        if (form[key] !== (milestone[key] ?? '')) changes[key] = form[key] || null
      }
      const assignee = form.assigned_employee_id === '' ? null : Number(form.assigned_employee_id)
      if (assignee !== milestone.assigned_employee_id) changes.assigned_employee_id = assignee
    }
    if (form.status !== milestone.status) changes.status = form.status
    if (progress !== milestone.progress_percent) changes.progress_percent = progress
    if (form.remarks.trim() !== (milestone.remarks ?? '')) changes.remarks = form.remarks

    if (Object.keys(changes).length === 0) {
      setErrors({ general: 'Nothing was changed.' })
      return
    }
    onSubmit(changes)
  }

  const selectClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-blue-200'

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {staff ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <TextField label="Milestone name" name="name" required value={form.name} onChange={handleChange} error={errors.name} />
          </div>
          <TextField label="Weight" name="weight" type="number" min="0" step="0.01" value={form.weight} onChange={handleChange} error={errors.weight} />
        </div>
      ) : (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-[15px] font-semibold text-slate-900">
          {milestone.name}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Status" name="status" required options={MILESTONE_STATUSES} value={form.status} onChange={handleChange} />
        <TextField label="Progress (%)" name="progress_percent" type="number" min="0" max="100" step="1" required value={form.progress_percent} onChange={handleChange} error={errors.progress_percent} />
      </div>
      <p className="-mt-2 text-xs text-slate-500">
        Choosing Completed sets progress to 100%. Reaching 100% sets the status to Completed. Actual
        dates are filled in automatically.
      </p>

      {staff && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Planned start" name="planned_start_date" type="date" value={form.planned_start_date} onChange={handleChange} />
            <TextField label="Planned completion" name="planned_completion_date" type="date" value={form.planned_completion_date} onChange={handleChange} error={errors.planned_completion_date} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Actual start" name="actual_start_date" type="date" value={form.actual_start_date} onChange={handleChange} />
            <TextField label="Actual completion" name="actual_completion_date" type="date" value={form.actual_completion_date} onChange={handleChange} error={errors.actual_completion_date} />
          </div>
          <div>
            <label htmlFor="assigned_employee_id" className="mb-1 block text-sm font-medium text-slate-700">
              Assigned employee
            </label>
            <select
              id="assigned_employee_id"
              name="assigned_employee_id"
              value={form.assigned_employee_id}
              onChange={handleChange}
              className={selectClass}
            >
              <option value="">(unassigned)</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name} ({p.employee_id})
                </option>
              ))}
            </select>
          </div>
        </>
      )}

      <TextAreaField label="Remarks" name="remarks" value={form.remarks} onChange={handleChange} />

      {errors.general && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {errors.general}
        </p>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : 'Save'}
        </Button>
      </div>
    </form>
  )
}

export default MilestoneUpdateForm