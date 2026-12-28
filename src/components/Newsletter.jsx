import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, Check, Mail, MessageCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { HERO_MANGO_IMAGE } from '../data/products'
import JarCutout from './JarCutout'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^[6-9]\d{9}$/
const EASE = [0.22, 1, 0.36, 1]

/** Subtle decorative mango-leaf branch silhouette for top-left visual balance */
function BotanicalCornerBranch() {
  return (
    <svg
      viewBox="0 0 260 220"
      fill="none"
      aria-hidden="true"
      className="h-full w-full"
    >
      <path
        d="M -18 12 C 46 38, 108 78, 168 144"
        stroke="rgba(225,234,224,0.45)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Leaf 1 */}
      <path
        d="M 42 36 C 58 6, 114 4, 146 28 C 110 52, 68 58, 42 36 Z"
        fill="rgba(167,204,158,0.22)"
        stroke="rgba(225,234,224,0.32)"
        strokeWidth="1.5"
      />
      <path d="M 46 35 C 78 28, 112 25, 140 28" stroke="rgba(225,234,224,0.28)" strokeWidth="1" />
      {/* Leaf 2 */}
      <path
        d="M 76 58 C 44 82, 34 134, 52 170 C 82 142, 98 98, 76 58 Z"
        fill="rgba(140,185,132,0.2)"
        stroke="rgba(225,234,224,0.3)"
        strokeWidth="1.5"
      />
      <path d="M 75 64 C 66 98, 58 132, 53 163" stroke="rgba(225,234,224,0.26)" strokeWidth="1" />
      {/* Leaf 3 */}
      <path
        d="M 118 96 C 146 68, 200 72, 232 102 C 194 124, 146 122, 118 96 Z"
        fill="rgba(232,171,55,0.16)"
        stroke="rgba(232,171,55,0.28)"
        strokeWidth="1.4"
      />
      <path d="M 124 96 C 158 94, 192 96, 224 102" stroke="rgba(232,171,55,0.24)" strokeWidth="1" />
      {/* Leaf 4 */}
      <path
        d="M 142 118 C 122 148, 128 192, 152 214 C 172 186, 174 146, 142 118 Z"
        fill="rgba(167,204,158,0.18)"
        stroke="rgba(225,234,224,0.26)"
        strokeWidth="1.4"
      />
      <path d="M 144 124 C 147 154, 149 182, 152 206" stroke="rgba(225,234,224,0.22)" strokeWidth="1" />
    </svg>
  )
}

