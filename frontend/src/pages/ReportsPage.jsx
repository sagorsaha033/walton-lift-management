import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import Button from '../components/Button'
import DataTable from '../components/DataTable'
import Panel from '../components/Panel'
import ProgressBar from '../components/ProgressBar'
import ReportExportButtons from '../components/ReportExportButtons'
import ReportGroupTable from '../components/ReportGroupTable'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import { GroupBars, StatusPie } from '../components/ReportCharts'
import { errorMessage } from '../utils/errorMessage'
import { formatDate, formatDateTime, formatMoney } from '../utils/format'

const TENDER_GROUP_COLUMNS = [
  { key: 'total', header: 'Total' },
  { key: 'won', header: 'Won' },
  { key: 'lost', header: 'Lost' },
]
const PROJECT_GROUP_COLUMNS = [
  { key: 'total', header: 'Total' },
  { key: 'running', header: 'Running' },
  { key: 'completed', header: 'Completed' },
]
const TENDER_SERIES = [
  { key: 'total', name: 'Total', color: '#1d4ed8' },
  { key: 'won', name: 'Won', color: '#16a34a' },
  { key: 'lost', name: 'Lost', color: '#dc2626' },
]
const PROJECT_SERIES = [
  { key: 'total', name: 'Total', color: '#1d4ed8' },
  { key: 'running', name: 'Running', color: '#0ea5e9' },
  { key: 'completed', name: 'Completed', color: '#16a34a' },
]

