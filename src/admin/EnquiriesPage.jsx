import { useCallback, useEffect, useMemo, useState } from 'react'
import { MessageCircle, RefreshCw, Trash2 } from 'lucide-react'
import { enquiryService, STORE_UPDATE_EVENT } from '../services/firebaseService'
import { SITE_CONFIG } from '../config/siteConfig'

const STATUS_STYLE = {
  new: 'bg-[#F4D8CC] text-[#9E2711] border-[#C97A16]/30',
  contacted: 'bg-[#FEF3D6] text-[#8C5208] border-[#E8AB37]/45',
  resolved: 'bg-[#E1EAE0] text-[#234B26] border-[#234B26]/25',
}

export default function EnquiriesPage() {
  const [enquiries, setEnquiries] = useState([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')

  const loadEnquiries = useCallback(() => {
    setEnquiries(enquiryService.getAll())
  }, [])

  useEffect(() => {
    loadEnquiries()
    window.addEventListener(STORE_UPDATE_EVENT, loadEnquiries)
    return () => window.removeEventListener(STORE_UPDATE_EVENT, loadEnquiries)
  }, [loadEnquiries])

  const filtered = useMemo(() => {
    return enquiries.filter((e) => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false
      if (typeFilter !== 'all' && e.type !== typeFilter) return false
      return true
    })
  }, [enquiries, statusFilter, typeFilter])

  const handleStatusChange = async (id, status) => {
    await enquiryService.update(id, { status })
    loadEnquiries()
  }

  const handleNoteChange = async (id, note) => {
    await enquiryService.update(id, { note })
    loadEnquiries()
  }

  const handleDelete = async (id) => {
    await enquiryService.remove(id)
    loadEnquiries()
  }

  const buildReplyUrl = (enq) => {
    const cleanPhone = (enq.phone || '').replace(/\D/g, '')
    const target = cleanPhone.length >= 10 ? `91${cleanPhone.slice(-10)}` : SITE_CONFIG.whatsappNumbers.default
    const msg = `Hello ${enq.name}, thank you for contacting ${SITE_CONFIG.brandName} regarding "${enq.message.slice(0, 60)}". How may we assist you further?`
    return `https://wa.me/${target}?text=${encodeURIComponent(msg)}`
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-eyebrow mb-1.5">Customer &amp; Bulk Requests</p>
          <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
            Enquiries.
          </h1>
          <p className="mt-2 text-[15.5px] text-[#66584D]">
            Track Contact form messages, Corporate gifting requests, and outside-city delivery enquiries.
          </p>
        </div>

        <button
          type="button"
          onClick={loadEnquiries}
          className="btn-crate-outline h-11 cursor-pointer px-4 text-[14px]"
        >
          <RefreshCw size={15} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-[#D6CEBF] bg-[#F6F3EC] p-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: `All (${enquiries.length})` },
            { id: 'new', label: 'New' },
            { id: 'contacted', label: 'Contacted' },
            { id: 'resolved', label: 'Resolved' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                statusFilter === f.id
                  ? 'bg-[#2C1A10] text-[#E8AB37]'
                  : 'border border-[#D6CEBF] bg-[#EBE7DC] text-[#2C1A10]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter by enquiry type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="cursor-pointer rounded-full border border-[#D6CEBF] bg-white px-4 py-1.5 text-[13px] font-semibold text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
        >
          <option value="all">All types</option>
          <option value="Contact">Contact form</option>
          <option value="Corporate">Corporate &amp; Bulk</option>
          <option value="Other city">Other city</option>
        </select>
      </div>

      {/* Enquiry Cards */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-[24px] border border-[#D6CEBF] bg-[#F6F3EC] p-12 text-center text-[#66584D]">
            No enquiries found for this filter.
          </div>
        ) : (
          filtered.map((enq) => (
            <article
              key={enq.id}
              className="rounded-[22px] border border-[#D6CEBF] bg-[#F6F3EC] p-5 shadow-[0_6px_22px_rgba(44,26,16,0.04)] sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[13px] font-bold text-[#6B3E26]">{enq.id}</span>
                    <span className="rounded-full bg-[#EBE7DC] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#2C1A10]">
                      {enq.type}
                    </span>
                    {enq.city && (
                      <span className="rounded-full bg-[#E1EAE0] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#234B26]">
                        {enq.city}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-[18px] font-semibold text-[#2C1A10]">
                    {enq.name}
                  </h3>
                  <p className="text-[13.5px] text-[#66584D]">
                    {enq.email} {enq.phone ? `· ${enq.phone}` : ''} ·{' '}
                    {new Date(enq.createdAt).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                  <p className="mt-3 rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-3 text-[15px] leading-[1.5] text-[#2C1A10]">
                    {enq.message}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Status for ${enq.id}`}
                    value={enq.status}
                    onChange={(e) => handleStatusChange(enq.id, e.target.value)}
                    className={`cursor-pointer rounded-full border px-3.5 py-2 text-[13px] font-semibold focus:outline-none ${STATUS_STYLE[enq.status] || ''}`}
                  >
                    <option value="new" className="bg-white text-[#2C1A10]">New</option>
                    <option value="contacted" className="bg-white text-[#2C1A10]">Contacted</option>
                    <option value="resolved" className="bg-white text-[#2C1A10]">Resolved</option>
                  </select>

                  <a
                    href={buildReplyUrl(enq)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-gold h-9 px-4 text-[13px]"
                  >
                    <MessageCircle size={14} />
                    <span>WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => handleDelete(enq.id)}
                    aria-label={`Delete enquiry ${enq.id}`}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#D6CEBF] text-[#66584D] hover:border-[#9E2711] hover:text-[#9E2711]"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="mt-4">
                <input
                  type="text"
                  defaultValue={enq.note || ''}
                  onBlur={(e) => {
                    if (e.target.value !== (enq.note || '')) {
                      handleNoteChange(enq.id, e.target.value)
                    }
                  }}
                  placeholder="Add internal follow-up note (auto-saves when you click away)..."
                  className="w-full rounded-[12px] border border-[#D6CEBF] bg-[#EBE7DC]/60 px-3.5 py-2 text-[13.5px] text-[#2C1A10] placeholder:text-[#66584D]/70 focus:border-[#C97A16] focus:bg-white focus:outline-none"
                />
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  )
}
