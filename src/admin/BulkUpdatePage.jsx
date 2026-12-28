import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react'
import {
  inventoryService,
  locationsService,
  pricingService,
} from '../services/firebaseService'
import { MANGO_SIZES, PRODUCTS, formatINR } from '../data/products'
import { useAdminAuth } from './AdminAuthContext'

export default function BulkUpdatePage() {
  const { admin } = useAdminAuth()
  const [previewRows, setPreviewRows] = useState([])
  const [fileName, setFileName] = useState('')
  const [parseError, setParseError] = useState('')
  const [resultMsg, setResultMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const handleDownloadTemplate = async () => {
    setBusy(true)
    try {
      const XLSX = await import('xlsx')
      const locations = locationsService.getAll()
      const pricing = pricingService.getConfig()
      const invMap = inventoryService.getAllMap()

      const rows = []
      locations.forEach((loc) => {
        PRODUCTS.forEach((p) => {
          const v = pricing.varieties?.[p.id] || {}
          MANGO_SIZES.forEach((size) => {
            const key = `${loc.id}_${p.id}_${size}`
            rows.push({
              Location: loc.id,
              ProductID: p.id,
              Size: size,
              PriceINR: v[loc.id]?.[size] ?? p.sizes?.[size]?.price ?? '',
              NewTotalStockDoz: invMap[key]?.physicalStock ?? 0,
              InStock: v.inStock !== false ? 'YES' : 'NO',
            })
          })
        })
      })

      const wb = XLSX.utils.book_new()
      const ws = XLSX.utils.json_to_sheet(rows)
      ws['!cols'] = [{ wch: 14 }, { wch: 14 }, { wch: 10 }, { wch: 14 }, { wch: 20 }, { wch: 10 }]
      XLSX.utils.book_append_sheet(wb, ws, 'BulkTemplate')
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet([
          { Rule: 'NewTotalStockDoz', Detail: 'Represents the NEW TOTAL physical stock in whole dozens (NOT an increment).' },
          { Rule: 'Blank Cells', Detail: 'Leave PriceINR, NewTotalStockDoz or InStock blank to keep the existing value unchanged.' },
          { Rule: 'InStock', Detail: 'Use YES or NO. Leave blank to keep current status.' },
        ]),
        'Instructions'
      )
      XLSX.writeFile(wb, `ratnasagar-bulk-template-${new Date().toISOString().slice(0, 10)}.xlsx`)
    } finally {
      setBusy(false)
    }
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setParseError('')
    setResultMsg('')
    setPreviewRows([])
    setFileName(file.name)
    setBusy(true)

    try {
      const XLSX = await import('xlsx')
      const buffer = await file.arrayBuffer()
      const wb = XLSX.read(buffer, { type: 'array' })
      const sheetName = wb.SheetNames[0]
      const rawRows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' })

      if (!rawRows.length) {
        setParseError('The uploaded file contains no data rows.')
        return
      }

      const validLocations = new Set(locationsService.getAll().map((l) => l.id))
      const validProducts = new Set(PRODUCTS.map((p) => p.id))
      const validSizes = new Set(MANGO_SIZES)
      const pricing = pricingService.getConfig()
      const invMap = inventoryService.getAllMap()

      const parsed = rawRows.map((r, idx) => {
        const location = String(r.Location || '').trim()
        const productId = String(r.ProductID || '').trim().toLowerCase()
        const sizeRaw = String(r.Size || '').trim()
        const size = MANGO_SIZES.find((s) => s.toLowerCase() === sizeRaw.toLowerCase()) || sizeRaw
        const errors = []

        if (!validLocations.has(location)) errors.push(`Unknown location "${location}"`)
        if (!validProducts.has(productId)) errors.push(`Unknown product "${productId}"`)
        if (!validSizes.has(size)) errors.push(`Invalid size "${sizeRaw}"`)

        const priceRaw = r.PriceINR
        const hasPrice = priceRaw !== '' && priceRaw !== null && priceRaw !== undefined
        const newPrice = hasPrice ? Number(priceRaw) : null
        if (hasPrice && (!Number.isFinite(newPrice) || newPrice <= 0)) {
          errors.push('PriceINR must be > 0')
        }

        const stockRaw = r.NewTotalStockDoz
        const hasStock = stockRaw !== '' && stockRaw !== null && stockRaw !== undefined
        const newStock = hasStock ? Number(stockRaw) : null
        if (hasStock && (!Number.isInteger(newStock) || newStock < 0)) {
          errors.push('NewTotalStockDoz must be a whole number >= 0')
        }

        const inStockRaw = String(r.InStock ?? '').trim().toUpperCase()
        let inStock = null
        if (inStockRaw !== '') {
          if (['YES', 'TRUE', '1'].includes(inStockRaw)) inStock = true
          else if (['NO', 'FALSE', '0'].includes(inStockRaw)) inStock = false
          else errors.push('InStock must be YES or NO')
        }

        const oldPrice = pricing.varieties?.[productId]?.[location]?.[size] ?? null
        const oldStock = invMap[`${location}_${productId}_${size}`]?.physicalStock ?? null
        const hasChange = hasPrice || hasStock || inStock !== null

        return {
          rowNum: idx + 2,
          location,
          productId,
          size,
          oldPrice,
          newPrice,
          oldStock,
          newStock,
          inStock,
          hasChange,
          errors,
          valid: errors.length === 0 && hasChange,
        }
      })

      setPreviewRows(parsed)
    } catch (err) {
      setParseError(`Failed to parse Excel file: ${err?.message || 'Unknown error'}`)
    } finally {
      setBusy(false)
    }
  }

  const validRows = previewRows.filter((r) => r.valid)
  const errorRows = previewRows.filter((r) => r.errors.length > 0)

  const handleConfirmApply = () => {
    if (validRows.length === 0) return
    const res = pricingService.applyBulkUpdates(validRows, admin)
    if (res.ok) {
      setResultMsg(`Applied ${validRows.length} row(s): ${res.pricesUpdated} price update(s) and ${res.stockUpdated} total stock update(s) saved & logged.`)
      setPreviewRows([])
      setFileName('')
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="type-eyebrow mb-1.5">Fixed-Format Excel Upload</p>
        <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
          Bulk price &amp; stock update.
        </h1>
        <p className="mt-2 max-w-[700px] text-[15.5px] text-[#66584D]">
          Download the fixed template, edit prices or <strong>new total stock</strong> (whole dozens), leave blank cells unchanged, and preview every diff before confirming.
        </p>
      </div>

      {/* Action Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#EBE7DC] text-[#6B3E26]">
            <Download size={22} />
          </div>
          <h2 className="mt-4 font-editorial-semi text-[24px] text-[#2C1A10]">
            1. Download template (.xlsx)
          </h2>
          <p className="mt-1.5 text-[14px] text-[#66584D]">
            Pre-filled with your current locations, varieties, prices, and physical stock in dozens.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={handleDownloadTemplate}
            className="btn-crate-outline mt-5 h-11 cursor-pointer px-5 text-[14px] disabled:opacity-50"
          >
            <FileSpreadsheet size={16} />
            <span>Download Excel template</span>
          </button>
        </div>

        <div className="rounded-[26px] border border-[#D6CEBF] bg-[#2C1A10] p-6 text-[#F6F3EC]">
          <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#3E2719] text-[#E8AB37]">
            <Upload size={22} />
          </div>
          <h2 className="mt-4 font-editorial-semi text-[24px] text-[#E8AB37]">
            2. Upload edited file (.xlsx)
          </h2>
          <p className="mt-1.5 text-[14px] text-[#CBBBA8]">
            Parsed securely in your browser. Nothing changes until you inspect the preview table and click confirm.
          </p>
          <label className="btn-gold mt-5 inline-flex h-11 cursor-pointer items-center gap-2 px-5 text-[14px]">
            <Upload size={16} />
            <span>{fileName ? `Replace (${fileName})` : 'Choose .xlsx file'}</span>
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {parseError && (
        <div role="alert" className="flex items-center gap-2.5 rounded-[16px] border border-[#9E2711]/30 bg-[#F4D8CC] px-5 py-3.5 text-[14px] font-semibold text-[#9E2711]">
          <AlertTriangle size={18} />
          <span>{parseError}</span>
        </div>
      )}

      {resultMsg && (
        <div role="status" className="flex items-center gap-2.5 rounded-[16px] border border-[#234B26]/25 bg-[#E1EAE0] px-5 py-3.5 text-[14.5px] font-semibold text-[#234B26]">
          <CheckCircle2 size={18} />
          <span>{resultMsg}</span>
        </div>
      )}

      {/* Preview Table */}
      {previewRows.length > 0 && (
        <section className="overflow-hidden rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] shadow-[0_12px_32px_rgba(44,26,16,0.06)]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D6CEBF] bg-[#EBE7DC]/70 px-6 py-4">
            <div>
              <h2 className="font-editorial-semi text-[24px] leading-none text-[#2C1A10]">
                Preview changes · {fileName}
              </h2>
              <p className="mt-1 text-[13.5px] text-[#66584D]">
                <strong className="text-[#234B26]">{validRows.length} valid</strong> ·{' '}
                <strong className="text-[#9E2711]">{errorRows.length} error(s)</strong> · Review carefully before confirming.
              </p>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => { setPreviewRows([]); setFileName('') }}
                className="btn-crate-outline h-10 cursor-pointer px-4 text-[13.5px]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={validRows.length === 0}
                onClick={handleConfirmApply}
                className="btn-gold h-10 cursor-pointer px-5 text-[13.5px] disabled:opacity-50"
              >
                <CheckCircle2 size={15} />
                <span>Confirm &amp; apply {validRows.length} row(s)</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-[#D6CEBF] bg-[#EBE7DC]/50 text-[12px] font-bold tracking-[0.04em] text-[#6B3E26] uppercase">
                  <th className="px-4 py-3">Row</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Price (Old → New)</th>
                  <th className="px-4 py-3">Total Stock (Old → New)</th>
                  <th className="px-4 py-3">Validation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D6CEBF]">
                {previewRows.map((row) => (
                  <tr key={row.rowNum} className={row.errors.length > 0 ? 'bg-[#F4D8CC]/35' : ''}>
                    <td className="px-4 py-3 font-semibold tabular-nums">#{row.rowNum}</td>
                    <td className="px-4 py-3">{row.location}</td>
                    <td className="px-4 py-3 font-semibold">{row.productId} · {row.size}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {row.newPrice === null
                        ? <span className="text-[#66584D]">No change ({row.oldPrice !== null ? formatINR(row.oldPrice) : '—'})</span>
                        : <span>{row.oldPrice !== null ? formatINR(row.oldPrice) : '—'} → <strong className="text-[#234B26]">{formatINR(row.newPrice)}</strong></span>}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {row.newStock === null
                        ? <span className="text-[#66584D]">No change ({row.oldStock ?? '—'})</span>
                        : <span>{row.oldStock ?? '—'} → <strong className="text-[#234B26]">{row.newStock} doz</strong></span>}
                    </td>
                    <td className="px-4 py-3">
                      {row.errors.length > 0 ? (
                        <span className="font-semibold text-[#9E2711]">{row.errors.join('; ')}</span>
                      ) : row.hasChange ? (
                        <span className="rounded-full bg-[#E1EAE0] px-2.5 py-0.5 text-[11.5px] font-bold text-[#234B26]">Ready</span>
                      ) : (
                        <span className="text-[#66584D]">Skipped (blank)</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
