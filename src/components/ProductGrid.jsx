import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { motion } from 'framer-motion'
import { MessageCircle } from 'lucide-react'
import { MANGO_SIZES, PRODUCTS, formatINR, getUnitPrice } from '../data/products'
import { useCart } from '../context/CartContext'
import { useLocationContext } from '../context/LocationContext'
import { usePricing } from '../context/PricingContext'
import { buildOtherCityWhatsAppUrl } from '../config/siteConfig'
import JarCutout from './JarCutout'

gsap.registerPlugin(ScrollTrigger)

const TITLE_WORDS = ['Three', 'harvests,', 'one', 'crate.']

function MangoCard({ product, index, globalSize, cardRef, imgRef }) {
  const [size, setSize] = useState(globalSize || 'Medium')
  const [added, setAdded] = useState(false)
  const timerRef = useRef(null)
  const { addItem } = useCart()
  const { isServiceable, openPicker, customCity, district, districtName, liveCatalogue, usingLiveLocations } = useLocationContext()
  const { getPriceInfo } = usePricing()

  useEffect(() => {
    if (globalSize) setSize(globalSize)
  }, [globalSize])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const liveMatch = (liveCatalogue || []).find(
    (c) =>
      String(c.productId || '').toLowerCase() === product.id.toLowerCase() &&
      String(c.variantLabel || '').toLowerCase().includes(size.toLowerCase())
  )
  const hasLiveCatalogue = Boolean(usingLiveLocations && liveCatalogue && liveCatalogue.length > 0)
  const sizeInfo = product.sizes[size] || product.sizes.Medium
  const fallbackPrice = getUnitPrice(product, size, districtName)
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
      : getPriceInfo(product.id, size, districtName, fallbackPrice)
  const unitPrice = priceInfo.final
  const inStock = priceInfo.inStock
  const displayImage = liveMatch?.imageUrl || product.image

  const handleAdd = () => {
    if (!isServiceable) {
      openPicker()
      return
    }
    addItem(
      {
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
      },
      1
    )
    setAdded(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setAdded(false), 1500)
  }

  return (
    <article
      ref={cardRef}
      style={{ backgroundColor: product.cardBg }}
      className="flex flex-col gap-4 overflow-hidden rounded-[28px] border border-[#D6CEBF] p-6 will-change-transform md:p-6 lg:p-7"
    >
      {/* Top Meta Row */}
      <div className="flex items-center justify-between gap-2 text-[15px]">
        <span className="font-semibold text-[#6B3E26]">{product.number}</span>
        <div className="flex items-center gap-1.5">
          {priceInfo.hasDiscount && (
            <span className="rounded-full bg-[#E8AB37] px-2.5 py-1 text-[11px] font-bold text-[#2C1A10]">
              {priceInfo.discountPercent}% OFF
            </span>
          )}
          <span
            className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
              inStock ? 'bg-[#E1EAE0] text-[#234B26]' : 'bg-[#F4D8CC] text-[#9E2711]'
            }`}
          >
            {inStock ? product.badge : hasLiveCatalogue ? 'Not live yet' : 'Sold out'}
          </span>
        </div>
      </div>

      {/* Mango Link: exact Framer hover -> translateY(-6px) scale(1.1) */}
      <Link
        to={`/shop/${product.slug}`}
        style={{
          transition: 'transform 0.38s cubic-bezier(0.32, 0.72, 0, 1)',
        }}
        className="flex h-[240px] items-center justify-center pt-4 pb-2 will-change-transform hover:-translate-y-1.5 hover:scale-[1.1] lg:h-[268px]"
      >
        <div
          ref={imgRef}
          className="h-full w-auto max-w-[190px] will-change-transform"
        >
          <JarCutout
            src={displayImage}
            alt={`${product.name} mango`}
            shadow={false}
            className="h-full w-full drop-shadow-[0_20px_28px_rgba(44,26,16,0.22)]"
          />
        </div>
      </Link>

      {/* Details */}
      <div className="flex flex-col gap-1">
        <h3 className="font-editorial-semi text-[32px] leading-none tracking-[-0.015em] text-[#2C1A10] lg:text-[38px]">
          <Link
            to={`/shop/${product.slug}`}
            className="transition-colors hover:text-[#C97A16]"
          >
            {product.name}
          </Link>
        </h3>
        <p className="text-[14px] font-medium text-[#6B3E26]">{product.origin}</p>
        <p className="mt-1 text-[16px] leading-[1.45] text-[#66584D]">
          {product.shortNote}
        </p>
      </div>

      {/* Interactive Size Toggle: Small / Medium / Large */}
      <div className="mt-1">
        <div
          role="group"
          aria-label={`Select size for ${product.name}`}
          className="grid grid-cols-3 gap-1 rounded-full border border-[#D6CEBF] bg-[#EBE7DC] p-1"
        >
          {MANGO_SIZES.map((sz) => {
            const active = size === sz
            return (
              <button
                key={sz}
                type="button"
                onClick={() => setSize(sz)}
                aria-pressed={active}
                className={`relative rounded-full py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                  active ? 'text-[#2C1A10]' : 'text-[#66584D] hover:text-[#2C1A10]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={`size-pill-${product.id}-${index}`}
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#E8AB37]"
                  />
                )}
                <span className="relative z-10">{sz}</span>
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-center text-[13px] text-[#66584D]">
          {sizeInfo.weight} · {sizeInfo.packNote}
        </p>
      </div>

      {/* Bottom Row: Price + Add Button (or WhatsApp when Other city selected) */}
      <div className="mt-auto flex items-center justify-between gap-3 pt-2">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="font-editorial-semi text-[28px] leading-none text-[#2C1A10] tabular-nums">
              {hasLiveCatalogue && !liveMatch ? '—' : formatINR(unitPrice)}
            </span>
            {priceInfo.hasDiscount && (
              <span className="text-[14px] font-medium text-[#66584D] line-through tabular-nums">
                {formatINR(priceInfo.original)}
              </span>
            )}
          </div>
          <span className="text-[13px] text-[#66584D]">
            {hasLiveCatalogue && !liveMatch ? `Not listed in ${districtName}` : '/ dozen'}
          </span>
        </div>

        {isServiceable ? (
          <button
            type="button"
            disabled={!inStock}
            onClick={handleAdd}
            aria-live="polite"
            className="btn-gold h-[50px] min-w-[96px] cursor-pointer px-6 text-[16px] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {!inStock ? (hasLiveCatalogue ? 'Unavailable' : 'Sold out') : added ? 'Added' : 'Add'}
          </button>
        ) : (
          <a
            href={buildOtherCityWhatsAppUrl(customCity)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-[50px] items-center gap-1.5 rounded-full bg-[#2C1A10] px-5 text-[14px] font-semibold text-[#E8AB37] transition-colors hover:bg-[#6B3E26]"
          >
            <MessageCircle size={16} />
            <span>WhatsApp</span>
          </a>
        )}
      </div>
    </article>
  )
}

export default function ProductGrid({ globalSize = null }) {
  const sectionRef = useRef(null)
  const cardsRef = useRef([])
  const jarImgsRef = useRef([])

  useEffect(() => {
    const mm = gsap.matchMedia()
    const ctx = gsap.context(() => {
      // Exact Framer per-word heading reveal
      gsap.fromTo(
        '.jars-title-word',
        { opacity: 0.001, filter: 'blur(10px)', y: 52, rotate: 4.5 },
        {
          opacity: 1,
          filter: 'blur(0px)',
          y: 0,
          rotate: 0,
          duration: 0.8,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'filter,transform',
          scrollTrigger: {
            trigger: '.jars-heading',
            start: 'top 88%',
            toggleActions: 'play none none reset',
          },
        }
      )

      // Desktop: crisp horizontal slide-in so all 3 cards settle cleanly in one sharp, aligned row
      mm.add('(min-width: 768px)', () => {
        gsap.fromTo(
          cardsRef.current.filter(Boolean),
          { x: 48, opacity: 0.25 },
          {
            x: 0,
            opacity: 1,
            duration: 0.58,
            stagger: 0.06,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: '.jars-product-list',
              start: 'top 92%',
              toggleActions: 'play none none reset',
            },
          }
        )
      })

      // Mobile: crisp per-card slide-in & settle so every card is centered & responsive to tap
      mm.add('(max-width: 767px)', () => {
        cardsRef.current.forEach((card, idx) => {
          if (!card) return
          gsap.fromTo(
            card,
            { x: idx % 2 === 0 ? 44 : -44, opacity: 0.2 },
            {
              x: 0,
              opacity: 1,
              duration: 0.6,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: card,
                start: 'top 90%',
                toggleActions: 'play none none reset',
              },
            }
          )
        })

        jarImgsRef.current.forEach((imgWrap, idx) => {
          if (!imgWrap) return
          gsap.fromTo(
            imgWrap,
            { rotate: idx % 2 === 0 ? -8 : 8, scale: 0.92 },
            {
              rotate: 0,
              scale: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: imgWrap,
                start: 'top 92%',
                end: 'top 42%',
                scrub: 0.35,
              },
            }
          )
        })
      })
    }, sectionRef)

    return () => {
      mm.revert()
      ctx.revert()
    }
  }, [])

  return (
    <section
      id="mangoes"
      ref={sectionRef}
      className="scroll-mt-8 overflow-x-clip bg-[#EBE7DC] py-[76px] md:py-[96px] lg:py-[112px]"
    >
      <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-10">
        <div className="jars-heading mb-12 flex flex-col items-start gap-4 md:mb-14">
          <p className="type-eyebrow">Our selection</p>
          <h2 className="type-h2 max-w-[840px] text-[#2C1A10]">
            {TITLE_WORDS.map((word, idx) => (
              <span
                key={word}
                className="jars-title-word inline-block will-change-transform"
                style={{ marginRight: idx < TITLE_WORDS.length - 1 ? '0.18em' : 0 }}
              >
                {word}
              </span>
            ))}
          </h2>
          <p className="max-w-[600px] text-[18px] leading-[1.5] text-[#66584D] md:text-[20px]">
            Ratnagiri Alphonso, Pairi and Devgad mangoes, carefully graded in Small, Medium and Large dozen boxes.
          </p>
        </div>

        <div className="jars-product-list grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
          {PRODUCTS.map((product, index) => (
            <MangoCard
              key={product.id}
              product={product}
              index={index}
              globalSize={globalSize}
              cardRef={(el) => {
                cardsRef.current[index] = el
              }}
              imgRef={(el) => {
                jarImgsRef.current[index] = el
              }}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
