function PlaceholderPage({ title, description }) {
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="text-slate-600">{description}</p>
        <p className="mt-2 text-sm text-slate-400">
          This page will be built in a later phase.
        </p>
      </div>
    </div>
  )
}

export default PlaceholderPage