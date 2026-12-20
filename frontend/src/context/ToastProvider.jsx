import { useCallback, useState } from 'react'
import { CheckCircle2, XCircle, X } from 'lucide-react'
import { ToastContext } from './toastContext'

function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id))
  }, [])

  const addToast = useCallback(
    (type, message) => {
      const id = Date.now() + Math.random()
      setToasts((current) => [...current, { id, type, message }])
      setTimeout(() => removeToast(id), 4000)
    },
    [removeToast],
  )

  const value = {
    success: (message) => addToast('success', message),
    error: (message) => addToast('error', message),
  }

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed right-4 top-20 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-start gap-3 rounded-lg border p-3 shadow-lg ${
              t.type === 'success'
                ? 'border-green-200 bg-green-50 text-green-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
          >
            {t.type === 'success' ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
            <p className="flex-1 text-[15px]">{t.message}</p>
            <button onClick={() => removeToast(t.id)} aria-label="Dismiss">
              <X size={18} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export default ToastProvider