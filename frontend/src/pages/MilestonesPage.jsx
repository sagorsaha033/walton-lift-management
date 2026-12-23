import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import ProgressBar from '../components/ProgressBar'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../hooks/useAuth'
import { errorMessage } from '../utils/errorMessage'
import { formatDate } from '../utils/format'

const TABS = [
  { key: 'overdue', label: 'Overdue', countKey: 'overdue_count', tone: 'text-red-700' },
  { key: 'upcoming', label: 'Upcoming (30 days)', countKey: 'upcoming_count', tone: 'text-blue-700' },
  { key: 'delayed', label: 'Delayed / On hold', countKey: 'delayed_count', tone: 'text-amber-700' },
]

const EMPTY_TEXT = {
  overdue: 'No overdue milestones. Everything is on schedule.',
  upcoming: 'No milestones are due in the next 30 days.',
  delayed: 'No delayed or on-hold milestones.',
}

function MilestonesPage() {
  const { user } = useAuth()
  const [view, setView] = useState('overdue')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    api
      .get('/milestones/overview', { params: { view } })
      .then((res) => {
        if (cancelled) return
        setData(res.data)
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
  }, [view, reloadKey])

  function changeView(next) {
    setLoading(true)
    setView(next)
  }

  function reload() {
    setLoading(true)
    setReloadKey((k) => k + 1)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Milestones</h1>
        <p className="mt-1 text-sm text-slate-500">
          {user.role === 'Employee'
            ? 'Milestones assigned to you.'
            : 'Overdue, upcoming and delayed milestones across all active projects.'}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => changeView(t.key)}
            className={`rounded-xl border bg-white p-4 text-left shadow-sm ${
              view === t.key ? 'border-brand-blue ring-2 ring-blue-200' : 'border-slate-200'
            }`}
          >
            <p className="text-sm font-medium text-slate-600">{t.label}</p>
            <p className={`mt-1 text-3xl font-bold ${t.tone}`}>{data ? data[t.countKey] : '-'}</p>
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}{' '}
          <button onClick={reload} className="font-semibold underline">
            Try again
          </button>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[15px]">
            <thead className="border-b border-slate-200 bg-slate-50 text-sm text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Project</th>
                <th className="px-4 py-3 font-semibold">Milestone</th>
                <th className="px-4 py-3 font-semibold">Planned completion</th>
                <th className="px-4 py-3 font-semibold">Assigned to</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="min-w-40 px-4 py-3 font-semibold">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">Loading...</td>
                </tr>
              )}
              {!loading && data && data.items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    {EMPTY_TEXT[view]}
                  </td>
                </tr>
              )}
              {!loading &&
                data &&
                data.items.map((m) => (
                  <tr key={m.id} className="align-top hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link to={`/projects/${m.project_pk}`} className="font-medium text-brand-blue hover:underline">
                        {m.project_code}
                      </Link>
                      <p className="line-clamp-1 max-w-xs text-xs text-slate-500">{m.client_organization}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{m.name}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatDate(m.planned_completion_date)}
                      {m.is_overdue && (
                        <p className="text-xs font-semibold text-red-700">{m.days_overdue} day(s) late</p>
                      )}
                    </td>
                    <td className="px-4 py-3">{m.assigned_employee_name || '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={m.status} />
                        {m.is_overdue && <StatusBadge status="Overdue" />}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={m.progress_percent} tone={m.is_overdue ? 'red' : 'blue'} />
                        <span className="w-10 text-right text-sm">{m.progress_percent}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default MilestonesPage