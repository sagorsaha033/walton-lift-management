import { useState } from 'react'
import { TextField } from './FormFields'
import Button from './Button'

function ResetPasswordForm({ onSubmit, onCancel, submitting }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (password.length < 12) {
      setError('Password must be at least 12 characters.')
      return
    }
    setError('')
    onSubmit(password)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <TextField
        label="New password (min 12 characters)"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={error}
      />
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : 'Set password'}
        </Button>
      </div>
    </form>
  )
}

export default ResetPasswordForm