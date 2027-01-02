import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, MapPin, MessageCircle, ShieldCheck } from 'lucide-react'
import { MANGO_SIZES, PRODUCTS, formatINR, getProductBySlug, getUnitPrice } from '../data/products'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useLocationContext } from '../context/LocationContext'
import { usePricing } from '../context/PricingContext'
import { buildOtherCityWhatsAppUrl } from '../config/siteConfig'
import JarCutout from '../components/JarCutout'
import Footer from '../components/Footer'
import { GlidePanel, GlideStack } from '../components/GlidePanel'

export default function ProductDetails() {
  const { slug } = useParams()
  const product = getProductBySlug(slug)
  const [size, setSize] = useState('Medium')
  const [qty, setQty] = useState(1)
  const { addItem } = useCart()
  const { isAuthenticated } = useAuth()
  const { district, districtName, isServiceable, openPicker, customCity, liveCatalogue, usingLiveLocations } = useLocationContext()
  const { getPriceInfo } = usePricing()
  const navigate = useNavigate()

  const hasLiveCatalogue = Boolean(usingLiveLocations && liveCatalogue && liveCatalogue.length > 0)
  const liveMatch = (liveCatalogue || []).find(
    (c) =>
      String(c.productId || '').toLowerCase() === product.id.toLowerCase() &&
      String(c.variantLabel || '').toLowerCase().includes(size.toLowerCase())
  )
  const sizeInfo = product.sizes[size] || product.sizes.Medium
  const priceInfo = liveMatch
    ? {
        original: Math.round(liveMatch.actualPricePaise / 100),
        final: Math.round(liveMatch.discountedPricePaise / 100),
        discountPercent:
          liveMatch.actualPricePaise > liveMatch.discountedPricePaise
            ? Math.round(((liveMatch.actualPricePaise - liveMatch.discountedPricePaise) / liveMatch.actualPricePaise) * 100)
            : 0,
        hasDiscount: liveMatch.actualPricePaise > liveMatch.discountedPricePaise,
        inStock: liveMatch.isOrderable !== false,
      }
    : hasLiveCatalogue
      ? { original: 0, final: 0, discountPercent: 0, hasDiscount: false, inStock: false }
      : getPriceInfo(product.id, size, districtName, getUnitPrice(product, size, districtName))
  const unitPrice = priceInfo.final
  const inStock = priceInfo.inStock !== false
  const displayImage = liveMatch?.imageUrl || product.image
  const related = PRODUCTS.filter((p) => p.id !== product.id)

  const buildCartItem = () => ({
    id: liveMatch ? liveMatch.catalogItemId : `${product.id}-${size}-${districtName}`,
    catalogItemId: liveMatch ? liveMatch.catalogItemId : null,
    productId: liveMatch ? liveMatch.productId : product.id,
    varietyId: liveMatch ? liveMatch.varietyId : null,
    name: liveMatch ? liveMatch.productName : product.name,
    size: liveMatch ? liveMatch.variantLabel : size,
    subtitle: `${size} (${sizeInfo.weight}) · ${districtName}`,
    weight: sizeInfo.packNote,
    price: unitPrice,
    image: displayImage,
    slug: product.slug,
  })

  const handleAdd = () => {
    if (!isServiceable) {
      openPicker()
      return
    }
    addItem(buildCartItem(), qty)
  }

  const handleBuyNow = () => {
    if (!isServiceable) {
      openPicker()
      return
    }
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: `/shop/${product.slug}`,
          reason: `Log in or create an account to order ${product.name} (${size}).`,
        },
      })
      return
    }
    addItem(buildCartItem(), qty)
  }

  return (
    <GlideStack>
      <GlidePanel
        id="pd-glide"
        zIndex={20}
        bgClass="bg-[#EBE7DC]"
        scrimOnCover
        scaleOnCover
        nextSelector="#glide-footer"
      >
        <div className="bg-[#EBE7DC] pt-[84px] md:pt-[94px]">
          <section className="py-12 md:py-16">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-10">
          <Link
            to="/shop"
            className="mb-8 inline-flex items-center gap-2 text-[16px] font-medium text-[#6B3E26] transition-colors hover:text-[#2C1A10]"
          >
            <ArrowLeft size={16} /> Back to mango shelf
          </Link>

          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Mango Cutout Stage — glides from left */}
            <motion.div
              initial={{ opacity: 0, x: -42, scale: 0.96 }}
              whileInView={{ opacity: 1, x: 0, scale: 1 }}
              viewport={{ once: false, amount: 0.16 }}
              transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex min-h-[420px] items-center justify-center overflow-hidden rounded-[30px] border border-[#D6CEBF] bg-[#F6F3EC] p-10 lg:col-span-6"
            >
              <div
                aria-hidden="true"
                className="mango-dark-glow pointer-events-none absolute h-[380px] w-[380px] rounded-full opacity-90"
              />
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="relative z-10"
              >
                <JarCutout
                  src={product.image}
                  alt={product.name}
                  className="h-[340px] sm:h-[420px] drop-shadow-[0_30px_42px_rgba(44,26,16,0.28)]"
                />
              </motion.div>
            </motion.div>

            {/* Info — glides from right */}
            <motion.div
              initial={{ opacity: 0, x: 42 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.16 }}
              transition={{ duration: 0.72, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col justify-center lg:col-span-6"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[15px] font-semibold text-[#6B3E26]">
                  {product.number} · {product.origin}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E1EAE0] px-3 py-1 text-[12px] font-semibold text-[#234B26]">
                  <ShieldCheck size={14} /> {product.badge}
                </span>
              </div>

              <h1 className="type-h2 mt-3 text-[#2C1A10]">{product.name}</h1>

              <div className="mt-4 flex flex-wrap items-baseline gap-3">
                <p className="font-editorial-semi text-[44px] leading-none text-[#2C1A10] tabular-nums">
                  {formatINR(unitPrice)}
                  <span className="ml-2 text-[18px] font-medium text-[#66584D]">/ dozen</span>
                </p>
                {priceInfo.hasDiscount && (
                  <>
                    <span className="text-[20px] font-medium text-[#66584D] line-through tabular-nums">
                      {formatINR(priceInfo.original)}
                    </span>
                    <span className="rounded-full bg-[#E8AB37] px-3 py-1 text-[12px] font-bold text-[#2C1A10]">
                      {priceInfo.discountPercent}% OFF
                    </span>
                  </>
                )}
              </div>

              <p className="mt-5 max-w-[500px] text-[18px] leading-[1.55] text-[#66584D]">
                {product.description}
              </p>

              {/* Size Picker */}
              <div className="mt-7">
                <p className="mb-2.5 text-[14px] font-semibold text-[#6B3E26]">
                  Select box size
                </p>
                <div className="grid max-w-[420px] grid-cols-3 gap-2 rounded-full border border-[#D6CEBF] bg-[#F6F3EC] p-1.5">
                  {MANGO_SIZES.map((sz) => {
                    const active = size === sz
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSize(sz)}
                        className={`relative rounded-full py-2.5 text-[15px] font-semibold transition-colors cursor-pointer ${
                          active ? 'text-[#2C1A10]' : 'text-[#66584D]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="pd-size-pill"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                            className="absolute inset-0 rounded-full bg-[#E8AB37]"
                          />
                        )}
                        <span className="relative z-10">{sz}</span>
                      </button>
                    )
                  })}
                </div>
                <p className="mt-2.5 text-[14px] text-[#66584D]">
                  {sizeInfo.weight} · {sizeInfo.packNote}
                </p>
              </div>

              {/* Delivery district indicator */}
              <button
                type="button"
                onClick={openPicker}
                className="mt-5 inline-flex w-fit items-center gap-2 rounded-full border border-[#D6CEBF] bg-[#F6F3EC] px-4 py-2 text-[14px] font-semibold text-[#2C1A10] hover:border-[#6B3E26] cursor-pointer"
              >
                <MapPin size={15} className="text-[#234B26]" />
                <span>
                  Delivery: {district === 'Other' ? 'Other city (WhatsApp)' : `${districtName} (delivery included)`}
                </span>
              </button>

              {/* Actions */}
              {isServiceable ? (
                <>
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="inline-flex h-[54px] items-center justify-between rounded-full border border-[#D6CEBF] bg-[#F6F3EC] px-4 sm:w-[136px]">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="h-8 w-8 text-[20px] font-semibold text-[#2C1A10] cursor-pointer"
                      >
                        −
                      </button>
                      <span className="text-[16px] font-semibold tabular-nums">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty((q) => q + 1)}
                        className="h-8 w-8 text-[20px] font-semibold text-[#2C1A10] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={!inStock}
                      onClick={handleAdd}
                      className="btn-gold h-[54px] flex-1 cursor-pointer px-8 text-[17px] tabular-nums disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {!inStock ? `Unavailable in ${districtName}` : `Add to cart · ${formatINR(unitPrice * qty)}`}
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!inStock}
                    onClick={handleBuyNow}
                    className="btn-crate-outline mt-3 h-[52px] w-full cursor-pointer text-[16px] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Order now
                  </button>
                </>
              ) : (
                <a
                  href={buildOtherCityWhatsAppUrl(customCity)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold mt-6 h-[56px] w-full text-[17px]"
                >
                  <MessageCircle size={19} />
                  <span>Order via WhatsApp (Outside Pune &amp; Bangalore)</span>
                </a>
              )}

              <p className="mt-4 text-[14px] text-[#234B26]">{product.allergen}</p>
            </motion.div>
          </div>

          {/* What's inside & Ripening guide */}
          <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, x: -36 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.2 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] p-8"
            >
              <h2 className="type-h3 mb-5 text-[#2C1A10]">Inside your crate</h2>
              <ul className="space-y-3 text-[17px] text-[#66584D]">
                {product.whatsInside.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#C97A16]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 36 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.2 }}
              transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-[26px] border border-[#B89572]/30 bg-[#2C1A10] p-8 text-[#F6F3EC]"
            >
              <h2 className="type-h3 mb-5 text-[#E8AB37]">How to ripen &amp; serve</h2>
              <ol className="space-y-3.5 text-[17px] text-[#EBE7DC]">
                {product.howToUse.map((step, i) => (
                  <li key={step} className="flex gap-3">
                    <span className="font-editorial-semi text-[#E8AB37] tabular-nums">
                      0{i + 1}
                    </span>
                    <span className="leading-[1.45]">{step}</span>
                  </li>
                ))}
              </ol>
            </motion.div>
          </div>

          {/* Related */}
          <div className="mt-16">
            <motion.h2
              initial={{ opacity: 0, x: -28 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.25 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="type-h3 mb-6 text-[#2C1A10]"
            >
              Explore more harvests
            </motion.h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {related.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.2 }}
                  transition={{ duration: 0.55, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Link
                    to={`/shop/${item.slug}`}
                    className="group flex items-center gap-6 rounded-[24px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 transition-all hover:-translate-y-1 hover:border-[#6B3E26]"
                  >
                    <div className="h-28 w-20 shrink-0 flex items-center justify-center transition-transform group-hover:scale-105">
                      <JarCutout src={item.image} alt={item.name} className="h-full" />
                    </div>
                    <div>
                      <span className="text-[13px] font-semibold text-[#6B3E26]">
                        {item.number} · {item.origin}
                      </span>
                      <h3 className="font-editorial-semi text-[28px] text-[#2C1A10] group-hover:text-[#C97A16]">
                        {item.name}
                      </h3>
                      <p className="text-[15px] text-[#66584D]">{item.shortNote}</p>
                      <p className="mt-2 text-[16px] font-semibold text-[#2C1A10]">
                        From {formatINR(getUnitPrice(item, 'Small', districtName))}
                      </p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
          </section>
        </div>
      </GlidePanel>

      <GlidePanel
        id="glide-footer"
        zIndex={40}
        bgClass="bg-[#2C1A10] border-t border-[#E8AB37]/30 shadow-[0_-18px_46px_rgba(20,10,5,0.28)]"
      >
        <Footer />
      </GlidePanel>
    </GlideStack>
  )
}
