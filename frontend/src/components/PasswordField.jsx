import { useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

function PasswordField({ label, required, error, ...props }) {
  const id = useId()
  const [visible, setVisible] = useState(false)

  const border = error
    ? 'border-red-500 focus:ring-red-200'
    : 'border-slate-300 focus:border-brand-blue focus:ring-blue-200'

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          className={`w-full rounded-lg border bg-white py-2.5 pl-3 pr-11 text-base text-slate-900 focus:outline-none focus:ring-2 ${border}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-800"
          aria-label={visible ? 'Hide password' : 'Show password'}
          title={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}

export default PasswordField