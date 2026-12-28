import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * Sticky slider-glide wrapper:
 *   - Measures section height vs viewport height so tall sections (especially on mobile)
 *     ALWAYS scroll completely to their bottom before pinning.
 *   - The next GlidePanel in the DOM glides smoothly UP over the pinned panel
 *     like a solid elevated sheet with rounded top corners and diffused upward shadow.
 *   - Drives a subtle GPU-accelerated scrim (no transform on the pinned panel itself so
 *     fixed TravellingJar anchors like Spot 4 never shift by even 0.1px).
 */
export function GlideStack({ children }) {
  return <div className="relative">{children}</div>
}

export function GlidePanel({
  children,
  zIndex = 10,
  isSheet = false,
  bgClass = 'bg-[#EBE7DC]',
  scrimOnCover = false,
  scaleOnCover = false,
  sheetBorderClass = '',
  id,
  nextSelector,
}) {
  const panelRef = useRef(null)
  const innerRef = useRef(null)
  const scrimRef = useRef(null)
  const [stickyTop, setStickyTop] = useState(0)

  useEffect(() => {
    const el = panelRef.current
    if (!el) return

    const updateTop = () => {
      const h = el.offsetHeight
      const vh = window.innerHeight
      // If section is shorter than viewport, pin at top (0).
      // If taller than viewport, pin once its bottom hits the bottom of the screen.
      setStickyTop(Math.min(0, Math.round(vh - h)))
    }

    updateTop()

    const ro = new ResizeObserver(updateTop)
    ro.observe(el)
    window.addEventListener('resize', updateTop)

    return () => {
      ro.disconnect()
      window.removeEventListener('resize', updateTop)
    }
  }, [])

  useEffect(() => {
    if ((!scrimOnCover && !scaleOnCover) || !nextSelector) return

    const nextEl = document.querySelector(nextSelector)
    if (!nextEl) return

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: nextEl,
          start: 'top bottom',
          end: 'top top',
          scrub: 0.25,
        },
      })

      if (scrimOnCover && scrimRef.current) {
        tl.fromTo(
          scrimRef.current,
          { opacity: 0 },
          { opacity: 0.22, ease: 'none' },
          0
        )
      }

      if (scaleOnCover && innerRef.current) {
        tl.fromTo(
          innerRef.current,
          { scale: 1 },
          { scale: 0.965, transformOrigin: 'center bottom', ease: 'none' },
          0
        )
      }
    })

    return () => ctx.revert()
  }, [scrimOnCover, scaleOnCover, nextSelector])

  return (
    <div
      id={id}
      ref={panelRef}
      style={{
        position: 'sticky',
        top: `${stickyTop}px`,
        zIndex,
      }}
      className={`relative will-change-transform ${bgClass} ${
        isSheet
          ? `overflow-hidden rounded-t-[30px] sm:rounded-t-[40px] lg:rounded-t-[48px] shadow-[0_-24px_64px_rgba(44,26,16,0.24)] ${sheetBorderClass}`
          : ''
      }`}
    >
      <div
        ref={innerRef}
        className={scaleOnCover ? 'origin-bottom will-change-transform' : undefined}
      >
        {children}
      </div>

      {/* Subtle depth scrim that darkens smoothly as the next slider sheet glides over */}
      {scrimOnCover && (
        <div
          ref={scrimRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-40 bg-[#2C1A10] opacity-0 will-change-[opacity]"
        />
      )}
    </div>
  )
}
