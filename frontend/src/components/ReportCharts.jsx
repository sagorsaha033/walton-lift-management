import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

const STATUS_COLORS = {
  Upcoming: '#f59e0b',
  'Under Review': '#a855f7',
  'Preparing Bid': '#0ea5e9',
  'Ready for Submission': '#6366f1',
  Submitted: '#1d4ed8',
  'Under Evaluation': '#0891b2',
  Won: '#16a34a',
  Lost: '#dc2626',
  Cancelled: '#64748b',
  'Not Participated': '#94a3b8',
  'Awarded - Awaiting Work Order': '#f97316',
  Planning: '#0ea5e9',
  Running: '#1d4ed8',
  'On Hold': '#a855f7',
  Completed: '#16a34a',
}

export function StatusPie({ data }) {
  if (data.length === 0) {
    return <p className="py-16 text-center text-sm text-slate-500">No data for this period.</p>
  }
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85}>
            {data.map((item) => (
              <Cell key={item.name} fill={STATUS_COLORS[item.name] || '#94a3b8'} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}

// Horizontal bars: the top 10 groups. series = [{ key, name, color }]
export function GroupBars({ rows, series }) {
  const top = rows.slice(0, 10)
  if (top.length === 0) {
    return <p className="py-16 text-center text-sm text-slate-500">No data for this period.</p>
  }
  return (
    <div className="h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={top} layout="vertical" margin={{ left: 10, right: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis type="number" allowDecimals={false} />
          <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 12 }} />
          <Tooltip />
          <Legend />
          {series.map((s) => (
            <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}