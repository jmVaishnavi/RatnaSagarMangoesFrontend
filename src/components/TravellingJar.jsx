import { useEffect, useRef } from 'react'
import { HERO_MANGO_IMAGE } from '../data/products'
import JarCutout from './JarCutout'

/**
 * Exact choreography requested for the Alphonso Mango (enabled on BOTH desktop & mobile):
 *   - On initial load/refresh at Hero: smoothly rises UP from below (y: +145px -> 0)
 *     at commanding size, settling straight (0°) at Spot 1.
 *   - Flight 1 (Hero Spot 1 -> BrandStory Spot 2 "Alphonso [mango] at home"):
 *     performs ONE smooth FULL CLOCKWISE rotation (0° -> +360°),
 *     shrinks gently to fit right between "Alphonso" and "at home", and rests straight (0°).
 *   - Flight 2 (Spot 2 -> Ripeness Selector Spot 3 dark brown band):
 *     performs ONE smooth FULL ANTICLOCKWISE rotation (0° -> -360°),
 *     grows gracefully into the dark band with its golden radial glow, and rests straight (0°).
 *   - Flight 3 (Spot 3 -> Orchard Showcase Spot 4):
 *     sweeps gently into the center surrounded by 6 orchard traits and rests straight (0°).
 *   - Past Spot 4: scrolls 1:1 naturally with Orchard Showcase.
 */
function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

