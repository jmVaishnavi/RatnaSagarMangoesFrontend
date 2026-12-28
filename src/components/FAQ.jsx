import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Minus, Plus } from 'lucide-react'
import { FAQS } from '../data/siteContent'

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(0)

  const toggle = (idx) => {
    setOpenIndex((prev) => (prev === idx ? -1 : idx))
  }

  return (
    <section className="rounded-b-[32px] bg-[#EBE7DC] pb-24 pt-10 md:rounded-b-[52px] md:pb-32">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <motion.div
            initial={{ opacity: 0, x: -38 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <p className="type-eyebrow mb-3">Questions</p>
            <h2 className="type-h2 text-[#2C1A10]">Before you order.</h2>
          </motion.div>

          <div className="flex flex-col gap-3 lg:col-span-7">
            {FAQS.map((faq, idx) => {
              const isOpen = openIndex === idx
              return (
                <motion.div
                  key={faq.question}
                  initial={{ opacity: 0, x: 32 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: false, amount: 0.16 }}
                  transition={{ duration: 0.5, delay: idx * 0.055, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden rounded-[22px] border border-[#D6CEBF] bg-[#F6F3EC] px-6"
                >
                  <button
                    type="button"
                    onClick={() => toggle(idx)}
                    aria-expanded={isOpen}
                    className="group flex w-full cursor-pointer items-center justify-between gap-4 py-5 text-left"
                  >
                    <span className="text-[19px] font-semibold leading-snug text-[#2C1A10] transition-colors group-hover:text-[#6B3E26] md:text-[21px]">
                      {faq.question}
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.25 }}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        isOpen
                          ? 'border-[#E8AB37] bg-[#E8AB37] text-[#2C1A10]'
                          : 'border-[#D6CEBF] text-[#6B3E26] group-hover:border-[#6B3E26]'
                      }`}
                    >
                      {isOpen ? <Minus size={17} /> : <Plus size={17} />}
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="max-w-[580px] pb-6 text-[16px] leading-[1.58] text-[#66584D]">
                          {faq.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
