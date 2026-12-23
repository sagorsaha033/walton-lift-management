import { useState } from 'react'
import { SelectField, TextAreaField } from './FormFields'
import Button from './Button'
import { PROJECT_STATUSES } from '../data/projectConstants'

function ProjectStatusForm({ currentStatus, onSubmit, onCancel, submitting }) {
  const [status, setStatus] = useState('')
  const [remarks, setRemarks] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (!status) {
      setError('Please choose the new status.')
      return
    }
    setError('')
    onSubmit({ status, remarks })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <p className="text-sm text-slate-600">
        Current status: <span className="font-semibold">{currentStatus}</span>
      </p>
      <SelectField
        label="New status"
        required
        placeholder="Choose a status"
        options={PROJECT_STATUSES.filter((s) => s !== currentStatus)}
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        error={error}
      />
      <TextAreaField
        label="Remarks (optional)"
        value={remarks}
        onChange={(e) => setRemarks(e.target.value)}
      />
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : 'Change status'}
        </Button>
      </div>
    </form>
  )
}

export default ProjectStatusForm