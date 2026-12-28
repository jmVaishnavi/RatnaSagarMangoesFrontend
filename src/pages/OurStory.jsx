import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion'
import {
  AlertTriangle,
  CloudRain,
  Hand,
  Palette,
  ShieldCheck,
  Sparkles,
  Sun,
  Wind,
} from 'lucide-react'
import { SITE_CONFIG } from '../config/siteConfig'
import { HERO_MANGO_IMAGE } from '../data/products'
import Newsletter from '../components/Newsletter'
import Footer from '../components/Footer'
import JarCutout from '../components/JarCutout'
import { GlidePanel, GlideStack } from '../components/GlidePanel'

import farmerImg from '../assets/orchard-farmer.jpg'
import soilImg from '../assets/orchard-soil.jpg'
import coastalImg from '../assets/orchard-coastal.jpg'
import patienceImg from '../assets/orchard-natural-patience.jpg'

const EASE = [0.22, 1, 0.36, 1]

const TERROIR_CARDS = [
  {
    id: 'soil',
    num: '01',
    title: 'Mineral-rich laterite soil',
    short: 'Jakadevi earth, rich in natural iron',
    image: soilImg,
    alt: 'Rich deep red laterite Konkan earth in Ratnagiri',
    detail:
      'Ratnagiri’s volcanic red laterite drains monsoon rain cleanly while holding iron and trace minerals deep around old mango roots. That stress-balanced soil concentrates sugars naturally, building the signature deep saffron richness you cannot replicate elsewhere.',
  },
  {
    id: 'climate',
    num: '02',
    title: 'Coastal Ratnagiri climate',
    short: 'Arabian Sea breeze & warm sun',
    image: coastalImg,
    alt: 'Sunlit Ratnagiri Konkan coastline overlooking the Arabian Sea',
    detail:
      'Cool salty sea breezes drifting inland each evening temper the warm coastal sunlight, slowing fruit maturation just enough for aromatic oils to develop. The result is a balanced sweet-tart brightness with lingering floral perfume.',
  },
  {
    id: 'ripening',
    num: '03',
    title: 'Natural paddy-straw ripening',
    short: 'Patient hay bedding, zero heat',
    image: patienceImg,
    alt: 'Golden Alphonso mangoes ripening inside paddy straw in a wooden crate',
    detail:
      'Every mature fruit is nested gently in dry paddy straw so natural warmth circulates evenly from skin to seed. Slowly turning golden without forced heat or chambers preserves the velvety, fiberless flesh and natural stem aroma.',
  },
]

const COMPARISON_MODES = {
  natural: {
    id: 'natural',
    label: 'Natural Paddy-Straw Ripened',
    badge: 'Authentic RatnaSagar Standard',
    headline: 'How a true GI-tagged Konkan Alphonso looks, smells and tastes.',
    isNatural: true,
    traits: [
      {
        icon: Sparkles,
        title: 'Aroma',
        text: 'Rich, unmistakable floral sweetness right near the stem that fills the room before cutting.',
      },
      {
        icon: Palette,
        title: 'Skin Color',
        text: 'Natural green-to-saffron-gold gradient with delicate crimson blush and light organic wrinkles as it peaks.',
      },
      {
        icon: Sun,
        title: 'Pulp',
        text: 'Deep saffron-orange, buttery smooth and completely fiberless right down to the flat seed.',
      },
      {
        icon: ShieldCheck,
        title: 'GI Certification',
        text: 'Verified Ratnagiri & Devgad coastal origin grown in our family orchards since 2019.',
      },
    ],
  },
  carbide: {
    id: 'carbide',
    label: 'Carbide-Ripened',
    badge: 'Artificial Shortcuts to Avoid',
    headline: 'Warning signs of chemically forced or cold-storage mangoes.',
    isNatural: false,
    traits: [
      {
        icon: Sparkles,
        title: 'Aroma',
        text: 'Faint, flat or sharply chemical smell near the stem with little natural floral perfume.',
      },
      {
        icon: Palette,
        title: 'Skin Color',
        text: 'Suspiciously uniform bright lemon-yellow coating, often with blotchy black chemical spots.',
      },
      {
        icon: AlertTriangle,
        title: 'Pulp',
        text: 'Pale yellow and watery inside, frequently sour or chalky near the seed despite a ripe-looking peel.',
      },
      {
        icon: ShieldCheck,
        title: 'Origin Check',
        text: 'Mixed, untraceable mandi lots with no single-orchard harvest record or GI tag.',
      },
    ],
  },
}

