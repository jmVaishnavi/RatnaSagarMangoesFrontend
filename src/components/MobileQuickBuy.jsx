import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useCart } from '../context/CartContext'
import { PRODUCTS } from '../data/products'

export default function MobileQuickBuy() {
  const { addItem, isOpen } = useCart()
  const [visible, setVisible] = useState(false)
  const suya = PRODUCTS[0]

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 620)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <AnimatePresence>
      {visible && !isOpen && (
        <motion.div
          initial={{ y: 96, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 96, opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-4 bottom-4 z-40 md:hidden"
        >
          <div className="flex items-center justify-between gap-3 rounded-full border border-[#1F1A16]/12 bg-white p-2 pl-2.5 shadow-[0_12px_36px_rgba(31,26,22,0.18)]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-11 w-11 shrink-0 overflow-hidden rounded-[12px] bg-[#F7F2EA]">
                <img
                  src={suya.image}
                  alt={suya.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-[#1F1A16] leading-tight">
                  {suya.name}
                </p>
                <p className="text-[13px] text-[#7A7066] leading-tight">
                  {suya.weight} · ${suya.price}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => addItem(suya, 1)}
              className="shrink-0 rounded-full bg-[#C8361C] px-5 py-3 text-[14px] font-semibold text-white transition-colors active:bg-[#9E2711] cursor-pointer"
            >
              Add to cart
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
