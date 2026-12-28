import { motion } from 'framer-motion'
import { Check, Minus } from 'lucide-react'
import { COMPARISON_ROWS } from '../data/siteContent'

function StatusGlyph({ status, dark = false }) {
  if (status === 'yes') {
    return (
      <span
        className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
          dark ? 'bg-[#E8AB37] text-[#2C1A10]' : 'bg-[#E1EAE0] text-[#234B26]'
        }`}
        aria-label="Yes"
      >
        <Check size={13} strokeWidth={2.75} />
      </span>
    )
  }
  if (status === 'partial') {
    return (
      <span
        className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold ${
          dark ? 'bg-[#B89572]/30 text-[#F6F3EC]' : 'bg-[#EBE7DC] text-[#6B3E26]'
        }`}
        aria-label="Varies"
      >
        ~
      </span>
    )
  }
  return (
    <span
      className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D6CEBF]/50 text-[#66584D]"
      aria-label="No"
    >
      <Minus size={12} strokeWidth={2.5} />
    </span>
  )
}

export default function Comparison() {
  return (
    <section className="bg-[#EBE7DC] pb-20 pt-8 md:pb-32">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-10">
        <motion.div
          initial={{ opacity: 0, x: -38 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
          className="mb-12 max-w-[720px] md:mb-14"
        >
          <p className="type-eyebrow mb-3">Why RatnaSagar Mangoes</p>
          <h2 className="type-h2 text-[#2C1A10]">Direct orchard quality, clearly compared.</h2>
          <p className="mt-5 text-[18px] leading-[1.52] text-[#66584D] md:text-[20px]">
            Compare authentic GI-tagged Konkan mangoes against local mandi lots and retail supermarket stock.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 38, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: false, amount: 0.14 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-x-auto rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] shadow-[0_20px_50px_rgba(44,26,16,0.06)]"
        >
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#D6CEBF]">
                <th className="w-[26%] px-7 py-6 text-[15px] font-semibold text-[#6B3E26]">
                  Quality check
                </th>
                <th className="w-[26%] bg-[#2C1A10] px-7 py-6 font-editorial-semi text-[26px] tracking-[-0.02em] text-[#E8AB37]">
                  Our Farms
                </th>
                <th className="w-[24%] px-7 py-6 text-[17px] font-semibold text-[#2C1A10]">
                  Local Mandi
                </th>
                <th className="w-[24%] px-7 py-6 text-[17px] font-semibold text-[#2C1A10]">
                  Supermarket
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D6CEBF] text-[15px] md:text-[16px]">
              {COMPARISON_ROWS.map((row, idx) => (
                <motion.tr
                  key={row.feature}
                  initial={{ opacity: 0, x: -26 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: false, amount: 0.2 }}
                  transition={{ duration: 0.48, delay: idx * 0.055, ease: [0.22, 1, 0.36, 1] }}
                >
                  <td className="px-7 py-5 font-semibold text-[#2C1A10]">
                    {row.feature}
                  </td>
                  <td className="bg-[#2C1A10] px-7 py-5 text-[#F6F3EC]">
                    <div className="flex items-start gap-2.5">
                      <StatusGlyph status={row.ours.status} dark />
                      <span className="font-medium leading-[1.4]">
                        {row.ours.text}
                      </span>
                    </div>
                  </td>
                  <td className="px-7 py-5 text-[#66584D]">
                    <div className="flex items-start gap-2.5">
                      <StatusGlyph status={row.mandi.status} />
                      <span className="leading-[1.4]">{row.mandi.text}</span>
                    </div>
                  </td>
                  <td className="px-7 py-5 text-[#66584D]">
                    <div className="flex items-start gap-2.5">
                      <StatusGlyph status={row.supermarket.status} />
                      <span className="leading-[1.4]">{row.supermarket.text}</span>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      </div>
    </section>
  )
}
