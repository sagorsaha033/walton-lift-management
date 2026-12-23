function ReportGroupTable({ title, nameHeader, columns, rows, emptyText = 'No data.' }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-3 text-base font-semibold text-slate-900">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-slate-500">{emptyText}</p>
      ) : (
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-left text-[15px]">
            <thead className="sticky top-0 border-b border-slate-200 bg-white text-sm text-slate-600">
              <tr>
                <th className="py-2 pr-3 font-semibold">{nameHeader}</th>
                {columns.map((c) => (
                  <th key={c.key} className="px-3 py-2 text-right font-semibold">
                    {c.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.name}>
                  <td className="py-2 pr-3">{r.name}</td>
                  {columns.map((c) => (
                    <td key={c.key} className="px-3 py-2 text-right">
                      {r[c.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default ReportGroupTable