import Modal from './Modal'

function formatValue(value) {
  if (value === null || value === undefined || value === '') return '(empty)'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  return String(value)
}

function AuditDetailsModal({ entry, onClose }) {
  const details = entry?.details
  const rows = details ? Object.entries(details) : []

  return (
    <Modal open={Boolean(entry)} title="Activity details" onClose={onClose}>
      {entry && (
        <div className="space-y-4 text-[15px]">
          <dl className="grid grid-cols-3 gap-y-2">
            <dt className="text-slate-500">Action</dt>
            <dd className="col-span-2 font-medium">{entry.action}</dd>
            <dt className="text-slate-500">Module</dt>
            <dd className="col-span-2">{entry.module}</dd>
            <dt className="text-slate-500">Record</dt>
            <dd className="col-span-2">{entry.record_ref || '-'}</dd>
            <dt className="text-slate-500">By</dt>
            <dd className="col-span-2">{entry.user_name || 'Unknown / not signed in'}</dd>
            <dt className="text-slate-500">When</dt>
            <dd className="col-span-2">{new Date(entry.created_at).toLocaleString()}</dd>
          </dl>

          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-700">Change details</h3>
            {rows.length === 0 ? (
              <p className="text-slate-500">No extra details were recorded.</p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {rows.map(([key, value]) => (
                  <li key={key} className="px-3 py-2">
                    <p className="text-sm font-medium text-slate-700">{key}</p>
                    {value && typeof value === 'object' && 'from' in value ? (
                      <p className="text-sm text-slate-600">
                        {formatValue(value.from)} <span className="text-slate-400">to</span>{' '}
                        <span className="font-medium text-slate-900">{formatValue(value.to)}</span>
                      </p>
                    ) : (
                      <p className="text-sm text-slate-600">{formatValue(value)}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Modal>
  )
}

export default AuditDetailsModal