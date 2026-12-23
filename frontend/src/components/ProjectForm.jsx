import { useEffect, useState } from 'react'
import api from '../services/api'
import { TextField, SelectField, TextAreaField } from './FormFields'
import Button from './Button'
import { TENDER_CATEGORIES, LIFT_TYPES } from '../data/tenderConstants'

function toNumber(value) {
  return value === '' || value === null || value === undefined ? null : Number(value)
}

function ProjectForm({ initial, onSubmit, onCancel, submitting }) {
  const isEdit = Boolean(initial)
  const [form, setForm] = useState({
    project_id: initial?.project_id ?? '',
    name: initial?.name ?? '',
    client_organization: initial?.client_organization ?? '',
    category: initial?.category ?? '',
    location: initial?.location ?? '',
    lift_type: initial?.lift_type ?? '',
    lift_capacity_kg: initial?.lift_capacity_kg ?? '',
    number_of_lifts: initial?.number_of_lifts ?? '',
    number_of_stops: initial?.number_of_stops ?? '',
    start_date: initial?.start_date ?? '',
    expected_completion_date: initial?.expected_completion_date ?? '',
    actual_completion_date: initial?.actual_completion_date ?? '',
    description: initial?.description ?? '',
    remarks: initial?.remarks ?? '',
    project_manager_id: initial?.project_manager_id ?? '',
  })
  const [employeeIds, setEmployeeIds] = useState(
    () => initial?.assigned_employees?.map((e) => e.id) ?? [],
  )
  const [errors, setErrors] = useState({})
  const [people, setPeople] = useState([])

  useEffect(() => {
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
  }, [])

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function toggleEmployee(id) {
    setEmployeeIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    )
  }

  function handleSubmit(e) {
    e.preventDefault()
    const newErrors = {}
    if (isEdit && !form.project_id.trim()) newErrors.project_id = 'Project ID cannot be empty.'
    if (!form.name.trim()) newErrors.name = 'Project name is required.'
    if (!form.client_organization.trim()) newErrors.client_organization = 'Client is required.'
    for (const key of ['lift_capacity_kg', 'number_of_lifts', 'number_of_stops']) {
      const n = toNumber(form[key])
      if (n !== null && !(n > 0)) newErrors[key] = 'Must be greater than zero.'
    }
    if (
      form.start_date &&
      form.expected_completion_date &&
      form.expected_completion_date < form.start_date
    ) {
      newErrors.expected_completion_date = 'Cannot be before the start date.'
    }
    if (
      form.start_date &&
      form.actual_completion_date &&
      form.actual_completion_date < form.start_date
    ) {
      newErrors.actual_completion_date = 'Cannot be before the start date.'
    }
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    const payload = {
      name: form.name,
      client_organization: form.client_organization,
      category: form.category || null,
      location: form.location,
      lift_type: form.lift_type || null,
      lift_capacity_kg: toNumber(form.lift_capacity_kg),
      number_of_lifts: toNumber(form.number_of_lifts),
      number_of_stops: toNumber(form.number_of_stops),
      start_date: form.start_date || null,
      expected_completion_date: form.expected_completion_date || null,
      actual_completion_date: form.actual_completion_date || null,
      description: form.description,
      remarks: form.remarks,
      project_manager_id: toNumber(form.project_manager_id),
      employee_ids: employeeIds,
    }
    if (isEdit) {
      payload.project_id = form.project_id.trim()
    } else {
      payload.project_id = form.project_id.trim() || null
    }
    onSubmit(payload)
  }

  const selectClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-blue-200'

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <TextField
          label={isEdit ? 'Project ID' : 'Project ID (optional)'}
          name="project_id"
          required={isEdit}
          value={form.project_id}
          onChange={handleChange}
          error={errors.project_id}
          placeholder={isEdit ? '' : 'Leave empty to generate automatically'}
        />
        {!isEdit && (
          <p className="mt-1 text-xs text-slate-500">
            Leave this empty and a number like PRJ-2026-0002 is created for you.
          </p>
        )}
      </div>
      <TextAreaField label="Project name" name="name" required rows={2} value={form.name} onChange={handleChange} error={errors.name} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Client / Organization" name="client_organization" required value={form.client_organization} onChange={handleChange} error={errors.client_organization} />
        <SelectField label="Category" name="category" placeholder="(none)" options={TENDER_CATEGORIES} value={form.category} onChange={handleChange} />
      </div>
      <TextField label="Location" name="location" value={form.location} onChange={handleChange} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Lift type" name="lift_type" placeholder="(none)" options={LIFT_TYPES} value={form.lift_type} onChange={handleChange} />
        <TextField label="Capacity (KG)" name="lift_capacity_kg" type="number" min="1" value={form.lift_capacity_kg} onChange={handleChange} error={errors.lift_capacity_kg} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Number of lifts (Nos)" name="number_of_lifts" type="number" min="1" value={form.number_of_lifts} onChange={handleChange} error={errors.number_of_lifts} />
        <TextField label="Stops / floors" name="number_of_stops" type="number" min="1" value={form.number_of_stops} onChange={handleChange} error={errors.number_of_stops} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="Start date" name="start_date" type="date" value={form.start_date} onChange={handleChange} />
        <TextField label="Expected completion" name="expected_completion_date" type="date" value={form.expected_completion_date} onChange={handleChange} error={errors.expected_completion_date} />
        <TextField label="Actual completion" name="actual_completion_date" type="date" value={form.actual_completion_date} onChange={handleChange} error={errors.actual_completion_date} />
      </div>
      <TextAreaField label="Description" name="description" value={form.description} onChange={handleChange} />
      <TextAreaField label="Remarks" name="remarks" value={form.remarks} onChange={handleChange} />

      <div>
        <label htmlFor="project_manager_id" className="mb-1 block text-sm font-medium text-slate-700">
          Project manager
        </label>
        <select
          id="project_manager_id"
          name="project_manager_id"
          value={form.project_manager_id}
          onChange={handleChange}
          className={selectClass}
        >
          <option value="">(none)</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.full_name} ({p.employee_id})
            </option>
          ))}
        </select>
      </div>

      <fieldset>
        <legend className="mb-1 block text-sm font-medium text-slate-700">Assigned employees</legend>
        <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-slate-300 p-3">
          {people.length === 0 && <p className="text-sm text-slate-500">No active users found.</p>}
          {people.map((p) => (
            <label key={p.id} className="flex items-center gap-2 text-[15px]">
              <input
                type="checkbox"
                checked={employeeIds.includes(p.id)}
                onChange={() => toggleEmployee(p.id)}
              />
              {p.full_name} ({p.employee_id})
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create project'}
        </Button>
      </div>
    </form>
  )
}

export default ProjectForm