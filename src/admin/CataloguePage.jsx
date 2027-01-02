import { useCallback, useEffect, useState } from 'react'
import { Check, EyeOff, ImagePlus, Layers, Plus, Power, Save, Sparkles, Trash2 } from 'lucide-react'
import { catalogueService, STORE_UPDATE_EVENT } from '../services/firebaseService'
import {
  adminFetchProducts,
  adminSaveProductDirect,
  adminSaveVarietyDirect,
  uploadProductImageToStorage,
} from '../services/firestore/adminApi'
import { resolveProductImageUrl } from '../services/firestore/catalogueApi'
import { PRODUCTS } from '../data/products'
import { useAdminAuth } from './AdminAuthContext'

const PRODUCT_PRESETS = [
  { id: 'alphonso', name: 'Alphonso', origin: 'Ratnagiri, Maharashtra', description: 'GI-tagged Ratnagiri Hapus, hay-ripened without calcium carbide.' },
  { id: 'pairi', name: 'Pairi', origin: 'Konkan Coast, Maharashtra', description: 'Juicy, sweet-tart traditional Konkan Pairi ideal for rich aamras.' },
  { id: 'devgad', name: 'Devgad', origin: 'Devgad, Sindhudurg', description: 'Coastal thin-skinned Devgad Alphonso with deep saffron pulp.' },
]

const VARIETY_PRESETS = [
  { key: 'small', label: 'Small', weight: '150–180 g', description: 'Everyday sweet table size · 12 fruits' },
  { key: 'medium', label: 'Medium', weight: '180–210 g', description: 'Classic family box size · 12 fruits' },
  { key: 'large', label: 'Large', weight: '210–230 g', description: 'Premium gifting grade · 12 fruits' },
  { key: 'king', label: 'King Size', weight: '230–270 g', description: 'Hand-selected jumbo fruits · 12 fruits' },
]

const DEFAULT_IMG_MAP = PRODUCTS.reduce((acc, p) => {
  acc[p.id] = p.image
  return acc
}, {})

