import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Hand, Mountain, ShieldCheck, Truck, Wheat, Wind } from 'lucide-react'
import { ORCHARD_TRAITS } from '../data/siteContent'
import { HERO_MANGO_IMAGE } from '../data/products'
import JarCutout from './JarCutout'

import soilImg from '../assets/orchard-soil.jpg'
import coastalImg from '../assets/orchard-coastal.jpg'
import patienceImg from '../assets/orchard-natural-patience.jpg'
import handpickedImg from '../assets/orchard-handpicked.jpg'
import zeroCarbideImg from '../assets/orchard-zero-carbide.jpg'
import farmerImg from '../assets/orchard-farmer.jpg'

gsap.registerPlugin(ScrollTrigger)

const ICON_MAP = {
  soil: Mountain,
  wind: Wind,
  hay: Wheat,
  hand: Hand,
  shield: ShieldCheck,
  truck: Truck,
}

const IMAGE_MAP = {
  soil: { src: soilImg, alt: 'Rich deep red laterite Konkan soil in Ratnagiri orchards' },
  wind: { src: coastalImg, alt: 'Sunlit Ratnagiri Konkan coastline overlooking the Arabian Sea' },
  hay: { src: patienceImg, alt: 'Golden Alphonso mangoes ripening naturally in paddy straw inside a wooden crate' },
  hand: { src: handpickedImg, alt: 'Farmer hands gently picking a ripe Alphonso mango with stem intact' },
  shield: { src: zeroCarbideImg, alt: 'Fresh green mango leaves glistening with morning dew' },
  truck: { src: farmerImg, alt: 'Smiling Konkan farmer holding a woven bamboo basket of Alphonso mangoes' },
}

const CARD_SPRING = { type: 'spring', stiffness: 150, damping: 22 }

function getImageHoverAnimation(icon) {
  switch (icon) {
    case 'soil':
      return {
        scale: 1.07,
        rotate: -1.6,
        x: -2,
        y: 1.5,
        transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
      }
    case 'wind':
      return {
        scale: 1.08,
        x: [0, -5, 4, 0],
        transition: {
          scale: { duration: 0.65, ease: 'easeOut' },
          x: { duration: 4.2, repeat: Infinity, ease: 'easeInOut' },
        },
      }
    case 'hay':
      return {
        scale: [1.04, 1.07, 1.04],
        transition: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
      }
    case 'hand':
      return {
        scale: 1.06,
        y: -4,
        transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
      }
    case 'shield':
      return {
        scale: 1.06,
        transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
      }
    case 'truck':
      return {
        scale: [1.04, 1.07, 1.04],
        transition: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' },
      }
    default:
      return { scale: 1.06, transition: { duration: 0.5 } }
  }
}

function getIconHoverAnimation(icon) {
  switch (icon) {
    case 'soil':
      return {
        y: [0, -2.5, 0],
        transition: { duration: 0.55, ease: 'easeInOut' },
      }
    case 'wind':
      return {
        x: [0, 3, -1, 0],
        transition: { duration: 0.9, repeat: Infinity, ease: 'easeInOut' },
      }
    case 'hay':
      return {
        rotate: 5,
        transition: { type: 'spring', stiffness: 280, damping: 14 },
      }
    case 'hand':
      return {
        rotate: -10,
        y: -1,
        transition: { type: 'spring', stiffness: 260, damping: 15 },
      }
    case 'shield':
      return {
        scale: [1, 1.08, 1],
        transition: { duration: 1.1, repeat: Infinity, ease: 'easeInOut' },
      }
    case 'truck':
      return {
        x: 2.5,
        transition: { type: 'spring', stiffness: 280, damping: 16 },
      }
    default:
      return {}
  }
}

