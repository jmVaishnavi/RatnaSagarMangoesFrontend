import { motion } from 'framer-motion'
import { Building2, Gift, MessageCircle, Percent, Truck } from 'lucide-react'
import { buildCorporateWhatsAppUrl } from '../config/siteConfig'
import { TRIO_IMAGES } from '../data/products'
import JarCutout from './JarCutout'

const CORPORATE_PERKS = [
  { icon: Percent, title: 'Competitive bulk pricing', note: 'Preferential orchard rates starting from 5 dozen orders.' },
  { icon: Gift, title: 'Custom gift packaging', note: 'Elegant gift hampers and branded boxes for corporate gifting.' },
  { icon: Truck, title: 'Event & pan-India dispatch', note: 'Coordinated deliveries for weddings, offices and major cities.' },
  { icon: Building2, title: 'Dedicated owner support', note: 'Direct coordination with Ved Lele and Aryan Matal.' },
]

export default function CorporateOrders() {
  return (
    <section
      id="corporate"
      className="scroll-mt-24 bg-[#2C1A10] py-20 text-[#F6F3EC] md:py-28"
    >
      <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-10">
        <div className="grid grid-cols-1 items-center gap-12 rounded-[32px] border border-[#B89572]/25 bg-[#382215] p-7 sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-14">
          {/* Left Copy — slides in from left */}
          <motion.div
            initial={{ opacity: 0, x: -44 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: false, amount: 0.16 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7"
          >
            <p className="type-eyebrow-dark mb-3">Corporate, Wedding &amp; Bulk Orders</p>
            <h2 className="type-h2 text-[#F6F3EC]">
              Bespoke gifting &amp; bulk supply.
            </h2>
            <p className="mt-5 max-w-[540px] text-[18px] leading-[1.55] text-[#CBBBA8] md:text-[20px]">
              Whether for corporate client gifting, weddings or family celebrations, RatnaSagar Mangoes provides bulk quantities (minimum 5 dozen) with custom packaging directly through WhatsApp.
            </p>

            {/* 4 perks */}
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {CORPORATE_PERKS.map((perk, idx) => {
                const Icon = perk.icon
                return (
                  <motion.div
                    key={perk.title}
                    initial={{ opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false, amount: 0.2 }}
                    transition={{ duration: 0.5, delay: idx * 0.07, ease: [0.22, 1, 0.36, 1] }}
                    whileHover={{ y: -3, borderColor: 'rgba(232,171,55,0.45)' }}
                    className="flex items-start gap-3.5 rounded-[18px] border border-[#B89572]/20 bg-[#2C1A10]/60 p-4 transition-colors"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E8AB37]/15 text-[#E8AB37]">
                      <Icon size={19} />
                    </span>
                    <div>
                      <h3 className="text-[16px] font-semibold text-[#F6F3EC]">
                        {perk.title}
                      </h3>
                      <p className="mt-0.5 text-[14px] leading-[1.4] text-[#CBBBA8]">
                        {perk.note}
                      </p>
                    </div>
                  </motion.div>
                )
              })}
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <a
                href={buildCorporateWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold h-[56px] px-8 text-[17px] shadow-[0_14px_34px_rgba(232,171,55,0.28)]"
              >
                <MessageCircle size={20} />
                <span>Chat on WhatsApp for bulk pricing</span>
              </a>
              <span className="text-[14px] text-[#CBBBA8]">
                Minimum 5 Dozen · Custom Packaging · Pan-India Enquiries
              </span>
            </div>
          </motion.div>

          {/* Right Trio Mango Glow Visual — slides in from right */}
          <motion.div
            initial={{ opacity: 0, x: 44, scale: 0.92 }}
            whileInView={{ opacity: 1, x: 0, scale: 1 }}
            viewport={{ once: false, amount: 0.18 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex min-h-[290px] items-center justify-center lg:col-span-5"
          >
            <div
              aria-hidden="true"
              className="mango-dark-glow pointer-events-none absolute inset-0 rounded-full"
            />
            <div className="relative flex h-[280px] items-end justify-center sm:h-[320px]">
              <div className="-mr-10 h-[72%] -rotate-12">
                <JarCutout
                  src={TRIO_IMAGES[0].src}
                  alt={TRIO_IMAGES[0].alt}
                  className="h-full drop-shadow-[0_24px_36px_rgba(0,0,0,0.5)]"
                />
              </div>
              <div className="relative z-10 h-[96%]">
                <JarCutout
                  src={TRIO_IMAGES[1].src}
                  alt={TRIO_IMAGES[1].alt}
                  className="h-full drop-shadow-[0_30px_48px_rgba(0,0,0,0.65)]"
                />
              </div>
              <div className="-ml-10 h-[72%] rotate-12">
                <JarCutout
                  src={TRIO_IMAGES[2].src}
                  alt={TRIO_IMAGES[2].alt}
                  className="h-full drop-shadow-[0_24px_36px_rgba(0,0,0,0.5)]"
                />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
