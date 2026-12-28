import { motion, useScroll, useSpring } from 'framer-motion'

export const EDITORIAL_EASE = [0.22, 1, 0.36, 1]

/**
 * Slim Alphonso Gold scroll progress line pinned at the very top of the viewport.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  })

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[65] h-[3px] origin-left bg-gradient-to-r from-[#C97A16] via-[#E8AB37] to-[#234B26]"
    />
  )
}

/**
 * Replayable scroll-triggered entrance wrapper (once: false so animations
 * play smoothly every time a user scrolls back into view).
 */
export function Reveal({
  children,
  direction = 'up',
  distance = 36,
  delay = 0,
  duration = 0.65,
  amount = 0.14,
  scale = 1,
  className = '',
}) {
  const offsets = {
    up: { x: 0, y: distance },
    down: { x: 0, y: -distance },
    left: { x: -distance, y: 0 },
    right: { x: distance, y: 0 },
    none: { x: 0, y: 0 },
  }
  const offset = offsets[direction] || offsets.up

  return (
    <motion.div
      initial={{
        opacity: 0,
        x: offset.x,
        y: offset.y,
        scale,
      }}
      whileInView={{
        opacity: 1,
        x: 0,
        y: 0,
        scale: 1,
      }}
      viewport={{ once: false, amount }}
      transition={{
        duration,
        delay,
        ease: EDITORIAL_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/**
 * Soft route-level entrance wrapper for seamless page transitions.
 */
export function PageTransition({ children, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
