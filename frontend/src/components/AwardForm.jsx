import { useState } from 'react'
import { TextField, TextAreaField } from './FormFields'
import Button from './Button'

function toNumber(value) {
  return value === '' || value === null || value === undefined ? null : Number(value)
}

function AwardForm({ initial, tenders = [], onSubmit, onCancel, submitting }) {
  const isEdit = Boolean(initial)
  const [form, setForm] = useState({
    tender_pk: '',
    award_reference_number: initial?.award_reference_number ?? '',
    award_date: initial?.award_date ?? '',
    work_order_number: initial?.work_order_number ?? '',
    work_order_date: initial?.work_order_date ?? '',
    work_order_value: initial?.work_order_value ?? '',
    awarded_lift_quantity: initial?.awarded_lift_quantity ?? '',
    project_duration_days: initial?.project_duration_days ?? '',
    remarks: initial?.remarks ?? '',
  })
  const [errors, setErrors] = useState({})

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function handleSubmit(e) {
    e.preventDefault()
    const newErrors = {}
    if (!isEdit && !form.tender_pk) newErrors.tender_pk = 'Please choose a tender.'
    if (!form.award_reference_number.trim()) {
      newErrors.award_reference_number = 'Award reference number is required.'
    }
    if (!form.award_date) newErrors.award_date = 'Award date is required.'
    for (const key of ['awarded_lift_quantity', 'project_duration_days']) {
      const n = toNumber(form[key])
      if (n !== null && !(n > 0)) newErrors[key] = 'Must be greater than zero.'
    }
    const value = toNumber(form.work_order_value)
    if (value !== null && value < 0) newErrors.work_order_value = 'Cannot be negative.'
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    const payload = {
      award_reference_number: form.award_reference_number,
      award_date: form.award_date,
      work_order_number: form.work_order_number,
      work_order_date: form.work_order_date || null,
      work_order_value: value,
      awarded_lift_quantity: toNumber(form.awarded_lift_quantity),
      project_duration_days: toNumber(form.project_duration_days),
      remarks: form.remarks,
    }
    if (!isEdit) payload.tender_pk = Number(form.tender_pk)
    onSubmit(payload)
  }

  const selectClass = `w-full rounded-lg border bg-white px-3 py-2.5 text-base text-slate-900 focus:outline-none focus:ring-2 ${
    errors.tender_pk
      ? 'border-red-500 focus:ring-red-200'
      : 'border-slate-300 focus:border-brand-blue focus:ring-blue-200'
  }`

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {isEdit ? (
        <div className="rounded-lg bg-slate-50 px-3 py-2 text-[15px]">
          <p className="font-semibold text-slate-900">{initial.tender_id}</p>
          <p className="text-sm text-slate-600">
            {initial.organization} - {initial.tender_title}
          </p>
        </div>
      ) : (
        <div>
          <label htmlFor="tender_pk" className="mb-1 block text-sm font-medium text-slate-700">
            Won tender <span className="text-red-600">*</span>
          </label>
          <select
            id="tender_pk"
            name="tender_pk"
            value={form.tender_pk}
            onChange={handleChange}
            className={selectClass}
          >
            <option value="">Choose a tender</option>
            {tenders.map((t) => (
              <option key={t.id} value={t.id}>
                {t.tender_id} - {t.organization}
              </option>
            ))}
          </select>
          {errors.tender_pk && <p className="mt-1 text-sm text-red-600">{errors.tender_pk}</p>}
          {tenders.length === 0 && (
            <p className="mt-1 text-sm text-amber-700">
              There are no Won tenders without an award. Change a tender's status to Won first.
            </p>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Award reference number" name="award_reference_number" required value={form.award_reference_number} onChange={handleChange} error={errors.award_reference_number} />
        <TextField label="Award date" name="award_date" type="date" required value={form.award_date} onChange={handleChange} error={errors.award_date} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Work order number" name="work_order_number" value={form.work_order_number} onChange={handleChange} />
        <TextField label="Work order date" name="work_order_date" type="date" value={form.work_order_date} onChange={handleChange} />
      </div>
      <TextField label="Work order value (BDT)" name="work_order_value" type="number" min="0" step="0.01" value={form.work_order_value} onChange={handleChange} error={errors.work_order_value} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Awarded lift quantity (Nos)" name="awarded_lift_quantity" type="number" min="1" value={form.awarded_lift_quantity} onChange={handleChange} error={errors.awarded_lift_quantity} />
        <TextField label="Project duration (days)" name="project_duration_days" type="number" min="1" value={form.project_duration_days} onChange={handleChange} error={errors.project_duration_days} />
      </div>
      <TextAreaField label="Remarks" name="remarks" value={form.remarks} onChange={handleChange} />

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Record award'}
        </Button>
      </div>
    </form>
  )
}

export default AwardForm