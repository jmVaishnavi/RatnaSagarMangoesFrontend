import { useState } from 'react'
import { motion } from 'framer-motion'
import { MapPin, MessageCircle } from 'lucide-react'
import { MANGO_SIZES } from '../data/products'
import { useLocationContext } from '../context/LocationContext'
import { buildOtherCityWhatsAppUrl } from '../config/siteConfig'
import ProductGrid from '../components/ProductGrid'
import CorporateOrders from '../components/CorporateOrders'
import Pricing from '../components/Pricing'
import FAQ from '../components/FAQ'
import Footer from '../components/Footer'
import { GlidePanel, GlideStack } from '../components/GlidePanel'

export default function Shop() {
  const [globalSize, setGlobalSize] = useState('Medium')
  const { district, getLocationName, setDistrict, isServiceable, customCity, supportedDistricts } = useLocationContext()

  return (
    <div className="bg-[#EBE7DC] pt-[68px] md:pt-[78px]">
      {/* Page Header with Location Picker & Global Size Toggle */}
      <section className="border-b border-[#D6CEBF] bg-[#F6F3EC] py-14 md:py-20">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-10">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <motion.div
              initial={{ opacity: 0, x: -38 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.2 }}
              transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="type-eyebrow mb-3">RatnaSagar Mangoes · Shop</p>
              <h1 className="type-h1 text-[#2C1A10]">The mango shelf.</h1>
              <p className="mt-5 max-w-[560px] text-[18px] leading-[1.52] text-[#66584D] md:text-[20px]">
                Select GI-tagged Alphonso, Pairi or Devgad mangoes in Small (150–180 g), Medium (180–210 g) or Large (210–230 g) dozen boxes. Delivery charges included for Pune and Bangalore.
              </p>
            </motion.div>

            {/* Right Controls: Location + Global Size Toggle */}
            <motion.div
              initial={{ opacity: 0, x: 38 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.2 }}
              transition={{ duration: 0.68, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col gap-4 sm:items-start lg:items-end"
            >
              {/* District Selector */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#6B3E26]">
                  <MapPin size={15} className="text-[#234B26]" /> Location:
                </span>
                {[...supportedDistricts, 'Other'].map((city) => {
                  const active = district === city
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setDistrict(city)}
                      className={`rounded-full border px-4 py-2 text-[14px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'border-[#2C1A10] bg-[#2C1A10] text-[#E8AB37]'
                          : 'border-[#D6CEBF] bg-[#EBE7DC] text-[#2C1A10] hover:border-[#6B3E26]'
                      }`}
                    >
                      {city === 'Other' ? 'Other city' : getLocationName(city)}
                    </button>
                  )
                })}
              </div>

              {/* Global Size Toggle */}
              <div className="flex items-center gap-2.5">
                <span className="text-[14px] font-semibold text-[#6B3E26]">Size:</span>
                <div className="inline-flex rounded-full border border-[#D6CEBF] bg-[#EBE7DC] p-1">
                  {MANGO_SIZES.map((sz) => {
                    const active = globalSize === sz
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setGlobalSize(sz)}
                        className={`relative rounded-full px-5 py-2 text-[14px] font-semibold transition-colors cursor-pointer ${
                          active ? 'text-[#2C1A10]' : 'text-[#66584D] hover:text-[#2C1A10]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="shop-global-size"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                            className="absolute inset-0 rounded-full bg-[#E8AB37]"
                          />
                        )}
                        <span className="relative z-10">{sz}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </motion.div>
          </div>

          {/* Banner if user selected Other city */}
          {!isServiceable && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-8 flex flex-col items-start justify-between gap-4 rounded-[22px] border border-[#C97A16] bg-[#2C1A10] p-6 text-[#F6F3EC] sm:flex-row sm:items-center"
            >
              <div>
                <p className="text-[16px] font-semibold text-[#E8AB37]">
                  Outside Pune &amp; Bangalore?
                </p>
                <p className="mt-1 text-[15px] text-[#CBBBA8]">
                  Direct website checkout is limited to Pune &amp; Bangalore. Message us on WhatsApp for custom courier orders to your city.
                </p>
              </div>
              <a
                href={buildOtherCityWhatsAppUrl(customCity)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold h-[48px] shrink-0 px-6 text-[15px]"
              >
                <MessageCircle size={18} />
                <span>Order via WhatsApp</span>
              </a>
            </motion.div>
          )}
        </div>
      </section>

      {/* 3 Mango Varieties with individual & synced Size Toggles */}
      <ProductGrid globalSize={globalSize} />

      {/* Dedicated Corporate & Bulk Orders Section right below Shop cards */}
      <GlideStack>
        <GlidePanel
          id="shop-corporate"
          zIndex={10}
          bgClass="bg-[#2C1A10]"
          scrimOnCover
          scaleOnCover
          nextSelector="#shop-pricing"
        >
          <CorporateOrders />
        </GlidePanel>

        <GlidePanel
          id="shop-pricing"
          zIndex={20}
          isSheet
          bgClass="bg-[#EBE7DC]"
          sheetBorderClass="border-t border-[#D6CEBF]"
          scrimOnCover
          scaleOnCover
          nextSelector="#shop-faq"
        >
          <Pricing />
        </GlidePanel>

        <GlidePanel
          id="shop-faq"
          zIndex={30}
          isSheet
          bgClass="bg-[#EBE7DC]"
          sheetBorderClass="border-t border-[#D6CEBF]"
          scrimOnCover
          scaleOnCover
          nextSelector="#glide-footer"
        >
          <FAQ />
        </GlidePanel>

        <GlidePanel
          id="glide-footer"
          zIndex={40}
          bgClass="bg-[#2C1A10] border-t border-[#E8AB37]/30 shadow-[0_-18px_46px_rgba(20,10,5,0.28)]"
        >
          <Footer />
        </GlidePanel>
      </GlideStack>
    </div>
  )
}
