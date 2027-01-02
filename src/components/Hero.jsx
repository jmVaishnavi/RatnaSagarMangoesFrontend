import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { MapPin, ShieldCheck } from 'lucide-react'
import { HERO_MANGO_IMAGE } from '../data/products'
import { useAuth } from '../context/AuthContext'
import { useLocationContext } from '../context/LocationContext'
import { usePricing } from '../context/PricingContext'
import JarCutout from './JarCutout'

const TITLE_WORDS = ['Taste', 'the', 'Sweetness', 'of', 'Konkan.']

export default function Hero() {
  const sectionRef = useRef(null)
  const { isAuthenticated } = useAuth()
  const { district, districtName, openPicker, liveCatalogue } = useLocationContext()
  const { getPriceInfo } = usePricing()
  const navigate = useNavigate()

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Crisp formal headline entrance (snappy so zero blank flash on refresh)
      gsap.fromTo(
        '.hero-word',
        { opacity: 0.15, filter: 'blur(6px)', y: 42, rotate: 3.5 },
        {
          opacity: 1,
          filter: 'blur(0px)',
          y: 0,
          rotate: 0,
          duration: 0.7,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'filter,transform,opacity',
        }
      )

      gsap.fromTo(
        '.hero-fade-rise',
        { opacity: 0.15, y: 24 },
        {
          opacity: 1,
          y: 0,
          duration: 0.65,
          stagger: 0.07,
          delay: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      )
    }, sectionRef)

    return () => ctx.revert()
  }, [])

  const scrollToRipeness = (e) => {
    e.preventDefault()
    const el = document.getElementById('ripeness')
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  const handleOrderClick = () => {
    if (isAuthenticated) {
      navigate('/shop')
    } else {
      navigate('/login', {
        state: {
          from: '/shop',
          reason: 'Please sign in or create an account to place an order with RatnaSagar Mangoes.',
        },
      })
    }
  }

  const liveMinPaise =
    liveCatalogue && liveCatalogue.length > 0
      ? Math.min(...liveCatalogue.map((c) => Number(c.discountedPricePaise) || 0).filter((n) => n > 0))
      : 0
  const startingPriceInfo = getPriceInfo(
    'alphonso',
    'Small',
    districtName,
    districtName === 'Bangalore' ? 1000 : 650
  )
  const startingPrice = liveMinPaise > 0
    ? `₹${Math.round(liveMinPaise / 100).toLocaleString('en-IN')}`
    : `₹${startingPriceInfo.final.toLocaleString('en-IN')}`

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden bg-[#EBE7DC] pt-[82px] pb-10 md:h-screen md:min-h-[780px] md:pt-[82px] md:pb-12"
    >
      {/* Subtle warm radial gold glow behind the commanding hero mango */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-1/2 bottom-[2%] h-[360px] w-[360px] translate-x-1/2 rounded-full opacity-85 md:top-1/2 md:right-[2%] md:bottom-auto md:h-[700px] md:w-[700px] md:translate-x-0 md:-translate-y-1/2"
        style={{
          background:
            'radial-gradient(circle, rgba(232,171,55,0.26) 0%, rgba(201,122,22,0.09) 42%, rgba(235,231,220,0) 72%)',
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[1280px] flex-col items-center justify-between gap-6 px-5 sm:gap-9 md:flex-row md:items-center md:px-8 lg:px-10">
        {/* Left Editorial Copy */}
        <div className="flex max-w-[650px] flex-1 flex-col items-start gap-5">
          <div className="hero-fade-rise flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E1EAE0] px-3.5 py-1.5 text-[13px] font-semibold text-[#234B26]">
              <ShieldCheck size={15} />
              GI-Tagged · 100% Organic &amp; Carbide-Free
            </span>
            <button
              type="button"
              onClick={openPicker}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D6CEBF] bg-[#F6F3EC] px-3.5 py-1.5 text-[13px] font-semibold text-[#6B3E26] transition-colors hover:border-[#6B3E26]"
            >
              <MapPin size={14} className="text-[#234B26]" />
              <span>Location: {district === 'Other' ? 'Other city' : districtName}</span>
            </button>
          </div>

          <h1
            className="font-editorial text-[#2C1A10]"
            style={{
              fontSize: 'clamp(3.3rem, 6.9vw, 6.3rem)',
              lineHeight: 0.92,
              letterSpacing: '-0.03em',
            }}
          >
            {TITLE_WORDS.map((word, idx) => (
              <span
                key={word}
                className="hero-word inline-block will-change-transform"
                style={{ marginRight: idx < TITLE_WORDS.length - 1 ? '0.18em' : 0 }}
              >
                {word}
              </span>
            ))}
          </h1>

          <p className="hero-fade-rise max-w-[520px] text-[18px] leading-[1.52] text-[#66584D] md:text-[20px]">
            Farm-fresh <strong className="font-semibold text-[#2C1A10]">Alphonso</strong>,{' '}
            <strong className="font-semibold text-[#2C1A10]">Pairi</strong> and{' '}
            <strong className="font-semibold text-[#2C1A10]">Devgad</strong> mangoes, naturally
            ripened and brought straight from our family orchards in Ratnagiri, Maharashtra since 2019.
          </p>

          <div className="hero-fade-rise flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleOrderClick}
              className="btn-gold h-[54px] cursor-pointer px-8 text-[17px] shadow-[0_14px_30px_rgba(201,122,22,0.22)]"
            >
              Order a dozen · From {startingPrice}
            </button>
            <a
              href="#ripeness"
              onClick={scrollToRipeness}
              className="btn-crate-outline h-[54px] px-7 text-[17px]"
            >
              Ripeness guide
            </a>
          </div>
        </div>

        {/* Mango Spot 1: Larger commanding hero mango anchor (rises from below on desktop & mobile!) */}
        <div
          data-jar-spot="1"
          className="flex h-[270px] w-[174px] shrink-0 items-center justify-center sm:h-[330px] sm:w-[212px] md:h-[470px] md:w-[300px] lg:h-[580px] lg:w-[372px]"
        >
          <JarCutout
            src={HERO_MANGO_IMAGE}
            alt="RatnaSagar GI-tagged Ratnagiri Alphonso mango"
            shadow={false}
            className="invisible h-full w-full drop-shadow-[0_32px_46px_rgba(44,26,16,0.3)]"
          />
        </div>
      </div>
    </section>
  )
}
