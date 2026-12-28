import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ArrowUp, ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react'
import { buildCorporateWhatsAppUrl, SITE_CONFIG } from '../config/siteConfig'
import footerBasketImg from '../assets/footer-mango-basket.webp'
import footerLogoImg from '../assets/logo-footer.webp'

gsap.registerPlugin(ScrollTrigger)

const AMBIENT_MOTES = [
  { left: '16%', top: '34%', size: 5, delay: 0, dur: 5.5 },
  { left: '44%', top: '22%', size: 6, delay: 1.2, dur: 6.4 },
  { left: '74%', top: '30%', size: 5, delay: 2.0, dur: 5.8 },
  { left: '86%', top: '52%', size: 4, delay: 0.7, dur: 4.9 },
]

function FooterLink({ to, href, external, children }) {
  const cls =
    'group inline-flex items-center gap-1.5 text-[15px] font-medium text-[#F6F3EC]/92 drop-shadow-[0_1px_4px_rgba(0,0,0,0.55)] transition-colors duration-200 hover:text-[#E8AB37]'
  const inner = (
    <>
      <span className="transition-transform duration-200 group-hover:translate-x-0.5">
        {children}
      </span>
      <ArrowUpRight
        size={14}
        className="opacity-0 -translate-x-1 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100"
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

export default function Footer() {
  const footerRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: footerRef,
    offset: ['start end', 'end end'],
  })

  // Silky curtain-glide parallax on both the footer content and translucent mango basket
  const basketY = useTransform(scrollYProgress, [0, 1], [64, 0])
  const basketScale = useTransform(scrollYProgress, [0, 1], [1.08, 1])
  const curtainY = useTransform(scrollYProgress, [0, 1], [-46, 0])
  const curtainOpacity = useTransform(scrollYProgress, [0, 0.55, 1], [0.5, 0.9, 1])

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: footerRef.current,
          start: 'top 88%',
          toggleActions: 'play none none reset',
        },
      })

      tl.fromTo(
        '.footer-gold-line',
        { scaleX: 0, opacity: 0 },
        { scaleX: 1, opacity: 1, duration: 0.75, ease: 'power3.out' },
        0
      )
        .fromTo(
          '.footer-logo-reveal',
          { y: 28, opacity: 0, scale: 0.9 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.75,
            ease: 'power3.out',
            clearProps: 'filter',
          },
          0.08
        )
        .fromTo(
          '.footer-reveal-item',
          { y: 26, opacity: 0, filter: 'blur(4px)' },
          {
            y: 0,
            opacity: 1,
            filter: 'blur(0px)',
            duration: 0.65,
            stagger: 0.045,
            ease: 'power3.out',
            clearProps: 'filter',
          },
          0.14
        )
        .fromTo(
          '.footer-bottom-bar',
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.55, ease: 'power2.out' },
          '-=0.35'
        )
    }, footerRef)

    return () => ctx.revert()
  }, [])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer
      ref={footerRef}
      className="relative z-[20] -mt-[32px] overflow-hidden bg-[#2C1A10] pt-[32px] text-[#F6F3EC] md:-mt-[52px] md:pt-[52px]"
    >
      {/* Animated golden hairline accent echoing the curve seam */}
      <div
        aria-hidden="true"
        className="footer-gold-line absolute inset-x-0 top-[32px] z-20 h-[1px] origin-center md:top-[52px]"
        style={{
          background:
            'linear-gradient(90deg, rgba(232,171,55,0) 0%, rgba(232,171,55,0.65) 50%, rgba(232,171,55,0) 100%)',
        }}
      />

      {/* Translucent Mango Basket Background Image layered behind ALL footer text */}
      <motion.div
        aria-hidden="true"
        style={{ y: basketY, scale: basketScale }}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 flex justify-center overflow-hidden will-change-transform"
      >
        <img
          src={footerBasketImg}
          alt=""
          loading="lazy"
          className="h-auto w-[115%] max-w-[1380px] select-none object-contain object-bottom opacity-[0.38] sm:w-[100%]"
        />
      </motion.div>

      {/* Soft translucent dark vignette so mangoes glow behind razor-sharp text */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'linear-gradient(180deg, rgba(44,26,16,0.92) 0%, rgba(44,26,16,0.48) 48%, rgba(44,26,16,0.68) 100%)',
        }}
      />

      {/* Subtle warm golden ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 z-[1] h-[360px] w-[960px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35"
        style={{
          background:
            'radial-gradient(ellipse, rgba(232,171,55,0.42) 0%, rgba(201,122,22,0.12) 45%, rgba(44,26,16,0) 75%)',
        }}
      />

      {/* Ambient Floating Golden Motes */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
        {AMBIENT_MOTES.map((m, idx) => (
          <motion.span
            key={idx}
            initial={{ opacity: 0.2, y: 0 }}
            animate={{
              opacity: [0.2, 0.72, 0.2],
              y: [0, -18, 0],
            }}
            transition={{
              duration: m.dur,
              delay: m.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            style={{
              left: m.left,
              top: m.top,
              width: m.size,
              height: m.size,
            }}
            className="absolute rounded-full bg-[#E8AB37]"
          />
        ))}
      </div>

      {/* Foreground Footer Content with curtain glide parallax & staggered GSAP reveals */}
      <motion.div
        style={{ y: curtainY, opacity: curtainOpacity }}
        className="relative z-10 mx-auto max-w-[1280px] px-5 pt-14 pb-9 will-change-transform md:px-8 md:pt-20 md:pb-10 lg:px-10"
      >
        <div className="grid grid-cols-1 gap-10 pb-12 sm:grid-cols-2 md:grid-cols-12 md:gap-8 md:pb-16">
          <div className="md:col-span-5">
            <Link
              to="/"
              className="footer-logo-reveal group inline-block will-change-transform"
            >
              <img
                src={footerLogoImg}
                alt={SITE_CONFIG.brandName}
                className="h-[112px] w-auto object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.5)] transition-transform duration-300 group-hover:scale-[1.04] md:h-[132px]"
              />
            </Link>

            <p className="footer-reveal-item mt-3 max-w-[350px] text-[14.5px] leading-[1.6] text-[#F6F3EC]/88 drop-shadow-[0_1px_6px_rgba(0,0,0,0.55)]">
              Authentic GI-tagged Ratnagiri Alphonso, Pairi and Devgad mangoes cultivated sustainably in our family orchards since 2019.
            </p>

            <ul className="mt-4 space-y-2 text-[14px] text-[#F6F3EC]/92 drop-shadow-[0_1px_6px_rgba(0,0,0,0.55)]">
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

          <div className="md:col-span-2 md:pt-6">
            <h3 className="footer-reveal-item mb-4 text-[14px] font-semibold tracking-[0.05em] text-[#E8AB37] uppercase drop-shadow-[0_1px_6px_rgba(0,0,0,0.55)]">
              Mangoes
            </h3>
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

          <div className="md:col-span-3 md:pt-6">
            <h3 className="footer-reveal-item mb-4 text-[14px] font-semibold tracking-[0.05em] text-[#E8AB37] uppercase drop-shadow-[0_1px_6px_rgba(0,0,0,0.55)]">
              Enquiries
            </h3>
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

          <div className="md:col-span-2 md:pt-6">
            <h3 className="footer-reveal-item mb-4 text-[14px] font-semibold tracking-[0.05em] text-[#E8AB37] uppercase drop-shadow-[0_1px_6px_rgba(0,0,0,0.55)]">
              Connect
            </h3>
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
        <div className="footer-bottom-bar relative z-10 flex flex-col items-start justify-between gap-4 border-t border-[#F6F3EC]/20 pt-6 text-[13.5px] text-[#E8DCCB] drop-shadow-[0_1px_5px_rgba(0,0,0,0.6)] sm:flex-row sm:items-center">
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
              className="group inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#F6F3EC]/30 bg-[#2C1A10]/60 px-3.5 text-[13px] font-semibold text-[#F6F3EC] backdrop-blur-sm transition-colors hover:border-[#E8AB37] hover:text-[#E8AB37]"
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
      </motion.div>
    </footer>
  )
}
