import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts'
import { RefreshCw } from 'lucide-react'
import api from '../services/api'
import Button from '../components/Button'
import Panel from '../components/Panel'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../hooks/useAuth'
import { errorMessage } from '../utils/errorMessage'
import { formatDate, formatDateTime } from '../utils/format'

const STATUS_COLORS = {
  Upcoming: '#f59e0b',
  'Under Review': '#a855f7',
  'Preparing Bid': '#0ea5e9',
  'Ready for Submission': '#6366f1',
  Submitted: '#1d4ed8',
  'Under Evaluation': '#0891b2',
  Won: '#16a34a',
  Lost: '#dc2626',
  Cancelled: '#64748b',
  'Not Participated': '#94a3b8',
  'Awarded - Awaiting Work Order': '#f97316',
  Planning: '#0ea5e9',
  Running: '#1d4ed8',
  'On Hold': '#a855f7',
  Completed: '#16a34a',
}

function colorFor(name) {
  return STATUS_COLORS[name] || '#94a3b8'
}

function StatusPie({ data }) {
  if (data.length === 0) {
    return <p className="py-16 text-center text-sm text-slate-500">No data yet.</p>
  }
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85}>
            {data.map((item) => (
              <Cell key={item.name} fill={colorFor(item.name)} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}

function ActivityList({ items, emptyText }) {
  if (items.length === 0) {
    return <p className="text-sm text-slate-500">{emptyText}</p>
  }
  return (
    <ul className="divide-y divide-slate-100">
      {items.map((item, index) => (
        <li key={`${item.at}-${index}`} className="py-3">
          <p className="text-[15px] text-slate-800">{item.text}</p>
          <p className="mt-0.5 text-sm text-slate-500">
            {item.by || 'Unknown'} · {formatDateTime(item.at)}
          </p>
        </li>
      ))}
    </ul>
  )
}

function DashboardPage() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    api
      .get('/dashboard')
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
  }, [reloadKey])

  function reload() {
    setLoading(true)
    setReloadKey((k) => k + 1)
  }

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          {user.role === 'Employee'
            ? 'Your assigned tenders, projects and milestones.'
            : 'Live overview of tenders, projects and milestones.'}
        </p>
      </div>
      <Button variant="secondary" onClick={reload} disabled={loading}>
        <RefreshCw size={17} />
        Refresh
      </Button>
    </div>
  )

  if (loading && !data) {
    return (
      <div className="space-y-6">
        {header}
        <p className="text-slate-500">Loading...</p>
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="space-y-6">
        {header}
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}{' '}
          <button onClick={reload} className="font-semibold underline">
            Try again
          </button>
        </div>
      </div>
    )
  }

  const tenderStats = [
    { label: 'Total Tenders', value: data.tender_total, tone: 'blue' },
    { label: 'Upcoming Tenders', value: data.tender_upcoming, tone: 'amber' },
    { label: 'Submitted Tenders', value: data.tender_submitted, tone: 'blue' },
    { label: 'Won Tenders', value: data.tender_won, tone: 'green' },
    { label: 'Lost Tenders', value: data.tender_lost, tone: 'red' },
  ]
  const projectStats = [
    { label: 'Total Projects', value: data.project_total, tone: 'blue' },
    { label: 'Upcoming Projects', value: data.project_upcoming, tone: 'amber' },
    { label: 'Running Projects', value: data.project_running, tone: 'blue' },
    { label: 'Completed Projects', value: data.project_completed, tone: 'green' },
    { label: 'On-Hold Projects', value: data.project_on_hold, tone: 'amber' },
    {
      label: 'Overdue Milestones',
      value: data.overdue_milestones,
      tone: data.overdue_milestones > 0 ? 'red' : 'green',
    },
  ]

  return (
    <div className="space-y-6">
      {header}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Could not refresh: {error}
        </div>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Tenders</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
          {tenderStats.map((s) => (
            <StatCard key={s.label} label={s.label} value={s.value} tone={s.tone} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Projects</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
          {projectStats.map((s) => (
            <StatCard key={s.label} label={s.label} value={s.value} tone={s.tone} />
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Tender Status">
          <StatusPie data={data.tender_status_chart} />
        </Panel>
        <Panel title="Project Status">
          <StatusPie data={data.project_status_chart} />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Monthly Tender Activity (last 6 months)">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly_tenders}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="submitted" name="Submitted" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="won" name="Won" fill="#16a34a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Monthly Project Progress (average %)">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.monthly_progress}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="progress" name="Progress %" stroke="#1d4ed8" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Shows each project's current progress, grouped by the month it was last updated.
          </p>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Upcoming Submission Deadlines">
          {data.upcoming_deadlines.length === 0 ? (
            <p className="text-sm text-slate-500">No upcoming submission deadlines.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.upcoming_deadlines.map((t) => (
                <li key={t.id} className="flex items-start justify-between gap-3 py-3">
                  <div>
                    <Link to={`/tenders/${t.id}`} className="text-[15px] font-medium text-brand-blue hover:underline">
                      {t.title}
                    </Link>
                    <p className="text-sm text-slate-500">
                      {t.tender_id} · {t.organization}
                    </p>
                    <p className="text-sm font-medium text-slate-700">Due {formatDateTime(t.deadline)}</p>
                  </div>
                  <StatusBadge status={t.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Upcoming Project Milestones (30 days)">
          {data.upcoming_milestones.length === 0 ? (
            <p className="text-sm text-slate-500">No milestones are due in the next 30 days.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.upcoming_milestones.map((m) => (
                <li key={m.id} className="flex items-start justify-between gap-3 py-3">
                  <div>
                    <Link to={`/projects/${m.project_pk}`} className="text-[15px] font-medium text-brand-blue hover:underline">
                      {m.project_code}
                    </Link>
                    <p className="text-sm text-slate-500">{m.name}</p>
                    <p className="text-sm font-medium text-slate-700">
                      Planned {formatDate(m.planned_completion_date)}
                    </p>
                  </div>
                  <StatusBadge status={m.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Recent Tender Activities">
          <ActivityList items={data.recent_tender_activity} emptyText="No tender activity yet." />
        </Panel>
        <Panel title="Recent Project Updates">
          <ActivityList items={data.recent_project_updates} emptyText="No project updates yet." />
        </Panel>
      </div>
    </div>
  )
}

export default DashboardPage