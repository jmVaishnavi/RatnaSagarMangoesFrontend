import { useState } from 'react'
import { motion } from 'framer-motion'
import { Tag } from 'lucide-react'
import { MANGO_SIZES, PRODUCTS, formatINR, getUnitPrice } from '../data/products'
import { useCart } from '../context/CartContext'
import { useLocationContext } from '../context/LocationContext'
import { usePricing } from '../context/PricingContext'

export default function CrowdCalculator() {
  const [people, setPeople] = useState(6)
  const [size, setSize] = useState('Medium')
  const { addItem } = useCart()
  const { isServiceable, openPicker, districtName, liveCatalogue } = useLocationContext()
  const { getPriceInfo, discountLabel } = usePricing()

  const alphonso = PRODUCTS[0]
  const sizeInfo = alphonso.sizes[size]
  const liveMatch = (liveCatalogue || []).find(
    (c) =>
      String(c.productId || '').toLowerCase() === 'alphonso' &&
      String(c.variantLabel || '').toLowerCase().includes(size.toLowerCase())
  )
  const priceInfo = liveMatch
    ? {
        original: Math.round(liveMatch.actualPricePaise / 100),
        final: Math.round(liveMatch.discountedPricePaise / 100),
        discountPercent:
          liveMatch.actualPricePaise > liveMatch.discountedPricePaise
            ? Math.round(((liveMatch.actualPricePaise - liveMatch.discountedPricePaise) / liveMatch.actualPricePaise) * 100)
            : 0,
      }
    : getPriceInfo('alphonso', size, districtName, getUnitPrice(alphonso, size, districtName))
  const unitPrice = priceInfo.final
  const originalUnitPrice = priceInfo.original
  // Estimate ~2.5 mangoes per person for a week of enjoyment
  const totalMangoes = Math.ceil(people * 2.5)
  const dozensNeeded = Math.max(1, Math.ceil(totalMangoes / 12))
  const totalPrice = dozensNeeded * unitPrice
  const originalTotalPrice = dozensNeeded * originalUnitPrice
  const totalSavings = Math.max(0, originalTotalPrice - totalPrice)
  const sliderPercent = ((people - 2) / (24 - 2)) * 100

  const handleAdd = () => {
    if (!isServiceable) {
      openPicker()
      return
    }
    addItem(
      {
        id: liveMatch ? liveMatch.catalogItemId : `alphonso-${size}-${districtName}`,
        catalogItemId: liveMatch ? liveMatch.catalogItemId : null,
        productId: liveMatch ? liveMatch.productId : 'alphonso',
        varietyId: liveMatch ? liveMatch.varietyId : null,
        name: liveMatch ? liveMatch.productName : 'Alphonso',
        size: liveMatch ? liveMatch.variantLabel : size,
        subtitle: `${size} (${sizeInfo.weight}) · ${districtName}`,
        weight: sizeInfo.packNote,
        price: unitPrice,
        image: liveMatch?.imageUrl || alphonso.image,
        slug: 'alphonso',
      },
      dozensNeeded
    )
  }

  return (
    <section id="calculator" className="scroll-mt-24 bg-[#EBE7DC] py-20 md:py-28">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-10">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left Copy — slides in from left */}
          <motion.div
            initial={{ opacity: 0, x: -42 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <p className="type-eyebrow mb-3">Family box calculator</p>
            <h2 className="type-h2 text-[#2C1A10]">Ordering for family?</h2>
            <p className="mt-5 max-w-[440px] text-[18px] leading-[1.5] text-[#66584D] md:text-[20px]">
              Slide to match your household size and pick Small, Medium or Large dozens — we&apos;ll estimate the exact crates you need.
            </p>
          </motion.div>

          {/* Right Raw Linen Ivory Panel — slides in from right */}
          <motion.div
            initial={{ opacity: 0, x: 42, scale: 0.97 }}
            whileInView={{ opacity: 1, x: 0, scale: 1 }}
            viewport={{ once: false, amount: 0.16 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 shadow-[0_24px_56px_rgba(44,26,16,0.08)] sm:p-9 lg:col-span-7"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <label
                htmlFor="family-slider"
                className="text-[16px] font-medium text-[#6B3E26]"
              >
                Mangoes for
              </label>
              <motion.div
                key={people}
                initial={{ scale: 1.08 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.16 }}
                className="font-editorial-semi text-[44px] leading-none text-[#2C1A10] tabular-nums sm:text-[52px]"
              >
                {people}{' '}
                <span className="text-[24px] font-medium text-[#66584D] sm:text-[28px]">
                  people
                </span>
              </motion.div>
            </div>

            <div className="mt-6">
              <input
                id="family-slider"
                type="range"
                min={2}
                max={24}
                step={1}
                value={people}
                onChange={(e) => setPeople(Number(e.target.value))}
                className="yaji-slider"
                style={{
                  background: `linear-gradient(to right, #E8AB37 0%, #E8AB37 ${sliderPercent}%, #B89572 ${sliderPercent}%, #B89572 100%)`,
                }}
              />
              <div className="mt-2 flex justify-between text-[13px] font-medium text-[#66584D] tabular-nums">
                <span>2</span>
                <span>12</span>
                <span>24</span>
              </div>
            </div>

            {/* Size pills */}
            <div className="mt-7 flex flex-wrap gap-2">
              {MANGO_SIZES.map((sz) => {
                const active = sz === size
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSize(sz)}
                    className={`relative cursor-pointer rounded-full px-5 py-2.5 text-[15px] font-semibold transition-colors ${
                      active ? 'text-[#2C1A10]' : 'text-[#66584D] hover:text-[#2C1A10]'
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="calc-size-pill"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-[#E8AB37]"
                      />
                    ) : (
                      <span className="absolute inset-0 rounded-full border border-[#D6CEBF] bg-[#EBE7DC]" />
                    )}
                    <span className="relative z-10">{sz}</span>
                  </button>
                )
              })}
            </div>

            {/* 3 Live Output Tiles */}
            <div className="mt-7 grid grid-cols-3 gap-3 sm:gap-4">
              <div className="rounded-[16px] border border-[#D6CEBF] bg-[#EBE7DC] p-4 sm:p-5">
                <p className="font-editorial-semi text-[30px] leading-none text-[#2C1A10] tabular-nums sm:text-[38px]">
                  {totalMangoes}
                </p>
                <p className="mt-2 text-[14px] text-[#6B3E26]">mangoes / wk</p>
              </div>
              <div className="rounded-[16px] border border-[#D6CEBF] bg-[#EBE7DC] p-4 sm:p-5">
                <p className="font-editorial-semi text-[30px] leading-none text-[#2C1A10] tabular-nums sm:text-[38px]">
                  {dozensNeeded}
                </p>
                <p className="mt-2 text-[14px] text-[#6B3E26]">
                  {dozensNeeded === 1 ? 'dozen box' : 'dozen boxes'}
                </p>
              </div>
              <div className="rounded-[16px] border border-[#D6CEBF] bg-[#EBE7DC] p-4 sm:p-5">
                {totalSavings > 0 && (
                  <p className="mb-1 text-[12px] text-[#66584D] line-through tabular-nums">
                    {formatINR(originalTotalPrice)}
                  </p>
                )}
                <p className="font-editorial-semi text-[28px] leading-none text-[#C97A16] tabular-nums sm:text-[34px]">
                  {formatINR(totalPrice)}
                </p>
                <p className="mt-2 text-[14px] text-[#6B3E26]">{size} Alphonso</p>
              </div>
            </div>

            {totalSavings > 0 && (
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#E1EAE0] px-3.5 py-1.5 text-[13px] font-semibold text-[#234B26]">
                <Tag size={13} />
                <span>
                  {discountLabel || 'Orchard offer'}: You save {formatINR(totalSavings)} ({priceInfo.discountPercent}% OFF)
                </span>
              </div>
            )}

            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleAdd}
              className="btn-gold mt-6 h-[54px] w-full cursor-pointer text-[17px] tabular-nums"
            >
              Add {dozensNeeded} {dozensNeeded === 1 ? 'dozen' : 'dozens'} · {formatINR(totalPrice)}
            </motion.button>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