export default function Newsletter() {
  const sectionRef = useRef(null)
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [channel, setChannel] = useState('email')
  const [contact, setContact] = useState('')
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [savedTarget, setSavedTarget] = useState('')

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  })
  const mangoY = useTransform(scrollYProgress, [0, 1], [54, -42])
  const mangoRotate = useTransform(scrollYProgress, [0, 1], [6, 17])
  const branchY = useTransform(scrollYProgress, [0, 1], [-24, 28])
  const cardScale = useTransform(scrollYProgress, [0, 0.38, 1], [0.94, 1, 1])
  const cardY = useTransform(scrollYProgress, [0, 0.38, 1], [44, 0, -14])

  const switchChannel = (next) => {
    if (next === channel) return
    setChannel(next)
    setContact('')
    setError('')
    setSubmitted(false)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = contact.trim()
    if (channel === 'email') {
      if (!trimmed || !EMAIL_RE.test(trimmed)) {
        setError('Please enter a valid email address.')
        return
      }
    } else {
      const digits = trimmed.replace(/\D/g, '')
      const local10 = digits.length >= 10 ? digits.slice(-10) : digits
      if (!PHONE_RE.test(local10)) {
        setError('Please enter a valid 10-digit Indian WhatsApp number.')
        return
      }
    }
    setError('')
    setSavedTarget(trimmed)
    setSubmitted(true)
    setContact('')
  }

  const handleOrderClick = () => {
    if (isAuthenticated) {
      navigate('/shop')
    } else {
      navigate('/login', {
        state: {
          from: '/shop',
          reason: 'Please sign in or create an account to order from RatnaSagar Mangoes.',
        },
      })
    }
  }

  return (
    <section
      ref={sectionRef}
      className="rounded-b-[32px] bg-[#EBE7DC] px-4 py-14 sm:px-6 md:rounded-b-[52px] md:px-8 md:py-20 lg:px-10"
    >
      {/* Floating Rounded VIP Harvest Club Card with continuous scroll glide */}
      <motion.div
        style={{ scale: cardScale, y: cardY }}
        className="relative mx-auto max-w-[1280px] overflow-hidden rounded-[32px] border border-[#E8AB37]/20 text-[#F6F3EC] shadow-[0_32px_72px_-16px_rgba(25,56,28,0.42)] will-change-transform md:rounded-[40px]"
      >
        <div
          className="relative h-full w-full"
          style={{
            background:
              'linear-gradient(148deg, #2C5E31 0%, #234B26 52%, #173419 100%)',
          }}
        >
        {/* Subtle warm film-grain noise texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-overlay"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />

        {/* Soft warm golden radial glow behind the headline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[44%] left-1/2 h-[560px] w-[660px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70"
          style={{
            background:
              'radial-gradient(ellipse, rgba(232,171,55,0.22) 0%, rgba(122,179,98,0.12) 42%, rgba(23,52,25,0) 74%)',
          }}
        />

        {/* Top-left subtle botanical mango-leaf branch framing the composition */}
        <motion.div
          aria-hidden="true"
          style={{ y: branchY }}
          className="pointer-events-none absolute -top-6 -left-8 h-[210px] w-[240px] opacity-70 blur-[0.4px] will-change-transform sm:h-[260px] sm:w-[300px] lg:-top-4 lg:-left-4 lg:h-[300px] lg:w-[340px]"
        >
          <BotanicalCornerBranch />
        </motion.div>

        {/* Bottom-right parallax Alphonso mango mirroring top-left branch */}
        <motion.div
          aria-hidden="true"
          style={{ y: mangoY, rotate: mangoRotate }}
          className="pointer-events-none absolute right-[2%] bottom-[-56px] hidden h-[280px] opacity-35 will-change-transform md:block lg:right-[4%] lg:h-[330px]"
        >
          <JarCutout src={HERO_MANGO_IMAGE} alt="" shadow={false} className="h-full" />
        </motion.div>

        {/* Main Content */}
        <motion.div
          initial={{ opacity: 0, y: 34, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: false, amount: 0.16 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="relative z-10 mx-auto flex max-w-[740px] flex-col items-center gap-6 px-6 py-16 text-center sm:px-10 sm:py-20 md:py-24"
        >
          {/* Live Batch Status Pill */}
          <div className="inline-flex items-center gap-2.5 rounded-full border border-[#E8AB37]/40 bg-[#173419]/65 px-4 py-1.5 text-[12px] font-bold tracking-[0.09em] text-[#E8AB37] uppercase backdrop-blur-sm sm:text-[12.5px]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E8AB37] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#E8AB37]" />
            </span>
            <span>Next Harvest Batch · Opening Soon</span>
          </div>

          <h2 className="type-h2 text-[#F6F3EC] drop-shadow-[0_4px_18px_rgba(12,28,14,0.35)]">
            Reserve the season&apos;s finest harvest.
          </h2>

          {/* Primary Bold Gold CTA (visually distinct from secondary signup bar) */}
          <motion.button
            type="button"
            whileHover={{ y: -2, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleOrderClick}
            className="btn-gold h-[54px] cursor-pointer px-8 text-[17px] shadow-[0_14px_34px_rgba(232,171,55,0.28)]"
          >
            <span>Order mangoes now</span>
            <ArrowRight size={18} />
          </motion.button>

          {/* Subtle Divider Label */}
          <div className="flex w-full max-w-[440px] items-center gap-3 pt-2">
            <span className="h-[1px] flex-1 bg-[#F6F3EC]/15" />
            <span className="text-[12.5px] font-medium tracking-[0.04em] text-[#E1EAE0]/75 uppercase">
              Or get notified first
            </span>
            <span className="h-[1px] flex-1 bg-[#F6F3EC]/15" />
          </div>

          {/* Secondary Frosted Utility Signup Bar with Email | WhatsApp Toggle */}
          <div className="w-full max-w-[500px]">
            {/* Channel Toggle */}
            <div
              role="group"
              aria-label="Choose harvest alert channel"
              className="mx-auto mb-3.5 inline-flex items-center gap-1 rounded-full border border-[#F6F3EC]/16 bg-[#173419]/60 p-1 backdrop-blur-sm"
            >
              {[
                { id: 'email', label: 'Email', icon: Mail },
                { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
              ].map((opt) => {
                const Icon = opt.icon
                const active = channel === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => switchChannel(opt.id)}
                    aria-pressed={active}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-[13.5px] font-semibold transition-all duration-200 ${
                      active
                        ? 'bg-[#F6F3EC] text-[#19381C] shadow-sm'
                        : 'text-[#E1EAE0]/80 hover:text-[#F6F3EC]'
                    }`}
                  >
                    <Icon size={14} />
                    <span>{opt.label}</span>
                  </button>
                )
              })}
            </div>

            <form onSubmit={handleSubmit} noValidate className="w-full">
              <AnimatePresence mode="wait">
                {submitted ? (
                  <motion.div
                    key="submitted"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="flex min-h-[58px] items-center justify-center gap-2.5 rounded-full border border-[#E8AB37]/45 bg-white/10 px-6 py-3 text-[15px] text-[#F6F3EC] backdrop-blur-md"
                  >
                    <Check size={18} className="shrink-0 text-[#E8AB37]" />
                    <span>
                      Alerts enabled for{' '}
                      <strong className="font-semibold text-[#E8AB37]">{savedTarget}</strong>
                    </span>
                  </motion.div>
                ) : (
                  <motion.div
                    key={channel}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col items-stretch gap-2 rounded-[26px] border border-white/16 bg-white/6 p-1.5 backdrop-blur-md sm:flex-row sm:items-center sm:rounded-full"
                  >
                    <label htmlFor="harvest-alert-input" className="sr-only">
                      {channel === 'email'
                        ? 'Your email for harvest drops'
                        : 'Your WhatsApp number for harvest drops'}
                    </label>
                    <input
                      id="harvest-alert-input"
                      type={channel === 'email' ? 'email' : 'tel'}
                      value={contact}
                      onChange={(e) => {
                        setContact(e.target.value)
                        if (error) setError('')
                      }}
                      placeholder={
                        channel === 'email' ? 'name@example.com' : '+91 98XXX XXXXX'
                      }
                      className="h-[46px] flex-1 rounded-full bg-transparent px-4 text-[15.5px] text-[#F6F3EC] placeholder:text-[#E1EAE0]/58 focus:outline-none sm:px-5"
                    />
                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.96 }}
                      className="inline-flex h-[46px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#E8AB37]/75 bg-transparent px-6 text-[15px] font-semibold text-[#F6F3EC] transition-colors hover:bg-[#E8AB37]/16 hover:text-[#E8AB37]"
                    >
                      Notify me
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>

              {error && (
                <p className="mt-2.5 text-center text-[13.5px] font-medium text-[#E8AB37]" role="alert">
                  {error}
                </p>
              )}

              <p className="mt-3 text-center text-[13.5px] text-[#E1EAE0]/78">
                One alert per fresh picking batch. Zero spam.
              </p>
            </form>
          </div>
        </motion.div>
        </div>
      </motion.div>
    </section>
  )
}
