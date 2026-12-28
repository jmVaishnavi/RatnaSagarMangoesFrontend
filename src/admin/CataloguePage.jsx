import { useCallback, useEffect, useState } from 'react'
import {
  Check,
  ImagePlus,
  Layers,
  Power,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react'
import { catalogueService, STORE_UPDATE_EVENT } from '../services/firebaseService'
import { PRODUCTS } from '../data/products'
import { useAdminAuth } from './AdminAuthContext'

const DEFAULT_IMG_MAP = PRODUCTS.reduce((acc, p) => {
  acc[p.id] = p.image
  return acc
}, {})

export default function CataloguePage() {
  const { admin } = useAdminAuth()
  const [products, setProducts] = useState([])
  const [drafts, setDrafts] = useState({})
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  const loadData = useCallback(() => {
    const list = catalogueService.getAll()
    setProducts(list)
    setDrafts((prev) => {
      const next = { ...prev }
      list.forEach((p) => {
        if (!next[p.id]) next[p.id] = JSON.parse(JSON.stringify(p))
      })
      return next
    })
  }, [])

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
      return {
        ...prev,
        [productId]: { ...cur, varieties: nextVarieties },
      }
    })
  }

  const handleImagePick = (productId, file) => {
    if (!file) return
    if (file.size > 400 * 1024) {
      setError('Demo preview image must be under 400 KB (Firebase Storage supports larger files in production).')
      return
    }
    const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-')
    const reader = new FileReader()
    reader.onload = () => {
      updateField(productId, {
        imagePath: `products/${productId}/${safeName}`,
        imagePreview: String(reader.result || ''),
      })
      flash(`Preview loaded for ${safeName}. Click Save to persist path & preview.`)
    }
    reader.readAsDataURL(file)
  }

  const handleSave = (productId) => {
    const draft = drafts[productId]
    if (!draft) return
    const res = catalogueService.saveProduct(draft, admin)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setProducts(res.list)
    setDrafts((prev) => ({ ...prev, [productId]: JSON.parse(JSON.stringify(res.product)) }))
    flash(`Saved ${res.product.name} (${res.product.isActive ? 'Active' : 'Master Paused'}).`)
  }

  const handleReset = () => {
    const res = catalogueService.resetDefaults(admin)
    if (res.ok) {
      const fresh = {}
      res.list.forEach((p) => { fresh[p.id] = JSON.parse(JSON.stringify(p)) })
      setProducts(res.list)
      setDrafts(fresh)
      flash('Global catalogue copy & varieties reset to defaults.')
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-eyebrow mb-1.5">Global Master Content · Low-Risk Direct Writes</p>
          <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
            Products &amp; varieties catalogue.
          </h1>
          <p className="mt-2 max-w-[740px] text-[15.5px] text-[#66584D]">
            Edit global product copy, origin notes, sort order, image Storage paths, and master kill-switches across <code className="rounded bg-[#EBE7DC] px-1.5 py-0.5 text-[13px]">products/{'{productId}'}</code>. Local prices &amp; stock stay separate in Prices and Inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="btn-crate-outline h-11 cursor-pointer px-4 text-[14px]"
        >
          <RotateCcw size={15} />
          <span>Reset defaults</span>
        </button>
      </div>

      {toast && (
        <div role="status" className="flex items-center gap-2 rounded-[16px] border border-[#234B26]/25 bg-[#E1EAE0] px-5 py-3 text-[14px] font-semibold text-[#234B26]">
          <Check size={16} />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-[16px] border border-[#9E2711]/30 bg-[#F4D8CC] px-5 py-3 text-[14px] font-semibold text-[#9E2711]">
          {error}
        </div>
      )}

      <div className="space-y-6">
        {products.map((base) => {
          const d = drafts[base.id] || base
          const previewSrc = d.imagePreview || DEFAULT_IMG_MAP[base.id] || ''
          const active = d.isActive !== false

          return (
            <section
              key={base.id}
              className="overflow-hidden rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] shadow-[0_8px_26px_rgba(44,26,16,0.05)]"
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D6CEBF] bg-[#EBE7DC]/70 px-6 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#2C1A10] text-[#E8AB37]">
                    <Layers size={18} />
                  </span>
                  <div>
                    <p className="text-[11.5px] font-bold tracking-[0.06em] text-[#6B3E26] uppercase">
                      {d.number} · id: {base.id}
                    </p>
                    <h2 className="font-editorial-semi text-[26px] leading-tight text-[#2C1A10]">
                      {d.name}
                    </h2>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => updateField(base.id, { isActive: !active })}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-bold transition-colors ${
                      active
                        ? 'bg-[#E1EAE0] text-[#234B26]'
                        : 'bg-[#F4D8CC] text-[#9E2711]'
                    }`}
                  >
                    <Power size={13} />
                    <span>{active ? 'Global Active' : 'Master Paused'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSave(base.id)}
                    className="btn-gold h-10 cursor-pointer px-5 text-[13.5px]"
                  >
                    <Save size={14} />
                    <span>Save product</span>
                  </button>
                </div>
              </div>

              {/* Card Body */}
              <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12">
                {/* Image Storage Path & Preview */}
                <div className="space-y-3 lg:col-span-4">
                  <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[20px] border border-[#D6CEBF] bg-[#EBE7DC] p-4">
                    {previewSrc ? (
                      <img src={previewSrc} alt={d.name} className="h-full w-full object-contain" />
                    ) : (
                      <span className="text-[13px] text-[#66584D]">No image selected</span>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-[12px] font-semibold text-[#6B3E26]">
                      Firebase Storage Path
                    </label>
                    <input
                      type="text"
                      value={d.imagePath || ''}
                      onChange={(e) => updateField(base.id, { imagePath: e.target.value })}
                      className="w-full rounded-[10px] border border-[#D6CEBF] bg-white px-3 py-2 font-mono text-[12px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <label className="btn-crate-outline h-9 cursor-pointer px-3.5 text-[12.5px]">
                      <ImagePlus size={14} />
                      <span>Upload preview</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          handleImagePick(base.id, e.target.files?.[0])
                          e.target.value = ''
                        }}
                        className="sr-only"
                      />
                    </label>
                    {d.imagePreview && (
                      <button
                        type="button"
                        onClick={() =>
                          updateField(base.id, {
                            imagePreview: '',
                            imagePath: `products/${base.id}/${base.id}-hero.png`,
                          })
                        }
                        className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-[#9E2711]/35 px-3 text-[12px] font-semibold text-[#9E2711] hover:bg-[#F4D8CC]"
                      >
                        <Trash2 size={12} />
                        <span>Reset image</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Copy & Sort Order Fields */}
                <div className="space-y-4 lg:col-span-8">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">Product Name</label>
                      <input
                        type="text"
                        value={d.name || ''}
                        onChange={(e) => updateField(base.id, { name: e.target.value })}
                        className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2 text-[14px] font-semibold focus:border-[#C97A16] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">Slug</label>
                      <input
                        type="text"
                        value={d.slug || ''}
                        onChange={(e) => updateField(base.id, { slug: e.target.value })}
                        className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2 font-mono text-[13px] focus:border-[#C97A16] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">Sort Order</label>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={d.sortOrder || 1}
                        onChange={(e) => updateField(base.id, { sortOrder: Math.max(1, Math.floor(Number(e.target.value) || 1)) })}
                        className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2 text-[14px] font-semibold tabular-nums focus:border-[#C97A16] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">Origin</label>
                      <input
                        type="text"
                        value={d.origin || ''}
                        onChange={(e) => updateField(base.id, { origin: e.target.value })}
                        className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2 text-[14px] focus:border-[#C97A16] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">Highlight Badge</label>
                      <input
                        type="text"
                        value={d.badge || ''}
                        onChange={(e) => updateField(base.id, { badge: e.target.value })}
                        className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2 text-[14px] focus:border-[#C97A16] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">Short Note</label>
                    <input
                      type="text"
                      value={d.shortNote || ''}
                      onChange={(e) => updateField(base.id, { shortNote: e.target.value })}
                      className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2 text-[14px] focus:border-[#C97A16] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">Full Description</label>
                    <textarea
                      rows={2}
                      value={d.description || ''}
                      onChange={(e) => updateField(base.id, { description: e.target.value })}
                      className="w-full rounded-[14px] border border-[#D6CEBF] bg-white px-3.5 py-2 text-[14px] focus:border-[#C97A16] focus:outline-none"
                    />
                  </div>

                  {/* Varieties Sub-table */}
                  <div className="rounded-[18px] border border-[#D6CEBF] bg-[#EBE7DC]/55 p-4">
                    <p className="mb-3 text-[12px] font-bold tracking-[0.05em] text-[#6B3E26] uppercase">
                      Size Varieties (<span className="font-mono lowercase">products/{base.id}/varieties</span>)
                    </p>
                    <div className="space-y-2.5">
                      {(d.varieties || []).map((v) => (
                        <div
                          key={v.id}
                          className="grid grid-cols-1 gap-2 rounded-[12px] border border-[#D6CEBF] bg-white p-3 sm:grid-cols-12 sm:items-center"
                        >
                          <div className="sm:col-span-2">
                            <input
                              type="text"
                              value={v.label || ''}
                              onChange={(e) => updateVariety(base.id, v.id, { label: e.target.value })}
                              className="w-full rounded-[8px] border border-[#D6CEBF] px-2.5 py-1.5 text-[13px] font-semibold"
                              aria-label="Variety label"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <input
                              type="text"
                              value={v.weight || ''}
                              onChange={(e) => updateVariety(base.id, v.id, { weight: e.target.value })}
                              placeholder="Weight range"
                              className="w-full rounded-[8px] border border-[#D6CEBF] px-2.5 py-1.5 text-[12.5px]"
                              aria-label="Weight range"
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <input
                              type="text"
                              value={v.packNote || ''}
                              onChange={(e) => updateVariety(base.id, v.id, { packNote: e.target.value })}
                              placeholder="Pack description"
                              className="w-full rounded-[8px] border border-[#D6CEBF] px-2.5 py-1.5 text-[12.5px]"
                              aria-label="Pack note"
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2 sm:col-span-3 sm:justify-end">
                            <input
                              type="number"
                              min={1}
                              value={v.sortOrder || 1}
                              onChange={(e) => updateVariety(base.id, v.id, { sortOrder: Math.max(1, Math.floor(Number(e.target.value) || 1)) })}
                              className="w-12 rounded-[8px] border border-[#D6CEBF] px-2 py-1 text-center text-[12px] tabular-nums"
                              aria-label="Variety sort order"
                            />
                            <button
                              type="button"
                              onClick={() => updateVariety(base.id, v.id, { isActive: v.isActive === false })}
                              className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                v.isActive !== false ? 'bg-[#E1EAE0] text-[#234B26]' : 'bg-[#F4D8CC] text-[#9E2711]'
                              }`}
                            >
                              {v.isActive !== false ? 'Active' : 'Off'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
