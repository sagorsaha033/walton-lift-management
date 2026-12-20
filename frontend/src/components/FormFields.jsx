import { useId } from 'react'

const inputClass =
  'w-full rounded-lg border bg-white px-3 py-2.5 text-base text-slate-900 focus:outline-none focus:ring-2'

function FieldWrapper({ id, label, required, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}

function borderClass(error) {
  return error
    ? 'border-red-500 focus:ring-red-200'
    : 'border-slate-300 focus:border-brand-blue focus:ring-blue-200'
}

export function TextField({ label, required, error, ...props }) {
  const id = useId()
  return (
    <FieldWrapper id={id} label={label} required={required} error={error}>
      <input id={id} className={`${inputClass} ${borderClass(error)}`} {...props} />
    </FieldWrapper>
  )
}

export function SelectField({ label, required, error, options, placeholder, ...props }) {
  const id = useId()
  return (
    <FieldWrapper id={id} label={label} required={required} error={error}>
      <select id={id} className={`${inputClass} ${borderClass(error)}`} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </FieldWrapper>
  )
}

export function TextAreaField({ label, required, error, rows = 3, ...props }) {
  const id = useId()
  return (
    <FieldWrapper id={id} label={label} required={required} error={error}>
      <textarea id={id} rows={rows} className={`${inputClass} ${borderClass(error)}`} {...props} />
    </FieldWrapper>
  )
}