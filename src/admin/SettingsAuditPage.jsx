import { useCallback, useEffect, useState } from 'react'
import { Check, History, Plus, Save, Settings, ShieldCheck, Trash2, Users } from 'lucide-react'
import {
  adminUsersService,
  auditLogService,
  settingsService,
  STORE_UPDATE_EVENT,
} from '../services/firebaseService'
import { useAdminAuth } from './AdminAuthContext'

export default function SettingsAuditPage() {
  const { admin, isFirebaseAdmin } = useAdminAuth()
  const [settings, setSettings] = useState(() => settingsService.get())
  const [admins, setAdmins] = useState([])
  const [logs, setLogs] = useState([])
  const [newAdmin, setNewAdmin] = useState({ name: '', email: '', role: 'admin' })
  const [logSearch, setLogSearch] = useState('')
  const [toast, setToast] = useState('')
  const [adminError, setAdminError] = useState('')

  const loadAll = useCallback(() => {
    setSettings(settingsService.get())
    setAdmins(adminUsersService.getAll())
    setLogs(auditLogService.getAll())
  }, [])

  useEffect(() => {
    loadAll()
    window.addEventListener(STORE_UPDATE_EVENT, loadAll)
    return () => window.removeEventListener(STORE_UPDATE_EVENT, loadAll)
  }, [loadAll])

  const flash = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  const handleSaveSettings = (e) => {
    e.preventDefault()
    const res = settingsService.save(settings, admin)
    if (res.ok) {
      loadAll()
      flash('Operational settings saved & applied live to storefront checkout.')
    }
  }

  const handleAddAdmin = (e) => {
    e.preventDefault()
    setAdminError('')
    const res = adminUsersService.add(newAdmin, admin)
    if (res.ok) {
      setNewAdmin({ name: '', email: '', role: 'admin' })
      loadAll()
      flash('Added admin account (frontend roster ready for Firebase custom claims).')
    } else {
      setAdminError(res.error)
    }
  }

  const handleRemoveAdmin = (email) => {
    setAdminError('')
    const res = adminUsersService.remove(email, admin)
    if (res.ok) {
      loadAll()
      flash(`Removed admin ${email}.`)
    } else {
      setAdminError(res.error)
    }
  }

  const filteredLogs = logs.filter((l) => {
    const q = logSearch.trim().toLowerCase()
    if (!q) return true
    return (
      String(l.action || '').toLowerCase().includes(q) ||
      String(l.target || '').toLowerCase().includes(q) ||
      String(l.actorName || '').toLowerCase().includes(q) ||
      String(l.note || '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-8">
      <div>
        <p className="type-eyebrow mb-1.5">System Configuration &amp; Accountability</p>
        <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
          Settings, admins &amp; audit log.
        </h1>
        <p className="mt-2 text-[15.5px] text-[#66584D]">
          Control checkout availability, stock reservation window, max dozens per order, verified admin roster, and append-only operational history.
        </p>
      </div>

      {isFirebaseAdmin && (
        <div className="rounded-[18px] border border-[#C97A16]/45 bg-[#FEF3D6] px-5 py-3.5 text-[13.5px] text-[#8C5208]">
          <strong>Backend note:</strong> Under currently deployed <code className="rounded bg-white/70 px-1">firestore.rules</code>, <code className="rounded bg-white/70 px-1">adminSettings</code> is read-only and <code className="rounded bg-white/70 px-1">adminLogs</code> / admin roster management callables are not deployed yet. Changes here stay local preview only until those rules/callables are added.
        </div>
      )}

      {toast && (
        <div role="status" className="flex items-center gap-2 rounded-[16px] border border-[#234B26]/25 bg-[#E1EAE0] px-5 py-3 text-[14px] font-semibold text-[#234B26]">
          <Check size={16} />
          <span>{toast}</span>
        </div>
      )}

      {/* 1. General Settings */}
      <form onSubmit={handleSaveSettings} className="rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 shadow-[0_8px_24px_rgba(44,26,16,0.04)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Settings size={20} className="text-[#C97A16]" />
            <h2 className="font-editorial-semi text-[26px] leading-none text-[#2C1A10]">
              adminSettings / general
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setSettings((s) => ({ ...s, checkoutEnabled: !s.checkoutEnabled }))}
            className={`cursor-pointer rounded-full px-4 py-2 text-[13px] font-bold transition-colors ${
              settings.checkoutEnabled
                ? 'bg-[#E1EAE0] text-[#234B26]'
                : 'bg-[#F4D8CC] text-[#9E2711]'
            }`}
          >
            {settings.checkoutEnabled ? '● Checkout ENABLED' : '○ Checkout PAUSED'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#6B3E26]">Reservation Hold (minutes)</label>
            <input
              type="number"
              min={5}
              max={120}
              value={settings.reservationMinutes}
              onChange={(e) => setSettings((s) => ({ ...s, reservationMinutes: Number(e.target.value) }))}
              className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14.5px] font-semibold tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#6B3E26]">Max Qty Per Order (dozens)</label>
            <input
              type="number"
              min={1}
              max={100}
              value={settings.maxQtyPerOrder}
              onChange={(e) => setSettings((s) => ({ ...s, maxQtyPerOrder: Number(e.target.value) }))}
              className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14.5px] font-semibold tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#6B3E26]">Default Low-Stock Alert (doz)</label>
            <input
              type="number"
              min={1}
              max={200}
              value={settings.lowStockThreshold}
              onChange={(e) => setSettings((s) => ({ ...s, lowStockThreshold: Number(e.target.value) }))}
              className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14.5px] font-semibold tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#6B3E26]">Bulk / Support Phone</label>
            <input
              type="text"
              value={settings.bulkContactPhone}
              onChange={(e) => setSettings((s) => ({ ...s, bulkContactPhone: e.target.value }))}
              className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#6B3E26]">Support Email</label>
            <input
              type="email"
              value={settings.supportEmail}
              onChange={(e) => setSettings((s) => ({ ...s, supportEmail: e.target.value }))}
              className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[13px] font-semibold text-[#6B3E26]">Checkout Pause Banner Message (optional)</label>
          <input
            type="text"
            value={settings.maintenanceNote || ''}
            onChange={(e) => setSettings((s) => ({ ...s, maintenanceNote: e.target.value }))}
            placeholder="Shown in Cart & Checkout only when Checkout is paused"
            className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]"
          />
        </div>

        <button type="submit" className="btn-gold h-11 cursor-pointer px-6 text-[14.5px]">
          <Save size={15} />
          <span>Save settings</span>
        </button>
      </form>

      {/* 2. Verified Admin Users Roster */}
      <section className="rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 shadow-[0_8px_24px_rgba(44,26,16,0.04)]">
        <div className="mb-4 flex items-center gap-2.5">
          <Users size={20} className="text-[#234B26]" />
          <div>
            <h2 className="font-editorial-semi text-[26px] leading-none text-[#2C1A10]">
              Verified admin accounts
            </h2>
            <p className="mt-1 text-[13px] text-[#66584D]">
              Frontend UI ready for Firebase <span className="font-mono text-[12px]">admin: true</span> + <span className="font-mono text-[12px]">email_verified: true</span> custom claims. Last active admin cannot be removed.
            </p>
          </div>
        </div>

        {adminError && (
          <p className="mb-4 rounded-[12px] bg-[#F4D8CC] px-4 py-2 text-[13px] font-semibold text-[#9E2711]">
            {adminError}
          </p>
        )}

        <form onSubmit={handleAddAdmin} className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
          <input
            type="text"
            placeholder="Full name"
            value={newAdmin.name}
            onChange={(e) => setNewAdmin((p) => ({ ...p, name: e.target.value }))}
            className="rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]"
          />
          <input
            type="email"
            required
            placeholder="admin@example.com"
            value={newAdmin.email}
            onChange={(e) => setNewAdmin((p) => ({ ...p, email: e.target.value }))}
            className="rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px] sm:col-span-2"
          />
          <button type="submit" className="btn-gold h-[42px] cursor-pointer px-4 text-[13.5px]">
            <Plus size={15} />
            <span>Add admin</span>
          </button>
        </form>

        <div className="space-y-2.5">
          {admins.map((a) => (
            <div key={a.email} className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#D6CEBF] bg-white px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E1EAE0] text-[#234B26]">
                  <ShieldCheck size={16} />
                </span>
                <div>
                  <p className="text-[14.5px] font-semibold text-[#2C1A10]">{a.name}</p>
                  <p className="text-[12.5px] text-[#66584D]">{a.email} · role: {a.role}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleRemoveAdmin(a.email)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#9E2711]/35 px-3 py-1 text-[12px] font-semibold text-[#9E2711] hover:bg-[#F4D8CC]"
              >
                <Trash2 size={12} />
                <span>Remove</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Append-Only Audit Log Viewer */}
      <section className="overflow-hidden rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] shadow-[0_8px_24px_rgba(44,26,16,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D6CEBF] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <History size={20} className="text-[#6B3E26]" />
            <div>
              <h2 className="font-editorial-semi text-[26px] leading-none text-[#2C1A10]">
                adminLogs (append-only)
              </h2>
              <p className="mt-1 text-[13px] text-[#66584D]">
                Every price, stock, shipping, pincode, refund, status, cancellation, and settings change recorded with actor &amp; time.
              </p>
            </div>
          </div>
          <input
            type="search"
            value={logSearch}
            onChange={(e) => setLogSearch(e.target.value)}
            placeholder="Filter logs..."
            className="rounded-full border border-[#D6CEBF] bg-white px-4 py-2 text-[13.5px] focus:border-[#C97A16] focus:outline-none"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#D6CEBF] bg-[#EBE7DC]/65 text-[11.5px] font-bold tracking-[0.05em] text-[#6B3E26] uppercase">
                <th className="px-5 py-3">Timestamp</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-5 py-3">Details / Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D6CEBF]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-[#66584D]">
                    No audit events logged yet. Update a price, stock level, or order status to see events recorded here.
                  </td>
                </tr>
              ) : (
                filteredLogs.slice(0, 80).map((log) => (
                  <tr key={log.id} className="hover:bg-[#EBE7DC]/35">
                    <td className="px-5 py-3 whitespace-nowrap text-[#66584D] tabular-nums">
                      {new Date(log.timestamp).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-[#EBE7DC] px-2.5 py-0.5 text-[11.5px] font-bold text-[#2C1A10]">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-[#2C1A10]">{log.actorName}</td>
                    <td className="px-4 py-3 font-mono text-[12px] text-[#6B3E26]">{log.target}</td>
                    <td className="px-5 py-3 text-[#66584D]">
                      {log.note ? <span>{log.note}</span> : null}
                      {log.newValue ? (
                        <span className="ml-1 font-mono text-[11.5px] text-[#2C1A10]">
                          {JSON.stringify(log.newValue)}
                        </span>
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
