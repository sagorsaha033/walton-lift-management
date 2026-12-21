import { useEffect, useState } from 'react'
import { UserPlus, Pencil, KeyRound, Power } from 'lucide-react'
import api from '../services/api'
import DataTable from '../components/DataTable'
import Button from '../components/Button'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import UserForm from '../components/UserForm'
import ResetPasswordForm from '../components/ResetPasswordForm'
import { useToast } from '../hooks/useToast'
import { useAuth } from '../hooks/useAuth'

function errorMessage(err) {
  const detail = err.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length > 0) return detail[0].msg
  return 'Something went wrong. Please try again.'
}

function RoleBadge({ role }) {
  const style =
    role === 'Admin'
      ? 'bg-purple-100 text-purple-800'
      : role === 'Manager'
        ? 'bg-blue-100 text-blue-800'
        : 'bg-slate-100 text-slate-700'
  return (
    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}>
      {role}
    </span>
  )
}

function ActiveBadge({ active }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${
        active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
      }`}
    >
      {active ? 'Active' : 'Inactive'}
    </span>
  )
}

function EmployeesPage() {
  const toast = useToast()
  const { user: me } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [modal, setModal] = useState(null) // { type: 'add' | 'edit' | 'reset', user? }
  const [toggleTarget, setToggleTarget] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  // Loads the list when the page opens, and again whenever reloadKey changes.
  useEffect(() => {
    let cancelled = false
    api
      .get('/users')
      .then((res) => {
        if (cancelled) return
        setUsers(res.data)
        setLoadError('')
      })
      .catch((err) => {
        if (!cancelled) setLoadError(errorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  function retry() {
    setLoading(true)
    setLoadError('')
    setReloadKey((k) => k + 1)
  }

  async function save(request, successMessage) {
    setSubmitting(true)
    try {
      await request()
      toast.success(successMessage)
      setModal(null)
      setToggleTarget(null)
      setReloadKey((k) => k + 1)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const columns = [
    { key: 'employee_id', header: 'Employee ID', sortable: true },
    { key: 'full_name', header: 'Name', sortable: true },
    { key: 'designation', header: 'Designation', render: (u) => u.designation || '-' },
    { key: 'email', header: 'Email', sortable: true },
    { key: 'role', header: 'Role', sortable: true, render: (u) => <RoleBadge role={u.role} /> },
    { key: 'is_active', header: 'Status', render: (u) => <ActiveBadge active={u.is_active} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (u) => (
        <div className="flex gap-1">
          <button
            onClick={() => setModal({ type: 'edit', user: u })}
            className="rounded p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Edit"
            title="Edit"
          >
            <Pencil size={17} />
          </button>
          <button
            onClick={() => setModal({ type: 'reset', user: u })}
            className="rounded p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Reset password"
            title="Reset password"
          >
            <KeyRound size={17} />
          </button>
          {u.id !== me.id && (
            <button
              onClick={() => setToggleTarget(u)}
              className="rounded p-2 text-slate-600 hover:bg-slate-100"
              aria-label={u.is_active ? 'Deactivate' : 'Activate'}
              title={u.is_active ? 'Deactivate' : 'Activate'}
            >
              <Power size={17} />
            </button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Employees</h1>
          <p className="mt-1 text-sm text-slate-500">Manage employee accounts, roles and access.</p>
        </div>
        <Button onClick={() => setModal({ type: 'add' })}>
          <UserPlus size={18} />
          Add employee
        </Button>
      </div>

      {loadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}{' '}
          <button onClick={retry} className="font-semibold underline">
            Try again
          </button>
        </div>
      )}

      <DataTable
        columns={columns}
        rows={users}
        loading={loading}
        emptyMessage="No employees yet."
        pageSize={10}
      />

      <Modal open={modal?.type === 'add'} title="Add employee" onClose={() => setModal(null)}>
        {modal?.type === 'add' && (
          <UserForm
            submitting={submitting}
            onCancel={() => setModal(null)}
            onSubmit={(payload) => save(() => api.post('/users', payload), 'Employee created.')}
          />
        )}
      </Modal>

      <Modal open={modal?.type === 'edit'} title="Edit employee" onClose={() => setModal(null)}>
        {modal?.type === 'edit' && (
          <UserForm
            key={modal.user.id}
            initial={modal.user}
            submitting={submitting}
            onCancel={() => setModal(null)}
            onSubmit={(payload) =>
              save(() => api.patch(`/users/${modal.user.id}`, payload), 'Employee updated.')
            }
          />
        )}
      </Modal>

      <Modal
        open={modal?.type === 'reset'}
        title={`Reset password${modal?.user ? ` for ${modal.user.full_name}` : ''}`}
        onClose={() => setModal(null)}
      >
        {modal?.type === 'reset' && (
          <ResetPasswordForm
            submitting={submitting}
            onCancel={() => setModal(null)}
            onSubmit={(password) =>
              save(
                () => api.post(`/users/${modal.user.id}/reset-password`, { new_password: password }),
                'Password updated.',
              )
            }
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.is_active ? 'Deactivate this account?' : 'Activate this account?'}
        message={
          toggleTarget
            ? toggleTarget.is_active
              ? `${toggleTarget.full_name} will no longer be able to sign in.`
              : `${toggleTarget.full_name} will be able to sign in again.`
            : ''
        }
        confirmLabel={toggleTarget?.is_active ? 'Deactivate' : 'Activate'}
        danger={Boolean(toggleTarget?.is_active)}
        onCancel={() => setToggleTarget(null)}
        onConfirm={() =>
          save(
            () => api.patch(`/users/${toggleTarget.id}`, { is_active: !toggleTarget.is_active }),
            toggleTarget.is_active ? 'Account deactivated.' : 'Account activated.',
          )
        }
      />
    </div>
  )
}

export default EmployeesPage