const SEASONAL_STEPS = [
  {
    phase: 'Monsoon',
    months: 'Jun – Sep',
    icon: CloudRain,
    title: 'Soil nourishment',
    note: 'Laterite soil replenishment, natural composting and deep root care through heavy Konkan rains.',
    highlight: false,
  },
  {
    phase: 'Winter',
    months: 'Oct – Jan',
    icon: Wind,
    title: 'Orchard flowering',
    note: 'Crisp coastal breezes trigger dense mohar (blossoms) across mature canopy branches.',
    highlight: false,
  },
  {
    phase: 'Early Spring',
    months: 'Feb – Mar',
    icon: Sun,
    title: 'Careful fruit set',
    note: 'Natural pollination and vigilant zero-pesticide protection as young fruits swell in warm sun.',
    highlight: false,
  },
  {
    phase: 'April–May',
    months: '8-week window',
    icon: Hand,
    title: 'Peak harvest',
    note: 'Selective hand-harvesting at full maturity, stem intact, graded honestly for your family table.',
    highlight: true,
  },
]

const IMPACT_STATS = [
  {
    value: '2019',
    label: 'Family orchards rooted in Jakadevi, Ratnagiri',
  },
  {
    value: '5,000+',
    label: 'Families served across 97+ Indian cities',
  },
  {
    value: '100%',
    label: 'Authentic GI-tagged, farm-fresh Konkan harvests',
  },
  {
    value: '0%',
    label: 'Calcium carbide, artificial polish, or cold storage',
  },
]

function RotatingOriginStamp() {
  return (
    <div
      aria-label="GI-Tagged, Est. 2019, Jakadevi, Ratnagiri"
      className="relative flex h-[132px] w-[132px] items-center justify-center rounded-full border border-[#D6CEBF] bg-[#F6F3EC]/95 shadow-[0_18px_40px_rgba(44,26,16,0.18)] backdrop-blur-sm sm:h-[150px] sm:w-[150px]"
    >
      <motion.svg
        viewBox="0 0 160 160"
        animate={{ rotate: 360 }}
        transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
        className="h-full w-full p-1.5 will-change-transform"
      >
        <defs>
          <path
            id="ratna-stamp-path"
            d="M 80,80 m -58,0 a 58,58 0 1,1 116,0 a 58,58 0 1,1 -116,0"
          />
        </defs>
        <text
          fill="#2C1A10"
          fontSize="11.4"
          fontWeight="700"
          letterSpacing="2.4"
        >
          <textPath href="#ratna-stamp-path" startOffset="0%">
            GI-TAGGED • EST. 2019 • JAKADEVI, RATNAGIRI •
          </textPath>
        </text>
      </motion.svg>
      <div className="pointer-events-none absolute flex h-[54px] w-[54px] items-center justify-center rounded-full bg-[#2C1A10] text-[#E8AB37] shadow-inner">
        <ShieldCheck size={24} strokeWidth={2} />
      </div>
    </div>
  )
}

