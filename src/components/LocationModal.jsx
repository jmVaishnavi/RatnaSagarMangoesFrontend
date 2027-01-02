import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, CheckCircle2, MapPin, MessageCircle, Search, X } from 'lucide-react'
import { useLocationContext } from '../context/LocationContext'
import { shippingService } from '../services/firebaseService'
import { buildOtherCityWhatsAppUrl } from '../config/siteConfig'
import { formatINR } from '../data/products'

export default function LocationModal() {
  const {
    district,
    getLocationName,
    setDistrict,
    pincode,
    setPincode,
    checkPincodeAsync,
    usingLiveLocations,
    customCity,
    setCustomCity,
    pickerOpen,
    closePicker,
    supportedDistricts,
  } = useLocationContext()

  const [pinInput, setPinInput] = useState(pincode || '')
  const [pinResult, setPinResult] = useState(null)

  const isOther = district === 'Other'
  const shippingRules = shippingService.getAll()

  const handleCheckPin = async (e) => {
    e.preventDefault()
    const res = await checkPincodeAsync(pinInput)
    setPinResult(res)
    if (res.valid) {
      setPincode(res.pincode)
      if (res.serviceable && res.locationId) {
        setDistrict(res.locationId)
      } else {
        setDistrict('Other')
        setCustomCity(res.city || `Pincode ${res.pincode}`)
      }
    }
  }

  return (
    <AnimatePresence>
      {pickerOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closePicker}
            className="fixed inset-0 z-[90] bg-[#2C1A10]/60 backdrop-blur-[3px]"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Select delivery location"
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="fixed top-1/2 left-1/2 z-[100] max-h-[90vh] w-[calc(100%-32px)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-7 text-[#2C1A10] shadow-[0_32px_70px_rgba(44,26,16,0.3)] sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="type-eyebrow flex items-center gap-1.5">
                  <MapPin size={15} /> Delivery district &amp; pincode
                </p>
                <h2 className="mt-2 font-editorial-semi text-[32px] leading-tight tracking-[-0.02em]">
                  Select your location
                </h2>
              </div>
              <button
                type="button"
                onClick={closePicker}
                aria-label="Close location selector"
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D6CEBF] text-[#2C1A10] hover:bg-[#EBE7DC]"
              >
                <X size={18} />
              </button>
            </div>

            {/* Pincode Serviceability Checker */}
            <form onSubmit={handleCheckPin} className="mt-5 rounded-[18px] border border-[#D6CEBF] bg-[#EBE7DC] p-3.5">
              <label htmlFor="loc-pin-input" className="mb-1.5 block text-[12.5px] font-bold tracking-[0.04em] text-[#6B3E26] uppercase">
                Check pincode serviceability
              </label>
              <div className="flex gap-2">
                <input
                  id="loc-pin-input"
                  type="text"
                  maxLength={6}
                  inputMode="numeric"
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                    setPinResult(null)
                  }}
                  placeholder="e.g. 411004 or 560038"
                  className="h-[44px] flex-1 rounded-full border border-[#D6CEBF] bg-white px-4 text-[14.5px] text-[#2C1A10] focus:border-[#2C1A10] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#2C1A10] px-4 text-[13.5px] font-semibold text-[#E8AB37] transition-colors hover:bg-[#3F2617]"
                >
                  <Search size={14} />
                  <span>Check</span>
                </button>
              </div>
              {pinResult && (
                <p
                  role="status"
                  className={`mt-2 flex items-center gap-1.5 text-[13px] font-medium ${
                    pinResult.serviceable ? 'text-[#234B26]' : 'text-[#9E2711]'
                  }`}
                >
                  {pinResult.serviceable && <CheckCircle2 size={14} className="shrink-0" />}
                  <span>{pinResult.message}</span>
                </p>
              )}
            </form>

            <p className="mt-4 text-[14.5px] leading-[1.5] text-[#66584D]">
              Direct website checkout is active for the operational locations below. Shipping fees are shown clearly before payment.
            </p>

            {/* District options */}
            <div className="mt-4 flex flex-col gap-2.5">
              {supportedDistricts.map((city) => {
                const active = district === city
                const cityLabel = getLocationName(city)
                const rule = shippingRules[city]
                const feeLabel = usingLiveLocations
                  ? 'Shipping shown at checkout quote'
                  : !rule || rule.isActive === false || rule.flatFee === 0
                    ? 'Free Delivery'
                    : rule.freeShippingThreshold > 0
                      ? `${formatINR(rule.flatFee)} shipping · Free ${formatINR(rule.freeShippingThreshold)}+`
                      : `${formatINR(rule.flatFee)} flat shipping`

                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => {
                      setDistrict(city)
                      closePicker()
                    }}
                    className={`flex cursor-pointer items-center justify-between rounded-[18px] border px-5 py-4 text-left transition-all ${
                      active
                        ? 'border-[#2C1A10] bg-[#2C1A10] text-[#F6F3EC]'
                        : 'border-[#D6CEBF] bg-white text-[#2C1A10] hover:border-[#6B3E26]'
                    }`}
                  >
                    <div>
                      <span className="text-[17px] font-semibold">{cityLabel}</span>
                      <span
                        className={`mt-0.5 block text-[12.5px] font-medium ${
                          active ? 'text-[#E8AB37]' : 'text-[#234B26]'
                        }`}
                      >
                        {feeLabel}
                      </span>
                    </div>
                    {active && <Check size={18} className="text-[#E8AB37]" />}
                  </button>
                )
              })}

              <button
                type="button"
                onClick={() => setDistrict('Other')}
                className={`flex cursor-pointer items-center justify-between rounded-[18px] border px-5 py-4 text-left transition-all ${
                  isOther
                    ? 'border-[#C97A16] bg-[#2C1A10] text-[#F6F3EC]'
                    : 'border-[#D6CEBF] bg-white text-[#2C1A10] hover:border-[#6B3E26]'
                }`}
              >
                <div>
                  <span className="text-[17px] font-semibold">Other city</span>
                  <span
                    className={`block text-[12.5px] ${
                      isOther ? 'text-[#CBBBA8]' : 'text-[#66584D]'
                    }`}
                  >
                    Order directly via WhatsApp
                  </span>
                </div>
                {isOther && <MessageCircle size={18} className="text-[#E8AB37]" />}
              </button>
            </div>

            {/* Other city WhatsApp redirect */}
            {isOther && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 rounded-[20px] border border-[#B89572]/50 bg-[#EBE7DC] p-4"
              >
                <p className="text-[14px] leading-[1.45] text-[#2C1A10]">
                  We don&apos;t accept direct website checkout outside serviceable locations yet.
                  Message us on WhatsApp and we&apos;ll check courier options!
                </p>
                <input
                  type="text"
                  value={customCity}
                  onChange={(e) => setCustomCity(e.target.value)}
                  placeholder="Enter your city (optional)"
                  className="mt-3 h-[46px] w-full rounded-full border border-[#D6CEBF] bg-white px-4 text-[15px] text-[#2C1A10] placeholder:text-[#66584D]/70 focus:border-[#2C1A10] focus:outline-none"
                />
                <a
                  href={buildOtherCityWhatsAppUrl(customCity)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold mt-3 h-[48px] w-full text-[16px]"
                >
                  <MessageCircle size={18} />
                  <span>Continue on WhatsApp</span>
                </a>
              </motion.div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
