const styles = {
  green: 'bg-green-100 text-green-800',
  blue: 'bg-blue-100 text-blue-800',
  amber: 'bg-amber-100 text-amber-800',
  red: 'bg-red-100 text-red-800',
  grey: 'bg-slate-100 text-slate-700',
}

const statusTone = {
  Won: 'green',
  Completed: 'green',
  Submitted: 'blue',
  'Under Evaluation': 'blue',
  Running: 'blue',
  'In Progress': 'blue',
  'Ready for Submission': 'blue',
  Planning: 'blue',
  'Preparing Bid': 'amber',
  'Under Review': 'amber',
  Upcoming: 'amber',
  'On Hold': 'amber',
  'Awarded - Awaiting Work Order': 'amber',
  Lost: 'red',
  Delayed: 'red',
  Overdue: 'red',
  Cancelled: 'grey',
  'Not Started': 'grey',
  'Not Participated': 'grey',
}

function StatusBadge({ status }) {
  const tone = statusTone[status] || 'grey'
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[tone]}`}
    >
      {status}
    </span>
  )
}

export default StatusBadge