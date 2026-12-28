import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ArrowUp, ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react'
import { buildCorporateWhatsAppUrl, SITE_CONFIG } from '../config/siteConfig'
import footerBannerImg from '../assets/footer-orchard-banner.webp'
import footerLogoImg from '../assets/logo-footer.webp'

const TICKER_ITEMS = [
  'GI-Tagged Ratnagiri Alphonso',
  'Est. 2019 · Jakadevi Orchards',
  'Natural Paddy-Straw Ripening',
  'Zero Calcium Carbide',
  'Direct From Family Farms',
  'Pune & Bangalore Online Orders',
]

const TAGLINE_WORDS = ['From', 'Jakadevi,', 'straight', 'to', 'your', 'table.']

function FooterLink({ to, href, external, children }) {
  const cls =
    'group inline-flex items-center gap-1.5 text-[15px] font-medium text-[#F6F3EC]/90 drop-shadow-[0_1px_5px_rgba(0,0,0,0.65)] transition-all duration-200 hover:translate-x-1 hover:text-[#E8AB37]'
  const inner = (
    <>
      <span>{children}</span>
      <ArrowUpRight
        size={14}
        className="-translate-x-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100"
      />
    </>
  )
  if (href) {
    return (
      <a
        href={href}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
        className={cls}
      >
        {inner}
      </a>
    )
  }
  return (
    <Link to={to} className={cls}>
      {inner}
    </Link>
  )
}

function renderTicker(prefix) {
  return TICKER_ITEMS.map((label, idx) => (
    <span
      key={`${prefix}-${idx}`}
      className="flex items-center whitespace-nowrap text-[12px] font-semibold tracking-[0.12em] text-[#E8AB37]/90 uppercase"
    >
      <span>{label}</span>
      <span className="mx-6 inline-block h-1.5 w-1.5 rounded-full bg-[#E8AB37]/65" />
    </span>
  ))
}

