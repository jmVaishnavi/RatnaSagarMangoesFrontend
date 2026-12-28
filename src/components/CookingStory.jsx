import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ORCHARD_STEPS } from '../data/siteContent'
import journeyVideo from '../assets/Mangoes_journey_from_orchard_to_customer.mp4'

export default function CookingStory() {
  const videoRef = useRef(null)
  const [progress, setProgress] = useState(0)

  const handleTimeUpdate = () => {
    const v = videoRef.current
    if (!v || !v.duration || Number.isNaN(v.duration)) return
    setProgress(v.currentTime / v.duration)
  }

  const activeIdx = Math.min(3, Math.floor(progress * 4))

  const jumpToStep = (idx) => {
    const v = videoRef.current
    if (!v) return
    if (v.duration && !Number.isNaN(v.duration)) {
      v.currentTime = (idx / 4) * v.duration
      setProgress(idx / 4)
    }
    if (v.paused) {
      v.play().catch(() => {})
    }
  }

  return (
    <section
      id="journey"
      className="relative flex scroll-mt-[84px] flex-col justify-between overflow-hidden bg-[#2C1A10] text-[#F6F3EC] md:min-h-[calc(100svh-84px)]"
    >
      {/* Desktop-only scrim overlays (mobile shows crisp unobstructed 16:9 video frame) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] hidden bg-[#2C1A10]/22 md:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] hidden md:block"
        style={{
          background:
            'linear-gradient(180deg, rgba(44,26,16,0.82) 0%, rgba(44,26,16,0.22) 34%, rgba(44,26,16,0.16) 56%, rgba(44,26,16,0.88) 100%)',
        }}
      />

      {/* Content wrapper */}
      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-between gap-6 px-5 py-12 sm:py-14 md:gap-10 md:px-8 md:pt-16 md:pb-12 lg:px-10">
        {/* Top Heading */}
        <motion.div
          initial={{ opacity: 0, x: -38 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 max-w-[780px]"
        >
          <p className="type-eyebrow-dark mb-2.5 drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
            Our process
          </p>
          <h2 className="type-h2 text-[#F6F3EC] drop-shadow-[0_4px_18px_rgba(20,10,5,0.55)]">
            From our orchards to your table.
          </h2>
          <p className="mt-3.5 max-w-[580px] text-[16.5px] leading-[1.5] text-[#F6F3EC]/92 drop-shadow-[0_2px_10px_rgba(20,10,5,0.6)] md:mt-4 md:text-[20px]">
            Every crate is carefully harvested, graded and dispatched without cold storage.
          </p>
        </motion.div>

        {/* Single responsive looping video:
            - Mobile: crisp full-frame 16:9 rounded video player (no stretching / over-zoom)
            - Desktop (md+): seamless full-bleed background video behind the floating overlays */}
        <div className="relative aspect-video w-full overflow-hidden rounded-[22px] border border-[#E8AB37]/25 bg-[#1F120A] shadow-[0_18px_40px_rgba(0,0,0,0.42)] md:static md:z-0 md:flex-1 md:aspect-auto md:rounded-none md:border-0 md:bg-transparent md:shadow-none">
          <video
            ref={videoRef}
            src={journeyVideo}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            onTimeUpdate={handleTimeUpdate}
            aria-label="RatnaSagar Mangoes journey from orchard to customer"
            className="pointer-events-none h-full w-full object-cover md:absolute md:inset-0 md:z-0"
          />
        </div>

        {/* Bottom 4 Translucent Quality Cards synced to video progress */}
        <div className="relative z-10 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4 lg:gap-5">
          {ORCHARD_STEPS.map((step, idx) => {
            const segStart = idx * 0.25
            const segFill = Math.max(0, Math.min(1, (progress - segStart) / 0.25))
            const isActive = idx === activeIdx
            const isPast = idx < activeIdx
            return (
              <motion.button
                key={step.title}
                type="button"
                onClick={() => jumpToStep(idx)}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.16 }}
                transition={{ duration: 0.55, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                className={`group flex cursor-pointer flex-col rounded-[18px] border p-3.5 text-left backdrop-blur-md transition-all duration-300 sm:rounded-[20px] sm:p-4 md:p-5 ${
                  isActive
                    ? 'border-[#E8AB37]/75 bg-[#2C1A10]/70 shadow-[0_14px_34px_rgba(0,0,0,0.32)]'
                    : 'border-[#F6F3EC]/18 bg-[#2C1A10]/42 hover:border-[#E8AB37]/45 hover:bg-[#2C1A10]/58'
                }`}
              >
                <div className="mb-2.5 h-[3px] w-full overflow-hidden rounded-full bg-[#F6F3EC]/22 md:mb-3">
                  <div
                    style={{
                      width: `${isPast ? 100 : isActive ? Math.max(8, segFill * 100) : 0}%`,
                    }}
                    className="h-full rounded-full bg-[#E8AB37] transition-[width] duration-150"
                  />
                </div>
                <span
                  className={`text-[12px] font-semibold tracking-[0.04em] md:text-[13px] ${
                    isActive || isPast ? 'text-[#E8AB37]' : 'text-[#F6F3EC]/70'
                  }`}
                >
                  {step.number}
                </span>
                <h3
                  className={`mt-0.5 font-editorial-semi text-[20px] leading-tight tracking-[-0.02em] transition-colors group-hover:text-[#E8AB37] sm:text-[24px] md:mt-1 md:text-[28px] ${
                    isActive ? 'text-[#F6F3EC]' : 'text-[#F6F3EC]/90'
                  }`}
                >
                  {step.title}
                </h3>
                <p className="mt-1 text-[12.5px] leading-[1.38] text-[#F6F3EC]/82 sm:text-[14px] md:mt-1.5 md:text-[15px] md:leading-[1.42]">
                  {step.description}
                </p>
              </motion.button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
