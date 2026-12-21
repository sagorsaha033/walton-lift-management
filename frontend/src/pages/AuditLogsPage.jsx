import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import api from '../services/api'
import DataTable from '../components/DataTable'
import Button from '../components/Button'
import AuditDetailsModal from '../components/AuditDetailsModal'

const MODULES = ['All', 'Authentication', 'Users']

function errorMessage(err) {
  const detail = err.response?.data?.detail
  return typeof detail === 'string' ? detail : 'Could not load the audit log.'
}

function ActionBadge({ action }) {
  const style = action.includes('failed')
    ? 'bg-red-100 text-red-800'
    : action.startsWith('Create') || action === 'Login'
      ? 'bg-green-100 text-green-800'
      : action.startsWith('Deactivate')
        ? 'bg-amber-100 text-amber-800'
        : 'bg-blue-100 text-blue-800'
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}>
      {action}
    </span>
  )
}

function AuditLogsPage() {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [moduleFilter, setModuleFilter] = useState('All')
  const [reloadKey, setReloadKey] = useState(0)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    let cancelled = false
    const params = { limit: 500 }
    if (moduleFilter !== 'All') params.module = moduleFilter
    api
      .get('/audit-logs', { params })
      .then((res) => {
        if (cancelled) return
        setEntries(res.data)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [moduleFilter, reloadKey])

  function refresh() {
    setLoading(true)
    setError('')
    setReloadKey((k) => k + 1)
  }

  function changeFilter(e) {
    setLoading(true)
    setError('')
    setModuleFilter(e.target.value)
  }

  const columns = [
    {
      key: 'created_at',
      header: 'Time',
      sortable: true,
      render: (r) => new Date(r.created_at).toLocaleString(),
    },
    { key: 'user_name', header: 'User', render: (r) => r.user_name || r.record_ref || 'Unknown' },
    { key: 'action', header: 'Action', sortable: true, render: (r) => <ActionBadge action={r.action} /> },
    { key: 'module', header: 'Module', sortable: true },
    { key: 'record_ref', header: 'Record', render: (r) => r.record_ref || '-' },
    {
      key: 'details',
      header: 'Details',
      render: (r) => (
        <button
          onClick={() => setSelected(r)}
          className="text-sm font-semibold text-brand-blue hover:underline"
        >
          View
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Audit Logs</h1>
          <p className="mt-1 text-sm text-slate-500">
            A record of important activity. Newest first. Showing up to 500 entries.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={moduleFilter}
            onChange={changeFilter}
            aria-label="Filter by module"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-[15px] focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-blue-200"
          >
            {MODULES.map((m) => (
              <option key={m} value={m}>
                {m === 'All' ? 'All modules' : m}
              </option>
            ))}
          </select>
          <Button variant="secondary" onClick={refresh}>
            <RefreshCw size={17} />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}{' '}
          <button onClick={refresh} className="font-semibold underline">
            Try again
          </button>
        </div>
      )}

      <DataTable
        columns={columns}
        rows={entries}
        loading={loading}
        emptyMessage="No activity recorded yet."
        pageSize={15}
      />

      <AuditDetailsModal entry={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

export default AuditLogsPage