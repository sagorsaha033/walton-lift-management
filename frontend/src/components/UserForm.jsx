import { useState } from 'react'
import { TextField, SelectField } from './FormFields'
import PasswordField from './PasswordField'
import Button from './Button'

const ROLES = ['Admin', 'Manager', 'Employee']

function UserForm({ initial, onSubmit, onCancel, submitting }) {
  const isEdit = Boolean(initial)
  const [form, setForm] = useState({
    employee_id: initial?.employee_id ?? '',
    full_name: initial?.full_name ?? '',
    designation: initial?.designation ?? '',
    department: initial?.department ?? '',
    email: initial?.email ?? '',
    phone: initial?.phone ?? '',
    role: initial?.role ?? 'Employee',
    password: '',
  })
  const [errors, setErrors] = useState({})

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function handleSubmit(e) {
    e.preventDefault()
    const newErrors = {}
    if (!isEdit && !form.employee_id.trim()) newErrors.employee_id = 'Employee ID is required.'
    if (!form.full_name.trim()) newErrors.full_name = 'Full name is required.'
    if (!form.email.trim() || !form.email.includes('@')) newErrors.email = 'Enter a valid email.'
    if (!isEdit && form.password.length < 12) {
      newErrors.password = 'Password must be at least 12 characters.'
    }
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    const payload = {
      full_name: form.full_name,
      designation: form.designation,
      department: form.department,
      email: form.email,
      phone: form.phone,
      role: form.role,
    }
    if (!isEdit) {
      payload.employee_id = form.employee_id
      payload.password = form.password
    }
    onSubmit(payload)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {!isEdit && (
        <TextField
          label="Employee ID"
          name="employee_id"
          required
          value={form.employee_id}
          onChange={handleChange}
          error={errors.employee_id}
        />
      )}
      <TextField label="Full name" name="full_name" required value={form.full_name} onChange={handleChange} error={errors.full_name} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Designation" name="designation" value={form.designation} onChange={handleChange} />
        <TextField label="Department" name="department" value={form.department} onChange={handleChange} />
      </div>
      <TextField label="Email" name="email" type="email" required value={form.email} onChange={handleChange} error={errors.email} />
      <TextField label="Phone" name="phone" value={form.phone} onChange={handleChange} />
      <SelectField label="Role" name="role" required options={ROLES} value={form.role} onChange={handleChange} />
      {!isEdit && (
        <PasswordField
          label="Initial password (min 12 characters)"
          name="password"
          autoComplete="new-password"
          required
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />
      )}
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create employee'}
        </Button>
      </div>
    </form>
  )
}

export default UserForm