const TENDER_ROW_COLUMNS = [
  {
    key: 'tender_id',
    header: 'Tender ID',
    sortable: true,
    render: (r) => (
      <Link to={`/tenders/${r.id}`} className="font-medium text-brand-blue hover:underline">
        {r.tender_id}
      </Link>
    ),
  },
  { key: 'organization', header: 'Organization', sortable: true },
  {
    key: 'title',
    header: 'Title',
    render: (r) => <span className="line-clamp-2 max-w-xs">{r.title}</span>,
  },
  { key: 'category', header: 'Category', render: (r) => r.category || '-' },
  { key: 'deadline', header: 'Deadline', sortable: true, render: (r) => formatDateTime(r.deadline) },
  { key: 'status', header: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
  { key: 'estimated_cost', header: 'Est. cost', render: (r) => formatMoney(r.estimated_cost) },
  { key: 'assigned_to', header: 'Assigned to', render: (r) => r.assigned_to || '-' },
]

const PROJECT_ROW_COLUMNS = [
  {
    key: 'project_id',
    header: 'Project ID',
    sortable: true,
    render: (r) => (
      <Link to={`/projects/${r.id}`} className="font-medium text-brand-blue hover:underline">
        {r.project_id}
      </Link>
    ),
  },
  {
    key: 'name',
    header: 'Name',
    render: (r) => <span className="line-clamp-2 max-w-xs">{r.name}</span>,
  },
  { key: 'client', header: 'Client', sortable: true },
  { key: 'status', header: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
  { key: 'manager', header: 'Manager', render: (r) => r.manager || '-' },
  {
    key: 'expected_completion_date',
    header: 'Expected finish',
    sortable: true,
    render: (r) => formatDate(r.expected_completion_date),
  },
  {
    key: 'progress',
    header: 'Progress',
    sortable: true,
    render: (r) =>
      r.progress === null ? (
        <span className="text-sm text-slate-500">No milestones</span>
      ) : (
        <div className="flex min-w-36 items-center gap-2">
          <ProgressBar value={r.progress} tone={r.overdue_count > 0 ? 'red' : 'blue'} />
          <span className="w-12 text-right text-sm">{r.progress}%</span>
        </div>
      ),
  },
  {
    key: 'overdue_count',
    header: 'Overdue',
    sortable: true,
    render: (r) =>
      r.overdue_count > 0 ? (
        <span className="font-semibold text-red-700">{r.overdue_count}</span>
      ) : (
        '0'
      ),
  },
]

function LimitNote({ reached }) {
  if (!reached) return null
  return (
    <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
      Only the first 5,000 records are included. Narrow the date range to see the rest.
    </p>
  )
}

function TenderReportView({ data }) {
  const s = data.summary
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total tenders" value={s.total} tone="blue" />
        <StatCard label="Upcoming" value={s.upcoming} tone="amber" />
        <StatCard label="Submitted" value={s.submitted} tone="blue" />
        <StatCard label="Won" value={s.won} tone="green" />
        <StatCard label="Lost" value={s.lost} tone="red" />
        <StatCard label="Not participated" value={s.not_participated} tone="amber" />
      </div>

      <LimitNote reached={data.row_limit_reached} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Tenders by status">
          <StatusPie data={data.by_status} />
        </Panel>
        <Panel title="Top organizations">
          <GroupBars rows={data.by_organization} series={TENDER_SERIES} />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <ReportGroupTable
          title="By organization"
          nameHeader="Organization"
          columns={TENDER_GROUP_COLUMNS}
          rows={data.by_organization}
        />
        <ReportGroupTable
          title="By employee"
          nameHeader="Employee"
          columns={TENDER_GROUP_COLUMNS}
          rows={data.by_employee}
        />
        <ReportGroupTable
          title="By category"
          nameHeader="Category"
          columns={TENDER_GROUP_COLUMNS}
          rows={data.by_category}
        />
      </div>

      <div>
        <h2 className="mb-3 text-base font-semibold text-slate-900">All tenders in this report</h2>
        <DataTable
          columns={TENDER_ROW_COLUMNS}
          rows={data.rows}
          emptyMessage="No tenders in this period."
          pageSize={10}
        />
      </div>
    </div>
  )
}

function ProjectReportView({ data }) {
  const s = data.summary
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total projects" value={s.total} tone="blue" />
        <StatCard label="Upcoming" value={s.upcoming} tone="amber" />
        <StatCard label="Running" value={s.running} tone="blue" />
        <StatCard label="Completed" value={s.completed} tone="green" />
        <StatCard label="On hold" value={s.on_hold} tone="amber" />
        <StatCard label="Delayed" value={s.delayed} tone={s.delayed > 0 ? 'red' : 'green'} />
      </div>

      <Panel title="Average progress (projects with milestones)">
        <div className="flex items-center gap-4">
          <p className="w-20 text-3xl font-bold text-slate-900">{s.average_progress}%</p>
          <ProgressBar value={s.average_progress} className="h-4" />
        </div>
      </Panel>

      <LimitNote reached={data.row_limit_reached} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Projects by status">
          <StatusPie data={data.by_status} />
        </Panel>
        <Panel title="Top clients">
          <GroupBars rows={data.by_organization} series={PROJECT_SERIES} />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ReportGroupTable
          title="By client organization"
          nameHeader="Organization"
          columns={PROJECT_GROUP_COLUMNS}
          rows={data.by_organization}
        />
        <ReportGroupTable
          title="By employee (manager or team member)"
          nameHeader="Employee"
          columns={PROJECT_GROUP_COLUMNS}
          rows={data.by_employee}
        />
      </div>

      <div>
        <h2 className="mb-3 text-base font-semibold text-slate-900">Project progress</h2>
        <DataTable
          columns={PROJECT_ROW_COLUMNS}
          rows={data.rows}
          emptyMessage="No projects in this period."
          pageSize={10}
        />
      </div>

      <Panel title={`Overdue milestones (${data.overdue_milestones.length})`}>
        {data.overdue_milestones.length === 0 ? (
          <p className="text-sm text-slate-500">No overdue milestones. Everything is on schedule.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[15px]">
              <thead className="border-b border-slate-200 text-sm text-slate-600">
                <tr>
                  <th className="px-3 py-2 font-semibold">Project</th>
                  <th className="px-3 py-2 font-semibold">Milestone</th>
                  <th className="px-3 py-2 font-semibold">Planned completion</th>
                  <th className="px-3 py-2 font-semibold">Days late</th>
                  <th className="px-3 py-2 font-semibold">Assigned to</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.overdue_milestones.map((m) => (
                  <tr key={m.milestone_id}>
                    <td className="px-3 py-2">
                      <Link to={`/projects/${m.project_pk}`} className="font-medium text-brand-blue hover:underline">
                        {m.project_code}
                      </Link>
                    </td>
                    <td className="px-3 py-2">{m.milestone}</td>
                    <td className="px-3 py-2">{formatDate(m.planned_completion_date)}</td>
                    <td className="px-3 py-2 font-semibold text-red-700">{m.days_overdue}</td>
                    <td className="px-3 py-2">{m.assigned_to || '-'}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={m.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )
}

const inputClass =
  'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-[15px] focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-blue-200'

function ReportsPage() {
  const [tab, setTab] = useState('tenders')
  const [fromText, setFromText] = useState('')
  const [toText, setToText] = useState('')
  const [applied, setApplied] = useState({ from: '', to: '' })
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [formError, setFormError] = useState('')

  const appliedParams = {}
  if (applied.from) appliedParams.date_from = applied.from
  if (applied.to) appliedParams.date_to = applied.to

  useEffect(() => {
    let cancelled = false
    const params = {}
    if (applied.from) params.date_from = applied.from
    if (applied.to) params.date_to = applied.to
    api
      .get(`/reports/${tab}`, { params })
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
  }, [tab, applied, reloadKey])

  function changeTab(next) {
    if (next === tab) return
    setData(null)
    setError('')
    setLoading(true)
    setTab(next)
  }

  function applyFilters(e) {
    e.preventDefault()
    if (fromText && toText && toText < fromText) {
      setFormError('The "to" date cannot be before the "from" date.')
      return
    }
    setFormError('')
    setLoading(true)
    setApplied({ from: fromText, to: toText })
  }

  function clearFilters() {
    setFormError('')
    setFromText('')
    setToText('')
    setLoading(true)
    setApplied({ from: '', to: '' })
  }

  function reload() {
    setLoading(true)
    setReloadKey((k) => k + 1)
  }

  const hasFilters = Boolean(applied.from || applied.to)
  const fromLabel = tab === 'tenders' ? 'Deadline from' : 'Created from'
  const toLabel = tab === 'tenders' ? 'Deadline to' : 'Created to'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
          <p className="mt-1 text-sm text-slate-500">
            Tender and project reports for management. Figures come straight from the database.
          </p>
        </div>
        <ReportExportButtons
          endpoint={`/reports/${tab}/export`}
          params={appliedParams}
          fileName={tab === 'tenders' ? 'tender-report' : 'project-report'}
          disabled={loading || Boolean(error)}
        />
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        {[
          { key: 'tenders', label: 'Tender reports' },
          { key: 'projects', label: 'Project reports' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => changeTab(t.key)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-[15px] font-semibold ${
              tab === t.key
                ? 'border-brand-blue text-brand-blue'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={applyFilters}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <label className="min-w-44 flex-1 text-sm text-slate-600">
          {fromLabel}
          <input type="date" className={inputClass} value={fromText} onChange={(e) => setFromText(e.target.value)} />
        </label>
        <label className="min-w-44 flex-1 text-sm text-slate-600">
          {toLabel}
          <input type="date" className={inputClass} value={toText} onChange={(e) => setToText(e.target.value)} />
        </label>
        <Button type="submit">Apply</Button>
        {(hasFilters || fromText || toText) && (
          <Button variant="secondary" onClick={clearFilters}>
            Clear
          </Button>
        )}
        {formError && <p className="w-full text-sm text-red-600">{formError}</p>}
      </form>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}{' '}
          <button onClick={reload} className="font-semibold underline">
            Try again
          </button>
        </div>
      )}

      {loading && <p className="text-slate-500">Loading...</p>}
      {!loading && data && tab === 'tenders' && <TenderReportView data={data} />}
      {!loading && data && tab === 'projects' && <ProjectReportView data={data} />}
    </div>
  )
}

export default ReportsPage