export default function OurStory() {
  const heroRef = useRef(null)
  const [activeTerroir, setActiveTerroir] = useState('soil')
  const [compareMode, setCompareMode] = useState('natural')

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const archImgY = useTransform(heroScroll, [0, 1], [0, 56])
  const archImgScale = useTransform(heroScroll, [0, 1], [1, 1.08])

  const activeComparison = COMPARISON_MODES[compareMode]

  return (
    <div className="bg-[#EBE7DC] pt-[72px] md:pt-[84px]">
      {/* 1. HERO SECTION — "Rooted in Ratnagiri." */}
      <section
        ref={heroRef}
        className="relative overflow-x-clip bg-[#EBE7DC] py-14 md:py-20 lg:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/3 right-[8%] h-[420px] w-[420px] rounded-full opacity-55"
          style={{
            background:
              'radial-gradient(circle, rgba(232,171,55,0.22) 0%, rgba(201,122,22,0.06) 45%, rgba(235,231,220,0) 72%)',
          }}
        />

        <div className="relative z-10 mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-12 px-5 md:px-8 lg:grid-cols-12 lg:gap-10 lg:px-10">
          {/* Left Editorial Headline */}
          <motion.div
            initial={{ opacity: 0, x: -42 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.72, ease: EASE }}
            className="lg:col-span-7"
          >
            <p className="type-eyebrow mb-3">
              Our story · Est. {SITE_CONFIG.established}
            </p>
            <h1 className="type-h1 text-[#2C1A10]">
              Rooted in Ratnagiri.
            </h1>
            <p className="mt-6 max-w-[590px] text-[18.5px] leading-[1.58] text-[#66584D] md:text-[21px]">
              Founded in Jakadevi, Ratnagiri by{' '}
              <strong className="font-semibold text-[#2C1A10]">Ved Lele</strong> and{' '}
              <strong className="font-semibold text-[#2C1A10]">Aryan Matal</strong>, RatnaSagar Mangoes brings GI-tagged Alphonso, Pairi, and Devgad harvests straight from family orchards.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#E1EAE0] px-4 py-2 text-[13.5px] font-semibold text-[#234B26]">
                <ShieldCheck size={15} />
                Certified Ratnagiri &amp; Devgad Provenance
              </span>
            </div>
          </motion.div>

          {/* Right Arch-Cropped Orchard Image + Rotating GI Stamp */}
          <motion.div
            initial={{ opacity: 0, x: 42, scale: 0.96 }}
            whileInView={{ opacity: 1, x: 0, scale: 1 }}
            viewport={{ once: false, amount: 0.16 }}
            transition={{ duration: 0.78, delay: 0.06, ease: EASE }}
            className="relative mx-auto w-full max-w-[420px] lg:col-span-5 lg:ml-auto lg:mr-0"
          >
            <div className="overflow-hidden rounded-t-full rounded-b-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-2.5 shadow-[0_28px_60px_rgba(44,26,16,0.14)]">
              <div className="overflow-hidden rounded-t-full rounded-b-[20px]">
                <motion.img
                  src={coastalImg}
                  alt="Ratnagiri Konkan coast and mango trees overlooking the Arabian Sea"
                  style={{ y: archImgY, scale: archImgScale }}
                  className="aspect-[4/4.8] w-full object-cover will-change-transform"
                />
              </div>
            </div>

            {/* Subtle slow-rotating GI origin stamp overlapping arch edge */}
            <div className="absolute -bottom-6 -left-4 z-20 sm:-left-10">
              <RotatingOriginStamp />
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. FOUNDERS' NOTE & PHILOSOPHY (50/50 Split) */}
      <section className="overflow-x-clip bg-[#F6F3EC] py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-10">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            {/* Left Rounded Portrait */}
            <motion.div
              initial={{ opacity: 0, x: -44, scale: 0.96 }}
              whileInView={{ opacity: 1, x: 0, scale: 1 }}
              viewport={{ once: false, amount: 0.16 }}
              transition={{ duration: 0.72, ease: EASE }}
              className="group relative overflow-hidden rounded-[30px] border border-[#D6CEBF] bg-[#EBE7DC] shadow-[0_24px_56px_rgba(44,26,16,0.1)] lg:col-span-6"
            >
              <img
                src={farmerImg}
                alt="Konkan mango farmer holding a bamboo basket of freshly harvested Alphonso mangoes"
                className="aspect-[4/4.1] w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute bottom-4 left-4 rounded-full border border-[#F6F3EC]/30 bg-[#2C1A10]/80 px-4 py-1.5 text-[13px] font-medium text-[#F6F3EC] backdrop-blur-md">
                Jakadevi Family Orchards · Ratnagiri
              </div>
            </motion.div>

            {/* Right Founders' Note */}
            <motion.div
              initial={{ opacity: 0, x: 44 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.16 }}
              transition={{ duration: 0.72, delay: 0.06, ease: EASE }}
              className="lg:col-span-6"
            >
              <p className="type-eyebrow mb-3">A note from our founders</p>
              <h2 className="type-h2 text-[#2C1A10]">
                Pure Konkan harvests. Zero shortcuts.
              </h2>

              <blockquote className="mt-6 border-l-2 border-[#E8AB37] pl-5 text-[18.5px] leading-[1.65] text-[#66584D] italic">
                &ldquo;Growing up around Ratnagiri’s orchards taught us that a true Alphonso cannot be rushed. We started RatnaSagar in 2019 so families beyond the coast could taste mangoes picked with patience — never forced with carbide, never dulled by cold storage.&rdquo;
              </blockquote>

              <p className="mt-5 text-[17px] leading-[1.62] text-[#66584D]">
                We cultivate sustainably with organic soil care, hand-select each fruit at natural maturity, and grade every dozen transparently into Small, Medium, and King sizes. Today, more than <strong className="font-semibold text-[#2C1A10]">5,000 families</strong> across <strong className="font-semibold text-[#2C1A10]">97+ Indian cities</strong> welcome the season with our crates.
              </p>

              <div className="mt-6 flex items-center gap-4">
                <span className="h-[1px] w-10 bg-[#C97A16]" />
                <div>
                  <p className="font-editorial-semi text-[21px] leading-tight text-[#2C1A10]">
                    Ved Lele &amp; Aryan Matal
                  </p>
                  <p className="text-[13.5px] font-medium text-[#6B3E26]">
                    Co-founders, RatnaSagar Mangoes
                  </p>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                  <Link to="/shop" className="btn-gold h-[52px] px-8 text-[16px]">
                    Explore the mango shelf
                  </Link>
                </motion.div>
                <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                  <Link to="/contact" className="btn-crate-outline h-[52px] px-7 text-[16px]">
                    Contact our team
                  </Link>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE EXPANDING 3-CARD ROW — The Konkan Terroir */}
      <section className="overflow-x-clip bg-[#EBE7DC] py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-10">
          <motion.div
            initial={{ opacity: 0, x: -38 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.68, ease: EASE }}
            className="mb-10 max-w-[680px] md:mb-12"
          >
            <p className="type-eyebrow mb-3">The Konkan terroir</p>
            <h2 className="type-h2 text-[#2C1A10]">Three forces behind every bite.</h2>
            <p className="mt-4 text-[17.5px] leading-[1.52] text-[#66584D] md:text-[19px]">
              Hover or tap any element to discover how Ratnagiri’s land, sea air, and ripening tradition shape genuine Alphonso flavour.
            </p>
          </motion.div>

          {/* Desktop expanding horizontal accordion / Mobile clean stacked cards */}
          <div className="flex flex-col gap-4 lg:h-[470px] lg:flex-row lg:gap-5">
            {TERROIR_CARDS.map((card, idx) => {
              const isActive = activeTerroir === card.id
              return (
                <motion.article
                  key={card.id}
                  onHoverStart={() => setActiveTerroir(card.id)}
                  onClick={() => setActiveTerroir(card.id)}
                  onFocus={() => setActiveTerroir(card.id)}
                  tabIndex={0}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.14 }}
                  transition={{
                    opacity: { duration: 0.55, delay: idx * 0.08, ease: EASE },
                    y: { duration: 0.55, delay: idx * 0.08, ease: EASE },
                  }}
                  style={{
                    flexGrow: isActive ? 2.25 : 1,
                    transition: 'flex-grow 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                  className={`group relative min-h-[270px] cursor-pointer overflow-hidden rounded-[28px] border text-left outline-none focus-visible:ring-2 focus-visible:ring-[#E8AB37] lg:min-h-0 lg:flex-1 ${
                    isActive
                      ? 'border-[#C97A16]/70 shadow-[0_24px_54px_rgba(44,26,16,0.22)]'
                      : 'border-[#D6CEBF] shadow-[0_12px_28px_rgba(44,26,16,0.08)]'
                  }`}
                >
                  <img
                    src={card.image}
                    alt={card.alt}
                    className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 ${
                      isActive ? 'scale-105' : 'scale-100 group-hover:scale-105'
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 transition-opacity duration-500"
                    style={{
                      background: isActive
                        ? 'linear-gradient(180deg, rgba(44,26,16,0.16) 0%, rgba(44,26,16,0.52) 48%, rgba(44,26,16,0.92) 100%)'
                        : 'linear-gradient(180deg, rgba(44,26,16,0.22) 0%, rgba(44,26,16,0.68) 65%, rgba(44,26,16,0.92) 100%)',
                    }}
                  />

                  <div className="relative z-10 flex h-full flex-col justify-between p-6 md:p-7">
                    <span
                      className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-[12px] font-bold tracking-[0.06em] transition-colors ${
                        isActive
                          ? 'bg-[#E8AB37] text-[#2C1A10]'
                          : 'bg-[#2C1A10]/65 text-[#F6F3EC] backdrop-blur-sm'
                      }`}
                    >
                      {card.num}
                    </span>

                    <div className="mt-auto">
                      <h3 className="font-editorial-semi text-[28px] leading-[1.08] tracking-[-0.02em] text-[#F6F3EC] sm:text-[32px]">
                        {card.title}
                      </h3>
                      <p className="mt-1.5 text-[14.5px] font-medium text-[#E8AB37]">
                        {card.short}
                      </p>

                      <AnimatePresence initial={false}>
                        {isActive && (
                          <motion.p
                            key={`${card.id}-detail`}
                            initial={{ opacity: 0, height: 0, marginTop: 0 }}
                            animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
                            exit={{ opacity: 0, height: 0, marginTop: 0 }}
                            transition={{ duration: 0.38, ease: EASE }}
                            className="max-w-[460px] overflow-hidden text-[15.5px] leading-[1.58] text-[#F6F3EC]/92"
                          >
                            {card.detail}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </motion.article>
              )
            })}
          </div>
        </div>
      </section>

      {/* 4. INTERACTIVE "SPOT THE REAL ALPHONSO" COMPARISON */}
      <section className="overflow-x-clip bg-[#2C1A10] py-20 text-[#F6F3EC] md:py-28">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <motion.div
              initial={{ opacity: 0, x: -38 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.2 }}
              transition={{ duration: 0.68, ease: EASE }}
              className="max-w-[640px]"
            >
              <p className="type-eyebrow-dark mb-3">Authenticity guide</p>
              <h2 className="type-h2 text-[#F6F3EC]">Spot the real Alphonso.</h2>
            </motion.div>

            {/* Interactive Toggle */}
            <motion.div
              initial={{ opacity: 0, x: 38 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.2 }}
              transition={{ duration: 0.68, ease: EASE }}
              role="group"
              aria-label="Compare ripening methods"
              className="inline-flex w-fit shrink-0 flex-wrap items-center gap-1 rounded-full border border-[#B89572]/35 bg-[#382215] p-1.5"
            >
              {Object.values(COMPARISON_MODES).map((mode) => {
                const active = compareMode === mode.id
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setCompareMode(mode.id)}
                    aria-pressed={active}
                    className={`relative whitespace-nowrap cursor-pointer rounded-full px-5 py-2.5 text-[14px] font-semibold transition-all duration-300 sm:text-[15px] ${
                      active
                        ? mode.isNatural
                          ? 'bg-[#E8AB37] text-[#2C1A10] shadow-[0_6px_18px_rgba(232,171,55,0.28)]'
                          : 'bg-[#D6CEBF] text-[#2C1A10] shadow-[0_6px_18px_rgba(0,0,0,0.2)]'
                        : 'bg-transparent text-[#CBBBA8] hover:text-[#F6F3EC]'
                    }`}
                  >
                    {mode.label}
                  </button>
                )
              })}
            </motion.div>
          </div>

          {/* Interactive Comparison Card */}
          <motion.div
            initial={{ opacity: 0, y: 34 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.14 }}
            transition={{ duration: 0.68, ease: EASE }}
            className="mt-10 grid grid-cols-1 items-center gap-10 rounded-[32px] border border-[#B89572]/25 bg-[#382215] p-6 sm:p-10 lg:grid-cols-12 lg:p-12"
          >
            {/* Left 4 Traits */}
            <div className="lg:col-span-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeComparison.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.3, ease: EASE }}
                >
                  <div className="mb-5 flex flex-wrap items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-bold uppercase tracking-[0.04em] ${
                        activeComparison.isNatural
                          ? 'bg-[#E1EAE0] text-[#234B26]'
                          : 'bg-[#C97A16]/20 text-[#E8AB37]'
                      }`}
                    >
                      {activeComparison.isNatural ? (
                        <ShieldCheck size={14} />
                      ) : (
                        <AlertTriangle size={14} />
                      )}
                      {activeComparison.badge}
                    </span>
                  </div>

                  <p className="mb-7 max-w-[600px] text-[19px] leading-[1.45] text-[#F6F3EC] md:text-[21px]">
                    {activeComparison.headline}
                  </p>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {activeComparison.traits.map((trait) => {
                      const Icon = trait.icon
                      return (
                        <div
                          key={trait.title}
                          className={`rounded-[20px] border p-5 transition-colors ${
                            activeComparison.isNatural
                              ? 'border-[#E8AB37]/30 bg-[#2C1A10]/70'
                              : 'border-[#B89572]/25 bg-[#2C1A10]/45'
                          }`}
                        >
                          <div className="mb-2.5 flex items-center gap-2.5">
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                                activeComparison.isNatural
                                  ? 'bg-[#E8AB37]/18 text-[#E8AB37]'
                                  : 'bg-[#B89572]/20 text-[#CBBBA8]'
                              }`}
                            >
                              <Icon size={17} />
                            </span>
                            <h3 className="text-[17px] font-semibold text-[#F6F3EC]">
                              {trait.title}
                            </h3>
                          </div>
                          <p className="text-[15px] leading-[1.5] text-[#CBBBA8]">
                            {trait.text}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Right Visual Indicator */}
            <div className="relative flex min-h-[270px] flex-col items-center justify-center lg:col-span-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute h-[320px] w-[320px] rounded-full transition-opacity duration-500"
                style={{
                  background: activeComparison.isNatural
                    ? 'radial-gradient(circle, rgba(232,171,55,0.28) 0%, rgba(201,122,22,0.08) 44%, rgba(56,34,21,0) 72%)'
                    : 'radial-gradient(circle, rgba(184,149,114,0.16) 0%, rgba(56,34,21,0) 70%)',
                }}
              />
              <motion.div
                animate={{
                  scale: activeComparison.isNatural ? 1 : 0.9,
                  filter: activeComparison.isNatural
                    ? 'saturate(1.08) brightness(1.02)'
                    : 'saturate(0.45) brightness(0.84) contrast(0.92)',
                }}
                transition={{ duration: 0.45, ease: EASE }}
                className="relative z-10 h-[260px] w-[170px] sm:h-[300px] sm:w-[196px]"
              >
                <JarCutout
                  src={HERO_MANGO_IMAGE}
                  alt="Alphonso mango visual comparison"
                  shadow={false}
                  className="h-full w-full drop-shadow-[0_28px_46px_rgba(0,0,0,0.5)]"
                />
              </motion.div>
              <p className="relative z-10 mt-3 text-center text-[13px] font-medium text-[#CBBBA8]">
                {activeComparison.isNatural
                  ? 'Warm golden-saffron natural finish'
                  : 'Muted illustration of forced ripening'}
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 5. ORCHARD CALENDAR STRIP — "10 Months of Care for 8 Weeks of Harvest" */}
      <section className="overflow-x-clip bg-[#F6F3EC] py-20 md:py-28">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-10">
          <motion.div
            initial={{ opacity: 0, x: -36 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.68, ease: EASE }}
            className="mb-12 max-w-[760px] md:mb-14"
          >
            <p className="type-eyebrow mb-3">Orchard calendar</p>
            <h2 className="type-h2 text-[#2C1A10]">
              10 months of care for 8 weeks of harvest.
            </h2>
          </motion.div>

          <div className="relative">
            {/* Subtle connecting seasonal timeline line (desktop) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[31px] right-8 left-8 hidden h-[2px] bg-[#D6CEBF] lg:block"
            >
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: false, amount: 0.25 }}
                transition={{ duration: 1.0, ease: EASE }}
                className="h-full origin-left bg-gradient-to-r from-[#234B26] via-[#C97A16] to-[#E8AB37]"
              />
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {SEASONAL_STEPS.map((step, idx) => {
                const Icon = step.icon
                return (
                  <motion.div
                    key={step.phase}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false, amount: 0.16 }}
                    transition={{ duration: 0.58, delay: idx * 0.09, ease: EASE }}
                    whileHover={{ y: -5 }}
                    className={`relative flex flex-col rounded-[24px] border p-6 transition-shadow ${
                      step.highlight
                        ? 'border-[#E8AB37] bg-[#2C1A10] text-[#F6F3EC] shadow-[0_20px_48px_rgba(44,26,16,0.2)]'
                        : 'border-[#D6CEBF] bg-[#EBE7DC] text-[#2C1A10] hover:shadow-[0_14px_34px_rgba(44,26,16,0.08)]'
                    }`}
                  >
                    <div className="mb-5 flex items-center justify-between">
                      <span
                        className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-full ${
                          step.highlight
                            ? 'bg-[#E8AB37] text-[#2C1A10]'
                            : 'border border-[#D6CEBF] bg-[#F6F3EC] text-[#6B3E26]'
                        }`}
                      >
                        <Icon size={21} strokeWidth={2} />
                      </span>
                      <span
                        className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
                          step.highlight
                            ? 'bg-[#E8AB37]/20 text-[#E8AB37]'
                            : 'bg-[#F6F3EC] text-[#6B3E26]'
                        }`}
                      >
                        {step.months}
                      </span>
                    </div>

                    <p
                      className={`text-[13px] font-bold uppercase tracking-[0.06em] ${
                        step.highlight ? 'text-[#E8AB37]' : 'text-[#C97A16]'
                      }`}
                    >
                      {step.phase}
                    </p>
                    <h3 className="mt-1 font-editorial-semi text-[26px] leading-tight">
                      {step.title}
                    </h3>
                    <p
                      className={`mt-2.5 text-[15px] leading-[1.52] ${
                        step.highlight ? 'text-[#CBBBA8]' : 'text-[#66584D]'
                      }`}
                    >
                      {step.note}
                    </p>
                  </motion.div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. BOLD IMPACT STATS STRIP -> Newsletter -> Footer GlideStack */}
      <GlideStack>
        <GlidePanel
          id="story-stats"
          zIndex={10}
          bgClass="bg-[#EBE7DC]"
          scrimOnCover
          scaleOnCover
          nextSelector="#story-newsletter"
        >
          <section className="border-t border-[#D6CEBF] bg-[#EBE7DC] py-16 md:py-22">
            <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-10">
              <div className="grid grid-cols-2 divide-y divide-[#D6CEBF] overflow-hidden rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] md:grid-cols-4 md:divide-x md:divide-y-0">
                {IMPACT_STATS.map((stat, idx) => (
                  <motion.div
                    key={stat.value}
                    initial={{ opacity: 0, y: 26 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false, amount: 0.2 }}
                    transition={{ duration: 0.55, delay: idx * 0.08, ease: EASE }}
                    className="flex flex-col justify-between p-7 sm:p-8 lg:p-9"
                  >
                    <p className="font-editorial text-[44px] leading-none tracking-[-0.03em] text-[#2C1A10] tabular-nums sm:text-[54px] lg:text-[60px]">
                      {stat.value}
                    </p>
                    <span className="my-4 h-[2px] w-10 bg-[#C97A16]" />
                    <p className="text-[14.5px] leading-[1.48] text-[#66584D] sm:text-[15.5px]">
                      {stat.label}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>
        </GlidePanel>

        <GlidePanel
          id="story-newsletter"
          zIndex={20}
          isSheet
          bgClass="bg-[#EBE7DC]"
          sheetBorderClass="border-t border-[#D6CEBF]"
          scrimOnCover
          scaleOnCover
          nextSelector="#glide-footer"
        >
          <Newsletter />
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