export default function CataloguePage() {
  const { admin, isFirebaseAdmin } = useAdminAuth()
  const [products, setProducts] = useState([])
  const [drafts, setDrafts] = useState({})
  const [resolvedImgs, setResolvedImgs] = useState({})
  const [uploadPct, setUploadPct] = useState({})
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [newProd, setNewProd] = useState({ id: '', name: '', slug: '', origin: '', description: '' })

  const loadData = useCallback(async () => {
    if (isFirebaseAdmin) {
      const res = await adminFetchProducts()
      if (res.ok) {
        setProducts(res.products)
        const nextDrafts = {}
        const imgMap = {}
        await Promise.all(
          res.products.map(async (p) => {
            nextDrafts[p.id] = {
              ...p,
              imagePaths: Array.isArray(p.imagePaths) ? p.imagePaths : [],
              imagePath: Array.isArray(p.imagePaths) && p.imagePaths[0] ? p.imagePaths[0] : '',
              varieties: Array.isArray(p.varieties) ? p.varieties : [],
            }
            imgMap[p.id] = await resolveProductImageUrl(p.imagePaths, DEFAULT_IMG_MAP[p.id] || '')
          })
        )
        setDrafts(nextDrafts)
        setResolvedImgs(imgMap)
      }
      return
    }
    const list = catalogueService.getAll()
    setProducts(list)
    setDrafts((prev) => {
      const next = { ...prev }
      list.forEach((p) => {
        if (!next[p.id]) next[p.id] = JSON.parse(JSON.stringify(p))
      })
      return next
    })
  }, [isFirebaseAdmin])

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

  const updateField = (id, patch) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || products.find((p) => p.id === id)), ...patch },
    }))
  }

  const updateVariety = (productId, vId, patch) => {
    setDrafts((prev) => {
      const cur = prev[productId] || products.find((p) => p.id === productId)
      if (!cur) return prev
      const nextVarieties = (cur.varieties || []).map((v) =>
        v.id === vId ? { ...v, ...patch } : v
      )
      return { ...prev, [productId]: { ...cur, varieties: nextVarieties } }
    })
  }

  const handleImagePick = async (productId, file) => {
    if (!file) return
    setError('')
    if (isFirebaseAdmin) {
      setUploadPct((p) => ({ ...p, [productId]: 1 }))
      const res = await uploadProductImageToStorage(productId, file, (pct) =>
        setUploadPct((p) => ({ ...p, [productId]: pct }))
      )
      setUploadPct((p) => ({ ...p, [productId]: 0 }))
      if (!res.ok) { setError(res.error); return }
      const cur = drafts[productId] || {}
      const nextPaths = [res.objectPath, ...((cur.imagePaths || []).filter((x) => x !== res.objectPath))]
      updateField(productId, { imagePaths: nextPaths, imagePath: res.objectPath })
      if (res.downloadUrl) setResolvedImgs((p) => ({ ...p, [productId]: res.downloadUrl }))
      flash(`Uploaded to ${res.objectPath}. Click Save product to commit path to Firestore.`)
      return
    }
    if (file.size > 400 * 1024) {
      setError('Demo preview image must be under 400 KB.')
      return
    }
    const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-')
    const reader = new FileReader()
    reader.onload = () => {
      updateField(productId, { imagePath: `products/${productId}/${safeName}`, imagePreview: String(reader.result || '') })
      flash(`Preview loaded for ${safeName}.`)
    }
    reader.readAsDataURL(file)
  }

  const handleCreateProduct = async (e) => {
    e.preventDefault()
    if (!isFirebaseAdmin) return
    const id = (newProd.id || newProd.name).toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '')
    const res = await adminSaveProductDirect({
      id,
      name: newProd.name,
      slug: newProd.slug || id,
      origin: newProd.origin,
      description: newProd.description,
      imagePaths: [],
      isActive: true,
      sortOrder: products.length + 1,
      isNew: true,
    })
    if (!res.ok) { setError(res.error); return }
    setNewProd({ id: '', name: '', slug: '', origin: '', description: '' })
    loadData()
    flash(`Created product products/${id}.`)
  }

  const handleRemoveOrHideVariety = async (productId, variety) => {
    setError('')
    if (variety._isNew) {
      setDrafts((prev) => {
        const cur = prev[productId] || products.find((p) => p.id === productId)
        if (!cur) return prev
        return {
          ...prev,
          [productId]: { ...cur, varieties: (cur.varieties || []).filter((v) => v.id !== variety.id) },
        }
      })
      return
    }
    if (!isFirebaseAdmin) {
      setDrafts((prev) => {
        const cur = prev[productId] || products.find((p) => p.id === productId)
        if (!cur) return prev
        return {
          ...prev,
          [productId]: { ...cur, varieties: (cur.varieties || []).filter((v) => v.id !== variety.id) },
        }
      })
      return
    }
    const nextActive = variety.isActive === false
    if (!nextActive && !window.confirm(`Hide "${variety.label}" from the storefront? (Firestore rules lock permanent deletion so past orders stay intact; hiding removes it from customers immediately.)`)) {
      return
    }
    const res = await adminSaveVarietyDirect({
      productId,
      varietyId: variety.id,
      label: variety.label,
      description: variety.description || '',
      weight: variety.weight,
      isActive: nextActive,
      sortOrder: variety.sortOrder,
      isNew: false,
    })
    if (!res.ok) { setError(res.error); return }
    loadData()
    flash(nextActive ? `Restored "${variety.label}" to active.` : `Hidden "${variety.label}" from customer storefront.`)
  }

  const handleAddStandardSizes = (productId) => {
    const cur = drafts[productId] || products.find((p) => p.id === productId)
    const existingLabels = new Set((cur?.varieties || []).map((v) => String(v.label || '').trim().toLowerCase()))
    const toAdd = VARIETY_PRESETS.slice(0, 3)
      .filter((p) => !existingLabels.has(p.label.toLowerCase()))
      .map((p, idx) => ({
        id: `${p.key}_${Date.now().toString(36).slice(-4)}_${idx}`,
        label: p.label,
        weight: p.weight,
        description: p.description,
        isActive: true,
        sortOrder: (cur?.varieties?.length || 0) + idx + 1,
        _isNew: true,
      }))
    if (toAdd.length === 0) {
      flash('Small, Medium, and Large are already on this product.')
      return
    }
    updateField(productId, { varieties: [...(cur?.varieties || []), ...toAdd] })
  }

  const handleSave = async (productId) => {
    const d = drafts[productId]
    if (!d) return
    if (isFirebaseAdmin) {
      const paths = d.imagePath?.trim()
        ? [d.imagePath.trim(), ...((d.imagePaths || []).filter((x) => x !== d.imagePath.trim()))]
        : (d.imagePaths || [])
      const res = await adminSaveProductDirect({
        id: productId,
        name: d.name,
        slug: d.slug,
        description: d.description,
        origin: d.origin,
        imagePaths: paths,
        isActive: d.isActive !== false,
        sortOrder: d.sortOrder,
        isNew: false,
      })
      if (!res.ok) { setError(res.error); return }
      // Save each variety using exact allowed direct-write fields
      for (const v of d.varieties || []) {
        const vRes = await adminSaveVarietyDirect({
          productId,
          varietyId: v.id,
          label: v.label,
          description: v.description || '',
          weight: v.weight,
          isActive: v.isActive !== false,
          sortOrder: v.sortOrder,
          isNew: Boolean(v._isNew),
        })
        if (!vRes.ok) {
          setError(`Saved product, but failed variety "${v.label || v.id}": ${vRes.error}`)
          loadData()
          return
        }
      }
      loadData()
      flash(`Saved products/${productId} and varieties directly to Firestore.`)
      return
    }
    const res = catalogueService.saveProduct(d, admin)
    if (!res.ok) { setError(res.error); return }
    setProducts(res.list)
    setDrafts((prev) => ({ ...prev, [productId]: JSON.parse(JSON.stringify(res.product)) }))
    flash(`Saved ${res.product.name}.`)
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="type-eyebrow mb-1.5">Global Master Content · Direct Firestore &amp; Storage</p>
        <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
          Products &amp; varieties catalogue.
        </h1>
        <p className="mt-2 max-w-[760px] text-[15.5px] text-[#66584D]">
          {isFirebaseAdmin
            ? 'Direct writes strictly match Firestore Rules (name, slug, description, origin, imagePaths[], isActive, sortOrder). Images upload to Storage under products/{productId}/{filename}.'
            : 'Edit global product copy, origins, sort order, and size varieties.'}
        </p>
      </div>

      {toast && (
        <div role="status" className="flex items-center gap-2 rounded-[16px] border border-[#234B26]/25 bg-[#E1EAE0] px-5 py-3 text-[14px] font-semibold text-[#234B26]">
          <Check size={16} /><span>{toast}</span>
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-[16px] border border-[#9E2711]/30 bg-[#F4D8CC] px-5 py-3 text-[14px] font-semibold text-[#9E2711]">
          {error}
        </div>
      )}

      {isFirebaseAdmin && (
        <div className="rounded-[24px] border border-[#D6CEBF] bg-[#F6F3EC] p-5 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[12px] font-bold tracking-[0.04em] text-[#6B3E26] uppercase">
              <Sparkles size={13} className="text-[#C97A16]" /> Quick mango preset:
            </span>
            {PRODUCT_PRESETS.map((preset) => {
              const alreadyAdded = products.some((p) => p.id === preset.id)
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={alreadyAdded}
                  onClick={() => setNewProd({ id: preset.id, name: preset.name, slug: preset.id, origin: preset.origin, description: preset.description })}
                  className="cursor-pointer rounded-full border border-[#D6CEBF] bg-[#EBE7DC] px-3 py-1 text-[12px] font-semibold text-[#2C1A10] hover:border-[#C97A16] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  + {preset.name} {alreadyAdded ? '(Added)' : ''}
                </button>
              )
            })}
          </div>
          <form onSubmit={handleCreateProduct} className="grid grid-cols-1 gap-3 sm:grid-cols-5 sm:items-end">
            <input type="text" required placeholder="ID (e.g. alphonso)" value={newProd.id} onChange={(e) => setNewProd((p) => ({ ...p, id: e.target.value }))} className="rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]" />
            <input type="text" required placeholder="Name (e.g. Alphonso)" value={newProd.name} onChange={(e) => setNewProd((p) => ({ ...p, name: e.target.value }))} className="rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]" />
            <input type="text" placeholder="Origin (Ratnagiri)" value={newProd.origin} onChange={(e) => setNewProd((p) => ({ ...p, origin: e.target.value }))} className="rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]" />
            <input type="text" placeholder="Description" value={newProd.description} onChange={(e) => setNewProd((p) => ({ ...p, description: e.target.value }))} className="rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]" />
            <button type="submit" className="btn-gold h-[40px] cursor-pointer px-4 text-[13.5px]">
              <Plus size={15} /><span>Add product</span>
            </button>
          </form>
        </div>
      )}

      {products.length === 0 ? (
        <p className="rounded-[24px] border border-dashed border-[#B89572] bg-[#F6F3EC] p-10 text-center text-[15px] text-[#66584D]">
          No global products in Firestore yet. Create one above to start populating the live storefront.
        </p>
      ) : (
        <div className="space-y-6">
          {products.map((base) => {
            const d = drafts[base.id] || base
            const previewSrc = resolvedImgs[base.id] || d.imagePreview || DEFAULT_IMG_MAP[base.id] || ''
            const active = d.isActive !== false
            const pct = uploadPct[base.id] || 0

            return (
              <section key={base.id} className="overflow-hidden rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] shadow-[0_8px_26px_rgba(44,26,16,0.05)]">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D6CEBF] bg-[#EBE7DC]/70 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#2C1A10] text-[#E8AB37]">
                      <Layers size={18} />
                    </span>
                    <div>
                      <p className="text-[11.5px] font-bold tracking-[0.06em] text-[#6B3E26] uppercase">id: {base.id}</p>
                      <h2 className="font-editorial-semi text-[26px] leading-tight text-[#2C1A10]">{d.name}</h2>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => updateField(base.id, { isActive: !active })}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-bold ${
                        active ? 'bg-[#E1EAE0] text-[#234B26]' : 'bg-[#F4D8CC] text-[#9E2711]'
                      }`}
                    >
                      <Power size={13} /><span>{active ? 'Active' : 'Paused'}</span>
                    </button>
                    <button type="button" onClick={() => handleSave(base.id)} className="btn-gold h-10 cursor-pointer px-5 text-[13.5px]">
                      <Save size={14} /><span>Save product</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12">
                  <div className="space-y-3 lg:col-span-4">
                    <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[20px] border border-[#D6CEBF] bg-[#EBE7DC] p-4">
                      {previewSrc ? (
                        <img src={previewSrc} alt={d.name} className="h-full w-full object-contain" />
                      ) : (
                        <span className="text-[13px] text-[#66584D]">No image uploaded yet</span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={d.imagePath || ''}
                      onChange={(e) => updateField(base.id, { imagePath: e.target.value })}
                      placeholder={`products/${base.id}/hero.png`}
                      className="w-full rounded-[10px] border border-[#D6CEBF] bg-white px-3 py-2 font-mono text-[12px]"
                    />
                    <label className="btn-crate-outline inline-flex h-9 cursor-pointer items-center gap-1.5 px-3.5 text-[12.5px]">
                      <ImagePlus size={14} />
                      <span>{pct > 0 ? `Uploading ${pct}%...` : 'Upload to Storage'}</span>
                      <input type="file" accept="image/*" onChange={(e) => { handleImagePick(base.id, e.target.files?.[0]); e.target.value = '' }} className="sr-only" />
                    </label>
                  </div>

                  <div className="space-y-4 lg:col-span-8">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <input type="text" value={d.name || ''} onChange={(e) => updateField(base.id, { name: e.target.value })} placeholder="Product name" className="rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2 text-[14px] font-semibold" />
                      <input type="text" value={d.slug || ''} onChange={(e) => updateField(base.id, { slug: e.target.value })} placeholder="slug" className="rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2 font-mono text-[13px]" />
                      <input type="number" min={0} value={d.sortOrder || 0} onChange={(e) => updateField(base.id, { sortOrder: Math.max(0, Math.floor(Number(e.target.value) || 0)) })} placeholder="Sort" className="rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2 text-[14px] tabular-nums" />
                    </div>
                    <input type="text" value={d.origin || ''} onChange={(e) => updateField(base.id, { origin: e.target.value })} placeholder="Origin" className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2 text-[14px]" />
                    <textarea rows={2} value={d.description || ''} onChange={(e) => updateField(base.id, { description: e.target.value })} placeholder="Description" className="w-full rounded-[14px] border border-[#D6CEBF] bg-white px-3.5 py-2 text-[14px]" />

                    <div className="rounded-[18px] border border-[#D6CEBF] bg-[#EBE7DC]/55 p-4">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[12px] font-bold tracking-[0.05em] text-[#6B3E26] uppercase">
                          Size Varieties (<span className="font-mono lowercase">products/{base.id}/varieties</span>)
                        </p>
                        {isFirebaseAdmin && (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleAddStandardSizes(base.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#6B3E26]/35 bg-white px-3 py-1 text-[11px] font-bold text-[#2C1A10] hover:border-[#C97A16]"
                            >
                              <Sparkles size={11} className="text-[#C97A16]" /> + Small / Medium / Large
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const vId = `v_${Date.now().toString(36)}`
                                updateField(base.id, {
                                  varieties: [...(d.varieties || []), { id: vId, label: 'Medium', weight: '180–210 g', description: '', isActive: true, sortOrder: (d.varieties?.length || 0) + 1, _isNew: true }],
                                })
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#2C1A10] px-3 py-1 text-[11px] font-bold text-[#E8AB37]"
                            >
                              <Plus size={11} /> Add variety
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="space-y-2.5">
                        {(d.varieties || []).map((v) => {
                          const isPresetLabel = VARIETY_PRESETS.some((p) => p.label.toLowerCase() === String(v.label || '').trim().toLowerCase())
                          return (
                            <div key={v.id} className="grid grid-cols-1 gap-2 rounded-[12px] border border-[#D6CEBF] bg-white p-3 sm:grid-cols-12 sm:items-center">
                              <div className="flex flex-col gap-1 sm:col-span-3">
                                <select
                                  aria-label="Size preset"
                                  value={isPresetLabel ? VARIETY_PRESETS.find((p) => p.label.toLowerCase() === String(v.label || '').trim().toLowerCase())?.label : '__custom__'}
                                  onChange={(e) => {
                                    const chosen = VARIETY_PRESETS.find((p) => p.label === e.target.value)
                                    if (chosen) {
                                      updateVariety(base.id, v.id, { label: chosen.label, weight: chosen.weight, description: v.description || chosen.description })
                                    } else {
                                      updateVariety(base.id, v.id, { label: v.label === 'Medium' ? '' : v.label })
                                    }
                                  }}
                                  className="rounded-[8px] border border-[#D6CEBF] bg-[#F6F3EC] px-2.5 py-1.5 text-[13px] font-semibold"
                                >
                                  {VARIETY_PRESETS.map((p) => (
                                    <option key={p.key} value={p.label}>{p.label}</option>
                                  ))}
                                  <option value="__custom__">Custom label...</option>
                                </select>
                                {!isPresetLabel && (
                                  <input type="text" value={v.label || ''} onChange={(e) => updateVariety(base.id, v.id, { label: e.target.value })} placeholder="Custom label" className="rounded-[8px] border border-[#D6CEBF] px-2.5 py-1 text-[12.5px] font-semibold" />
                                )}
                              </div>
                              <input type="text" value={v.weight || ''} onChange={(e) => updateVariety(base.id, v.id, { weight: e.target.value })} placeholder="Weight" className="rounded-[8px] border border-[#D6CEBF] px-2.5 py-1.5 text-[12.5px] sm:col-span-3" />
                              <input type="text" value={v.description || v.packNote || ''} onChange={(e) => updateVariety(base.id, v.id, { description: e.target.value })} placeholder="Description" className="rounded-[8px] border border-[#D6CEBF] px-2.5 py-1.5 text-[12.5px] sm:col-span-3" />
                              <div className="flex items-center justify-end gap-1.5 sm:col-span-3">
                                <input type="number" min={0} value={v.sortOrder || 0} onChange={(e) => updateVariety(base.id, v.id, { sortOrder: Math.max(0, Math.floor(Number(e.target.value) || 0)) })} title="Sort order" className="w-11 rounded-[8px] border border-[#D6CEBF] px-1.5 py-1 text-center text-[12px] tabular-nums" />
                                <button type="button" onClick={() => updateVariety(base.id, v.id, { isActive: v.isActive === false })} className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold ${v.isActive !== false ? 'bg-[#E1EAE0] text-[#234B26]' : 'bg-[#F4D8CC] text-[#9E2711]'}`}>
                                  {v.isActive !== false ? 'Active' : 'Hidden'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveOrHideVariety(base.id, v)}
                                  title={v._isNew ? 'Remove unsaved row' : (v.isActive !== false ? 'Hide variety from storefront (Firestore locks permanent delete)' : 'Restore variety')}
                                  aria-label={v._isNew ? `Remove ${v.label}` : `Hide ${v.label}`}
                                  className="cursor-pointer rounded-full p-1.5 text-[#9E2711] hover:bg-[#F4D8CC]"
                                >
                                  {v._isNew ? <Trash2 size={14} /> : <EyeOff size={14} />}
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                      {isFirebaseAdmin && (
                        <p className="mt-2.5 text-[11.5px] text-[#66584D]">
                          Note: Unsaved rows delete immediately; saved varieties use <strong>Hide</strong> (Firestore rules lock permanent delete so historical orders never break).
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
