import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { TRIO_IMAGES, formatINR, getPricingBundles } from '../data/products'
import { TRUST_ITEMS } from '../data/siteContent'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useLocationContext } from '../context/LocationContext'
import { usePricing, applyDiscount } from '../context/PricingContext'
import JarCutout from './JarCutout'

export default function Pricing() {
  const { addItem } = useCart()
  const { isAuthenticated } = useAuth()
  const { district, districtName, isServiceable, openPicker, liveCatalogue, usingLiveLocations } = useLocationContext()
  const { config } = usePricing()
  const navigate = useNavigate()
  const liveAlphonso =
    (liveCatalogue || []).find(
      (c) =>
        String(c.productId || '').toLowerCase() === 'alphonso' &&
        String(c.variantLabel || '').toLowerCase().includes('medium')
    ) ||
    (liveCatalogue || []).find((c) => String(c.productId || '').toLowerCase() === 'alphonso') ||
    (liveCatalogue || [])[0] ||
    null

  const bundles = getPricingBundles(districtName).map((b, idx) => {
    if (usingLiveLocations && liveAlphonso) {
      const dozCount = idx === 1 ? 6 : idx === 2 ? 2 : 1
      const unitOrig = Math.round((Number(liveAlphonso.actualPricePaise) || 0) / 100)
      const unitFinal = Math.round((Number(liveAlphonso.discountedPricePaise) || 0) / 100)
      const pct = unitOrig > unitFinal && unitOrig > 0 ? Math.round(((unitOrig - unitFinal) / unitOrig) * 100) : 0
      return {
        ...b,
        price: unitFinal * dozCount,
        originalPrice: unitOrig * dozCount,
        hasDiscount: unitOrig > unitFinal,
        badge: pct > 0 ? `${pct}% OFF` : b.badge,
        subtitle: `${liveAlphonso.productName} · ${liveAlphonso.variantLabel} × ${dozCount} doz`,
        dozCount,
        cartProduct: {
          id: liveAlphonso.catalogItemId,
          catalogItemId: liveAlphonso.catalogItemId,
          productId: liveAlphonso.productId,
          varietyId: liveAlphonso.varietyId,
          name: liveAlphonso.productName,
          size: liveAlphonso.variantLabel,
          subtitle: `${liveAlphonso.variantLabel}${liveAlphonso.weight ? ` (${liveAlphonso.weight})` : ''} · ${districtName}`,
          weight: `${dozCount} Dozen`,
          price: unitFinal,
          image: liveAlphonso.imageUrl || b.image,
          slug: liveAlphonso.slug || 'alphonso',
        },
      }
    }
    const info = applyDiscount(b.price, config)
    return {
      ...b,
      dozCount: 1,
      price: info.final,
      originalPrice: info.original,
      hasDiscount: info.hasDiscount,
      badge: info.hasDiscount ? `${info.discountPercent}% OFF` : b.badge,
      cartProduct: { ...b.cartProduct, price: info.final },
    }
  })

  const handlePlanClick = (plan) => {
    if (!isServiceable) {
      openPicker()
      return
    }
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: '/shop',
          reason: `Log in or create an account to order "${plan.title}".`,
        },
      })
      return
    }
    addItem(plan.cartProduct, plan.dozCount || 1)
  }

  return (
    <section className="bg-[#EBE7DC] py-20 md:py-28">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mb-14 max-w-[680px] text-center"
        >
          <p className="type-eyebrow mb-3">Box options · {district === 'Other' ? 'Pune base rates' : districtName}</p>
          <h2 className="type-h2 text-[#2C1A10]">Select your box size.</h2>
          <p className="mt-5 text-[18px] leading-[1.52] text-[#66584D] md:text-[20px]">
            Available in 1 dozen, 2 dozen and family value crates. Delivery charges are included for Pune and Bangalore orders.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {bundles.map((plan, index) => (
            <motion.div
              key={plan.id}
              initial={{
                opacity: 0,
                x: index === 0 ? -36 : index === 2 ? 36 : 0,
                y: index === 1 ? 44 : 20,
                scale: plan.featured ? 0.94 : 0.98,
              }}
              whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              viewport={{ once: false, amount: 0.14 }}
              transition={{ duration: 0.65, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -6 }}
              className={`group relative flex flex-col rounded-[28px] p-6 transition-shadow duration-300 md:p-8 ${
                plan.featured
                  ? 'border border-[#B89572]/35 bg-[#2C1A10] text-[#F6F3EC] shadow-[0_28px_64px_rgba(44,26,16,0.26)]'
                  : 'border border-[#D6CEBF] bg-[#F6F3EC] text-[#2C1A10] hover:shadow-[0_20px_50px_rgba(44,26,16,0.08)]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-editorial-semi text-[32px] leading-tight tracking-[-0.02em]">
                  {plan.title}
                </h3>
                {plan.badge && (
                  <span
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-bold leading-none ${
                      plan.featured
                        ? 'bg-[#E8AB37] text-[#2C1A10]'
                        : 'bg-[#E1EAE0] text-[#234B26]'
                    }`}
                  >
                    {plan.badge}
                  </span>
                )}
              </div>

              {/* Image Well */}
              <div
                style={{ backgroundColor: plan.imageBg }}
                className="relative my-6 flex h-[225px] items-center justify-center overflow-hidden rounded-[22px] p-5"
              >
                {plan.featured && (
                  <div
                    aria-hidden="true"
                    className="mango-dark-glow pointer-events-none absolute inset-0"
                  />
                )}
                {plan.isTrio ? (
                  <div className="relative flex h-full items-end justify-center">
                    <div className="-mr-6 h-[74%] -rotate-12 transition-transform duration-500 group-hover:-translate-x-2">
                      <JarCutout
                        src={TRIO_IMAGES[0].src}
                        alt={TRIO_IMAGES[0].alt}
                        className="h-full drop-shadow-[0_14px_22px_rgba(0,0,0,0.45)]"
                      />
                    </div>
                    <div className="relative z-10 h-[96%] transition-transform duration-500 group-hover:-translate-y-2 group-hover:scale-105">
                      <JarCutout
                        src={TRIO_IMAGES[1].src}
                        alt={TRIO_IMAGES[1].alt}
                        className="h-full drop-shadow-[0_22px_32px_rgba(0,0,0,0.6)]"
                      />
                    </div>
                    <div className="-ml-6 h-[74%] rotate-12 transition-transform duration-500 group-hover:translate-x-2">
                      <JarCutout
                        src={TRIO_IMAGES[2].src}
                        alt={TRIO_IMAGES[2].alt}
                        className="h-full drop-shadow-[0_14px_22px_rgba(0,0,0,0.45)]"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="h-[92%] transition-transform duration-500 group-hover:-translate-y-2 group-hover:scale-[1.06]">
                    <JarCutout
                      src={plan.image}
                      alt={plan.title}
                      className="h-full drop-shadow-[0_16px_26px_rgba(44,26,16,0.2)]"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-baseline gap-2.5">
                <div className="font-editorial text-[52px] leading-none tracking-[-0.03em] tabular-nums">
                  {formatINR(plan.price)}
                </div>
                {plan.hasDiscount && (
                  <span
                    className={`text-[18px] font-medium line-through tabular-nums ${
                      plan.featured ? 'text-[#CBBBA8]' : 'text-[#66584D]'
                    }`}
                  >
                    {formatINR(plan.originalPrice)}
                  </span>
                )}
              </div>
              <p
                className={`mt-2 text-[16px] ${
                  plan.featured ? 'text-[#CBBBA8]' : 'text-[#66584D]'
                }`}
              >
                {plan.subtitle}
              </p>

              <ul className="my-6 space-y-3 text-[16px]">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check
                      size={18}
                      className={`mt-0.5 shrink-0 ${
                        plan.featured ? 'text-[#E8AB37]' : 'text-[#234B26]'
                      }`}
                    />
                    <span
                      className={
                        plan.featured ? 'text-[#F6F3EC]/90' : 'text-[#66584D]'
                      }
                    >
                      {feat}
                    </span>
                  </li>
                ))}
              </ul>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => handlePlanClick(plan)}
                className={`mt-auto h-[52px] w-full cursor-pointer rounded-full text-[16px] font-semibold ${
                  plan.featured ? 'btn-gold' : 'btn-crate-outline'
                }`}
              >
                {plan.cta}
              </motion.button>
            </motion.div>
          ))}
        </div>

        {/* 4-Column Trust Bar */}
        <div className="mt-16 grid grid-cols-1 gap-8 border-t border-[#D6CEBF] pt-12 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4">
          {TRUST_ITEMS.map((item, idx) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.2 }}
              transition={{ duration: 0.52, delay: idx * 0.07, ease: [0.22, 1, 0.36, 1] }}
            >
              <h3 className="font-editorial-semi text-[28px] leading-tight text-[#2C1A10]">
                {item.title}
              </h3>
              <p className="mt-2 text-[16px] leading-[1.5] text-[#66584D]">
                {item.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
