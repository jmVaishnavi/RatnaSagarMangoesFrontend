import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Pause, Play } from 'lucide-react'
import { ORCHARD_STEPS } from '../data/siteContent'
import journeyVideo from '../assets/Mangoes_journey_from_orchard_to_customer.mp4'

export default function CookingStory() {
  const videoRef = useRef(null)
  const [progress, setProgress] = useState(0)
  const [paused, setPaused] = useState(false)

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
      setPaused(false)
    }
  }

  const togglePlayback = () => {
    const v = videoRef.current
    if (!v) return
    if (v.paused) {
      v.play().catch(() => {})
      setPaused(false)
    } else {
      v.pause()
      setPaused(true)
    }
  }

  return (
    <section
      id="journey"
      className="relative flex min-h-[600px] scroll-mt-[84px] flex-col justify-between overflow-hidden bg-[#2C1A10] text-[#F6F3EC] md:min-h-[calc(100svh-84px)]"
    >
      {/* Full-bleed looping orchard journey video */}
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
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />

      {/* Translucent Konkan Bark scrims so video glows through clearly while text stays crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#2C1A10]/22"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(44,26,16,0.82) 0%, rgba(44,26,16,0.22) 34%, rgba(44,26,16,0.16) 56%, rgba(44,26,16,0.88) 100%)',
        }}
      />

      {/* Foreground Content overlaid directly on the looping video */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-between gap-10 px-5 pt-14 pb-10 sm:pt-16 sm:pb-12 md:px-8 md:pt-16 md:pb-12 lg:px-10">
        {/* Top Heading Row + subtle Play/Pause control */}
        <div className="flex items-start justify-between gap-4">
          <motion.div
            initial={{ opacity: 0, x: -38 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-[780px]"
          >
            <p className="type-eyebrow-dark mb-2.5 drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
              Our process
            </p>
            <h2 className="type-h2 text-[#F6F3EC] drop-shadow-[0_4px_18px_rgba(20,10,5,0.55)]">
              From our orchards to your table.
            </h2>
            <p className="mt-4 max-w-[580px] text-[17px] leading-[1.5] text-[#F6F3EC]/92 drop-shadow-[0_2px_10px_rgba(20,10,5,0.6)] md:text-[20px]">
              Every crate is carefully harvested, graded and dispatched without cold storage.
            </p>
          </motion.div>

          <button
            type="button"
            onClick={togglePlayback}
            aria-label={paused ? 'Play journey video' : 'Pause journey video'}
            className="mt-1 inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#F6F3EC]/30 bg-[#2C1A10]/45 text-[#F6F3EC] backdrop-blur-md transition-colors hover:border-[#E8AB37] hover:bg-[#2C1A10]/70 hover:text-[#E8AB37]"
          >
            {paused ? <Play size={18} className="ml-0.5" /> : <Pause size={18} />}
          </button>
        </div>

        {/* Open breathing window letting the middle of the video shine unobstructed */}
        <div className="min-h-[120px] flex-1 sm:min-h-[180px] md:min-h-[240px]" />

        {/* Bottom 4 Translucent Quality Cards synced to video progress */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-4 lg:gap-5">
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
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.16 }}
                transition={{ duration: 0.58, delay: idx * 0.07, ease: [0.22, 1, 0.36, 1] }}
                className={`group flex cursor-pointer flex-col rounded-[20px] border p-4 text-left backdrop-blur-md transition-all duration-300 md:p-5 ${
                  isActive
                    ? 'border-[#E8AB37]/75 bg-[#2C1A10]/62 shadow-[0_14px_34px_rgba(0,0,0,0.32)]'
                    : 'border-[#F6F3EC]/18 bg-[#2C1A10]/36 hover:border-[#E8AB37]/45 hover:bg-[#2C1A10]/54'
                }`}
              >
                <div className="mb-3 h-[3px] w-full overflow-hidden rounded-full bg-[#F6F3EC]/22">
                  <div
                    style={{
                      width: `${isPast ? 100 : isActive ? Math.max(8, segFill * 100) : 0}%`,
                    }}
                    className="h-full rounded-full bg-[#E8AB37] transition-[width] duration-150"
                  />
                </div>
                <span
                  className={`text-[13px] font-semibold tracking-[0.04em] ${
                    isActive || isPast ? 'text-[#E8AB37]' : 'text-[#F6F3EC]/70'
                  }`}
                >
                  {step.number}
                </span>
                <h3
                  className={`mt-1 font-editorial-semi text-[24px] leading-tight tracking-[-0.02em] transition-colors group-hover:text-[#E8AB37] md:text-[28px] ${
                    isActive ? 'text-[#F6F3EC]' : 'text-[#F6F3EC]/90'
                  }`}
                >
                  {step.title}
                </h3>
                <p className="mt-1.5 text-[14px] leading-[1.42] text-[#F6F3EC]/82 md:text-[15px]">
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
