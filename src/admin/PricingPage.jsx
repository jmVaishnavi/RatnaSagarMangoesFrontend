import { useCallback, useEffect, useState } from 'react'
import { Check, Percent, Plus, RotateCcw, Save } from 'lucide-react'
import { usePricing, applyDiscount } from '../context/PricingContext'
import { MANGO_SIZES, PRODUCTS, formatINR } from '../data/products'
import {
  adminFetchLocationCatalog,
  adminFetchLocations,
  adminFetchProducts,
  saveLocationCatalogItemCallable,
  updateLocationItemPricingCallable,
} from '../services/firestore/adminApi'
import { formatPaiseINR, paiseToRupees, rupeesToPaise } from '../utils/money'
import { useAdminAuth } from './AdminAuthContext'

function LivePricingPanel() {
  const [locations, setLocations] = useState([])
  const [selectedLoc, setSelectedLoc] = useState('')
  const [products, setProducts] = useState([])
  const [catalogItems, setCatalogItems] = useState([])
  const [priceEdits, setPriceEdits] = useState({})
  const [newItem, setNewItem] = useState({ catalogItemId: '', productId: '', varietyId: '' })
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const makeCatalogItemId = (productId, varietyLabel) => {
    const p = String(productId || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
    const v = String(varietyLabel || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
    return p && v ? `${p}_${v}` : p || ''
  }

  const loadAll = useCallback(async () => {
    const [lRes, pRes] = await Promise.all([adminFetchLocations(), adminFetchProducts()])
    if (lRes.ok) {
      setLocations(lRes.locations)
      const loc = selectedLoc || lRes.locations[0]?.id || ''
      if (!selectedLoc && loc) setSelectedLoc(loc)
      if (loc) {
        const cRes = await adminFetchLocationCatalog(loc)
        if (cRes.ok) setCatalogItems(cRes.items)
      }
    }
    if (pRes.ok) setProducts(pRes.products)
  }, [selectedLoc])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const flash = (msg) => {
    setError('')
    setToast(msg)
    setTimeout(() => setToast(''), 3200)
  }

  const handleCreateItem = async (e) => {
    e.preventDefault()
    if (!selectedLoc || !newItem.catalogItemId || !newItem.productId || !newItem.varietyId) {
      setError('Select location, product, variety, and enter a catalogItemId.')
      return
    }
    setBusy(true)
    const res = await saveLocationCatalogItemCallable({
      locationId: selectedLoc,
      catalogItemId: newItem.catalogItemId.trim(),
      productId: newItem.productId,
      varietyId: newItem.varietyId,
      isActive: false, // Backend requires items to be created inactive, priced, then activated
    })
    setBusy(false)
    if (!res.ok) { setError(res.error); return }
    setNewItem({ catalogItemId: '', productId: '', varietyId: '' })
    loadAll()
    flash('Created catalogue item (inactive). Set prices below, then activate.')
  }

  const handleSavePrice = async (item) => {
    const editKey = `${item.locationId}__${item.catalogItemId}`
    const draft = priceEdits[editKey] || {
      actual: paiseToRupees(item.actualPrice),
      discounted: paiseToRupees(item.discountedPrice),
    }
    const actualPaise = rupeesToPaise(draft.actual)
    const discountedPaise = rupeesToPaise(draft.discounted)
    if (actualPaise <= 0 || discountedPaise <= 0 || discountedPaise > actualPaise) {
      setError('Discounted price must be > 0 and <= actual price.')
      return
    }
    setBusy(true)
    const res = await updateLocationItemPricingCallable({
      locationId: item.locationId,
      catalogItemId: item.catalogItemId,
      actualPrice: actualPaise,
      discountedPrice: discountedPaise,
    })
    setBusy(false)
    if (!res.ok) { setError(res.error); return }
    loadAll()
    flash(`Saved live pricing for ${item.catalogItemId}.`)
  }

  const handleToggleActive = async (item) => {
    setBusy(true)
    const res = await saveLocationCatalogItemCallable({
      locationId: item.locationId,
      catalogItemId: item.catalogItemId,
      productId: item.productId,
      varietyId: item.varietyId,
      isActive: item.isActive !== true,
    })
    setBusy(false)
    if (!res.ok) { setError(res.error); return }
    loadAll()
    flash(`${item.catalogItemId} is now ${item.isActive !== true ? 'Active' : 'Inactive'}.`)
  }

  const selectedProductObj = products.find((p) => p.id === newItem.productId)

  return (
    <div className="space-y-7">
      <div>
        <p className="type-eyebrow mb-1.5">Live Backend Callables · Integer Paise</p>
        <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
          Location catalogue &amp; pricing.
        </h1>
        <p className="mt-2 text-[15.5px] text-[#66584D]">
          Create items via <code className="rounded bg-[#EBE7DC] px-1">saveLocationCatalogItem</code>, price via <code className="rounded bg-[#EBE7DC] px-1">updateLocationItemPricing</code> (INR converted to integer paise), then activate.
        </p>
      </div>

      {toast && <div role="status" className="flex items-center gap-2 rounded-[16px] border border-[#234B26]/25 bg-[#E1EAE0] px-5 py-3 text-[14px] font-semibold text-[#234B26]"><Check size={16} /><span>{toast}</span></div>}
      {error && <div role="alert" className="rounded-[16px] border border-[#9E2711]/30 bg-[#F4D8CC] px-5 py-3 text-[14px] font-semibold text-[#9E2711]">{error}</div>}

      <div className="flex flex-wrap gap-2">
        {locations.map((loc) => (
          <button
            key={loc.id}
            type="button"
            onClick={() => setSelectedLoc(loc.id)}
            className={`cursor-pointer rounded-full px-4 py-2 text-[13.5px] font-bold ${selectedLoc === loc.id ? 'bg-[#2C1A10] text-[#E8AB37]' : 'bg-[#F6F3EC] text-[#2C1A10] border border-[#D6CEBF]'}`}
          >
            {loc.name}
          </button>
        ))}
      </div>

      {selectedLoc && (
        <form onSubmit={handleCreateItem} className="space-y-3 rounded-[22px] border border-[#D6CEBF] bg-[#F6F3EC] p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#6B3E26]">1. Product</label>
              <select
                required
                value={newItem.productId}
                onChange={(e) => {
                  const prodId = e.target.value
                  const prodObj = products.find((p) => p.id === prodId)
                  const firstVar = prodObj?.varieties?.[0]
                  setNewItem({
                    productId: prodId,
                    varietyId: firstVar?.id || '',
                    catalogItemId: firstVar ? makeCatalogItemId(prodId, firstVar.label) : '',
                  })
                }}
                className="w-full rounded-[10px] border border-[#D6CEBF] bg-white px-3 py-2 text-[13.5px]"
              >
                <option value="">Select product</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#6B3E26]">2. Variety / Size</label>
              <select
                required
                value={newItem.varietyId}
                onChange={(e) => {
                  const vId = e.target.value
                  const vObj = selectedProductObj?.varieties?.find((v) => v.id === vId)
                  setNewItem((p) => ({
                    ...p,
                    varietyId: vId,
                    catalogItemId: makeCatalogItemId(p.productId, vObj?.label || vId),
                  }))
                }}
                className="w-full rounded-[10px] border border-[#D6CEBF] bg-white px-3 py-2 text-[13.5px]"
              >
                <option value="">Select variety</option>
                {(selectedProductObj?.varieties || []).map((v) => (
                  <option key={v.id} value={v.id}>{v.label}{v.weight ? ` (${v.weight})` : ''}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#6B3E26]">3. Auto SKU ID</label>
              <input type="text" required placeholder="alphonso_medium" value={newItem.catalogItemId} onChange={(e) => setNewItem((p) => ({ ...p, catalogItemId: e.target.value }))} className="w-full rounded-[10px] border border-[#D6CEBF] bg-white px-3 py-2 font-mono text-[13px]" />
            </div>
            <button type="submit" disabled={busy} className="btn-gold h-[40px] cursor-pointer px-4 text-[13.5px]"><Plus size={15} /><span>Add to location</span></button>
          </div>
          {products.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11.5px] font-bold text-[#6B3E26] uppercase">Not added yet:</span>
              {products.flatMap((p) =>
                (p.varieties || [])
                  .filter((v) => v.isActive !== false && !catalogItems.some((c) => c.productId === p.id && c.varietyId === v.id))
                  .map((v) => ({ product: p, variety: v, sku: makeCatalogItemId(p.id, v.label) }))
              ).length === 0 ? (
                <span className="text-[12px] text-[#234B26]">All active product varieties are already added to this location.</span>
              ) : (
                products.flatMap((p) =>
                  (p.varieties || [])
                    .filter((v) => v.isActive !== false && !catalogItems.some((c) => c.productId === p.id && c.varietyId === v.id))
                    .map((v) => {
                      const sku = makeCatalogItemId(p.id, v.label)
                      return (
                        <button
                          key={`${p.id}_${v.id}`}
                          type="button"
                          onClick={() => setNewItem({ productId: p.id, varietyId: v.id, catalogItemId: sku })}
                          className="cursor-pointer rounded-full border border-[#D6CEBF] bg-[#EBE7DC] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#2C1A10] hover:border-[#C97A16]"
                        >
                          + {p.name} · {v.label}
                        </button>
                      )
                    })
                )
              )}
            </div>
          )}
        </form>
      )}

      <div className="space-y-4">
        {catalogItems.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-[#B89572] bg-[#F6F3EC] p-10 text-center text-[14.5px] text-[#66584D]">
            No location catalogue items found for this location yet.
          </div>
        ) : (
          catalogItems.map((item) => {
            const editKey = `${item.locationId}__${item.catalogItemId}`
            const draft = priceEdits[editKey] || {
              actual: paiseToRupees(item.actualPrice),
              discounted: paiseToRupees(item.discountedPrice),
            }
            return (
              <div key={editKey} className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-[#D6CEBF] bg-[#F6F3EC] p-5">
                <div>
                  <p className="text-[12px] font-mono text-[#6B3E26]">{item.catalogItemId}</p>
                  <p className="text-[18px] font-bold text-[#2C1A10]">{item.productName} · {item.variantLabel}</p>
                  <p className="text-[12.5px] text-[#66584D]">
                    Stored: {item.actualPrice ? formatPaiseINR(item.actualPrice) : '—'} / {item.discountedPrice ? formatPaiseINR(item.discountedPrice) : '—'} · stock: {item.stockStatus || 'unset'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div>
                    <label className="mb-0.5 block text-[11px] font-semibold text-[#66584D]">Actual ₹</label>
                    <input type="number" min={1} placeholder="Actual ₹" value={draft.actual} onChange={(e) => setPriceEdits((p) => ({ ...p, [editKey]: { ...draft, actual: e.target.value } }))} className="w-24 rounded-[10px] border border-[#D6CEBF] bg-white px-2.5 py-1.5 text-[13.5px] font-semibold tabular-nums" />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[11px] font-semibold text-[#66584D]">Disc %</label>
                    <input
                      type="number"
                      min={0}
                      max={95}
                      placeholder="%"
                      value={
                        Number(draft.actual) > 0 && Number(draft.discounted) > 0 && Number(draft.discounted) <= Number(draft.actual)
                          ? Math.round(((Number(draft.actual) - Number(draft.discounted)) / Number(draft.actual)) * 100)
                          : ''
                      }
                      onChange={(e) => {
                        const pct = Math.max(0, Math.min(95, Number(e.target.value) || 0))
                        const act = Number(draft.actual) || 0
                        if (act > 0) {
                          const computed = Math.max(1, Math.round(act * (1 - pct / 100)))
                          setPriceEdits((p) => ({ ...p, [editKey]: { ...draft, discounted: String(computed) } }))
                        }
                      }}
                      className="w-16 rounded-[10px] border border-[#D6CEBF] bg-[#EBE7DC]/55 px-2 py-1.5 text-[13.5px] font-semibold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[11px] font-semibold text-[#66584D]">Selling ₹</label>
                    <input type="number" min={1} placeholder="Selling ₹" value={draft.discounted} onChange={(e) => setPriceEdits((p) => ({ ...p, [editKey]: { ...draft, discounted: e.target.value } }))} className="w-24 rounded-[10px] border border-[#D6CEBF] bg-white px-2.5 py-1.5 text-[13.5px] font-semibold tabular-nums" />
                  </div>
                  <button type="button" disabled={busy} onClick={() => handleSavePrice(item)} className="btn-gold mt-4 h-9 cursor-pointer px-4 text-[13px]"><Save size={13} /><span>Save price</span></button>
                  <button type="button" disabled={busy} onClick={() => handleToggleActive(item)} className={`mt-4 cursor-pointer rounded-full px-3.5 py-1.5 text-[12px] font-bold ${item.isActive ? 'bg-[#E1EAE0] text-[#234B26]' : 'bg-[#F4D8CC] text-[#9E2711]'}`}>
                    {item.isActive ? 'Active' : 'Inactive'}
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

export default function PricingPage() {
  const { isFirebaseAdmin } = useAdminAuth()
  const { config, savePricing, resetPricing } = usePricing()
  const [draft, setDraft] = useState(config)
  const [savedBanner, setSavedBanner] = useState('')

  useEffect(() => { setDraft(config) }, [config])

  if (isFirebaseAdmin) {
    return <LivePricingPanel />
  }

  const updatePrice = (varietyId, city, size, val) => {
    const num = Math.max(0, Math.round(Number(val) || 0))
    setDraft((prev) => ({
      ...prev,
      varieties: { ...prev.varieties, [varietyId]: { ...prev.varieties[varietyId], [city]: { ...prev.varieties[varietyId][city], [size]: num } } },
    }))
  }

  const toggleStock = (varietyId) => {
    setDraft((prev) => ({
      ...prev,
      varieties: { ...prev.varieties, [varietyId]: { ...prev.varieties[varietyId], inStock: prev.varieties[varietyId].inStock === false } },
    }))
  }

  const handleSave = async () => {
    const res = await savePricing(draft)
    if (res.ok) {
      setSavedBanner('Saved! New mango prices and discount percentage are now live on the local storefront.')
      setTimeout(() => setSavedBanner(''), 3500)
    }
  }

  const handleReset = async () => {
    const res = await resetPricing()
    if (res.ok) {
      setSavedBanner('Reset to default RatnaSagar orchard prices.')
      setTimeout(() => setSavedBanner(''), 3000)
    }
  }

  const samplePreview = applyDiscount(draft.varieties?.alphonso?.Pune?.Medium ?? 750, draft)

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-eyebrow mb-1.5">Local Storefront Pricing</p>
          <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">Prices &amp; discounts.</h1>
        </div>
        <div className="flex gap-2.5">
          <button type="button" onClick={handleReset} className="btn-crate-outline h-11 cursor-pointer px-4 text-[14px]"><RotateCcw size={15} /><span>Reset</span></button>
          <button type="button" onClick={handleSave} className="btn-gold h-11 cursor-pointer px-6 text-[15px]"><Save size={16} /><span>Save</span></button>
        </div>
      </div>

      {savedBanner && <div role="status" className="flex items-center gap-2 rounded-[16px] bg-[#E1EAE0] px-5 py-3 text-[14px] font-semibold text-[#234B26]"><Check size={18} /><span>{savedBanner}</span></div>}

      <section className="rounded-[28px] bg-[#2C1A10] p-6 text-[#F6F3EC] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-[#E8AB37]"><Percent size={18} /><span className="font-bold uppercase">Global Discount</span></div>
          <button type="button" onClick={() => setDraft((p) => ({ ...p, discountActive: !p.discountActive }))} className={`cursor-pointer rounded-full px-5 py-2 text-[14px] font-bold ${draft.discountActive ? 'bg-[#E8AB37] text-[#2C1A10]' : 'bg-[#382215] text-[#CBBBA8]'}`}>
            {draft.discountActive ? 'ACTIVE' : 'OFF'}
          </button>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-6">
          <input type="range" min={0} max={50} value={draft.discountPercent} onChange={(e) => setDraft((p) => ({ ...p, discountPercent: Number(e.target.value) }))} className="yaji-slider max-w-[300px]" />
          <span className="font-editorial-semi text-[28px] text-[#E8AB37]">{draft.discountPercent}% · {formatINR(samplePreview.final)}</span>
        </div>
      </section>

      <div className="space-y-6">
        {PRODUCTS.map((product) => {
          const v = draft.varieties?.[product.id]
          if (!v) return null
          return (
            <section key={product.id} className="overflow-hidden rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC]">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D6CEBF] bg-[#EBE7DC]/70 px-6 py-4">
                <h3 className="font-editorial-semi text-[26px]">{product.name}</h3>
                <button type="button" onClick={() => toggleStock(product.id)} className={`cursor-pointer rounded-full px-4 py-1.5 text-[13px] font-bold ${v.inStock !== false ? 'bg-[#E1EAE0] text-[#234B26]' : 'bg-[#F4D8CC] text-[#9E2711]'}`}>
                  {v.inStock !== false ? 'In Stock' : 'Sold Out'}
                </button>
              </div>
              <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-2">
                {['Pune', 'Bangalore'].map((city) => (
                  <div key={city} className="grid grid-cols-3 gap-3 rounded-[18px] border border-[#D6CEBF] bg-[#EBE7DC]/45 p-4">
                    {MANGO_SIZES.map((sz) => (
                      <div key={sz}>
                        <label className="block text-[12px] font-semibold">{city} · {sz}</label>
                        <input type="number" min={0} value={v[city]?.[sz] ?? 0} onChange={(e) => updatePrice(product.id, city, sz, e.target.value)} className="mt-1 w-full rounded-[10px] border border-[#D6CEBF] bg-white px-2.5 py-1.5 font-semibold tabular-nums" />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
