import { AnimatePresence, motion } from 'framer-motion'
import { Check, MapPin, MessageCircle, X } from 'lucide-react'
import { useLocationContext } from '../context/LocationContext'
import { buildOtherCityWhatsAppUrl } from '../config/siteConfig'

export default function LocationModal() {
  const {
    district,
    setDistrict,
    customCity,
    setCustomCity,
    pickerOpen,
    closePicker,
    supportedDistricts,
  } = useLocationContext()

  const isOther = district === 'Other'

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
            className="fixed top-1/2 left-1/2 z-[100] w-[calc(100%-32px)] max-w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-7 text-[#2C1A10] shadow-[0_32px_70px_rgba(44,26,16,0.3)] sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="type-eyebrow flex items-center gap-1.5">
                  <MapPin size={15} /> Delivery district
                </p>
                <h2 className="mt-2 font-editorial-semi text-[32px] leading-tight tracking-[-0.02em]">
                  Select your location
                </h2>
              </div>
              <button
                type="button"
                onClick={closePicker}
                aria-label="Close location selector"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D6CEBF] text-[#2C1A10] hover:bg-[#EBE7DC] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mt-3 text-[16px] leading-[1.52] text-[#66584D]">
              Direct website ordering is currently available for <strong>Pune</strong> and{' '}
              <strong>Bangalore</strong>, with delivery charges included in listed box prices.
            </p>

            {/* District options */}
            <div className="mt-6 flex flex-col gap-2.5">
              {supportedDistricts.map((city) => {
                const active = district === city
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => {
                      setDistrict(city)
                      closePicker()
                    }}
                    className={`flex items-center justify-between rounded-[18px] border px-5 py-4 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#2C1A10] bg-[#2C1A10] text-[#F6F3EC]'
                        : 'border-[#D6CEBF] bg-white text-[#2C1A10] hover:border-[#6B3E26]'
                    }`}
                  >
                    <div>
                      <span className="text-[18px] font-semibold">{city}</span>
                      <span
                        className={`ml-2.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                          active
                            ? 'bg-[#E8AB37] text-[#2C1A10]'
                            : 'bg-[#E1EAE0] text-[#234B26]'
                        }`}
                      >
                        Delivery Included
                      </span>
                    </div>
                    {active && <Check size={18} className="text-[#E8AB37]" />}
                  </button>
                )
              })}

              <button
                type="button"
                onClick={() => setDistrict('Other')}
                className={`flex items-center justify-between rounded-[18px] border px-5 py-4 text-left transition-all cursor-pointer ${
                  isOther
                    ? 'border-[#C97A16] bg-[#2C1A10] text-[#F6F3EC]'
                    : 'border-[#D6CEBF] bg-white text-[#2C1A10] hover:border-[#6B3E26]'
                }`}
              >
                <div>
                  <span className="text-[18px] font-semibold">Other city</span>
                  <span
                    className={`block text-[13px] ${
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
                  We don&apos;t accept direct website checkout outside Pune &amp; Bangalore yet.
                  Message us on WhatsApp and we&apos;ll check express courier options!
                </p>
                <input
                  type="text"
                  value={customCity}
                  onChange={(e) => setCustomCity(e.target.value)}
                  placeholder="Enter your city (optional)"
                  className="mt-3 h-[46px] w-full rounded-full border border-[#D6CEBF] bg-white px-4 text-[15px] text-[#2C1A10] placeholder:text-[#66584D]/70 focus:border-[#2C1A16] focus:outline-none"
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
