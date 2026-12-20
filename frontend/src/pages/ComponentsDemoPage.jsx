import { useState } from 'react'
import DataTable from '../components/DataTable'
import StatusBadge from '../components/StatusBadge'
import Button from '../components/Button'
import ConfirmDialog from '../components/ConfirmDialog'
import Panel from '../components/Panel'
import { TextField, SelectField, TextAreaField } from '../components/FormFields'
import { useToast } from '../hooks/useToast'

const demoRows = [
  { id: 1, tenderId: 'TND-2026-0121', org: 'Ministry of Health', deadline: '2026-12-24', status: 'Preparing Bid' },
  { id: 2, tenderId: 'TND-2026-0124', org: 'Public Works Dept.', deadline: '2026-12-28', status: 'Ready for Submission' },
  { id: 3, tenderId: 'TND-2026-0127', org: 'City University', deadline: '2027-01-03', status: 'Under Review' },
  { id: 4, tenderId: 'TND-2026-0115', org: 'Metro Logistics Ltd.', deadline: '2026-12-10', status: 'Won' },
  { id: 5, tenderId: 'TND-2026-0109', org: 'Railway Authority', deadline: '2026-11-30', status: 'Lost' },
  { id: 6, tenderId: 'TND-2026-0130', org: 'Airport Authority', deadline: '2027-01-07', status: 'Upcoming' },
]

const statusOptions = ['Upcoming', 'Under Review', 'Preparing Bid', 'Submitted', 'Won', 'Lost']

function ComponentsDemoPage() {
  const toast = useToast()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [form, setForm] = useState({ tenderId: '', status: '', remarks: '' })
  const [errors, setErrors] = useState({})

  const columns = [
    { key: 'tenderId', header: 'Tender ID', sortable: true },
    { key: 'org', header: 'Organization', sortable: true },
    { key: 'deadline', header: 'Deadline', sortable: true },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
  ]

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function handleSubmit(e) {
    e.preventDefault()
    const newErrors = {}
    if (!form.tenderId.trim()) newErrors.tenderId = 'Tender ID is required.'
    if (!form.status) newErrors.status = 'Please choose a status.'
    setErrors(newErrors)
    if (Object.keys(newErrors).length === 0) {
      toast.success('Form is valid (demo only, nothing was saved).')
    } else {
      toast.error('Please fix the highlighted fields.')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Components Demo</h1>
        <p className="mt-1 text-sm text-slate-500">A test page for the reusable components.</p>
      </div>

      <Panel title="Data table (click a column heading to sort; page size 4)">
        <DataTable columns={columns} rows={demoRows} pageSize={4} />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Buttons, dialog and notifications">
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => toast.success('Saved successfully.')}>Show success</Button>
            <Button variant="secondary" onClick={() => toast.error('Something went wrong.')}>
              Show error
            </Button>
            <Button variant="danger" onClick={() => setConfirmOpen(true)}>
              Delete (dialog)
            </Button>
          </div>
        </Panel>

        <Panel title="Form with validation">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <TextField
              label="Tender ID"
              name="tenderId"
              required
              value={form.tenderId}
              onChange={handleChange}
              error={errors.tenderId}
            />
            <SelectField
              label="Status"
              name="status"
              required
              placeholder="Choose a status"
              options={statusOptions}
              value={form.status}
              onChange={handleChange}
              error={errors.status}
            />
            <TextAreaField label="Remarks" name="remarks" value={form.remarks} onChange={handleChange} />
            <Button type="submit">Validate</Button>
          </form>
        </Panel>
      </div>

      <Panel title="Empty and loading states">
        <div className="grid gap-4 lg:grid-cols-2">
          <DataTable columns={columns} rows={[]} emptyMessage="No tenders match your filters." />
          <DataTable columns={columns} rows={[]} loading />
        </div>
      </Panel>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this record?"
        message="This is a demo. Nothing will actually be deleted."
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false)
          toast.success('Record deleted (demo).')
        }}
      />
    </div>
  )
}

export default ComponentsDemoPage