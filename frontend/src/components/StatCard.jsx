const accent = {
  green: 'border-l-green-600',
  blue: 'border-l-blue-600',
  amber: 'border-l-amber-500',
  red: 'border-l-red-600',
}

function StatCard({ label, value, tone = 'blue' }) {
  return (
    <div
      className={`rounded-xl border border-slate-200 border-l-4 bg-white p-4 shadow-sm ${accent[tone]}`}
    >
      <p className="text-sm font-medium text-slate-600">{label}</p>
      <p className="mt-1 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  )
}

export default StatCard