function TraitCard({ trait, side, isHovered, isDimmed, onHoverStart, onHoverEnd }) {
  const Icon = ICON_MAP[trait.icon] || ShieldCheck
  const media = IMAGE_MAP[trait.icon] || IMAGE_MAP.soil

  return (
    <div
      className={`orchard-card orchard-${side} flex w-full justify-center ${
        side === 'left' ? 'md:justify-end' : 'md:justify-start'
      }`}
    >
      <motion.article
        onHoverStart={onHoverStart}
        onHoverEnd={onHoverEnd}
        onFocus={onHoverStart}
        onBlur={onHoverEnd}
        tabIndex={0}
        initial={false}
        animate={{
          y: isHovered ? -5 : 0,
          opacity: isDimmed ? 0.75 : 1,
          borderColor: isHovered ? '#9E5433' : 'rgba(184, 149, 114, 0.48)',
          boxShadow: isHovered
            ? '0 18px 36px -10px rgba(107, 62, 38, 0.24), 0 6px 14px -4px rgba(44, 26, 16, 0.12)'
            : '0 4px 16px -6px rgba(44, 26, 16, 0.06)',
        }}
        whileTap={{ scale: 0.985, y: -2 }}
        transition={CARD_SPRING}
        className="relative flex w-full max-w-[405px] items-center gap-4 overflow-hidden rounded-[22px] border bg-[#F6F3EC] p-3 text-left outline-none will-change-transform focus-visible:ring-2 focus-visible:ring-[#E8AB37] sm:p-3.5"
      >
      {/* Left Rounded Real-Life Photo Thumbnail */}
      <div className="relative h-[88px] w-[88px] shrink-0 overflow-hidden rounded-[16px] bg-[#EBE7DC] sm:h-[96px] sm:w-[96px]">
        <motion.img
          src={media.src}
          alt={media.alt}
          loading="lazy"
          initial={false}
          animate={
            isHovered
              ? getImageHoverAnimation(trait.icon)
              : { scale: 1, x: 0, y: 0, rotate: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } }
          }
          className="h-full w-full object-cover will-change-transform"
        />

        {/* Natural Patience: warm golden sunlight glow over paddy straw */}
        {trait.icon === 'hay' && (
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{ opacity: isHovered ? 0.55 : 0 }}
            transition={{ duration: 0.5 }}
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 65% 35%, rgba(232,171,55,0.65) 0%, rgba(201,122,22,0.18) 52%, transparent 78%)',
            }}
          />
        )}

        {/* Zero Carbide: diagonal shimmer sweep + authentic 100% CARBIDE-FREE badge */}
        {trait.icon === 'shield' && (
          <>
            <motion.div
              aria-hidden="true"
              initial={{ x: '-140%', opacity: 0 }}
              animate={
                isHovered
                  ? { x: ['-140%', '140%'], opacity: [0, 0.65, 0] }
                  : { x: '-140%', opacity: 0 }
              }
              transition={
                isHovered
                  ? { duration: 1.15, ease: 'easeInOut' }
                  : { duration: 0.2 }
              }
              className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-20 bg-gradient-to-r from-transparent via-white/70 to-transparent"
            />
            <span className="absolute right-1 bottom-1 left-1 rounded-full bg-[#234B26]/92 px-1.5 py-[3px] text-center text-[8px] font-bold leading-none tracking-[0.04em] text-[#F6F3EC] uppercase shadow-sm backdrop-blur-[2px]">
              100% Carbide-Free
            </span>
          </>
        )}

        {/* Farmer First: subtle warm glow emphasizing the woven basket */}
        {trait.icon === 'truck' && (
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{ opacity: isHovered ? 0.5 : 0 }}
            transition={{ duration: 0.45 }}
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 68% 72%, rgba(232,171,55,0.62) 0%, rgba(201,122,22,0.16) 45%, transparent 74%)',
            }}
          />
        )}
      </div>

      {/* Right Typography + Animated Icon Badge */}
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 pr-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[18px] font-semibold leading-tight text-[#2C1A10] sm:text-[19px]">
            {trait.title}
          </h3>

          <span className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EBE7DC] text-[#6B3E26] transition-colors duration-300">
            {trait.icon === 'shield' && (
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={
                  isHovered
                    ? { scale: [1, 1.42, 1], opacity: [0.55, 0, 0.55] }
                    : { scale: 1, opacity: 0 }
                }
                transition={
                  isHovered
                    ? { duration: 1.25, repeat: Infinity, ease: 'easeInOut' }
                    : { duration: 0.2 }
                }
                className="pointer-events-none absolute inset-0 rounded-full bg-[#234B26]/35"
              />
            )}
            <motion.span
              initial={false}
              animate={
                isHovered
                  ? {
                      ...getIconHoverAnimation(trait.icon),
                      color: trait.icon === 'shield' ? '#234B26' : '#C97A16',
                    }
                  : { x: 0, y: 0, rotate: 0, scale: 1, color: '#6B3E26' }
              }
              className="relative z-10 inline-flex items-center justify-center will-change-transform"
            >
              <Icon size={16} strokeWidth={2} />
            </motion.span>
          </span>
        </div>

        <p className="text-[14px] leading-[1.4] text-[#6B3E26] sm:text-[14.5px]">
          {trait.note}
        </p>
      </div>
      </motion.article>
    </div>
  )
}

