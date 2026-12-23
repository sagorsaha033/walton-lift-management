const colors = {
  blue: 'bg-blue-600',
  green: 'bg-green-600',
  red: 'bg-red-600',
  amber: 'bg-amber-500',
  grey: 'bg-slate-400',
}

function ProgressBar({ value, tone = 'blue', className = 'h-2.5' }) {
  const safe = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-slate-200 ${className}`}
      role="progressbar"
      aria-valuenow={safe}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={`h-full rounded-full ${colors[tone]}`} style={{ width: `${safe}%` }} />
    </div>
  )
}

export default ProgressBar