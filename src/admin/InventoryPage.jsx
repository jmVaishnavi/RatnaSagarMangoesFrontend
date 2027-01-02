import { useCallback, useEffect, useMemo, useState } from 'react'
import { Boxes, Check, Plus, RefreshCw, Save, Settings } from 'lucide-react'
import { inventoryService, locationsService, STORE_UPDATE_EVENT } from '../services/firebaseService'
import {
  addInventoryStockCallable,
  adminFetchLocationCatalog,
  adminFetchLocationInventory,
  adminFetchLocations,
  initializeInventoryCallable,
  setInventoryStockCallable,
  updateInventorySettingsCallable,
} from '../services/firestore/adminApi'
import { useAdminAuth } from './AdminAuthContext'

export default function InventoryPage() {
  const { admin, isFirebaseAdmin } = useAdminAuth()
  const [locations, setLocations] = useState([])
  const [selectedLoc, setSelectedLoc] = useState('')
  const [catalogItems, setCatalogItems] = useState([])
  const [items, setItems] = useState([])
  const [qtyInputs, setQtyInputs] = useState({})
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [initForm, setInitForm] = useState({ catalogItemId: '', customCatalogItemId: '', lowStockThreshold: 15 })

  const loadData = useCallback(async () => {
    if (isFirebaseAdmin) {
      const locRes = await adminFetchLocations()
      if (locRes.ok) {
        setLocations(locRes.locations)
        const activeLoc = selectedLoc || locRes.locations[0]?.id || ''
        if (!selectedLoc && activeLoc) setSelectedLoc(activeLoc)
        if (activeLoc) {
          const [invRes, catRes] = await Promise.all([
            adminFetchLocationInventory(activeLoc),
            adminFetchLocationCatalog(activeLoc),
          ])
          if (invRes.ok) setItems(invRes.items)
          if (catRes.ok) setCatalogItems(catRes.items)
        }
      }
      return
    }
    const locs = locationsService.getAll()
    setLocations(locs)
    setItems(inventoryService.getAllList(selectedLoc || 'all'))
  }, [isFirebaseAdmin, selectedLoc])

  useEffect(() => {
    loadData()
    window.addEventListener(STORE_UPDATE_EVENT, loadData)
    return () => window.removeEventListener(STORE_UPDATE_EVENT, loadData)
  }, [loadData])

  const flash = (msg) => {
    setError('')
    setToast(msg)
    setTimeout(() => setToast(''), 3200)
  }

  const summary = useMemo(() => {
    const total = items.reduce((s, i) => s + (i.totalStock ?? i.physicalStock ?? 0), 0)
    const reserved = items.reduce((s, i) => s + (i.reservedStock || 0), 0)
    const available = items.reduce((s, i) => s + (i.availableStock || 0), 0)
    return { total, reserved, available }
  }, [items])

  const handleAddStock = async (item) => {
    const raw = Number(qtyInputs[`add_${item.catalogItemId}`])
    if (!Number.isInteger(raw) || raw < 0) { setError('Enter a non-negative whole dozen count to add.'); return }
    setBusy(true)
    if (isFirebaseAdmin) {
      const res = await addInventoryStockCallable({ locationId: item.locationId, catalogItemId: item.catalogItemId, quantityToAdd: raw })
      setBusy(false)
      if (!res.ok) { setError(res.error); return }
      setQtyInputs((p) => ({ ...p, [`add_${item.catalogItemId}`]: '' }))
      loadData()
      flash(`Added +${raw} doz to ${item.catalogItemId}.`)
      return
    }
    inventoryService.updateItem({ locationId: item.locationId, productId: item.productId, size: item.size, newTotalStock: (item.physicalStock || 0) + raw, reason: 'Add Stock', actor: admin })
    setBusy(false)
    loadData()
    flash(`Added +${raw} doz.`)
  }

  const handleSetStock = async (item) => {
    const raw = Number(qtyInputs[`set_${item.catalogItemId}`])
    if (!Number.isInteger(raw) || raw < 0) { setError('Enter a valid whole dozen total.'); return }
    if (raw < (item.reservedStock || 0)) {
      setError(`Cannot set total stock (${raw}) below reserved stock (${item.reservedStock}).`)
      return
    }
    if (!window.confirm(`Replace total physical stock for ${item.catalogItemId} with ${raw} dozen? Reserved (${item.reservedStock}) stays protected.`)) return
    setBusy(true)
    if (isFirebaseAdmin) {
      const res = await setInventoryStockCallable({ locationId: item.locationId, catalogItemId: item.catalogItemId, newStock: raw })
      setBusy(false)
      if (!res.ok) { setError(res.error); return }
      setQtyInputs((p) => ({ ...p, [`set_${item.catalogItemId}`]: '' }))
      loadData()
      flash(`Set total stock for ${item.catalogItemId} to ${raw} doz.`)
      return
    }
    inventoryService.updateItem({ locationId: item.locationId, productId: item.productId, size: item.size, newTotalStock: raw, reason: 'Set Stock', actor: admin })
    setBusy(false)
    loadData()
    flash(`Set stock to ${raw} doz.`)
  }

  const handleUpdateSettings = async (item) => {
    const threshold = Math.max(0, Math.floor(Number(qtyInputs[`thr_${item.catalogItemId}`] ?? item.lowStockThreshold) || 0))
    const isActive = item.isActive !== false
    if (!isFirebaseAdmin) return
    setBusy(true)
    const res = await updateInventorySettingsCallable({
      locationId: item.locationId,
      catalogItemId: item.catalogItemId,
      lowStockThreshold: threshold,
      isActive: !isActive,
    })
    setBusy(false)
    if (!res.ok) { setError(res.error); return }
    loadData()
    flash(`Updated settings for ${item.catalogItemId}.`)
  }

  const uninitializedCatalogItems = useMemo(
    () => catalogItems.filter((c) => !items.some((inv) => inv.catalogItemId === c.catalogItemId)),
    [catalogItems, items]
  )

  const handleInit = async (e) => {
    e.preventDefault()
    const targetSku =
      initForm.catalogItemId === '__custom__'
        ? initForm.customCatalogItemId.trim()
        : initForm.catalogItemId.trim()
    if (!selectedLoc || !targetSku) return
    setBusy(true)
    const res = await initializeInventoryCallable({
      locationId: selectedLoc,
      catalogItemId: targetSku,
      lowStockThreshold: Math.max(0, Math.floor(Number(initForm.lowStockThreshold) || 0)),
    })
    setBusy(false)
    if (!res.ok) { setError(res.error); return }
    setInitForm({ catalogItemId: '', customCatalogItemId: '', lowStockThreshold: 15 })
    loadData()
    flash(`Initialized inventory for ${targetSku}.`)
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-eyebrow mb-1.5">Stock Operations · Whole Dozens</p>
          <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
            Inventory (Total / Available / Reserved).
          </h1>
          <p className="mt-2 text-[15.5px] text-[#66584D]">
            Use <strong>Add Stock</strong> for incoming crates and <strong>Set Stock</strong> to correct physical total (cannot go below reserved stock).
          </p>
        </div>
        <button type="button" onClick={loadData} className="btn-crate-outline h-11 cursor-pointer px-4 text-[14px]">
          <RefreshCw size={15} /><span>Refresh</span>
        </button>
      </div>

      {toast && <div role="status" className="flex items-center gap-2 rounded-[16px] border border-[#234B26]/25 bg-[#E1EAE0] px-5 py-3 text-[14px] font-semibold text-[#234B26]"><Check size={16} /><span>{toast}</span></div>}
      {error && <div role="alert" className="rounded-[16px] border border-[#9E2711]/30 bg-[#F4D8CC] px-5 py-3 text-[14px] font-semibold text-[#9E2711]">{error}</div>}

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-[20px] border border-[#D6CEBF] bg-[#F6F3EC] p-4">
          <p className="text-[12.5px] font-semibold text-[#66584D]">Total Physical Stock</p>
          <p className="mt-1 font-editorial text-[30px] text-[#2C1A10] tabular-nums">{summary.total}</p>
        </div>
        <div className="rounded-[20px] border border-[#D6CEBF] bg-[#F6F3EC] p-4">
          <p className="text-[12.5px] font-semibold text-[#66584D]">Available Stock</p>
          <p className="mt-1 font-editorial text-[30px] text-[#234B26] tabular-nums">{summary.available}</p>
        </div>
        <div className="rounded-[20px] border border-[#D6CEBF] bg-[#F6F3EC] p-4">
          <p className="text-[12.5px] font-semibold text-[#66584D]">Reserved Stock</p>
          <p className="mt-1 font-editorial text-[30px] text-[#8C5208] tabular-nums">{summary.reserved}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-[20px] border border-[#D6CEBF] bg-[#F6F3EC] p-4">
        {locations.map((loc) => (
          <button
            key={loc.id}
            type="button"
            onClick={() => setSelectedLoc(loc.id)}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-[13.5px] font-semibold ${
              selectedLoc === loc.id ? 'bg-[#2C1A10] text-[#E8AB37]' : 'bg-[#EBE7DC] text-[#2C1A10]'
            }`}
          >
            {loc.name}
          </button>
        ))}
      </div>

      {isFirebaseAdmin && selectedLoc && (
        <form onSubmit={handleInit} className="grid grid-cols-1 gap-3 rounded-[20px] border border-[#D6CEBF] bg-[#F6F3EC] p-4 sm:grid-cols-4 sm:items-end">
          <div className="sm:col-span-2 space-y-2">
            <label className="block text-[12px] font-semibold text-[#6B3E26]">Initialize SKU from Prices catalogue</label>
            <select
              required={initForm.catalogItemId !== '__custom__'}
              value={initForm.catalogItemId}
              onChange={(e) => setInitForm((p) => ({ ...p, catalogItemId: e.target.value }))}
              className="w-full rounded-[10px] border border-[#D6CEBF] bg-white px-3 py-2 text-[13.5px]"
            >
              <option value="">
                {uninitializedCatalogItems.length > 0
                  ? 'Select uninitialized SKU...'
                  : 'All catalogue SKUs initialized (or enter custom)'}
              </option>
              {uninitializedCatalogItems.map((c) => (
                <option key={c.catalogItemId} value={c.catalogItemId}>
                  {c.productName || c.productId} · {c.variantLabel || c.varietyId} ({c.catalogItemId})
                </option>
              ))}
              <option value="__custom__">Enter custom SKU ID...</option>
            </select>
            {initForm.catalogItemId === '__custom__' && (
              <input
                type="text"
                required
                placeholder="e.g. alphonso_medium"
                value={initForm.customCatalogItemId}
                onChange={(e) => setInitForm((p) => ({ ...p, customCatalogItemId: e.target.value }))}
                className="w-full rounded-[10px] border border-[#D6CEBF] bg-white px-3 py-2 font-mono text-[13px]"
              />
            )}
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-[#6B3E26]">Low stock alert threshold</label>
            <input type="number" min={0} placeholder="Low threshold" value={initForm.lowStockThreshold} onChange={(e) => setInitForm((p) => ({ ...p, lowStockThreshold: e.target.value }))} className="w-full rounded-[10px] border border-[#D6CEBF] bg-white px-3 py-2 text-[13.5px]" />
          </div>
          <button type="submit" disabled={busy} className="btn-gold h-[40px] cursor-pointer px-4 text-[13px]"><Plus size={14} /><span>Initialize SKU</span></button>
        </form>
      )}

      <div className="overflow-hidden rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-[#D6CEBF] bg-[#EBE7DC]/70 text-[12px] font-bold tracking-[0.04em] text-[#6B3E26] uppercase">
                <th className="px-5 py-3">SKU</th>
                <th className="px-3 py-3">Total</th>
                <th className="px-3 py-3">Available</th>
                <th className="px-3 py-3">Reserved</th>
                <th className="px-3 py-3">Add Stock</th>
                <th className="px-3 py-3">Set Total</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D6CEBF]">
              {items.length === 0 ? (
                <tr><td colSpan={7} className="p-10 text-center text-[#66584D]"><Boxes size={24} className="mx-auto mb-2 text-[#B89572]" />No inventory records yet for this location.</td></tr>
              ) : (
                items.map((item) => {
                  const cat = catalogItems.find((c) => c.catalogItemId === item.catalogItemId)
                  const friendlyName = cat ? `${cat.productName || cat.productId} · ${cat.variantLabel || ''}` : item.catalogItemId
                  return (
                  <tr key={item.catalogItemId}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-[#2C1A10]">{friendlyName}</p>
                      {cat && <p className="font-mono text-[11.5px] text-[#66584D]">{item.catalogItemId}</p>}
                    </td>
                    <td className="px-3 py-3 font-bold tabular-nums">{item.totalStock ?? item.physicalStock}</td>
                    <td className="px-3 py-3 font-bold tabular-nums text-[#234B26]">{item.availableStock}</td>
                    <td className="px-3 py-3 font-semibold tabular-nums text-[#8C5208]">{item.reservedStock}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5">
                        <input type="number" min={0} step={1} placeholder="+ doz" value={qtyInputs[`add_${item.catalogItemId}`] || ''} onChange={(e) => setQtyInputs((p) => ({ ...p, [`add_${item.catalogItemId}`]: e.target.value }))} className="w-16 rounded-[8px] border border-[#D6CEBF] bg-white px-2 py-1 text-[13px]" />
                        <button type="button" disabled={busy} onClick={() => handleAddStock(item)} className="cursor-pointer rounded-full bg-[#E1EAE0] px-2.5 py-1 text-[12px] font-bold text-[#234B26]"><Plus size={12} className="inline" /> Add</button>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5">
                        <input type="number" min={0} step={1} placeholder="new tot" value={qtyInputs[`set_${item.catalogItemId}`] || ''} onChange={(e) => setQtyInputs((p) => ({ ...p, [`set_${item.catalogItemId}`]: e.target.value }))} className="w-16 rounded-[8px] border border-[#D6CEBF] bg-white px-2 py-1 text-[13px]" />
                        <button type="button" disabled={busy} onClick={() => handleSetStock(item)} className="cursor-pointer rounded-full border border-[#6B3E26] px-2.5 py-1 text-[12px] font-bold text-[#6B3E26]"><Save size={12} className="inline" /> Set</button>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <button type="button" disabled={busy || !isFirebaseAdmin} onClick={() => handleUpdateSettings(item)} className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[11.5px] font-bold ${item.isActive !== false ? 'bg-[#E1EAE0] text-[#234B26]' : 'bg-[#F4D8CC] text-[#9E2711]'}`}>
                        <Settings size={11} /><span>{item.isActive !== false ? 'Active' : 'Paused'}</span>
                      </button>
                    </td>
                  </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