export default function Ingredients() {
  const sectionRef = useRef(null)
  const [hoveredTitle, setHoveredTitle] = useState(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.orchard-left',
        { x: -48, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.68,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.orchard-grid',
            start: 'top 88%',
            toggleActions: 'play none none reset',
          },
        }
      )

      gsap.fromTo(
        '.orchard-right',
        { x: 48, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.68,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.orchard-grid',
            start: 'top 88%',
            toggleActions: 'play none none reset',
          },
        }
      )
    }, sectionRef)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="overflow-x-clip bg-[#EBE7DC] py-[76px] md:py-[100px] lg:py-[124px]"
    >
      <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mb-12 max-w-[640px] text-center md:mb-16"
        >
          <p className="type-eyebrow mb-3">Our orchards</p>
          <h2 className="type-h2 text-[#2C1A10]">Cultivated with integrity.</h2>
          <p className="mt-5 text-[18px] leading-[1.52] text-[#66584D] md:text-[20px]">
            Grown sustainably in the mineral-rich coastal orchards of Ratnagiri &amp; Devgad, Maharashtra.
          </p>
        </motion.div>

        <div className="orchard-grid flex flex-col items-center gap-6 md:flex-row md:items-center md:justify-center md:gap-7 lg:gap-10">
          <div className="flex w-full flex-1 flex-col items-center gap-4 md:items-end md:gap-5">
            {ORCHARD_TRAITS.left.map((trait) => (
              <TraitCard
                key={trait.title}
                trait={trait}
                side="left"
                isHovered={hoveredTitle === trait.title}
                isDimmed={hoveredTitle !== null && hoveredTitle !== trait.title}
                onHoverStart={() => setHoveredTitle(trait.title)}
                onHoverEnd={() => setHoveredTitle((prev) => (prev === trait.title ? null : prev))}
              />
            ))}
          </div>

          <div
            data-jar-spot="4"
            className="flex h-[320px] w-[205px] shrink-0 items-center justify-center md:h-[390px] md:w-[250px] lg:h-[470px] lg:w-[301px]"
          >
            <JarCutout
              src={HERO_MANGO_IMAGE}
              alt="Ratnagiri Alphonso mango"
              shadow={false}
              className="invisible h-full w-full drop-shadow-[0_32px_48px_rgba(44,26,16,0.28)]"
            />
          </div>

          <div className="flex w-full flex-1 flex-col items-center gap-4 md:items-start md:gap-5">
            {ORCHARD_TRAITS.right.map((trait) => (
              <TraitCard
                key={trait.title}
                trait={trait}
                side="right"
                isHovered={hoveredTitle === trait.title}
                isDimmed={hoveredTitle !== null && hoveredTitle !== trait.title}
                onHoverStart={() => setHoveredTitle(trait.title)}
                onHoverEnd={() => setHoveredTitle((prev) => (prev === trait.title ? null : prev))}
              />
            ))}
          </div>
        </div>

        <p className="mt-12 text-center text-[15px] font-medium text-[#234B26]">
          <span className="rounded-full bg-[#E1EAE0] px-4 py-1.5">
            GI-Tagged Maharashtra Harvest · Zero Artificial Ripening
          </span>
        </p>
      </div>
    </section>
  )
}
