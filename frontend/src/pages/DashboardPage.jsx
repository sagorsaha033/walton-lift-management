import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import Panel from '../components/Panel'
import {
  tenderStats,
  projectStats,
  tenderStatusChart,
  projectStatusChart,
  monthlyTenders,
  monthlyProgress,
  upcomingDeadlines,
  upcomingMilestones,
  recentTenderActivity,
  recentProjectUpdates,
} from '../data/sampleData'

function StatusPie({ data }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85}>
            {data.map((item) => (
              <Cell key={item.name} fill={item.color} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}

function ActivityList({ items }) {
  return (
    <ul className="divide-y divide-slate-100">
      {items.map((item) => (
        <li key={item.text} className="py-3">
          <p className="text-[15px] text-slate-800">{item.text}</p>
          <p className="mt-0.5 text-sm text-slate-500">
            {item.by} · {item.time}
          </p>
        </li>
      ))}
    </ul>
  )
}

function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Sample data for design review. Real data is connected in a later phase.
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Tenders</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
          {tenderStats.map((s) => (
            <StatCard key={s.key} label={s.label} value={s.value} tone={s.tone} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Projects</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
          {projectStats.map((s) => (
            <StatCard key={s.key} label={s.label} value={s.value} tone={s.tone} />
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Tender Status">
          <StatusPie data={tenderStatusChart} />
        </Panel>
        <Panel title="Project Status">
          <StatusPie data={projectStatusChart} />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Monthly Tender Activity">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTenders}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="submitted" name="Submitted" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="won" name="Won" fill="#16a34a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Monthly Project Progress (average %)">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyProgress}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="progress" name="Progress %" stroke="#1d4ed8" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Upcoming Submission Deadlines">
          <ul className="divide-y divide-slate-100">
            {upcomingDeadlines.map((t) => (
              <li key={t.id} className="flex items-start justify-between gap-3 py-3">
                <div>
                  <p className="text-[15px] font-medium text-slate-900">{t.title}</p>
                  <p className="text-sm text-slate-500">
                    {t.id} · {t.org}
                  </p>
                  <p className="text-sm font-medium text-slate-700">Due {t.date}</p>
                </div>
                <StatusBadge status={t.status} />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Upcoming Project Milestones">
          <ul className="divide-y divide-slate-100">
            {upcomingMilestones.map((m) => (
              <li key={m.project + m.milestone} className="flex items-start justify-between gap-3 py-3">
                <div>
                  <p className="text-[15px] font-medium text-slate-900">{m.project}</p>
                  <p className="text-sm text-slate-500">{m.milestone}</p>
                  <p className="text-sm font-medium text-slate-700">Planned {m.date}</p>
                </div>
                <StatusBadge status={m.status} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Recent Tender Activities">
          <ActivityList items={recentTenderActivity} />
        </Panel>
        <Panel title="Recent Project Updates">
          <ActivityList items={recentProjectUpdates} />
        </Panel>
      </div>
    </div>
  )
}

export default DashboardPage