import { useCallback, useEffect, useState } from 'react'
import { Check, MapPin, Plus, Save, Trash2, Truck } from 'lucide-react'
import {
  locationsService,
  serviceAreasService,
  shippingService,
  STORE_UPDATE_EVENT,
} from '../services/firebaseService'
import { formatINR } from '../data/products'
import { useAdminAuth } from './AdminAuthContext'

export default function LocationsPage() {
  const { admin } = useAdminAuth()
  const [locations, setLocations] = useState([])
  const [areas, setAreas] = useState([])
  const [shippingMap, setShippingMap] = useState({})
  const [toast, setToast] = useState('')

  const [newLoc, setNewLoc] = useState({ name: '', code: '', state: '', contactNumber: '+91 ' })
  const [newPin, setNewPin] = useState({ pincode: '', city: 'Pune', locationId: 'Pune', state: 'Maharashtra' })

  const loadData = useCallback(() => {
    setLocations(locationsService.getAll())
    setAreas(serviceAreasService.getAll())
    setShippingMap(shippingService.getAll())
  }, [])

  useEffect(() => {
    loadData()
    window.addEventListener(STORE_UPDATE_EVENT, loadData)
    return () => window.removeEventListener(STORE_UPDATE_EVENT, loadData)
  }, [loadData])

  const flash = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  const handleAddLocation = (e) => {
    e.preventDefault()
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
      setNewLoc({ name: '', code: '', state: '', contactNumber: '+91 ' })
      loadData()
      flash(`Added operational location: ${res.location.name}`)
    }
  }

  const handleToggleLocation = (loc) => {
    locationsService.save({ ...loc, isActive: loc.isActive === false }, admin)
    loadData()
    flash(`${loc.name} is now ${loc.isActive === false ? 'active' : 'paused'}.`)
  }

  const handleShippingSave = (locId) => {
    const rule = shippingMap[locId] || { flatFee: 0, freeShippingThreshold: 0, isActive: true }
    shippingService.saveRule(locId, rule, admin)
    loadData()
    flash(`Shipping rule saved for ${locId} (live on storefront checkout).`)
  }

  const handleAddPin = (e) => {
    e.preventDefault()
    const res = serviceAreasService.save(newPin, admin)
    if (res.ok) {
      setNewPin((p) => ({ ...p, pincode: '' }))
      loadData()
      flash(`Added serviceable pincode ${res.area.pincode} → ${res.area.locationId}.`)
    } else {
      flash(res.error)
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
          Manage independent delivery districts, separate flat shipping fees, free-shipping thresholds, and serviceable pincodes.
        </p>
      </div>

      {toast && (
        <div role="status" className="flex items-center gap-2 rounded-[16px] border border-[#234B26]/25 bg-[#E1EAE0] px-5 py-3 text-[14px] font-semibold text-[#234B26]">
          <Check size={16} />
          <span>{toast}</span>
        </div>
      )}

      {/* 1. Shipping Rules per Location */}
      <section className="rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 shadow-[0_8px_26px_rgba(44,26,16,0.04)]">
        <div className="mb-5 flex items-center gap-2.5">
          <Truck size={20} className="text-[#C97A16]" />
          <div>
            <h2 className="font-editorial-semi text-[26px] leading-none text-[#2C1A10]">
              Shipping rules (separate line item)
            </h2>
            <p className="mt-1 text-[13.5px] text-[#66584D]">
              One flat fee per location + optional free-shipping threshold. Set fee to ₹0 for always-free delivery.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {locations.map((loc) => {
            const rule = shippingMap[loc.id] || { locationId: loc.id, flatFee: 0, freeShippingThreshold: 0, isActive: true, note: '' }
            return (
              <div key={loc.id} className="rounded-[20px] border border-[#D6CEBF] bg-[#EBE7DC]/60 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[18px] font-bold text-[#2C1A10]">{loc.name} ({loc.code})</h3>
                    <p className="text-[12.5px] text-[#6B3E26]">{loc.state} · {loc.contactNumber}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleLocation(loc)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-[12px] font-bold ${
                      loc.isActive !== false ? 'bg-[#E1EAE0] text-[#234B26]' : 'bg-[#F4D8CC] text-[#9E2711]'
                    }`}
                  >
                    {loc.isActive !== false ? 'Active' : 'Paused'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">
                      Flat shipping fee (₹)
                    </label>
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
                  <div>
                    <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">
                      Free shipping at (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="0 = disabled"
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
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[12.5px] text-[#66584D]">
                    Preview:{' '}
                    <strong className="text-[#234B26]">
                      {rule.flatFee === 0
                        ? 'Always Free'
                        : rule.freeShippingThreshold > 0
                          ? `${formatINR(rule.flatFee)} (Free ${formatINR(rule.freeShippingThreshold)}+)`
                          : `${formatINR(rule.flatFee)} flat`}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleShippingSave(loc.id)}
                    className="btn-gold h-9 cursor-pointer px-4 text-[13px]"
                  >
                    <Save size={13} />
                    <span>Save rule</span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {/* Add New Location Form */}
        <form onSubmit={handleAddLocation} className="mt-6 grid grid-cols-1 gap-3 border-t border-[#D6CEBF] pt-5 sm:grid-cols-5 sm:items-end">
          <div>
            <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">New city name</label>
            <input
              type="text"
              required
              value={newLoc.name}
              onChange={(e) => setNewLoc((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Mumbai"
              className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">Code</label>
            <input
              type="text"
              maxLength={4}
              value={newLoc.code}
              onChange={(e) => setNewLoc((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
              placeholder="BOM"
              className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">State</label>
            <input
              type="text"
              value={newLoc.state}
              onChange={(e) => setNewLoc((p) => ({ ...p, state: e.target.value }))}
              placeholder="Maharashtra"
              className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">Contact phone</label>
            <input
              type="text"
              value={newLoc.contactNumber}
              onChange={(e) => setNewLoc((p) => ({ ...p, contactNumber: e.target.value }))}
              className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]"
            />
          </div>
          <button type="submit" className="btn-gold h-[40px] cursor-pointer px-4 text-[13.5px]">
            <Plus size={15} />
            <span>Add location</span>
          </button>
        </form>
      </section>

      {/* 2. Pincode Service Areas */}
      <section className="rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 shadow-[0_8px_26px_rgba(44,26,16,0.04)]">
        <div className="mb-5 flex items-center gap-2.5">
          <MapPin size={20} className="text-[#234B26]" />
          <div>
            <h2 className="font-editorial-semi text-[26px] leading-none text-[#2C1A10]">
              Serviceable pincodes ({areas.length})
            </h2>
            <p className="mt-1 text-[13.5px] text-[#66584D]">
              One pincode maps to one location. Checkout &amp; the header location picker verify pincodes against this list.
            </p>
          </div>
        </div>

        <form onSubmit={handleAddPin} className="mb-6 grid grid-cols-1 gap-3 rounded-[18px] border border-[#D6CEBF] bg-[#EBE7DC]/70 p-4 sm:grid-cols-4 sm:items-end">
          <div>
            <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">6-digit Pincode</label>
            <input
              type="text"
              maxLength={6}
              required
              value={newPin.pincode}
              onChange={(e) => setNewPin((p) => ({ ...p, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
              placeholder="411021"
              className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">City / Area</label>
            <input
              type="text"
              value={newPin.city}
              onChange={(e) => setNewPin((p) => ({ ...p, city: e.target.value }))}
              placeholder="Pune"
              className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-semibold text-[#6B3E26]">Mapped location</label>
            <select
              value={newPin.locationId}
              onChange={(e) => setNewPin((p) => ({ ...p, locationId: e.target.value, city: e.target.value }))}
              className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[14px]"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>{loc.name}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-gold h-[40px] cursor-pointer px-4 text-[13.5px]">
            <Plus size={15} />
            <span>Add pincode</span>
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {areas.map((area) => (
            <div
              key={area.pincode}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold ${
                area.isServiceable !== false
                  ? 'border-[#234B26]/20 bg-[#E1EAE0]/70 text-[#234B26]'
                  : 'border-[#9E2711]/30 bg-[#F4D8CC]/60 text-[#9E2711]'
              }`}
            >
              <span className="tabular-nums">{area.pincode}</span>
              <span className="text-[11.5px] opacity-80">→ {area.locationId}</span>
              <button
                type="button"
                onClick={() => {
                  serviceAreasService.remove(area.pincode, admin)
                  loadData()
                }}
                aria-label={`Remove ${area.pincode}`}
                className="cursor-pointer opacity-70 hover:opacity-100"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
