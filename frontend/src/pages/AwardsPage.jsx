import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Pencil, FolderPlus } from 'lucide-react'
import api from '../services/api'
import Button from '../components/Button'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import AwardForm from '../components/AwardForm'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { errorMessage } from '../utils/errorMessage'
import { formatDate, formatMoney } from '../utils/format'

function AwardsPage() {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const canEdit = user.role === 'Admin' || user.role === 'Manager'

  const [awards, setAwards] = useState([])
  const [wonTenders, setWonTenders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [modal, setModal] = useState(null) // { type: 'add' } or { type: 'edit', award }
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false
    const tendersRequest = canEdit
      ? api.get('/tenders', { params: { status: 'Won', page_size: 100 } })
      : Promise.resolve({ data: { items: [] } })

    Promise.all([api.get('/awards', { params: { limit: 500 } }), tendersRequest])
      .then(([a, t]) => {
        if (cancelled) return
        setAwards(a.data)
        setWonTenders(t.data.items)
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
  }, [canEdit, reloadKey])

  function reload() {
    setLoading(true)
    setReloadKey((k) => k + 1)
  }

  async function save(request, successMessage) {
    setSubmitting(true)
    try {
      await request()
      toast.success(successMessage)
      setModal(null)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function createProjectFromAward(award) {
    setSubmitting(true)
    try {
      const res = await api.post(`/projects/from-award/${award.id}`, {})
      toast.success('Project created from the award.')
      navigate(`/projects/${res.data.id}`)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const eligibleTenders = wonTenders.filter(
    (t) => !awards.some((a) => a.tender_pk === t.id),
  )

  const columns = [
    {
      key: 'tender_id',
      header: 'Tender ID',
      sortable: true,
      render: (a) => (
        <Link to={`/tenders/${a.tender_pk}`} className="font-medium text-brand-blue hover:underline">
          {a.tender_id}
        </Link>
      ),
    },
    {
      key: 'organization',
      header: 'Organization',
      sortable: true,
      render: (a) => (
        <div>
          <p>{a.organization}</p>
          <p className="line-clamp-1 text-xs text-slate-500">{a.tender_title}</p>
        </div>
      ),
    },
    { key: 'award_reference_number', header: 'Award ref.', sortable: true },
    { key: 'award_date', header: 'Award date', sortable: true, render: (a) => formatDate(a.award_date) },
    { key: 'work_order_number', header: 'Work order', render: (a) => a.work_order_number || '-' },
    { key: 'work_order_value', header: 'WO value', render: (a) => formatMoney(a.work_order_value) },
    { key: 'awarded_lift_quantity', header: 'Lifts', render: (a) => a.awarded_lift_quantity ?? '-' },
    {
      key: 'project_duration_days',
      header: 'Duration',
      render: (a) => (a.project_duration_days ? `${a.project_duration_days} days` : '-'),
    },
  ]

  if (canEdit) {
    columns.push({
      key: 'actions',
      header: 'Actions',
      render: (a) => (
        <div className="flex gap-1">
          <button
            onClick={() => setModal({ type: 'edit', award: a })}
            className="rounded p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Edit award"
            title="Edit"
          >
            <Pencil size={17} />
          </button>
          <button
            onClick={() => createProjectFromAward(a)}
            disabled={submitting}
            className="rounded p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
            aria-label="Create project from award"
            title="Create project from this award"
          >
            <FolderPlus size={17} />
          </button>
        </div>
      ),
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Awards & Work Orders</h1>
          <p className="mt-1 text-sm text-slate-500">
            {user.role === 'Employee'
              ? 'Awards for tenders assigned to you.'
              : 'Record awards and work orders for tenders you have won.'}
          </p>
        </div>
        {canEdit && (
          <Button onClick={() => setModal({ type: 'add' })}>
            <Plus size={18} />
            Record award
          </Button>
        )}
      </div>

      {canEdit && !loading && eligibleTenders.length > 0 && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          {eligibleTenders.length} won tender(s) have no award recorded yet.
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}{' '}
          <button onClick={reload} className="font-semibold underline">
            Try again
          </button>
        </div>
      )}

      <DataTable
        columns={columns}
        rows={awards}
        loading={loading}
        emptyMessage="No awards recorded yet."
        pageSize={10}
      />

      <Modal open={modal?.type === 'add'} title="Record award" widthClass="max-w-2xl" onClose={() => setModal(null)}>
        {modal?.type === 'add' && (
          <AwardForm
            tenders={eligibleTenders}
            submitting={submitting}
            onCancel={() => setModal(null)}
            onSubmit={(payload) => save(() => api.post('/awards', payload), 'Award recorded.')}
          />
        )}
      </Modal>

      <Modal open={modal?.type === 'edit'} title="Edit award" widthClass="max-w-2xl" onClose={() => setModal(null)}>
        {modal?.type === 'edit' && (
          <AwardForm
            key={modal.award.id}
            initial={modal.award}
            submitting={submitting}
            onCancel={() => setModal(null)}
            onSubmit={(payload) =>
              save(() => api.patch(`/awards/${modal.award.id}`, payload), 'Award updated.')
            }
          />
        )}
      </Modal>
    </div>
  )
}

export default AwardsPage