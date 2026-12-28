import { useEffect, useState } from 'react'
import { Check, Percent, RotateCcw, Save } from 'lucide-react'
import { usePricing, applyDiscount } from '../context/PricingContext'
import { MANGO_SIZES, PRODUCTS, formatINR } from '../data/products'

export default function PricingPage() {
  const { config, savePricing, resetPricing } = usePricing()
  const [draft, setDraft] = useState(config)
  const [savedBanner, setSavedBanner] = useState('')

  useEffect(() => {
    setDraft(config)
  }, [config])

  const updatePrice = (varietyId, city, size, val) => {
    const num = Math.max(0, Math.round(Number(val) || 0))
    setDraft((prev) => ({
      ...prev,
      varieties: {
        ...prev.varieties,
        [varietyId]: {
          ...prev.varieties[varietyId],
          [city]: {
            ...prev.varieties[varietyId][city],
            [size]: num,
          },
        },
      },
    }))
  }

  const toggleStock = (varietyId) => {
    setDraft((prev) => ({
      ...prev,
      varieties: {
        ...prev.varieties,
        [varietyId]: {
          ...prev.varieties[varietyId],
          inStock: prev.varieties[varietyId].inStock === false,
        },
      },
    }))
  }

  const handleSave = async () => {
    const res = await savePricing(draft)
    if (res.ok) {
      setSavedBanner('Saved! New mango prices and discount percentage are now live on the user storefront.')
      setTimeout(() => setSavedBanner(''), 3500)
    }
  }

  const handleReset = async () => {
    const res = await resetPricing()
    if (res.ok) {
      setSavedBanner('Reset to default RatnaSagar orchard prices.')
      setTimeout(() => setSavedBanner(''), 3000)
    }
  }

  const samplePreview = applyDiscount(
    draft.varieties?.alphonso?.Pune?.Medium ?? 750,
    draft
  )

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-eyebrow mb-1.5">Live Storefront Pricing</p>
          <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
            Prices &amp; discounts.
          </h1>
          <p className="mt-2 text-[15.5px] text-[#66584D]">
            Every change saved here updates the user Hero, Shop, Product pages, Calculator &amp; Bundles immediately.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="btn-crate-outline h-11 cursor-pointer px-4 text-[14px]"
          >
            <RotateCcw size={15} />
            <span>Reset defaults</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="btn-gold h-11 cursor-pointer px-6 text-[15px]"
          >
            <Save size={16} />
            <span>Save &amp; publish live</span>
          </button>
        </div>
      </div>

      {savedBanner && (
        <div role="status" className="flex items-center gap-2.5 rounded-[16px] border border-[#234B26]/25 bg-[#E1EAE0] px-5 py-3.5 text-[14.5px] font-semibold text-[#234B26]">
          <Check size={18} />
          <span>{savedBanner}</span>
        </div>
      )}

      {/* Global Discount Controller */}
      <section className="rounded-[28px] bg-[#2C1A10] p-6 text-[#F6F3EC] shadow-[0_18px_46px_rgba(44,26,16,0.16)] sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-[540px]">
            <div className="mb-2 flex items-center gap-2 text-[#E8AB37]">
              <Percent size={18} />
              <span className="text-[12.5px] font-bold tracking-[0.1em] uppercase">
                Global Discount Controller
              </span>
            </div>
            <h2 className="font-editorial-semi text-[28px] leading-tight">
              Set seasonal discount percentage
            </h2>
            <p className="mt-1.5 text-[14.5px] text-[#CBBBA8]">
              When enabled, every mango box automatically shows a strikethrough price and gold &ldquo;% OFF&rdquo; badge.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setDraft((prev) => ({ ...prev, discountActive: !prev.discountActive }))
            }
            aria-pressed={draft.discountActive}
            className={`inline-flex h-12 shrink-0 cursor-pointer items-center gap-3 rounded-full px-6 text-[14.5px] font-bold transition-all ${
              draft.discountActive
                ? 'bg-[#E8AB37] text-[#2C1A10]'
                : 'border border-[#B89572]/45 bg-[#382215] text-[#CBBBA8]'
            }`}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                draft.discountActive ? 'bg-[#234B26]' : 'bg-[#B89572]/50'
              }`}
            />
            <span>{draft.discountActive ? 'Discount ACTIVE' : 'Discount OFF'}</span>
          </button>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <label htmlFor="discount-range" className="mb-2 flex items-center justify-between text-[14px] font-medium text-[#CBBBA8]">
              <span>Discount percentage (0% – 50%)</span>
              <span className="font-editorial-semi text-[24px] text-[#E8AB37] tabular-nums">
                {draft.discountPercent}%
              </span>
            </label>
            <input
              id="discount-range"
              type="range"
              min={0}
              max={50}
              step={1}
              value={draft.discountPercent}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  discountPercent: Number(e.target.value),
                  discountActive: Number(e.target.value) > 0 ? prev.discountActive : false,
                }))
              }
              className="yaji-slider"
              style={{
                background: `linear-gradient(to right, #E8AB37 0%, #E8AB37 ${draft.discountPercent * 2}%, #6B3E26 ${draft.discountPercent * 2}%, #6B3E26 100%)`,
              }}
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="discount-label" className="mb-2 block text-[14px] font-medium text-[#CBBBA8]">
              Offer label
            </label>
            <input
              id="discount-label"
              type="text"
              value={draft.discountLabel || ''}
              onChange={(e) => setDraft((prev) => ({ ...prev, discountLabel: e.target.value }))}
              placeholder="Seasonal Orchard Offer"
              className="w-full rounded-[14px] border border-[#B89572]/40 bg-[#3B2416] px-4 py-2.5 text-[14.5px] text-[#F6F3EC] placeholder:text-[#CBBBA8]/50 focus:border-[#E8AB37] focus:outline-none"
            />
          </div>

          <div className="rounded-[16px] border border-[#E8AB37]/30 bg-[#3B2416] px-4 py-3 md:col-span-3">
            <p className="text-[11.5px] font-semibold tracking-[0.06em] text-[#CBBBA8] uppercase">
              Preview (Alphonso Med, Pune)
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-editorial-semi text-[26px] leading-none text-[#E8AB37] tabular-nums">
                {formatINR(samplePreview.final)}
              </span>
              {samplePreview.hasDiscount && (
                <span className="text-[14px] text-[#CBBBA8] line-through tabular-nums">
                  {formatINR(samplePreview.original)}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Per-Variety Pricing Matrix */}
      <div className="space-y-6">
        {PRODUCTS.map((product) => {
          const v = draft.varieties?.[product.id]
          if (!v) return null
          const isInStock = v.inStock !== false

          return (
            <section
              key={product.id}
              className="overflow-hidden rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] shadow-[0_8px_24px_rgba(44,26,16,0.05)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D6CEBF] bg-[#EBE7DC]/70 px-6 py-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-12 items-center justify-center rounded-[12px] bg-[#F6F3EC] p-1.5">
                    <img src={product.image} alt={product.name} className="h-full w-full object-contain" />
                  </div>
                  <div>
                    <p className="text-[12px] font-bold tracking-[0.06em] text-[#6B3E26] uppercase">
                      {product.number} · {product.origin}
                    </p>
                    <h3 className="font-editorial-semi text-[26px] leading-tight text-[#2C1A10]">
                      {product.name}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleStock(product.id)}
                  className={`cursor-pointer rounded-full px-4 py-2 text-[13px] font-bold transition-colors ${
                    isInStock
                      ? 'bg-[#E1EAE0] text-[#234B26] hover:bg-[#D0E2CF]'
                      : 'bg-[#F4D8CC] text-[#9E2711] hover:bg-[#EBC4B3]'
                  }`}
                >
                  {isInStock ? '● In Stock (click to mark Sold Out)' : '○ Sold Out (click to restock)'}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-2">
                {['Pune', 'Bangalore'].map((city) => (
                  <div key={city} className="rounded-[20px] border border-[#D6CEBF] bg-[#EBE7DC]/45 p-5">
                    <p className="mb-4 text-[14px] font-bold tracking-[0.04em] text-[#2C1A10] uppercase">
                      {city} prices (₹ / dozen)
                    </p>
                    <div className="grid grid-cols-3 gap-3">
                      {MANGO_SIZES.map((sz) => {
                        const raw = v[city]?.[sz] ?? 0
                        const info = applyDiscount(raw, draft)
                        return (
                          <div key={sz}>
                            <label
                              htmlFor={`${product.id}-${city}-${sz}`}
                              className="mb-1.5 block text-[13px] font-semibold text-[#6B3E26]"
                            >
                              {sz}
                            </label>
                            <input
                              id={`${product.id}-${city}-${sz}`}
                              type="number"
                              min={0}
                              step={10}
                              value={raw}
                              onChange={(e) => updatePrice(product.id, city, sz, e.target.value)}
                              className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3 py-2 text-[15px] font-semibold tabular-nums text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                            />
                            <p className="mt-1 text-[12px] font-medium text-[#234B26] tabular-nums">
                              {info.hasDiscount ? `Live: ${formatINR(info.final)}` : `Live: ${formatINR(raw)}`}
                            </p>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
