import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, RefreshCw } from 'lucide-react'
import api from '../services/api'
import Button from '../components/Button'
import Modal from '../components/Modal'
import Panel from '../components/Panel'
import StatusBadge from '../components/StatusBadge'
import ProjectForm from '../components/ProjectForm'
import ProjectStatusForm from '../components/ProjectStatusForm'
import MilestonesSection from '../components/MilestonesSection'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { errorMessage } from '../utils/errorMessage'
import { formatDate, formatDateTime } from '../utils/format'

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-[15px] text-slate-900">{children || '-'}</dd>
    </div>
  )
}

function ProjectDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const canEdit = user.role === 'Admin' || user.role === 'Manager'

  const [project, setProject] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [modal, setModal] = useState(null) // 'edit' | 'status'
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([api.get(`/projects/${id}`), api.get(`/projects/${id}/history`)])
      .then(([p, h]) => {
        if (cancelled) return
        setProject(p.data)
        setHistory(h.data)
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
  }, [id, reloadKey])

  async function save(request, successMessage) {
    setSubmitting(true)
    try {
      await request()
      toast.success(successMessage)
      setModal(null)
      setReloadKey((k) => k + 1)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const backLink = (
    <Link to="/projects" className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline">
      <ArrowLeft size={16} />
      Back to projects
    </Link>
  )

  if (loading) {
    return <p className="text-slate-500">Loading...</p>
  }

  if (error || !project) {
    return (
      <div className="space-y-4">
        {backLink}
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error || 'Project not found.'}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {backLink}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{project.project_id}</h1>
            <StatusBadge status={project.status} />
          </div>
          <p className="mt-1 max-w-3xl text-[15px] text-slate-700">{project.name}</p>
        </div>
        {canEdit && (
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setModal('status')}>
              <RefreshCw size={17} />
              Change status
            </Button>
            <Button onClick={() => setModal('edit')}>
              <Pencil size={17} />
              Edit
            </Button>
          </div>
        )}
      </div>

      <MilestonesSection projectPk={project.id} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Project information">
            <dl className="grid gap-4 sm:grid-cols-2">
              <Field label="Client / Organization">{project.client_organization}</Field>
              <Field label="Category">{project.category}</Field>
              <Field label="Location">{project.location}</Field>
              <Field label="Project manager">{project.project_manager_name}</Field>
              <Field label="Start date">{formatDate(project.start_date)}</Field>
              <Field label="Expected completion">{formatDate(project.expected_completion_date)}</Field>
              <Field label="Actual completion">{formatDate(project.actual_completion_date)}</Field>
            </dl>
          </Panel>

          <Panel title="Links">
            <dl className="grid gap-4 sm:grid-cols-3">
              <Field label="Tender">
                {project.tender_pk ? (
                  <Link to={`/tenders/${project.tender_pk}`} className="text-brand-blue hover:underline">
                    {project.tender_code}
                  </Link>
                ) : null}
              </Field>
              <Field label="Award reference">{project.award_reference}</Field>
              <Field label="Work order">{project.work_order_number}</Field>
            </dl>
          </Panel>

          <Panel title="Lift specification">
            <dl className="grid gap-4 sm:grid-cols-4">
              <Field label="Lift type">{project.lift_type}</Field>
              <Field label="Capacity (KG)">{project.lift_capacity_kg}</Field>
              <Field label="Number of lifts">{project.number_of_lifts}</Field>
              <Field label="Stops / floors">{project.number_of_stops}</Field>
            </dl>
          </Panel>

          <Panel title="Description and remarks">
            <dl className="space-y-4">
              <Field label="Description">
                <span className="whitespace-pre-wrap">{project.description}</span>
              </Field>
              <Field label="Remarks">
                <span className="whitespace-pre-wrap">{project.remarks}</span>
              </Field>
            </dl>
          </Panel>

          <Panel title={`Team (${project.assigned_employees.length})`}>
            {project.assigned_employees.length === 0 ? (
              <p className="text-sm text-slate-500">No employees assigned yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {project.assigned_employees.map((e) => (
                  <li key={e.id} className="py-2 text-[15px]">
                    {e.full_name} <span className="text-slate-500">({e.employee_id})</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <p className="text-xs text-slate-500">
            Created by {project.created_by_name || 'unknown'} on {formatDateTime(project.created_at)}.
            Last updated {formatDateTime(project.updated_at)}.
          </p>
        </div>

        <Panel title="Status history">
          <ol className="space-y-4 border-l-2 border-slate-200 pl-4">
            {history.map((h) => (
              <li key={h.id} className="relative">
                <span className="absolute -left-5.25 top-1.5 h-2.5 w-2.5 rounded-full bg-brand-blue" />
                <p className="text-[15px] font-medium text-slate-900">
                  {h.from_status ? `${h.from_status} to ${h.to_status}` : h.to_status}
                </p>
                {h.remarks && <p className="text-sm text-slate-600">{h.remarks}</p>}
                <p className="text-xs text-slate-500">
                  {h.changed_by_name || 'Unknown'} · {formatDateTime(h.changed_at)}
                </p>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <Modal open={modal === 'edit'} title="Edit project" widthClass="max-w-3xl" onClose={() => setModal(null)}>
        {modal === 'edit' && (
          <ProjectForm
            initial={project}
            submitting={submitting}
            onCancel={() => setModal(null)}
            onSubmit={(payload) => save(() => api.patch(`/projects/${id}`, payload), 'Project updated.')}
          />
        )}
      </Modal>

      <Modal open={modal === 'status'} title="Change status" onClose={() => setModal(null)}>
        {modal === 'status' && (
          <ProjectStatusForm
            currentStatus={project.status}
            submitting={submitting}
            onCancel={() => setModal(null)}
            onSubmit={(payload) =>
              save(() => api.post(`/projects/${id}/status`, payload), 'Status changed.')
            }
          />
        )}
      </Modal>
    </div>
  )
}

export default ProjectDetailPage