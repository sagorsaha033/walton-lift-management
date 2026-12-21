import { useEffect, useState } from 'react'
import api from '../services/api'
import { TextField, SelectField, TextAreaField } from './FormFields'
import Button from './Button'
import { TENDER_CATEGORIES, LIFT_TYPES } from '../data/tenderConstants'

function toLocalInput(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

function toIso(localValue) {
  return localValue ? new Date(localValue).toISOString() : null
}

function toNumber(value) {
  return value === '' || value === null || value === undefined ? null : Number(value)
}

function TenderForm({ initial, onSubmit, onCancel, submitting }) {
  const isEdit = Boolean(initial)
  const [form, setForm] = useState({
    tender_id: initial?.tender_id ?? '',
    reference_number: initial?.reference_number ?? '',
    organization: initial?.organization ?? '',
    title: initial?.title ?? '',
    category: initial?.category ?? '',
    publication_date: initial?.publication_date ?? '',
    submission_deadline: toLocalInput(initial?.submission_deadline),
    opening_date: toLocalInput(initial?.opening_date),
    estimated_cost: initial?.estimated_cost ?? '',
    tender_security: initial?.tender_security ?? '',
    location: initial?.location ?? '',
    lift_type: initial?.lift_type ?? '',
    lift_capacity_kg: initial?.lift_capacity_kg ?? '',
    number_of_lifts: initial?.number_of_lifts ?? '',
    number_of_stops: initial?.number_of_stops ?? '',
    speed_mps: initial?.speed_mps ?? '',
    eligibility_requirements: initial?.eligibility_requirements ?? '',
    remarks: initial?.remarks ?? '',
    assigned_employee_id: initial?.assigned_employee_id ?? '',
  })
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

  function handleSubmit(e) {
    e.preventDefault()
    const newErrors = {}
    if (isEdit && !form.tender_id.trim()) newErrors.tender_id = 'Tender ID cannot be empty.'
    if (!form.reference_number.trim()) newErrors.reference_number = 'Reference number is required.'
    if (!form.organization.trim()) newErrors.organization = 'Organization is required.'
    if (!form.title.trim()) newErrors.title = 'Title is required.'
    if (!form.submission_deadline) newErrors.submission_deadline = 'Submission deadline is required.'
    for (const key of ['lift_capacity_kg', 'number_of_lifts', 'number_of_stops', 'speed_mps']) {
      const n = toNumber(form[key])
      if (n !== null && !(n > 0)) newErrors[key] = 'Must be greater than zero.'
    }
    for (const key of ['estimated_cost', 'tender_security']) {
      const n = toNumber(form[key])
      if (n !== null && n < 0) newErrors[key] = 'Cannot be negative.'
    }
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    onSubmit({
      tender_id: form.tender_id.trim() || null,
      reference_number: form.reference_number,
      organization: form.organization,
      title: form.title,
      category: form.category || null,
      publication_date: form.publication_date || null,
      submission_deadline: toIso(form.submission_deadline),
      opening_date: toIso(form.opening_date),
      estimated_cost: toNumber(form.estimated_cost),
      tender_security: toNumber(form.tender_security),
      location: form.location,
      lift_type: form.lift_type || null,
      lift_capacity_kg: toNumber(form.lift_capacity_kg),
      number_of_lifts: toNumber(form.number_of_lifts),
      number_of_stops: toNumber(form.number_of_stops),
      speed_mps: toNumber(form.speed_mps),
      eligibility_requirements: form.eligibility_requirements,
      remarks: form.remarks,
      assigned_employee_id: toNumber(form.assigned_employee_id),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <TextField
          label={isEdit ? 'Tender ID' : 'Tender ID (optional)'}
          name="tender_id"
          required={isEdit}
          value={form.tender_id}
          onChange={handleChange}
          error={errors.tender_id}
          placeholder={isEdit ? '' : 'Leave empty to generate automatically'}
        />
        {!isEdit && (
          <p className="mt-1 text-xs text-slate-500">
            Leave this empty and the next number, like TND-2026-0002, is created for you.
          </p>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Reference number" name="reference_number" required value={form.reference_number} onChange={handleChange} error={errors.reference_number} />
        <TextField label="Organization / Ministry / Department" name="organization" required value={form.organization} onChange={handleChange} error={errors.organization} />
      </div>
      <TextAreaField label="Tender title" name="title" required rows={2} value={form.title} onChange={handleChange} error={errors.title} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Category" name="category" placeholder="(none)" options={TENDER_CATEGORIES} value={form.category} onChange={handleChange} />
        <TextField label="Location" name="location" value={form.location} onChange={handleChange} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="Publication date" name="publication_date" type="date" value={form.publication_date} onChange={handleChange} />
        <TextField label="Submission deadline" name="submission_deadline" type="datetime-local" required value={form.submission_deadline} onChange={handleChange} error={errors.submission_deadline} />
        <TextField label="Opening date" name="opening_date" type="datetime-local" value={form.opening_date} onChange={handleChange} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Estimated cost (BDT)" name="estimated_cost" type="number" min="0" step="0.01" value={form.estimated_cost} onChange={handleChange} error={errors.estimated_cost} />
        <TextField label="Tender security (BDT)" name="tender_security" type="number" min="0" step="0.01" value={form.tender_security} onChange={handleChange} error={errors.tender_security} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Lift type" name="lift_type" placeholder="(none)" options={LIFT_TYPES} value={form.lift_type} onChange={handleChange} />
        <TextField label="Capacity (KG)" name="lift_capacity_kg" type="number" min="1" value={form.lift_capacity_kg} onChange={handleChange} error={errors.lift_capacity_kg} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="Number of lifts (Nos)" name="number_of_lifts" type="number" min="1" value={form.number_of_lifts} onChange={handleChange} error={errors.number_of_lifts} />
        <TextField label="Stops / floors" name="number_of_stops" type="number" min="1" value={form.number_of_stops} onChange={handleChange} error={errors.number_of_stops} />
        <TextField label="Speed (m/s)" name="speed_mps" type="number" min="0" step="0.01" value={form.speed_mps} onChange={handleChange} error={errors.speed_mps} />
      </div>
      <TextAreaField label="Eligibility requirements" name="eligibility_requirements" value={form.eligibility_requirements} onChange={handleChange} />
      <TextAreaField label="Remarks" name="remarks" value={form.remarks} onChange={handleChange} />

      <div>
        <label htmlFor="assigned_employee_id" className="mb-1 block text-sm font-medium text-slate-700">
          Assigned employee
        </label>
        <select
          id="assigned_employee_id"
          name="assigned_employee_id"
          value={form.assigned_employee_id}
          onChange={handleChange}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-blue-200"
        >
          <option value="">(unassigned)</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.full_name} ({p.employee_id})
            </option>
          ))}
        </select>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create tender'}
        </Button>
      </div>
    </form>
  )
}

export default TenderForm