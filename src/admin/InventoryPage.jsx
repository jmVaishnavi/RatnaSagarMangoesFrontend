import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Boxes, Check, RefreshCw, Save } from 'lucide-react'
import {
  inventoryService,
  locationsService,
  STORE_UPDATE_EVENT,
} from '../services/firebaseService'
import { PRODUCTS } from '../data/products'
import { useAdminAuth } from './AdminAuthContext'

export default function InventoryPage() {
  const { admin } = useAdminAuth()
  const [locations, setLocations] = useState([])
  const [locFilter, setLocFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [items, setItems] = useState([])
  const [edits, setEdits] = useState({})
  const [reasonMap, setReasonMap] = useState({})
  const [toast, setToast] = useState('')

  const loadData = useCallback(() => {
    setLocations(locationsService.getAll())
    setItems(inventoryService.getAllList('all'))
  }, [])

  useEffect(() => {
    loadData()
    window.addEventListener(STORE_UPDATE_EVENT, loadData)
    return () => window.removeEventListener(STORE_UPDATE_EVENT, loadData)
  }, [loadData])

  const productMap = useMemo(() => {
    const m = {}
    PRODUCTS.forEach((p) => { m[p.id] = p })
    return m
  }, [])

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (locFilter !== 'all' && item.locationId !== locFilter) return false
      if (statusFilter === 'low' && !item.isLowStock) return false
      if (statusFilter === 'out' && !item.isOutOfStock) return false
      return true
    })
  }, [items, locFilter, statusFilter])

  const summary = useMemo(() => {
    const totalPhysical = items.reduce((s, i) => s + i.physicalStock, 0)
    const totalReserved = items.reduce((s, i) => s + i.reservedStock, 0)
    const totalAvailable = items.reduce((s, i) => s + i.availableStock, 0)
    const lowCount = items.filter((i) => i.isLowStock).length
    const outCount = items.filter((i) => i.isOutOfStock).length
    return { totalPhysical, totalReserved, totalAvailable, lowCount, outCount }
  }, [items])

  const getDraft = (item) =>
    edits[item.catalogItemId] || {
      physicalStock: item.physicalStock,
      lowStockThreshold: item.lowStockThreshold,
      isActive: item.isActive !== false,
    }

  const updateDraft = (id, patch, item) => {
    setEdits((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || getDraft(item)), ...patch },
    }))
  }

  const handleSaveRow = (item) => {
    const draft = getDraft(item)
    const reason = (reasonMap[item.catalogItemId] || '').trim() || 'Manual stock adjustment'
    const res = inventoryService.updateItem({
      locationId: item.locationId,
      productId: item.productId,
      size: item.size,
      newTotalStock: Math.max(0, Math.floor(Number(draft.physicalStock) || 0)),
      lowStockThreshold: Math.max(0, Math.floor(Number(draft.lowStockThreshold) || 0)),
      isActive: draft.isActive,
      reason,
      actor: admin,
    })
    if (res.ok) {
      setEdits((prev) => {
        const next = { ...prev }
        delete next[item.catalogItemId]
        return next
      })
      setReasonMap((prev) => ({ ...prev, [item.catalogItemId]: '' }))
      loadData()
      setToast(`Updated ${item.locationId} · ${productMap[item.productId]?.name || item.productId} (${item.size}) to ${draft.physicalStock} doz.`)
      setTimeout(() => setToast(''), 3000)
    }
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-eyebrow mb-1.5">Stock Operations · Whole Dozens</p>
          <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
            Inventory by location.
          </h1>
          <p className="mt-2 text-[15.5px] text-[#66584D]">
            Track physical total stock, reserved stock, and available stock independently per location. Setting stock saves the new <strong>total</strong> physical dozens.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          className="btn-crate-outline h-11 cursor-pointer px-4 text-[14px]"
        >
          <RefreshCw size={15} />
          <span>Refresh</span>
        </button>
      </div>

      {toast && (
        <div role="status" className="flex items-center gap-2 rounded-[16px] border border-[#234B26]/25 bg-[#E1EAE0] px-5 py-3 text-[14px] font-semibold text-[#234B26]">
          <Check size={16} />
          <span>{toast}</span>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-[20px] border border-[#D6CEBF] bg-[#F6F3EC] p-4">
          <p className="text-[12.5px] font-semibold text-[#66584D]">Physical Total</p>
          <p className="mt-1 font-editorial text-[30px] leading-none text-[#2C1A10] tabular-nums">{summary.totalPhysical}</p>
          <p className="mt-1 text-[11.5px] text-[#6B3E26]">dozens</p>
        </div>
        <div className="rounded-[20px] border border-[#D6CEBF] bg-[#F6F3EC] p-4">
          <p className="text-[12.5px] font-semibold text-[#66584D]">Reserved</p>
          <p className="mt-1 font-editorial text-[30px] leading-none text-[#8C5208] tabular-nums">{summary.totalReserved}</p>
          <p className="mt-1 text-[11.5px] text-[#6B3E26]">held checkouts</p>
        </div>
        <div className="rounded-[20px] border border-[#D6CEBF] bg-[#F6F3EC] p-4">
          <p className="text-[12.5px] font-semibold text-[#66584D]">Available</p>
          <p className="mt-1 font-editorial text-[30px] leading-none text-[#234B26] tabular-nums">{summary.totalAvailable}</p>
          <p className="mt-1 text-[11.5px] text-[#6B3E26]">sellable now</p>
        </div>
        <div className="rounded-[20px] border border-[#E8AB37]/50 bg-[#FEF3D6]/75 p-4">
          <p className="text-[12.5px] font-semibold text-[#8C5208]">Low Stock</p>
          <p className="mt-1 font-editorial text-[30px] leading-none text-[#8C5208] tabular-nums">{summary.lowCount}</p>
          <p className="mt-1 text-[11.5px] text-[#6B3E26]">SKUs ≤ threshold</p>
        </div>
        <div className="rounded-[20px] border border-[#9E2711]/30 bg-[#F4D8CC]/55 p-4">
          <p className="text-[12.5px] font-semibold text-[#9E2711]">Out of Stock</p>
          <p className="mt-1 font-editorial text-[30px] leading-none text-[#9E2711] tabular-nums">{summary.outCount}</p>
          <p className="mt-1 text-[11.5px] text-[#6B3E26]">needs restock</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-[#D6CEBF] bg-[#F6F3EC] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLocFilter('all')}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${
              locFilter === 'all' ? 'bg-[#2C1A10] text-[#E8AB37]' : 'bg-[#EBE7DC] text-[#2C1A10]'
            }`}
          >
            All locations
          </button>
          {locations.map((loc) => (
            <button
              key={loc.id}
              type="button"
              onClick={() => setLocFilter(loc.id)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${
                locFilter === loc.id ? 'bg-[#2C1A10] text-[#E8AB37]' : 'bg-[#EBE7DC] text-[#2C1A10]'
              }`}
            >
              {loc.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All status' },
            { id: 'low', label: 'Low stock only' },
            { id: 'out', label: 'Out of stock' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${
                statusFilter === f.id
                  ? 'bg-[#C97A16] text-white'
                  : 'border border-[#D6CEBF] bg-white text-[#2C1A10]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] shadow-[0_10px_30px_rgba(44,26,16,0.05)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-[#D6CEBF] bg-[#EBE7DC]/70 text-[12px] font-bold tracking-[0.05em] text-[#6B3E26] uppercase">
                <th className="px-5 py-3.5">Location</th>
                <th className="px-4 py-3.5">Variety &amp; Size</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Physical (Doz)</th>
                <th className="px-4 py-3.5">Reserved</th>
                <th className="px-4 py-3.5">Available</th>
                <th className="px-4 py-3.5">Low Alert</th>
                <th className="px-4 py-3.5">Reason</th>
                <th className="px-5 py-3.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D6CEBF]">
              {filtered.map((item) => {
                const draft = getDraft(item)
                const isDirty = Boolean(edits[item.catalogItemId])
                const prod = productMap[item.productId]
                const availPreview = Math.max(0, (Number(draft.physicalStock) || 0) - item.reservedStock)

                return (
                  <tr key={item.catalogItemId} className="hover:bg-[#EBE7DC]/35">
                    <td className="px-5 py-3.5 font-semibold text-[#6B3E26]">
                      {item.locationId}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#2C1A10]">
                        {prod?.name || item.productId} · {item.size}
                      </p>
                      <p className="text-[11.5px] text-[#66584D]">{item.catalogItemId}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => updateDraft(item.catalogItemId, { isActive: !draft.isActive }, item)}
                        className={`cursor-pointer rounded-full px-2.5 py-1 text-[11.5px] font-bold ${
                          !draft.isActive || availPreview === 0
                            ? 'bg-[#F4D8CC] text-[#9E2711]'
                            : availPreview <= Number(draft.lowStockThreshold)
                              ? 'bg-[#FEF3D6] text-[#8C5208]'
                              : 'bg-[#E1EAE0] text-[#234B26]'
                        }`}
                      >
                        {!draft.isActive
                          ? 'Paused'
                          : availPreview === 0
                            ? 'Out'
                            : availPreview <= Number(draft.lowStockThreshold)
                              ? 'Low'
                              : 'In Stock'}
                      </button>
                    </td>
                    <td className="px-4 py-3.5">
                      <input
                        type="number"
                        min={0}
                        step={1}
                        aria-label={`Physical stock for ${item.catalogItemId}`}
                        value={draft.physicalStock}
                        onChange={(e) =>
                          updateDraft(item.catalogItemId, { physicalStock: Math.max(0, Math.floor(Number(e.target.value) || 0)) }, item)
                        }
                        className="w-20 rounded-[10px] border border-[#D6CEBF] bg-white px-2.5 py-1.5 text-[14px] font-semibold tabular-nums focus:border-[#C97A16] focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums text-[#8C5208]">
                      {item.reservedStock}
                    </td>
                    <td className="px-4 py-3.5 font-bold tabular-nums text-[#234B26]">
                      {availPreview}
                      {availPreview <= Number(draft.lowStockThreshold) && availPreview > 0 && (
                        <AlertTriangle size={13} className="ml-1 inline text-[#C97A16]" />
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <input
                        type="number"
                        min={0}
                        step={1}
                        aria-label={`Low stock threshold for ${item.catalogItemId}`}
                        value={draft.lowStockThreshold}
                        onChange={(e) =>
                          updateDraft(item.catalogItemId, { lowStockThreshold: Math.max(0, Math.floor(Number(e.target.value) || 0)) }, item)
                        }
                        className="w-16 rounded-[10px] border border-[#D6CEBF] bg-white px-2 py-1.5 text-[13.5px] tabular-nums focus:border-[#C97A16] focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <input
                        type="text"
                        placeholder="e.g. Fresh harvest"
                        value={reasonMap[item.catalogItemId] || ''}
                        onChange={(e) =>
                          setReasonMap((prev) => ({ ...prev, [item.catalogItemId]: e.target.value }))
                        }
                        className="w-36 rounded-[10px] border border-[#D6CEBF] bg-white px-2.5 py-1.5 text-[12.5px] focus:border-[#C97A16] focus:outline-none"
                      />
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSaveRow(item)}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3.5 py-1.5 text-[12.5px] font-bold transition-colors ${
                          isDirty
                            ? 'bg-[#E8AB37] text-[#2C1A10]'
                            : 'border border-[#D6CEBF] bg-white text-[#6B3E26] hover:border-[#2C1A10]'
                        }`}
                      >
                        <Save size={13} />
                        <span>Save</span>
                      </button>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-[#66584D]">
                    <Boxes size={28} className="mx-auto mb-2 text-[#B89572]" />
                    No inventory items match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
