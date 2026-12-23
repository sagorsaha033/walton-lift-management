import { useEffect, useState } from 'react'
import api from '../services/api'
import Modal from './Modal'
import { errorMessage } from '../utils/errorMessage'
import { formatDateTime } from '../utils/format'

function MilestoneHistoryModal({ milestone, onClose }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    api
      .get(`/milestones/${milestone.id}/history`)
      .then((res) => {
        if (!cancelled) setItems(res.data)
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
  }, [milestone.id])

  return (
    <Modal open title={`History: ${milestone.name}`} onClose={onClose}>
      {loading && <p className="text-slate-500">Loading...</p>}
      {error && <p className="text-sm text-red-700">{error}</p>}
      {!loading && !error && items.length === 0 && (
        <p className="text-slate-500">No changes recorded yet.</p>
      )}
      <ol className="space-y-4 border-l-2 border-slate-200 pl-4">
        {items.map((h) => (
          <li key={h.id} className="relative">
            <span className="absolute -left-5.25 top-1.5 h-2.5 w-2.5 rounded-full bg-brand-blue" />
            <p className="text-[15px] font-medium text-slate-900">
              {h.from_status === h.to_status ? h.to_status : `${h.from_status} to ${h.to_status}`}
              {' · '}
              {h.from_progress}% to {h.to_progress}%
            </p>
            {h.remarks && <p className="text-sm text-slate-600">{h.remarks}</p>}
            <p className="text-xs text-slate-500">
              {h.changed_by_name || 'Unknown'} · {formatDateTime(h.changed_at)}
            </p>
          </li>
        ))}
      </ol>
    </Modal>
  )
}

export default MilestoneHistoryModal