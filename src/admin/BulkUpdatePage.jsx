import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react'
import {
  adminFetchLocationCatalog,
  adminFetchLocations,
  applyBulkLocationDataCallable,
  previewBulkLocationDataCallable,
} from '../services/firestore/adminApi'
import { paiseToRupees } from '../utils/money'
import { useAdminAuth } from './AdminAuthContext'

export default function BulkUpdatePage() {
  const { isFirebaseAdmin } = useAdminAuth()
  const [rawUploadRows, setRawUploadRows] = useState([])
  const [previewResult, setPreviewResult] = useState(null)
  const [applyResult, setApplyResult] = useState(null)
  const [fileName, setFileName] = useState('')
  const [parseError, setParseError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleDownloadTemplate = async () => {
    setBusy(true)
    try {
      const XLSX = await import('xlsx')
      const wb = XLSX.utils.book_new()
      let rows = [
        {
          locationId: 'pune',
          catalogItemId: 'alphonso_medium',
          actualPrice: 850,
          discountedPrice: 750,
          stockToAdd: 10,
        },
      ]
      let locationRefRows = []
      if (isFirebaseAdmin) {
        const lRes = await adminFetchLocations()
        if (lRes.ok && lRes.locations.length > 0) {
          locationRefRows = lRes.locations.map((l) => ({
            locationId: l.id,
            locationName: l.name,
            code: l.code || '',
            active: l.isActive !== false ? 'Yes' : 'No',
          }))
          const liveRows = []
          for (const loc of lRes.locations) {
            const cRes = await adminFetchLocationCatalog(loc.id)
            if (cRes.ok) {
              for (const c of cRes.items) {
                liveRows.push({
                  locationId: loc.id,
                  catalogItemId: c.catalogItemId,
                  actualPrice: c.actualPrice ? paiseToRupees(c.actualPrice) : '',
                  discountedPrice: c.discountedPrice ? paiseToRupees(c.discountedPrice) : '',
                  stockToAdd: '',
                })
              }
            }
          }
          if (liveRows.length > 0) rows = liveRows
        }
      }
      const ws = XLSX.utils.json_to_sheet(rows)
      ws['!cols'] = [{ wch: 24 }, { wch: 22 }, { wch: 14 }, { wch: 16 }, { wch: 14 }]
      XLSX.utils.book_append_sheet(wb, ws, 'BulkTemplate')
      if (locationRefRows.length > 0) {
        const refWs = XLSX.utils.json_to_sheet(locationRefRows)
        refWs['!cols'] = [{ wch: 24 }, { wch: 18 }, { wch: 10 }, { wch: 10 }]
        XLSX.utils.book_append_sheet(wb, refWs, 'LocationsReference')
      }
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet([
          { Column: 'locationId', Rule: 'Required. Exact Firestore location ID (pre-filled from live locations).' },
          { Column: 'catalogItemId', Rule: 'Required. Exact stable catalogItemId (pre-filled from live catalogue).' },
          { Column: 'actualPrice', Rule: 'Optional rupees (pair with discountedPrice).' },
          { Column: 'discountedPrice', Rule: 'Optional rupees (must be > 0 and <= actualPrice).' },
          { Column: 'stockToAdd', Rule: 'ADDITIVE incoming stock in whole dozens (NOT replace total!). Blank = no change.' },
        ]),
        'Instructions'
      )
      XLSX.writeFile(wb, `ratnasagar-v2-bulk-template-${new Date().toISOString().slice(0, 10)}.xlsx`)
    } finally {
      setBusy(false)
    }
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setParseError('')
    setPreviewResult(null)
    setApplyResult(null)
    setFileName(file.name)
    setBusy(true)

    try {
      const XLSX = await import('xlsx')
      const buffer = await file.arrayBuffer()
      const wb = XLSX.read(buffer, { type: 'array' })
      const sheetName = wb.SheetNames[0]
      const json = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' })

      if (!json.length) { setParseError('Uploaded spreadsheet has no rows.'); return }
      if (json.length > 200) { setParseError('Maximum 200 rows per upload (backend limit). Split into smaller files.'); return }

      const cleaned = json.map((r) => ({
        locationId: String(r.locationId || '').trim(),
        catalogItemId: String(r.catalogItemId || '').trim(),
        actualPrice: r.actualPrice === '' ? null : Number(r.actualPrice),
        discountedPrice: r.discountedPrice === '' ? null : Number(r.discountedPrice),
        stockToAdd: r.stockToAdd === '' ? null : Number(r.stockToAdd),
      }))
      setRawUploadRows(cleaned)

      if (isFirebaseAdmin) {
        const res = await previewBulkLocationDataCallable(cleaned)
        if (!res.ok) { setParseError(res.error); return }
        setPreviewResult(res.data)
      } else {
        setPreviewResult({
          preview: true,
          totalRows: cleaned.length,
          validRows: cleaned.length,
          invalidRows: 0,
          message: 'Local preview (connect verified admin claim to call previewBulkLocationData).',
          rows: cleaned.map((r, i) => ({ rowNumber: i + 2, locationId: r.locationId, catalogItemId: r.catalogItemId, valid: true, message: 'Ready' })),
        })
      }
    } catch (err) {
      setParseError(`Failed to parse Excel file: ${err?.message || 'Unknown error'}`)
    } finally {
      setBusy(false)
    }
  }

  const handleConfirmApply = async () => {
    if (!rawUploadRows.length || !isFirebaseAdmin) return
    if (!window.confirm(`Apply ${rawUploadRows.length} bulk row(s)? stockToAdd will be ADDED to current stock.`)) return
    setBusy(true)
    setParseError('')
    const res = await applyBulkLocationDataCallable(rawUploadRows)
    setBusy(false)
    if (!res.ok) { setParseError(res.error); return }
    setApplyResult(res.data)
    setPreviewResult(null)
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="type-eyebrow mb-1.5">Backend Callables · Additive stockToAdd Only</p>
        <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
          Bulk price &amp; stock upload.
        </h1>
        <p className="mt-2 max-w-[740px] text-[15.5px] text-[#66584D]">
          Template columns: <code className="rounded bg-[#EBE7DC] px-1">locationId, catalogItemId, actualPrice, discountedPrice, stockToAdd</code>. Stock is <strong>additive only</strong> (never overwrites reserved stock). Max 200 rows per upload.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#EBE7DC] text-[#6B3E26]"><Download size={22} /></div>
          <h2 className="mt-4 font-editorial-semi text-[24px] text-[#2C1A10]">1. Download fixed template</h2>
          <p className="mt-1.5 text-[14px] text-[#66584D]">Prices in INR rupees (converted to integer paise by backend). Leave cells blank for no change.</p>
          <button type="button" disabled={busy} onClick={handleDownloadTemplate} className="btn-crate-outline mt-5 h-11 cursor-pointer px-5 text-[14px]">
            <FileSpreadsheet size={16} /><span>Download .xlsx template</span>
          </button>
        </div>

        <div className="rounded-[26px] border border-[#D6CEBF] bg-[#2C1A10] p-6 text-[#F6F3EC]">
          <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#3E2719] text-[#E8AB37]"><Upload size={22} /></div>
          <h2 className="mt-4 font-editorial-semi text-[24px] text-[#E8AB37]">2. Upload &amp; preview</h2>
          <p className="mt-1.5 text-[14px] text-[#CBBBA8]">Calls <code className="text-[#E8AB37]">previewBulkLocationData</code> (no writes). Nothing changes until you confirm apply.</p>
          <label className="btn-gold mt-5 inline-flex h-11 cursor-pointer items-center gap-2 px-5 text-[14px]">
            <Upload size={16} />
            <span>{fileName ? `Replace (${fileName})` : 'Choose .xlsx file'}</span>
            <input type="file" accept=".xlsx,.xls" onChange={handleFileUpload} className="sr-only" />
          </label>
        </div>
      </div>

      {parseError && (
        <div role="alert" className="flex items-center gap-2.5 rounded-[16px] border border-[#9E2711]/30 bg-[#F4D8CC] px-5 py-3.5 text-[14px] font-semibold text-[#9E2711]">
          <AlertTriangle size={18} /><span>{parseError}</span>
        </div>
      )}

      {previewResult && (
        <section className="overflow-hidden rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D6CEBF] bg-[#EBE7DC]/70 px-6 py-4">
            <div>
              <h2 className="font-editorial-semi text-[24px] text-[#2C1A10]">Preview · {fileName}</h2>
              <p className="text-[13.5px] text-[#66584D]">{previewResult.validRows} valid · {previewResult.invalidRows} rejected · {previewResult.message}</p>
            </div>
            <button type="button" disabled={busy || previewResult.validRows === 0 || !isFirebaseAdmin} onClick={handleConfirmApply} className="btn-gold h-10 cursor-pointer px-5 text-[13.5px] disabled:opacity-50">
              <CheckCircle2 size={15} /><span>Confirm apply ({previewResult.validRows})</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-[#D6CEBF] bg-[#EBE7DC]/50 text-[12px] font-bold uppercase text-[#6B3E26]">
                  <th className="px-4 py-3">Row</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Catalog Item ID</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D6CEBF]">
                {(previewResult.rows || []).map((r) => (
                  <tr key={r.rowNumber} className={!r.valid ? 'bg-[#F4D8CC]/35' : ''}>
                    <td className="px-4 py-2.5 font-semibold">#{r.rowNumber}</td>
                    <td className="px-4 py-2.5">{r.locationId}</td>
                    <td className="px-4 py-2.5 font-mono text-[12.5px]">{r.catalogItemId}</td>
                    <td className="px-4 py-2.5 font-bold">{r.valid ? <span className="text-[#234B26]">Valid</span> : <span className="text-[#9E2711]">Rejected</span>}</td>
                    <td className="px-4 py-2.5 text-[#66584D]">{r.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {applyResult && (
        <section className="rounded-[24px] border border-[#234B26]/25 bg-[#E1EAE0] p-6 text-[#234B26]">
          <h2 className="font-bold text-[18px]">{applyResult.message}</h2>
          <p className="mt-1 text-[14px]">Applied: <strong>{applyResult.appliedRows}</strong> · Failed: <strong>{applyResult.failedRows}</strong> / {applyResult.totalRows}</p>
        </section>
      )}
    </div>
  )
}