export default function TravellingJar() {
  const mangoRef = useRef(null)

  useEffect(() => {
    let rafId = null
    let current = null
    let entranceDone = false
    let entranceStartTime = null
    let lastWidth = window.innerWidth
    let spots = []
    let segments = []
    let baseW = 240
    let baseH = 374

    const measure = () => {
      const sy = window.scrollY
      const vw = window.innerWidth
      const vh = window.innerHeight
      const isMobile = vw < 768
      const measured = []

      for (let i = 1; i <= 4; i++) {
        const el = document.querySelector(`[data-jar-spot="${i}"]`)
        if (!el) return
        const r = el.getBoundingClientRect()
        measured.push({
          cx: r.left + r.width / 2,
          cy: r.top + r.height / 2 + sy,
          w: r.width,
          h: r.height,
        })
      }

      spots = measured
      baseW = spots[0].w
      baseH = spots[0].h

      const arcScale = Math.min(1, vw / 1440)

      // Crisp pause-then-fly scroll windows tuned for both desktop and mobile viewports
      const f1Start = isMobile ? Math.max(40, Math.round(vh * 0.08)) : Math.round(vh * 0.14)
      const f1End = Math.max(f1Start + (isMobile ? 280 : 420), spots[1].cy - vh * 0.48)

      const f2Start = f1End + (isMobile ? 120 : 160)
      const f2End = Math.max(f2Start + (isMobile ? 360 : 580), spots[2].cy - vh * 0.50)

      const f3Start = f2End + (isMobile ? 120 : 170)
      const f3End = Math.max(f3Start + (isMobile ? 360 : 620), spots[3].cy - vh * 0.50)

      segments = [
        {
          start: f1Start,
          end: f1End,
          a: spots[0],
          b: spots[1],
          rotMode: 'cw360', // ONE full clockwise rotation (0° -> +360°)
          arcX: 0,
          arcY: (isMobile ? 36 : 75) * arcScale,
          swell: isMobile ? 0.04 : 0.05,
        },
        {
          start: f2Start,
          end: f2End,
          a: spots[1],
          b: spots[2],
          rotMode: 'ccw360', // ONE full anticlockwise rotation (0° -> -360°)
          arcX: isMobile ? 32 : 85 * arcScale,
          arcY: (isMobile ? -12 : -25) * arcScale,
          swell: isMobile ? 0.035 : 0.04,
        },
        {
          start: f3Start,
          end: f3End,
          a: spots[2],
          b: spots[3],
          rotMode: 'gentleCcw', // Smooth anticlockwise settle into Orchard
          arcX: isMobile ? -34 : -120 * arcScale,
          arcY: (isMobile ? 12 : 20) * arcScale,
          swell: 0.03,
        },
      ]
    }

    const computeTarget = (scrollY) => {
      if (spots.length < 4 || segments.length < 3) return null

      // Before Flight 1: locked at large Hero Spot 1
      if (scrollY <= segments[0].start) {
        const s = spots[0]
        return { cx: s.cx, cy: s.cy - scrollY, scale: 1, rot: 0, visible: true }
      }

      // Past Flight 3: locked 1:1 scrolling up naturally inside Spot 4
      const last = segments[2]
      if (scrollY >= last.end) {
        const s = spots[3]
        const viewCy = s.cy - scrollY
        const visible = viewCy + s.h / 2 > -80
        return { cx: s.cx, cy: viewCy, scale: s.w / baseW, rot: 0, visible }
      }

      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i]
        if (scrollY >= seg.start && scrollY <= seg.end) {
          const rawT = (scrollY - seg.start) / (seg.end - seg.start)
          const t = easeInOutCubic(rawT)
          const bell = Math.sin(rawT * Math.PI)

          const sA = seg.a.w / baseW
          const sB = seg.b.w / baseW
          const scale =
            sA + (sB - sA) * t + (seg.swell ? seg.swell * bell * (1 - rawT * 0.4) : 0)

          const cx =
            seg.a.cx + (seg.b.cx - seg.a.cx) * t + seg.arcX * Math.pow(bell, 1.1)
          const docCy = seg.a.cy + (seg.b.cy - seg.a.cy) * t + seg.arcY * bell

          let rot = 0
          if (seg.rotMode === 'cw360') {
            rot = t * 360 // Full clockwise rotation
          } else if (seg.rotMode === 'ccw360') {
            rot = -t * 360 // Full anticlockwise rotation
          } else if (seg.rotMode === 'gentleCcw') {
            rot = -bell * 24 // Gentle anticlockwise arc settling straight (0°)
          }

          return { cx, cy: docCy - scrollY, scale, rot, visible: true }
        }

        // Between segments: parked dead-straight (0°) right inside the anchor slot!
        if (i < segments.length - 1 && scrollY > seg.end && scrollY < segments[i + 1].start) {
          const s = seg.b
          return {
            cx: s.cx,
            cy: s.cy - scrollY,
            scale: s.w / baseW,
            rot: 0,
            visible: true,
          }
        }
      }

      return null
    }

    const applyTransform = (el, st, entranceOffsetY = 0, entranceOpacity = 1) => {
      el.style.width = `${baseW}px`
      el.style.height = `${baseH}px`
      el.style.visibility = st.visible ? 'visible' : 'hidden'
      el.style.opacity = st.visible ? String(entranceOpacity) : '0'
      el.style.transform = `translate3d(${(st.cx - baseW / 2).toFixed(2)}px, ${(
        st.cy -
        baseH / 2 +
        entranceOffsetY
      ).toFixed(2)}px, 0) scale(${st.scale.toFixed(5)}) rotate(${st.rot.toFixed(2)}deg)`
    }

    const tick = (now) => {
      if (!mangoRef.current) {
        rafId = null
        return
      }
      if (spots.length < 4) measure()
      const target = computeTarget(window.scrollY)
      if (!target) {
        rafId = null
        return
      }

      // Smooth upward rise entrance when refreshing at Hero (y ~ 0)
      let entranceY = 0
      let entranceOp = 1
      if (!entranceDone) {
        if (window.scrollY > 40) {
          entranceDone = true
        } else {
          if (entranceStartTime === null) entranceStartTime = now
          const elapsed = (now - entranceStartTime) / 950 // 950ms silky rise from below
          if (elapsed >= 1) {
            entranceDone = true
          } else {
            const easeOut = 1 - Math.pow(1 - elapsed, 3)
            entranceY = (1 - easeOut) * 145
            entranceOp = Math.min(1, elapsed * 2.1)
          }
        }
      }

      if (!current) {
        current = { ...target }
      } else {
        // Keep exact rotation sign continuous (only wrap right around 0 / ±360 rest boundaries)
        const dRot = target.rot - current.rot
        if (Math.abs(dRot) > 300) {
          current.rot += dRot > 0 ? 360 : -360
        }

        const k = 0.24
        current.cx += (target.cx - current.cx) * k
        current.cy += (target.cy - current.cy) * k
        current.scale += (target.scale - current.scale) * k
        current.rot += (target.rot - current.rot) * k
        current.visible = target.visible
      }

      applyTransform(mangoRef.current, current, entranceY, entranceOp)

      const settled =
        entranceDone &&
        Math.abs(target.cx - current.cx) < 0.15 &&
        Math.abs(target.cy - current.cy) < 0.15 &&
        Math.abs(target.scale - current.scale) < 0.0005 &&
        Math.abs(target.rot - current.rot) < 0.1

      if (!settled) {
        rafId = requestAnimationFrame(tick)
        return
      }
      current = { ...target }
      applyTransform(mangoRef.current, current, 0, 1)
      rafId = null
    }

    const kick = () => {
      if (!rafId) rafId = requestAnimationFrame(tick)
    }

    const onResize = () => {
      const nextWidth = window.innerWidth
      measure()
      // Avoid micro-jumps when mobile browser address bars toggle height
      if (Math.abs(nextWidth - lastWidth) > 2) {
        lastWidth = nextWidth
        current = null
      }
      kick()
    }

    // Re-measure whenever layout changes (fonts load, images decode, resize)
    const ro = new ResizeObserver(() => {
      measure()
      kick()
    })
    ro.observe(document.body)

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        measure()
        kick()
      })
    }

    const t1 = setTimeout(() => {
      measure()
      kick()
    }, 180)
    const t2 = setTimeout(() => {
      measure()
      kick()
    }, 750)

    measure()
    kick()

    window.addEventListener('scroll', kick, { passive: true })
    window.addEventListener('resize', onResize)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      clearTimeout(t1)
      clearTimeout(t2)
      ro.disconnect()
      window.removeEventListener('scroll', kick)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <div
      ref={mangoRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-30 origin-center opacity-0 will-change-transform"
    >
      <JarCutout
        src={HERO_MANGO_IMAGE}
        alt=""
        shadow={false}
        className="h-full w-full drop-shadow-[0_34px_54px_rgba(44,26,16,0.34)]"
      />
    </div>
  )
}
