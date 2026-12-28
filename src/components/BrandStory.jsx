import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MARQUEE_ITEMS, STATS } from '../data/siteContent'
import { HERO_MANGO_IMAGE } from '../data/products'
import JarCutout from './JarCutout'

gsap.registerPlugin(ScrollTrigger)

const STORY_TEXT =
  'RatnaSagar Mangoes brings you the finest Konkan harvests — grown sustainably in the mineral-rich soils of Ratnagiri, free from carbide and harmful chemicals, and packed with care from our family orchards to your table.'

export default function BrandStory() {
  const sectionRef = useRef(null)
  const wordsRef = useRef([])
  const statsRef = useRef([])

  const words = STORY_TEXT.split(' ')

  useEffect(() => {
    const mm = gsap.matchMedia()
    const ctx = gsap.context(() => {
      mm.add('(min-width: 768px)', () => {
        gsap.fromTo(
          '.story-word-left',
          { x: -120, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: '.story-big-line',
              start: 'top 92%',
              end: 'top 46%',
              scrub: 0.45,
            },
          }
        )

        gsap.fromTo(
          '.story-word-right',
          { x: 130, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: '.story-big-line',
              start: 'top 92%',
              end: 'top 46%',
              scrub: 0.45,
            },
          }
        )
      })

      mm.add('(max-width: 767px)', () => {
        gsap.fromTo(
          '.story-word-left',
          { x: -56, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: '.story-big-line',
              start: 'top 94%',
              end: 'top 52%',
              scrub: 0.4,
            },
          }
        )

        gsap.fromTo(
          '.story-word-right',
          { x: 56, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: '.story-big-line',
              start: 'top 94%',
              end: 'top 52%',
              scrub: 0.4,
            },
          }
        )
      })

      gsap.fromTo(
        wordsRef.current,
        { color: '#C6B9A8' },
        {
          color: '#2C1A10',
          stagger: 0.08,
          ease: 'none',
          scrollTrigger: {
            trigger: '.story-scrub-wrap',
            start: 'top 86%',
            end: 'bottom 54%',
            scrub: 0.35,
          },
        }
      )

      gsap.fromTo(
        '.story-stat-card',
        { y: 36, opacity: 0, scale: 0.94 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.65,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.story-stats-grid',
            start: 'top 90%',
            toggleActions: 'play none none reset',
          },
        }
      )

      statsRef.current.forEach((el, index) => {
        if (!el) return
        const targetVal = STATS[index].value
        const suffix = STATS[index].suffix || ''
        const counter = { val: 0 }
        gsap.fromTo(
          counter,
          { val: 0 },
          {
            val: targetVal,
            duration: 1.25,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: '.story-stats-grid',
              start: 'top 90%',
              toggleActions: 'play none none reset',
            },
            onUpdate: () => {
              el.textContent = `${Math.round(counter.val).toLocaleString('en-IN')}${suffix}`
            },
          }
        )
      })
    }, sectionRef)

    return () => {
      mm.revert()
      ctx.revert()
    }
  }, [])

  const renderMarqueeGroup = (keyPrefix, hidden = false) =>
    MARQUEE_ITEMS.map((label, i) => (
      <span
        key={`${keyPrefix}-${i}`}
        aria-hidden={hidden || undefined}
        className="flex items-center whitespace-nowrap text-[19px] font-semibold leading-[1.2] text-[#EBE7DC]"
      >
        <span>{label}</span>
        <span className="mx-7 inline-block h-2 w-2 rounded-full bg-[#E8AB37]" />
      </span>
    ))

  return (
    <div ref={sectionRef} className="relative">
      {/* Dark Mango Bark Brown Marquee Strip with Gold dots */}
      <div
        aria-label="RatnaSagar orchard standards"
        className="overflow-hidden bg-[#2C1A10] py-5"
      >
        <div className="animate-yaji-marquee flex w-max">
          {renderMarqueeGroup('a')}
          {renderMarqueeGroup('b', true)}
          {renderMarqueeGroup('c', true)}
          {renderMarqueeGroup('d', true)}
        </div>
      </div>

      {/* Statement Section on Raw Linen Ivory */}
      <section className="overflow-x-clip bg-[#F6F3EC]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start gap-10 px-5 py-[76px] md:gap-14 md:px-8 md:py-[100px] lg:px-10 lg:py-[124px]">
          {/* Big Line: "Alphonso" [Mango Spot 2] "at home" */}
          <div
            role="heading"
            aria-level={2}
            aria-label="Alphonso at home"
            className="story-big-line flex w-full flex-nowrap items-center justify-center gap-2.5 sm:justify-start sm:gap-4 md:gap-6 lg:gap-7"
          >
            <span
              className="story-word-left font-editorial text-[#2C1A10] will-change-transform whitespace-nowrap"
              style={{
                fontSize: 'clamp(2.25rem, 9.6vw, 8.75rem)',
                lineHeight: 0.9,
                letterSpacing: '-0.03em',
              }}
            >
              Alphonso
            </span>

            {/* Mango Spot 2 anchor — aligned straight with the headline */}
            <div
              data-jar-spot="2"
              className="relative h-[62px] w-[40px] shrink-0 sm:h-[88px] sm:w-[56px] md:h-[124px] md:w-[80px] lg:h-[154px] lg:w-[98px]"
            >
              <JarCutout
                src={HERO_MANGO_IMAGE}
                alt="Ratnagiri Alphonso mango"
                shadow={false}
                className="invisible h-full w-full"
              />
            </div>

            <span
              className="story-word-right font-editorial text-[#2C1A10] will-change-transform whitespace-nowrap"
              style={{
                fontSize: 'clamp(2.25rem, 9.6vw, 8.75rem)',
                lineHeight: 0.9,
                letterSpacing: '-0.03em',
              }}
            >
              at home
            </span>
          </div>

          {/* 2-Column Split */}
          <div className="flex w-full flex-col items-start gap-10 lg:flex-row lg:gap-[60px]">
            <div className="story-scrub-wrap w-full lg:flex-1">
              <p className="text-[25px] font-medium leading-[1.28] tracking-[-0.01em] sm:text-[30px] md:text-[34px]">
                {words.map((word, idx) => (
                  <span
                    key={`${word}-${idx}`}
                    ref={(el) => {
                      wordsRef.current[idx] = el
                    }}
                    style={{
                      color: '#C6B9A8',
                      transition: 'color 0.4s cubic-bezier(.32,.72,0,1)',
                    }}
                  >
                    {word}{' '}
                  </span>
                ))}
              </p>
            </div>

            {/* Authentic RatnaSagar Metrics */}
            <div className="story-stats-grid grid w-full grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 lg:flex-1">
              {STATS.map((stat, idx) => (
                <div
                  key={stat.label}
                  className="story-stat-card flex flex-col justify-between gap-2 rounded-[22px] border border-[#D6CEBF] bg-[#EBE7DC] px-5 py-6 transition-transform duration-300 hover:-translate-y-1.5"
                >
                  <span
                    ref={(el) => {
                      statsRef.current[idx] = el
                    }}
                    className="type-stat text-[#C97A16]"
                  >
                    0{stat.suffix || ''}
                  </span>
                  <p className="mt-4 text-[15px] leading-[1.42] text-[#6B3E26]">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