export default function Footer() {
  const footerRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: footerRef,
    offset: ['start end', 'end end'],
  })

  // Silky scroll-linked parallax drift on the new moody orchard banner
  const bgY = useTransform(scrollYProgress, [0, 1], [34, 0])
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.08, 1])

  useEffect(() => {
    const el = footerRef.current
    if (!el) return

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        paused: true,
      })

      tl.fromTo(
        '.footer-tagline-word',
        { y: '110%', opacity: 0, rotate: 2.5 },
        {
          y: '0%',
          opacity: 1,
          rotate: 0,
          duration: 0.72,
          stagger: 0.06,
          ease: 'power3.out',
        },
        0
      )
        .fromTo(
          '.footer-logo-reveal',
          { y: 28, opacity: 0, scale: 0.9 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.7,
            ease: 'power3.out',
          },
          0.12
        )
        .fromTo(
          '.footer-heading-line',
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.65,
            stagger: 0.1,
            ease: 'power3.out',
          },
          0.22
        )
        .fromTo(
          '.footer-reveal-item',
          { y: 22, opacity: 0, filter: 'blur(4px)' },
          {
            y: 0,
            opacity: 1,
            filter: 'blur(0px)',
            duration: 0.58,
            stagger: 0.04,
            ease: 'power3.out',
            clearProps: 'filter',
          },
          0.2
        )
        .fromTo(
          '.footer-bottom-bar',
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out' },
          '-=0.25'
        )

      // Use IntersectionObserver so footer text animations trigger & replay reliably
      // on EVERY page — including short/dynamic pages like /orders even after async height changes.
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              tl.restart()
            } else if (entry.boundingClientRect.top > window.innerHeight * 0.85) {
              tl.pause(0)
            }
          })
        },
        { threshold: 0.06 }
      )
      io.observe(el)

      return () => io.disconnect()
    }, footerRef)

    return () => ctx.revert()
  }, [])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer
      ref={footerRef}
      className="relative overflow-hidden bg-[#1F120A] text-[#F6F3EC]"
    >
      {/* New Moody Editorial Alphonso Crate Background with Scroll Parallax */}
      <motion.div
        aria-hidden="true"
        style={{ y: bgY, scale: bgScale }}
        className="pointer-events-none absolute inset-0 z-0 will-change-transform"
      >
        <img
          src={footerBannerImg}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover object-right opacity-85"
        />
      </motion.div>

      {/* Seamless Roasted-Espresso Gradient Scrim for Effortless Text Contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'linear-gradient(90deg, rgba(31,18,10,0.92) 0%, rgba(31,18,10,0.78) 48%, rgba(31,18,10,0.42) 80%, rgba(31,18,10,0.28) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'linear-gradient(180deg, rgba(31,18,10,0.75) 0%, rgba(31,18,10,0.08) 38%, rgba(31,18,10,0.62) 100%)',
        }}
      />

      {/* Crisp Straight Top Animated Marquee Strip */}
      <div className="relative z-10 overflow-hidden border-b border-[#E8AB37]/20 bg-[#1A0E07]/75 py-3 backdrop-blur-sm">
        <div className="animate-yaji-marquee flex w-max">
          {renderTicker('a')}
          {renderTicker('b')}
          {renderTicker('c')}
          {renderTicker('d')}
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="relative z-10 mx-auto max-w-[1280px] px-5 pt-12 pb-8 md:px-8 md:pt-16 md:pb-10 lg:px-10">
        {/* Animated Per-Word Editorial Headline */}
        <div className="mb-10 border-b border-[#F6F3EC]/14 pb-8 md:mb-12 md:pb-10">
          <h2 className="font-editorial text-[clamp(2.2rem,5vw,3.9rem)] leading-[1.02] tracking-[-0.03em] text-[#F6F3EC]">
            {TAGLINE_WORDS.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                className="mr-[0.22em] inline-block overflow-hidden align-bottom"
              >
                <span
                  className={`footer-tagline-word inline-block will-change-transform ${
                    idx === TAGLINE_WORDS.length - 1 ? 'text-[#E8AB37]' : ''
                  }`}
                >
                  {word}
                </span>
              </span>
            ))}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-10 pb-12 sm:grid-cols-2 md:grid-cols-12 md:gap-8 md:pb-14">
          {/* Brand Column with Transparent White Logo */}
          <div className="md:col-span-5">
            <Link
              to="/"
              className="footer-logo-reveal group inline-block will-change-transform"
            >
              <img
                src={footerLogoImg}
                alt={SITE_CONFIG.brandName}
                className="h-[108px] w-auto object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.55)] transition-transform duration-300 group-hover:scale-[1.04] md:h-[124px]"
              />
            </Link>

            <p className="footer-reveal-item mt-3 max-w-[350px] text-[14.5px] leading-[1.6] text-[#F6F3EC]/85">
              Authentic GI-tagged Ratnagiri Alphonso, Pairi and Devgad mangoes cultivated sustainably in our family orchards since 2019.
            </p>

            <ul className="mt-4 space-y-2 text-[14px] text-[#F6F3EC]/92">
              <li className="footer-reveal-item flex items-start gap-2.5">
                <MapPin size={16} className="mt-0.5 shrink-0 text-[#E8AB37]" />
                <span>{SITE_CONFIG.origin}</span>
              </li>
              <li className="footer-reveal-item flex items-center gap-2.5">
                <Phone size={15} className="shrink-0 text-[#E8AB37]" />
                <span>
                  Pune &amp; Others:{' '}
                  <a
                    href={`tel:${SITE_CONFIG.phones.puneAndOthers}`}
                    className="transition-colors hover:text-[#E8AB37]"
                  >
                    {SITE_CONFIG.phones.puneAndOthers}
                  </a>
                </span>
              </li>
              <li className="footer-reveal-item flex items-center gap-2.5">
                <Phone size={15} className="shrink-0 text-[#E8AB37]" />
                <span>
                  Bangalore:{' '}
                  <a
                    href={`tel:${SITE_CONFIG.phones.bangalore}`}
                    className="transition-colors hover:text-[#E8AB37]"
                  >
                    {SITE_CONFIG.phones.bangalore}
                  </a>
                </span>
              </li>
              <li className="footer-reveal-item flex items-center gap-2.5">
                <Mail size={15} className="shrink-0 text-[#E8AB37]" />
                <a
                  href={`mailto:${SITE_CONFIG.supportEmail}`}
                  className="transition-colors hover:text-[#E8AB37]"
                >
                  {SITE_CONFIG.supportEmail}
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 md:pt-4">
            <h3 className="footer-reveal-item text-[13.5px] font-semibold tracking-[0.08em] text-[#E8AB37] uppercase">
              Mangoes
            </h3>
            <span className="footer-heading-line mt-2 mb-4 block h-[1.5px] w-8 origin-left bg-[#E8AB37]/70" />
            <ul className="space-y-3">
              <li className="footer-reveal-item">
                <FooterLink to="/shop">Shop all</FooterLink>
              </li>
              <li className="footer-reveal-item">
                <FooterLink to="/shop/alphonso">Alphonso</FooterLink>
              </li>
              <li className="footer-reveal-item">
                <FooterLink to="/shop/pairi">Pairi</FooterLink>
              </li>
              <li className="footer-reveal-item">
                <FooterLink to="/shop/devgad">Devgad</FooterLink>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 md:pt-4">
            <h3 className="footer-reveal-item text-[13.5px] font-semibold tracking-[0.08em] text-[#E8AB37] uppercase">
              Enquiries
            </h3>
            <span className="footer-heading-line mt-2 mb-4 block h-[1.5px] w-8 origin-left bg-[#E8AB37]/70" />
            <ul className="space-y-3">
              <li className="footer-reveal-item">
                <FooterLink href={buildCorporateWhatsAppUrl()} external>
                  Corporate &amp; Bulk Orders
                </FooterLink>
              </li>
              <li className="footer-reveal-item">
                <FooterLink to="/story">About our orchards</FooterLink>
              </li>
              <li className="footer-reveal-item">
                <FooterLink to="/contact">Contact us</FooterLink>
              </li>
              <li className="footer-reveal-item">
                <FooterLink to="/orders">Track my order</FooterLink>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 md:pt-4">
            <h3 className="footer-reveal-item text-[13.5px] font-semibold tracking-[0.08em] text-[#E8AB37] uppercase">
              Connect
            </h3>
            <span className="footer-heading-line mt-2 mb-4 block h-[1.5px] w-8 origin-left bg-[#E8AB37]/70" />
            <ul className="space-y-3">
              <li className="footer-reveal-item">
                <FooterLink href={SITE_CONFIG.instagramUrl} external>
                  Instagram
                </FooterLink>
              </li>
              <li className="footer-reveal-item">
                <FooterLink href={SITE_CONFIG.facebookUrl} external>
                  Facebook
                </FooterLink>
              </li>
              <li className="footer-reveal-item">
                <FooterLink to="/login">Log in</FooterLink>
              </li>
              <li className="footer-reveal-item">
                <FooterLink to="/signup">Sign up</FooterLink>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright + Animated Back to Top */}
        <div className="footer-bottom-bar relative z-10 flex flex-col items-start justify-between gap-4 border-t border-[#F6F3EC]/18 pt-6 text-[13.5px] text-[#E8DCCB] sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {SITE_CONFIG.brandName}. All Rights Reserved.
          </p>

          <div className="flex flex-wrap items-center gap-6">
            <Link to="/privacy" className="transition-colors hover:text-[#E8AB37]">
              Privacy
            </Link>
            <Link to="/terms" className="transition-colors hover:text-[#E8AB37]">
              Terms
            </Link>
            <motion.button
              type="button"
              onClick={scrollToTop}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.94 }}
              className="group inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#F6F3EC]/30 bg-[#1F120A]/65 px-3.5 text-[13px] font-semibold text-[#F6F3EC] backdrop-blur-sm transition-colors hover:border-[#E8AB37] hover:text-[#E8AB37]"
              aria-label="Back to top"
            >
              <span>Top</span>
              <ArrowUp
                size={13}
                className="transition-transform duration-200 group-hover:-translate-y-0.5"
              />
            </motion.button>
          </div>
        </div>
      </div>
    </footer>
  )
}
