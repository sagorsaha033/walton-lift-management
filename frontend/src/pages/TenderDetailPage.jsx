import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, RefreshCw } from 'lucide-react'
import api from '../services/api'
import Button from '../components/Button'
import Modal from '../components/Modal'
import Panel from '../components/Panel'
import StatusBadge from '../components/StatusBadge'
import TenderForm from '../components/TenderForm'
import StatusChangeForm from '../components/StatusChangeForm'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { errorMessage } from '../utils/errorMessage'
import { formatDate, formatDateTime, formatMoney } from '../utils/format'

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-[15px] text-slate-900">{children || '-'}</dd>
    </div>
  )
}

function TenderDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const canEdit = user.role === 'Admin' || user.role === 'Manager'

  const [tender, setTender] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [modal, setModal] = useState(null) // 'edit' | 'status'
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([api.get(`/tenders/${id}`), api.get(`/tenders/${id}/history`)])
      .then(([t, h]) => {
        if (cancelled) return
        setTender(t.data)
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
    <Link to="/tenders" className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline">
      <ArrowLeft size={16} />
      Back to tenders
    </Link>
  )

  if (loading) {
    return <p className="text-slate-500">Loading...</p>
  }

  if (error || !tender) {
    return (
      <div className="space-y-4">
        {backLink}
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error || 'Tender not found.'}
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
            <h1 className="text-2xl font-bold text-slate-900">{tender.tender_id}</h1>
            <StatusBadge status={tender.status} />
          </div>
          <p className="mt-1 max-w-3xl text-[15px] text-slate-700">{tender.title}</p>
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

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Tender information">
            <dl className="grid gap-4 sm:grid-cols-2">
              <Field label="Reference number">{tender.reference_number}</Field>
              <Field label="Organization">{tender.organization}</Field>
              <Field label="Category">{tender.category}</Field>
              <Field label="Location">{tender.location}</Field>
              <Field label="Publication date">{formatDate(tender.publication_date)}</Field>
              <Field label="Submission deadline">{formatDateTime(tender.submission_deadline)}</Field>
              <Field label="Opening date">{formatDateTime(tender.opening_date)}</Field>
              <Field label="Assigned to">{tender.assigned_employee_name}</Field>
              <Field label="Estimated cost">{formatMoney(tender.estimated_cost)}</Field>
              <Field label="Tender security">{formatMoney(tender.tender_security)}</Field>
            </dl>
          </Panel>

          <Panel title="Lift specification">
            <dl className="grid gap-4 sm:grid-cols-3">
              <Field label="Lift type">{tender.lift_type}</Field>
              <Field label="Capacity (KG)">{tender.lift_capacity_kg}</Field>
              <Field label="Number of lifts">{tender.number_of_lifts}</Field>
              <Field label="Stops / floors">{tender.number_of_stops}</Field>
              <Field label="Speed (m/s)">{tender.speed_mps}</Field>
            </dl>
          </Panel>

          <Panel title="Eligibility and remarks">
            <dl className="space-y-4">
              <Field label="Eligibility requirements">
                <span className="whitespace-pre-wrap">{tender.eligibility_requirements}</span>
              </Field>
              <Field label="Remarks">
                <span className="whitespace-pre-wrap">{tender.remarks}</span>
              </Field>
            </dl>
          </Panel>

          <p className="text-xs text-slate-500">
            Created by {tender.created_by_name || 'unknown'} on {formatDateTime(tender.created_at)}.
            Last updated {formatDateTime(tender.updated_at)}.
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

      <Modal open={modal === 'edit'} title="Edit tender" widthClass="max-w-3xl" onClose={() => setModal(null)}>
        {modal === 'edit' && (
          <TenderForm
            initial={tender}
            submitting={submitting}
            onCancel={() => setModal(null)}
            onSubmit={(payload) => save(() => api.patch(`/tenders/${id}`, payload), 'Tender updated.')}
          />
        )}
      </Modal>

      <Modal open={modal === 'status'} title="Change status" onClose={() => setModal(null)}>
        {modal === 'status' && (
          <StatusChangeForm
            currentStatus={tender.status}
            submitting={submitting}
            onCancel={() => setModal(null)}
            onSubmit={(payload) =>
              save(() => api.post(`/tenders/${id}/status`, payload), 'Status changed.')
            }
          />
        )}
      </Modal>
    </div>
  )
}

export default TenderDetailPage