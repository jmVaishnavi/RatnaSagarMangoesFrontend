import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { RIPENESS_LEVELS } from '../data/siteContent'
import { HERO_MANGO_IMAGE } from '../data/products'
import JarCutout from './JarCutout'

export default function HeatSelector() {
  const [selectedId, setSelectedId] = useState('ready')
  const active = RIPENESS_LEVELS.find((r) => r.id === selectedId) || RIPENESS_LEVELS[1]

  const scrollToProductGrid = () => {
    const el = document.getElementById('mangoes')
    if (!el) return
    const top = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - 24))
    window.scrollTo({ top, behavior: 'smooth' })
  }

  return (
    <section id="ripeness" className="scroll-mt-24 bg-[#2C1A10] py-20 text-[#F6F3EC] md:py-28">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-10">
        {/* Crisp high-contrast heading — replays smoothly on scroll */}
        <motion.div
          initial={{ opacity: 0, x: -36 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mb-10 max-w-[720px] md:mb-12"
        >
          <p className="type-eyebrow-dark mb-3">Ripeness preference</p>
          <h2 className="type-h2 text-[#F6F3EC]">Select your preferred ripeness.</h2>
        </motion.div>

        {/* Interactive Dark Brown Panel */}
        <motion.div
          animate={{ backgroundColor: active.cardBg }}
          transition={{ duration: 0.4 }}
          className="grid grid-cols-1 items-center gap-10 rounded-[28px] border border-[#B89572]/35 p-6 sm:p-10 lg:grid-cols-12 lg:gap-8 lg:p-14"
        >
          {/* Left: 3 Ripeness Option Pills */}
          <motion.div
            initial={{ opacity: 0, x: -32 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col gap-3 lg:col-span-4"
          >
            {RIPENESS_LEVELS.map((level) => {
              const isSelected = level.id === active.id
              return (
                <motion.button
                  key={level.id}
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedId(level.id)}
                  className={`relative flex cursor-pointer flex-col items-start gap-1 overflow-hidden rounded-[20px] border px-6 py-4 text-left transition-colors ${
                    isSelected
                      ? 'border-[#E8AB37] text-[#2C1A10]'
                      : 'border-[#B89572]/35 bg-transparent text-[#F6F3EC] hover:border-[#E8AB37]/70'
                  }`}
                  aria-pressed={isSelected}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="ripeness-active-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-0 rounded-[19px] bg-[#E8AB37]"
                    />
                  )}
                  <span className="relative z-10 whitespace-nowrap text-[20px] font-semibold leading-tight">
                    {level.name}
                  </span>
                  <span
                    className={`relative z-10 text-[15px] leading-snug ${
                      isSelected ? 'text-[#2C1A10]/85' : 'text-[#CBBBA8]'
                    }`}
                  >
                    {level.tagline}
                  </span>
                </motion.button>
              )
            })}
          </motion.div>

          {/* Center: Mango Spot 3 with soft Alphonso Gold radial glow */}
          <div className="relative flex items-center justify-center lg:col-span-4">
            <div
              aria-hidden="true"
              className="mango-dark-glow pointer-events-none absolute h-[290px] w-[290px] rounded-full sm:h-[400px] sm:w-[400px]"
            />
            <div
              data-jar-spot="3"
              className="relative flex h-[270px] w-[172px] items-center justify-center sm:h-[325px] sm:w-[208px] lg:h-[360px] lg:w-[230px]"
            >
              <JarCutout
                src={HERO_MANGO_IMAGE}
                alt="Ratnagiri Alphonso mango"
                shadow={false}
                className="invisible h-full w-full drop-shadow-[0_26px_42px_rgba(0,0,0,0.45)]"
              />
            </div>
          </div>

          {/* Right: 3-segment meter + formal description + CTA */}
          <motion.div
            initial={{ opacity: 0, x: 32 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.6, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-start lg:col-span-4"
          >
            <div
              className="mb-6 flex w-full max-w-[180px] gap-2"
              aria-label={`Ripeness ${active.segments} of 3`}
            >
              {[1, 2, 3].map((seg) => (
                <div
                  key={seg}
                  className="h-[7px] flex-1 overflow-hidden rounded-full bg-[#B89572]/35"
                >
                  <motion.div
                    initial={false}
                    animate={{ width: seg <= active.segments ? '100%' : '0%' }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full bg-[#E8AB37]"
                  />
                </div>
              ))}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="w-full"
              >
                <div className="flex flex-col">
                  <span className="font-editorial text-[82px] leading-[0.9] tracking-[-0.03em] text-[#E8AB37] tabular-nums">
                    {active.daysToEat}
                  </span>
                  <span className="mt-2 text-[18px] font-medium leading-[1.35] text-[#F6F3EC]">
                    {active.unitLabel}
                  </span>
                </div>

                <p className="mt-5 max-w-[360px] text-[17px] leading-[1.55] text-[#CBBBA8]">
                  {active.description}
                </p>
              </motion.div>
            </AnimatePresence>

            <motion.button
              type="button"
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={scrollToProductGrid}
              className="btn-gold mt-8 h-[52px] cursor-pointer px-7 text-[16px]"
            >
              Browse mango boxes
            </motion.button>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
