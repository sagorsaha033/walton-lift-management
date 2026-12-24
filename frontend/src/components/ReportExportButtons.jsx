import { useState } from 'react'
import { FileSpreadsheet, FileText } from 'lucide-react'
import api from '../services/api'
import Button from './Button'
import { useToast } from '../hooks/useToast'

async function readError(err) {
  let message = 'Export failed. Please try again.'
  const data = err.response?.data
  if (data instanceof Blob) {
    try {
      const body = JSON.parse(await data.text())
      if (typeof body.detail === 'string') message = body.detail
    } catch {
      // keep the default message
    }
  }
  return message
}

function ReportExportButtons({ endpoint, params, fileName, disabled }) {
  const toast = useToast()
  const [busy, setBusy] = useState('')

  async function download(format) {
    setBusy(format)
    try {
      const res = await api.get(endpoint, {
        params: { ...params, format },
        responseType: 'blob',
      })
      const url = URL.createObjectURL(res.data)
      const link = document.createElement('a')
      link.href = url
      link.download = `${fileName}.${format}`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      toast.success(`${format === 'xlsx' ? 'Excel' : 'PDF'} file downloaded.`)
    } catch (err) {
      toast.error(await readError(err))
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="secondary" onClick={() => download('xlsx')} disabled={disabled || Boolean(busy)}>
        <FileSpreadsheet size={17} />
        {busy === 'xlsx' ? 'Preparing...' : 'Export Excel'}
      </Button>
      <Button variant="secondary" onClick={() => download('pdf')} disabled={disabled || Boolean(busy)}>
        <FileText size={17} />
        {busy === 'pdf' ? 'Preparing...' : 'Export PDF'}
      </Button>
    </div>
  )
}

export default ReportExportButtons