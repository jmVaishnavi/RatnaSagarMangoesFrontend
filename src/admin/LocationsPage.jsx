import { useCallback, useEffect, useState } from 'react'
import { Check, MapPin, Plus, Save, Trash2, Truck } from 'lucide-react'
import {
  locationsService,
  serviceAreasService,
  shippingService,
  STORE_UPDATE_EVENT,
} from '../services/firebaseService'
import {
  adminFetchLocations,
  adminFetchServiceAreas,
  adminFetchShippingRule,
  saveLocationCallable,
  saveServiceAreaCallable,
  setLocationShippingFeeCallable,
} from '../services/firestore/adminApi'
import { formatINR } from '../data/products'
import { paiseToRupees, rupeesToPaise } from '../utils/money'
import { useAdminAuth } from './AdminAuthContext'

export default function LocationsPage() {
  const { admin, isFirebaseAdmin } = useAdminAuth()
  const [locations, setLocations] = useState([])
  const [areas, setAreas] = useState([])
  const [shippingMap, setShippingMap] = useState({})
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const [newLoc, setNewLoc] = useState({ name: '', code: '', state: '', country: 'India', contactNumber: '+917620864696' })
  const [newPin, setNewPin] = useState({ pincode: '', city: '', locationId: '', state: 'Maharashtra', isServiceable: true })

  const CITY_PRESETS = [
    { label: 'Pune (Maharashtra)', name: 'Pune', code: 'PNQ', state: 'Maharashtra', country: 'India' },
    { label: 'Bangalore (Karnataka)', name: 'Bangalore', code: 'BLR', state: 'Karnataka', country: 'India' },
  ]

  const loadData = useCallback(async () => {
    if (isFirebaseAdmin) {
      const [locRes, areaRes] = await Promise.all([
        adminFetchLocations(),
        adminFetchServiceAreas(),
      ])
      if (locRes.ok) {
        setLocations(locRes.locations)
        if (!newPin.locationId && locRes.locations[0]) {
          const first = locRes.locations[0]
          setNewPin((p) => ({ ...p, locationId: first.id, city: first.city || first.name || '', state: first.state || 'Maharashtra' }))
        }
        const rules = {}
        await Promise.all(
          locRes.locations.map(async (loc) => {
            const rRes = await adminFetchShippingRule(loc.id)
            if (rRes.ok && rRes.rule) {
              rules[loc.id] = {
                locationId: loc.id,
                flatFee: paiseToRupees(rRes.rule.shippingFeePaise),
                freeShippingThreshold: 0,
                isActive: rRes.rule.isActive !== false,
              }
            } else {
              rules[loc.id] = { locationId: loc.id, flatFee: 0, freeShippingThreshold: 0, isActive: false }
            }
          })
        )
        setShippingMap(rules)
      }
      if (areaRes.ok) setAreas(areaRes.areas)
      return
    }
    setLocations(locationsService.getAll())
    setAreas(serviceAreasService.getAll())
    setShippingMap(shippingService.getAll())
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

  const handleAddLocation = async (e) => {
    e.preventDefault()
    setError('')
    if (isFirebaseAdmin) {
      setBusy(true)
      const res = await saveLocationCallable({
        name: newLoc.name.trim(),
        code: (newLoc.code || newLoc.name.slice(0, 3)).toUpperCase().trim(),
        city: newLoc.name.trim(),
        state: (newLoc.state || 'Maharashtra').trim(),
        country: (newLoc.country || 'India').trim(),
        contactNumber: newLoc.contactNumber.replace(/\s+/g, '').trim(),
        isActive: true,
      })
      setBusy(false)
      if (!res.ok) { setError(res.error); return }
      setNewLoc({ name: '', code: '', state: '', country: 'India', contactNumber: '+91' })
      loadData()
      flash(`Location ${res.data?.locationId} saved via Cloud Function.`)
      return
    }
    const res = locationsService.save({
      name: newLoc.name,
      code: newLoc.code || newLoc.name.slice(0, 3),
      city: newLoc.name,
      state: newLoc.state || 'India',
      contactNumber: newLoc.contactNumber,
      isActive: true,
    }, admin)
    if (res.ok) {
      shippingService.saveRule(res.location.id, { flatFee: 80, freeShippingThreshold: 2500, isActive: true }, admin)
      setNewLoc({ name: '', code: '', state: '', country: 'India', contactNumber: '+91' })
      loadData()
      flash(`Added operational location: ${res.location.name}`)
    }
  }

  const handleToggleLocation = async (loc) => {
    if (isFirebaseAdmin) {
      if (loc.isActive !== false && !window.confirm(`Deactivate ${loc.name}? Customers there will not be able to check out.`)) return
      setBusy(true)
      const res = await saveLocationCallable({
        locationId: loc.id,
        name: loc.name,
        code: loc.code,
        city: loc.city || loc.name,
        state: loc.state || 'Maharashtra',
        country: loc.country || 'India',
        contactNumber: loc.contactNumber || '+917620864696',
        isActive: loc.isActive === false,
      })
      setBusy(false)
      if (!res.ok) { setError(res.error); return }
      loadData()
      flash(`${loc.name} updated via Cloud Function.`)
      return
    }
    locationsService.save({ ...loc, isActive: loc.isActive === false }, admin)
    loadData()
    flash(`${loc.name} is now ${loc.isActive === false ? 'active' : 'paused'}.`)
  }

  const handleShippingSave = async (locId) => {
    const rule = shippingMap[locId] || { flatFee: 0, freeShippingThreshold: 0, isActive: true }
    if (isFirebaseAdmin) {
      setBusy(true)
      const res = await setLocationShippingFeeCallable({
        locationId: locId,
        shippingFeePaise: rupeesToPaise(rule.flatFee),
      })
      setBusy(false)
      if (!res.ok) { setError(res.error); return }
      loadData()
      flash(`Flat shipping fee (${formatINR(rule.flatFee)}) saved for ${locId}.`)
      return
    }
    shippingService.saveRule(locId, rule, admin)
    loadData()
    flash(`Shipping rule saved for ${locId}.`)
  }

  const handleAddPin = async (e) => {
    e.preventDefault()
    setError('')
    if (isFirebaseAdmin) {
      if (!newPin.locationId) { setError('Select a location first.'); return }
      setBusy(true)
      const res = await saveServiceAreaCallable({
        pincode: newPin.pincode,
        city: (newPin.city || newPin.locationId).trim(),
        state: (newPin.state || 'Maharashtra').trim(),
        locationId: newPin.locationId,
        isServiceable: Boolean(newPin.isServiceable),
      })
      setBusy(false)
      if (!res.ok) { setError(res.error); return }
      setNewPin((p) => ({ ...p, pincode: '' }))
      loadData()
      flash(`Saved serviceable pincode ${newPin.pincode} → ${newPin.locationId}.`)
      return
    }
    const res = serviceAreasService.save(newPin, admin)
    if (res.ok) {
      setNewPin((p) => ({ ...p, pincode: '' }))
      loadData()
      flash(`Added serviceable pincode ${res.area.pincode} → ${res.area.locationId}.`)
    } else {
      setError(res.error)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="type-eyebrow mb-1.5">Multi-Location Operations</p>
        <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
          Locations, shipping &amp; pincodes.
        </h1>
        <p className="mt-2 text-[15.5px] text-[#66584D]">
          {isFirebaseAdmin
            ? 'Connected via saveLocation, saveServiceArea, and setLocationShippingFee callables (flat fee in integer paise).'
            : 'Manage independent delivery districts, flat shipping fees, and serviceable pincodes.'}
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

      {/* Shipping Rules */}
      <section className="rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 shadow-[0_8px_26px_rgba(44,26,16,0.04)]">
        <div className="mb-5 flex items-center gap-2.5">
          <Truck size={20} className="text-[#C97A16]" />
          <div>
            <h2 className="font-editorial-semi text-[26px] leading-none text-[#2C1A10]">
              Locations &amp; flat shipping fee
            </h2>
            <p className="mt-1 text-[13.5px] text-[#66584D]">
              One flat shipping fee per location per order. Stored as integer paise in <code className="rounded bg-[#EBE7DC] px-1">shippingRules/&#123;loc&#125;/rules/flat</code>.
            </p>
          </div>
        </div>

        {locations.length === 0 ? (
          <p className="rounded-[16px] border border-dashed border-[#B89572] bg-white/60 p-6 text-center text-[14px] text-[#66584D]">
            No locations in Firestore yet. Add your first location below.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {locations.map((loc) => {
              const rule = shippingMap[loc.id] || { locationId: loc.id, flatFee: 0, freeShippingThreshold: 0, isActive: true }
              return (
                <div key={loc.id} className="space-y-4 rounded-[20px] border border-[#D6CEBF] bg-[#EBE7DC]/60 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-[18px] font-bold text-[#2C1A10]">{loc.name} ({loc.code})</h3>
                      <p className="text-[12.5px] text-[#6B3E26]">{loc.state} · {loc.contactNumber}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleLocation(loc)}
                      className={`cursor-pointer rounded-full px-3 py-1 text-[12px] font-bold ${
                        loc.isActive !== false ? 'bg-[#E1EAE0] text-[#234B26]' : 'bg-[#F4D8CC] text-[#9E2711]'
                      }`}
                    >
                      {loc.isActive !== false ? 'Active' : 'Paused'}
                    </button>
                  </div>

                  <div className={`grid gap-3 ${isFirebaseAdmin ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    <div>
                      <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">Flat shipping fee (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={rule.flatFee}
                        onChange={(e) =>
                          setShippingMap((prev) => ({
                            ...prev,
                            [loc.id]: { ...rule, flatFee: Math.max(0, Math.round(Number(e.target.value) || 0)) },
                          }))
                        }
                        className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14.5px] font-semibold tabular-nums"
                      />
                    </div>
                    {!isFirebaseAdmin && (
                      <div>
                        <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">Free shipping at (₹)</label>
                        <input
                          type="number"
                          min={0}
                          value={rule.freeShippingThreshold}
                          onChange={(e) =>
                            setShippingMap((prev) => ({
                              ...prev,
                              [loc.id]: { ...rule, freeShippingThreshold: Math.max(0, Math.round(Number(e.target.value) || 0)) },
                            }))
                          }
                          className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14.5px] font-semibold tabular-nums"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[12.5px] text-[#66584D]">
                      Backend fee: <strong className="text-[#234B26]">{rupeesToPaise(rule.flatFee)} paise ({formatINR(rule.flatFee)})</strong>
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleShippingSave(loc.id)}
                      className="btn-gold h-9 cursor-pointer px-4 text-[13px] disabled:opacity-50"
                    >
                      <Save size={13} /><span>Save fee</span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <div className="mt-6 border-t border-[#D6CEBF] pt-5">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="text-[12px] font-bold tracking-[0.04em] text-[#6B3E26] uppercase">Quick city fill:</span>
            {CITY_PRESETS.map((preset) => (
              <button
                key={preset.code}
                type="button"
                onClick={() =>
                  setNewLoc((p) => ({
                    ...p,
                    name: preset.name,
                    code: preset.code,
                    state: preset.state,
                    country: preset.country,
                  }))
                }
                className="cursor-pointer rounded-full border border-[#D6CEBF] bg-[#EBE7DC] px-3 py-1 text-[12px] font-semibold text-[#2C1A10] hover:border-[#C97A16] hover:bg-[#E8AB37]/25"
              >
                + {preset.name}
              </button>
            ))}
          </div>
          <form onSubmit={handleAddLocation} className="grid grid-cols-1 gap-3 sm:grid-cols-5 sm:items-end">
            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">City name</label>
              <input type="text" required value={newLoc.name} onChange={(e) => setNewLoc((p) => ({ ...p, name: e.target.value }))} placeholder="Pune" className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]" />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">Code</label>
              <input type="text" maxLength={20} value={newLoc.code} onChange={(e) => setNewLoc((p) => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="PNQ" className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]" />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">State</label>
              <input type="text" value={newLoc.state} onChange={(e) => setNewLoc((p) => ({ ...p, state: e.target.value }))} placeholder="Maharashtra" className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]" />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">Contact phone</label>
              <input type="text" value={newLoc.contactNumber} onChange={(e) => setNewLoc((p) => ({ ...p, contactNumber: e.target.value }))} placeholder="+917620864696" className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]" />
            </div>
            <button type="submit" disabled={busy} className="btn-gold h-[40px] cursor-pointer px-4 text-[13.5px] disabled:opacity-50">
              <Plus size={15} /><span>Add location</span>
            </button>
          </form>
        </div>
      </section>

      {/* Pincode Service Areas */}
      <section className="rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 shadow-[0_8px_26px_rgba(44,26,16,0.04)]">
        <div className="mb-5 flex items-center gap-2.5">
          <MapPin size={20} className="text-[#234B26]" />
          <div>
            <h2 className="font-editorial-semi text-[26px] leading-none text-[#2C1A10]">
              Serviceable pincodes ({areas.length})
            </h2>
            <p className="mt-1 text-[13.5px] text-[#66584D]">One pincode maps to one location in v1.</p>
          </div>
        </div>

        <form onSubmit={handleAddPin} className="mb-6 grid grid-cols-1 gap-3 rounded-[18px] border border-[#D6CEBF] bg-[#EBE7DC]/70 p-4 sm:grid-cols-5 sm:items-end">
          <div>
            <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">6-digit Pincode</label>
            <input type="text" maxLength={6} required value={newPin.pincode} onChange={(e) => setNewPin((p) => ({ ...p, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) }))} placeholder="411001" className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]" />
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">City</label>
            <input type="text" required value={newPin.city} onChange={(e) => setNewPin((p) => ({ ...p, city: e.target.value }))} placeholder="Pune" className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]" />
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">State</label>
            <input type="text" required value={newPin.state} onChange={(e) => setNewPin((p) => ({ ...p, state: e.target.value }))} placeholder="Maharashtra" className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]" />
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">Mapped location</label>
            <select
              value={newPin.locationId}
              onChange={(e) => {
                const chosen = locations.find((l) => l.id === e.target.value)
                setNewPin((p) => ({
                  ...p,
                  locationId: e.target.value,
                  city: chosen?.city || chosen?.name || p.city,
                  state: chosen?.state || p.state,
                }))
              }}
              className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]"
            >
              <option value="">Select location</option>
              {locations.map((loc) => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
            </select>
          </div>
          <button type="submit" disabled={busy} className="btn-gold h-[40px] cursor-pointer px-4 text-[13.5px] disabled:opacity-50">
            <Plus size={15} /><span>Save pincode</span>
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {areas.map((area) => {
            const locObj = locations.find((l) => l.id === area.locationId)
            const locLabel = locObj?.name || area.city || area.locationId
            return (
              <div
                key={area.pincode}
                title={`locationId: ${area.locationId}`}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold ${
                  area.isServiceable !== false
                    ? 'border-[#234B26]/20 bg-[#E1EAE0]/70 text-[#234B26]'
                    : 'border-[#9E2711]/30 bg-[#F4D8CC]/60 text-[#9E2711]'
                }`}
              >
                <span className="tabular-nums">{area.pincode}</span>
                <span className="text-[11.5px] opacity-80">→ {locLabel}</span>
                {!isFirebaseAdmin && (
                  <button type="button" onClick={() => { serviceAreasService.remove(area.pincode, admin); loadData() }} aria-label={`Remove ${area.pincode}`} className="cursor-pointer opacity-70 hover:opacity-100">
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
