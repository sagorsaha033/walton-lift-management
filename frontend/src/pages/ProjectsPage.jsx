import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, ChevronUp, ChevronDown, X } from 'lucide-react'
import api from '../services/api'
import Button from '../components/Button'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import StatusBadge from '../components/StatusBadge'
import ProjectForm from '../components/ProjectForm'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { errorMessage } from '../utils/errorMessage'
import { formatDate } from '../utils/format'
import { PROJECT_STATUSES } from '../data/projectConstants'
import { TENDER_CATEGORIES } from '../data/tenderConstants'

const PAGE_SIZE = 10

const EMPTY_QUERY = {
  search: '',
  status: '',
  category: '',
  completion_from: '',
  completion_to: '',
  sort_by: 'created_at',
  sort_dir: 'desc',
  page: 1,
}

const selectClass =
  'rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-[15px] focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-blue-200'

function SortHeader({ field, sortBy, sortDir, onSort, children }) {
  const active = sortBy === field
  return (
    <th className="whitespace-nowrap px-4 py-3 font-semibold">
      <button onClick={() => onSort(field)} className="inline-flex items-center gap-1 hover:text-slate-900">
        {children}
        {active && (sortDir === 'asc' ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
      </button>
    </th>
  )
}

function ProjectsPage() {
  const { user } = useAuth()
  const toast = useToast()
  const canEdit = user.role === 'Admin' || user.role === 'Manager'

  const [query, setQuery] = useState(EMPTY_QUERY)
  const [searchText, setSearchText] = useState('')
  const [data, setData] = useState({ items: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [addOpen, setAddOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false
    const params = {
      page: query.page,
      page_size: PAGE_SIZE,
      sort_by: query.sort_by,
      sort_dir: query.sort_dir,
    }
    if (query.search) params.search = query.search
    if (query.status) params.status = query.status
    if (query.category) params.category = query.category
    if (query.completion_from) params.completion_from = query.completion_from
    if (query.completion_to) params.completion_to = query.completion_to

    api
      .get('/projects', { params })
      .then((res) => {
        if (cancelled) return
        setData(res.data)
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
  }, [query, reloadKey])

  function updateQuery(patch) {
    setLoading(true)
    setQuery((q) => ({ ...q, page: 1, ...patch }))
  }

  function changePage(page) {
    setLoading(true)
    setQuery((q) => ({ ...q, page }))
  }

  function handleSearch(e) {
    e.preventDefault()
    updateQuery({ search: searchText.trim() })
  }

  function clearFilters() {
    setSearchText('')
    setLoading(true)
    setQuery(EMPTY_QUERY)
  }

  function toggleSort(key) {
    if (query.sort_by === key) {
      updateQuery({ sort_dir: query.sort_dir === 'asc' ? 'desc' : 'asc' })
    } else {
      updateQuery({ sort_by: key, sort_dir: 'asc' })
    }
  }

  function reload() {
    setLoading(true)
    setReloadKey((k) => k + 1)
  }

  async function createProject(payload) {
    setSubmitting(true)
    try {
      await api.post('/projects', payload)
      toast.success('Project created.')
      setAddOpen(false)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const hasFilters =
    query.search || query.status || query.category || query.completion_from || query.completion_to

  const sortProps = { sortBy: query.sort_by, sortDir: query.sort_dir, onSort: toggleSort }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
          <p className="mt-1 text-sm text-slate-500">
            {user.role === 'Employee'
              ? 'Projects you are assigned to.'
              : 'Manage projects, teams and status.'}
          </p>
        </div>
        {canEdit && (
          <Button onClick={() => setAddOpen(true)}>
            <Plus size={18} />
            Add project
          </Button>
        )}
      </div>

      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <form onSubmit={handleSearch} className="flex flex-wrap gap-3">
          <div className="relative min-w-60 flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search by Project ID, name or client"
              className={`${selectClass} w-full pl-10`}
            />
          </div>
          <Button type="submit">Search</Button>
        </form>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <select className={selectClass} value={query.status} onChange={(e) => updateQuery({ status: e.target.value })} aria-label="Status">
            <option value="">All statuses</option>
            {PROJECT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select className={selectClass} value={query.category} onChange={(e) => updateQuery({ category: e.target.value })} aria-label="Category">
            <option value="">All categories</option>
            {TENDER_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          {hasFilters && (
            <Button variant="secondary" onClick={clearFilters}>
              <X size={16} />
              Clear filters
            </Button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm text-slate-600">
            Expected completion from
            <input type="date" className={`${selectClass} mt-1 w-full`} value={query.completion_from} onChange={(e) => updateQuery({ completion_from: e.target.value })} />
          </label>
          <label className="text-sm text-slate-600">
            Expected completion to
            <input type="date" className={`${selectClass} mt-1 w-full`} value={query.completion_to} onChange={(e) => updateQuery({ completion_to: e.target.value })} />
          </label>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}{' '}
          <button onClick={reload} className="font-semibold underline">
            Try again
          </button>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[15px]">
            <thead className="border-b border-slate-200 bg-slate-50 text-sm text-slate-600">
              <tr>
                <SortHeader field="project_id" {...sortProps}>Project ID</SortHeader>
                <SortHeader field="name" {...sortProps}>Name</SortHeader>
                <SortHeader field="client_organization" {...sortProps}>Client</SortHeader>
                <SortHeader field="start_date" {...sortProps}>Start</SortHeader>
                <SortHeader field="expected_completion_date" {...sortProps}>Expected finish</SortHeader>
                <SortHeader field="status" {...sortProps}>Status</SortHeader>
                <th className="px-4 py-3 font-semibold">Manager</th>
                <th className="px-4 py-3 font-semibold">Team</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">Loading...</td>
                </tr>
              )}
              {!loading && data.items.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    {hasFilters ? 'No projects match your filters.' : 'No projects yet.'}
                  </td>
                </tr>
              )}
              {!loading &&
                data.items.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      <Link to={`/projects/${p.id}`} className="text-brand-blue hover:underline">
                        {p.project_id}
                      </Link>
                    </td>
                    <td className="max-w-xs px-4 py-3">
                      <p className="line-clamp-2">{p.name}</p>
                    </td>
                    <td className="px-4 py-3">{p.client_organization}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(p.start_date)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(p.expected_completion_date)}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-4 py-3">{p.project_manager_name || '-'}</td>
                    <td className="px-4 py-3">{p.employee_count}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <Pagination page={query.page} pageSize={PAGE_SIZE} total={data.total} onChange={changePage} />
      </div>

      <Modal open={addOpen} title="Add project" widthClass="max-w-3xl" onClose={() => setAddOpen(false)}>
        {addOpen && (
          <ProjectForm submitting={submitting} onCancel={() => setAddOpen(false)} onSubmit={createProject} />
        )}
      </Modal>
    </div>
  )
}

export default ProjectsPage