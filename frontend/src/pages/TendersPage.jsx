import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, ChevronUp, ChevronDown, X } from 'lucide-react'
import api from '../services/api'
import Button from '../components/Button'
import ExportButtons from '../components/ExportButtons'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import StatusBadge from '../components/StatusBadge'
import TenderForm from '../components/TenderForm'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { errorMessage } from '../utils/errorMessage'
import { formatDate, formatDateTime } from '../utils/format'
import { TENDER_STATUSES, TENDER_CATEGORIES } from '../data/tenderConstants'

const PAGE_SIZE = 10

const EMPTY_QUERY = {
  search: '',
  status: '',
  category: '',
  published_from: '',
  published_to: '',
  deadline_from: '',
  deadline_to: '',
  sort_by: 'submission_deadline',
  sort_dir: 'desc',
  page: 1,
}

const selectClass =
  'rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-[15px] focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-blue-200'

// The filters and sorting, shared by the list and the export.
function buildFilterParams(query) {
  const params = { sort_by: query.sort_by, sort_dir: query.sort_dir }
  if (query.search) params.search = query.search
  if (query.status) params.status = query.status
  if (query.category) params.category = query.category
  if (query.published_from) params.published_from = `${query.published_from}T00:00:00`
  if (query.published_to) params.published_to = `${query.published_to}T23:59:59`
  if (query.deadline_from) params.deadline_from = `${query.deadline_from}T00:00:00`
  if (query.deadline_to) params.deadline_to = `${query.deadline_to}T23:59:59`
  return params
}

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

function TendersPage() {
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
    const params = { page: query.page, page_size: PAGE_SIZE, ...buildFilterParams(query) }

    api
      .get('/tenders', { params })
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

  async function createTender(payload) {
    setSubmitting(true)
    try {
      await api.post('/tenders', payload)
      toast.success('Tender created.')
      setAddOpen(false)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const hasFilters =
    query.search || query.status || query.category || query.published_from ||
    query.published_to || query.deadline_from || query.deadline_to

  const sortProps = { sortBy: query.sort_by, sortDir: query.sort_dir, onSort: toggleSort }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tenders</h1>
          <p className="mt-1 text-sm text-slate-500">
            {user.role === 'Employee'
              ? 'Tenders assigned to you.'
              : 'Manage tenders, statuses and deadlines.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <ExportButtons params={buildFilterParams(query)} />
          {canEdit && (
            <Button onClick={() => setAddOpen(true)}>
              <Plus size={18} />
              Add tender
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <form onSubmit={handleSearch} className="flex flex-wrap gap-3">
          <div className="relative min-w-60 flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search by Tender ID, reference, organization or title"
              className={`${selectClass} w-full pl-10`}
            />
          </div>
          <Button type="submit">Search</Button>
        </form>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <select className={selectClass} value={query.status} onChange={(e) => updateQuery({ status: e.target.value })} aria-label="Status">
            <option value="">All statuses</option>
            {TENDER_STATUSES.map((s) => (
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

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm text-slate-600">
            Published from
            <input type="date" className={`${selectClass} mt-1 w-full`} value={query.published_from} onChange={(e) => updateQuery({ published_from: e.target.value })} />
          </label>
          <label className="text-sm text-slate-600">
            Published to
            <input type="date" className={`${selectClass} mt-1 w-full`} value={query.published_to} onChange={(e) => updateQuery({ published_to: e.target.value })} />
          </label>
          <label className="text-sm text-slate-600">
            Deadline from
            <input type="date" className={`${selectClass} mt-1 w-full`} value={query.deadline_from} onChange={(e) => updateQuery({ deadline_from: e.target.value })} />
          </label>
          <label className="text-sm text-slate-600">
            Deadline to
            <input type="date" className={`${selectClass} mt-1 w-full`} value={query.deadline_to} onChange={(e) => updateQuery({ deadline_to: e.target.value })} />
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
                <SortHeader field="tender_id" {...sortProps}>Tender ID</SortHeader>
                <SortHeader field="organization" {...sortProps}>Organization</SortHeader>
                <th className="px-4 py-3 font-semibold">Title</th>
                <SortHeader field="category" {...sortProps}>Category</SortHeader>
                <SortHeader field="publication_date" {...sortProps}>Published</SortHeader>
                <SortHeader field="submission_deadline" {...sortProps}>Deadline</SortHeader>
                <SortHeader field="status" {...sortProps}>Status</SortHeader>
                <th className="px-4 py-3 font-semibold">Assigned to</th>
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
                    {hasFilters ? 'No tenders match your filters.' : 'No tenders yet.'}
                  </td>
                </tr>
              )}
              {!loading &&
                data.items.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      <Link to={`/tenders/${t.id}`} className="text-brand-blue hover:underline">
                        {t.tender_id}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{t.organization}</td>
                    <td className="max-w-xs px-4 py-3">
                      <p className="line-clamp-2">{t.title}</p>
                      <p className="text-xs text-slate-500">Ref: {t.reference_number}</p>
                    </td>
                    <td className="px-4 py-3">{t.category || '-'}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(t.publication_date)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDateTime(t.submission_deadline)}</td>
                    <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                    <td className="px-4 py-3">{t.assigned_employee_name || '-'}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <Pagination page={query.page} pageSize={PAGE_SIZE} total={data.total} onChange={changePage} />
      </div>

      <Modal open={addOpen} title="Add tender" widthClass="max-w-3xl" onClose={() => setAddOpen(false)}>
        {addOpen && (
          <TenderForm submitting={submitting} onCancel={() => setAddOpen(false)} onSubmit={createTender} />
        )}
      </Modal>
    </div>
  )
}

export default TendersPage