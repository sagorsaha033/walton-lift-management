import { useEffect, useState } from 'react'
import { History, ListPlus, Pencil } from 'lucide-react'
import api from '../services/api'
import Button from './Button'
import Modal from './Modal'
import Panel from './Panel'
import ProgressBar from './ProgressBar'
import StatusBadge from './StatusBadge'
import MilestoneUpdateForm from './MilestoneUpdateForm'
import MilestoneHistoryModal from './MilestoneHistoryModal'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { errorMessage } from '../utils/errorMessage'
import { formatDate } from '../utils/format'

function toneFor(m) {
  if (m.is_overdue) return 'red'
  if (m.status === 'Completed') return 'green'
  if (m.status === 'Delayed') return 'red'
  if (m.status === 'On Hold') return 'amber'
  if (m.status === 'In Progress') return 'blue'
  return 'grey'
}

const dotColors = {
  green: 'bg-green-600',
  red: 'bg-red-600',
  amber: 'bg-amber-500',
  blue: 'bg-blue-600',
  grey: 'bg-slate-300',
}

function Stat({ label, value, tone }) {
  const color = tone === 'red' ? 'text-red-700' : 'text-slate-900'
  return (
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`text-xl font-bold ${color}`}>{value}</p>
    </div>
  )
}

function MilestonesSection({ projectPk }) {
  const { user } = useAuth()
  const toast = useToast()
  const staff = user.role === 'Admin' || user.role === 'Manager'

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [editing, setEditing] = useState(null)
  const [historyOf, setHistoryOf] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false
    api
      .get(`/projects/${projectPk}/milestones`)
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
  }, [projectPk, reloadKey])

  function reload() {
    setReloadKey((k) => k + 1)
  }

  async function createMilestones() {
    setSubmitting(true)
    try {
      await api.post(`/projects/${projectPk}/milestones/init`)
      toast.success('Milestones created.')
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function saveMilestone(changes) {
    setSubmitting(true)
    try {
      await api.patch(`/milestones/${editing.id}`, changes)
      toast.success('Milestone updated.')
      setEditing(null)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <Panel title="Progress and milestones">
        <p className="text-slate-500">Loading...</p>
      </Panel>
    )
  }

  if (error || !data) {
    return (
      <Panel title="Progress and milestones">
        <p className="text-sm text-red-700">
          {error || 'Could not load milestones.'}{' '}
          <button onClick={reload} className="font-semibold underline">
            Try again
          </button>
        </p>
      </Panel>
    )
  }

  if (data.milestones.length === 0) {
    return (
      <Panel title="Progress and milestones">
        <p className="text-sm text-slate-600">No milestones have been created for this project yet.</p>
        {staff && (
          <Button className="mt-4" onClick={createMilestones} disabled={submitting}>
            <ListPlus size={18} />
            {submitting ? 'Creating...' : 'Create the 10 default milestones'}
          </Button>
        )}
      </Panel>
    )
  }

  const totalWeight = Number(data.total_weight)
  const overallTone = data.overall_progress >= 100 ? 'green' : data.overdue_count > 0 ? 'red' : 'blue'

  return (
    <div className="space-y-6">
      <Panel title="Overall progress">
        <div className="flex items-center gap-4">
          <p className="w-20 text-3xl font-bold text-slate-900">{data.overall_progress}%</p>
          <ProgressBar value={data.overall_progress} tone={overallTone} className="h-4" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Completed" value={`${data.completed_count} of ${data.total_count}`} />
          <Stat label="Overdue" value={data.overdue_count} tone={data.overdue_count > 0 ? 'red' : undefined} />
          <Stat label="Total weight" value={totalWeight} />
          <div>
            <p className="text-sm text-slate-500">How it is calculated</p>
            <p className="text-xs text-slate-600">
              Sum of (weight x progress) divided by the sum of weights.
            </p>
          </div>
        </div>
        {totalWeight !== 100 && (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            The weights add up to {totalWeight}, not 100. The percentage is still correct, because it
            is divided by the total weight.
          </p>
        )}
      </Panel>

      <Panel title="Timeline">
        <ol className="flex gap-2 overflow-x-auto pb-2">
          {data.milestones.map((m) => {
            const tone = toneFor(m)
            return (
              <li key={m.id} className="min-w-28 flex-1">
                <div className="flex items-center">
                  <span className={`h-3.5 w-3.5 shrink-0 rounded-full ${dotColors[tone]}`} />
                  <span className="ml-1 h-0.5 flex-1 bg-slate-200" />
                </div>
                <p className="mt-2 text-xs font-semibold text-slate-900">
                  {m.position}. {m.name}
                </p>
                <p className="text-xs text-slate-500">{m.progress_percent}%</p>
                {m.is_overdue && (
                  <p className="text-xs font-semibold text-red-700">{m.days_overdue} day(s) late</p>
                )}
              </li>
            )
          })}
        </ol>
      </Panel>

      <Panel title="Milestones">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[15px]">
            <thead className="border-b border-slate-200 text-sm text-slate-600">
              <tr>
                <th className="px-3 py-2 font-semibold">#</th>
                <th className="px-3 py-2 font-semibold">Milestone</th>
                <th className="px-3 py-2 font-semibold">Weight</th>
                <th className="px-3 py-2 font-semibold">Planned</th>
                <th className="px-3 py-2 font-semibold">Actual</th>
                <th className="px-3 py-2 font-semibold">Assigned to</th>
                <th className="px-3 py-2 font-semibold">Status</th>
                <th className="min-w-40 px-3 py-2 font-semibold">Progress</th>
                <th className="px-3 py-2 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.milestones.map((m) => {
                const canUpdate = staff || m.assigned_employee_id === user.id
                return (
                  <tr key={m.id} className="align-top hover:bg-slate-50">
                    <td className="px-3 py-3">{m.position}</td>
                    <td className="px-3 py-3">
                      <p className="font-medium text-slate-900">{m.name}</p>
                      {m.remarks && <p className="max-w-xs text-xs text-slate-500">{m.remarks}</p>}
                    </td>
                    <td className="px-3 py-3">{Number(m.weight)}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-sm">
                      {formatDate(m.planned_start_date)}
                      <br />
                      to {formatDate(m.planned_completion_date)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-sm">
                      {formatDate(m.actual_start_date)}
                      <br />
                      to {formatDate(m.actual_completion_date)}
                    </td>
                    <td className="px-3 py-3">{m.assigned_employee_name || '-'}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={m.status} />
                        {m.is_overdue && <StatusBadge status="Overdue" />}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={m.progress_percent} tone={toneFor(m)} />
                        <span className="w-10 text-right text-sm">{m.progress_percent}%</span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1">
                        {canUpdate && (
                          <button
                            onClick={() => setEditing(m)}
                            className="rounded p-2 text-slate-600 hover:bg-slate-100"
                            aria-label="Update milestone"
                            title="Update"
                          >
                            <Pencil size={17} />
                          </button>
                        )}
                        <button
                          onClick={() => setHistoryOf(m)}
                          className="rounded p-2 text-slate-600 hover:bg-slate-100"
                          aria-label="Milestone history"
                          title="History"
                        >
                          <History size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Modal
        open={Boolean(editing)}
        title="Update milestone"
        widthClass="max-w-2xl"
        onClose={() => setEditing(null)}
      >
        {editing && (
          <MilestoneUpdateForm
            key={editing.id}
            milestone={editing}
            staff={staff}
            submitting={submitting}
            onCancel={() => setEditing(null)}
            onSubmit={saveMilestone}
          />
        )}
      </Modal>

      {historyOf && (
        <MilestoneHistoryModal
          key={historyOf.id}
          milestone={historyOf}
          onClose={() => setHistoryOf(null)}
        />
      )}
    </div>
  )
}

export default MilestonesSection