import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { buildCorporateWhatsAppUrl, SITE_CONFIG } from '../config/siteConfig'
import { enquiryService } from '../services/firebaseService'
import Footer from '../components/Footer'
import { GlidePanel, GlideStack } from '../components/GlidePanel'

const EASE = [0.22, 1, 0.36, 1]

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError('Please fill in your name, email, and message.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.')
      return
    }
    setError('')
    await enquiryService.create({
      type: 'Contact',
      name: form.name,
      email: form.email,
      message: form.message,
    })
    setSent(true)
    setForm({ name: '', email: '', message: '' })
  }

  return (
    <GlideStack>
      <GlidePanel
        id="contact-glide"
        zIndex={20}
        bgClass="bg-[#EBE7DC]"
        scrimOnCover
        scaleOnCover
        nextSelector="#glide-footer"
      >
        <div className="pt-[72px] md:pt-[84px]">
          <section className="overflow-x-clip bg-[#EBE7DC] py-16 md:py-24">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-10">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            {/* Left Contact Info — slides from left */}
            <motion.div
              initial={{ opacity: 0, x: -42 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.18 }}
              transition={{ duration: 0.7, ease: EASE }}
              className="lg:col-span-5"
            >
              <p className="type-eyebrow mb-3">Contact RatnaSagar Mangoes</p>
              <h1 className="type-h2 text-[#2C1A10]">Get in touch.</h1>
              <p className="mt-5 max-w-[440px] text-[18px] leading-[1.52] text-[#66584D]">
                Questions about Pune or Bangalore orders, pan-India enquiries, weddings or corporate bulk gifting? Reach our team directly.
              </p>

              <div className="mt-10 space-y-4 text-[16px] text-[#2C1A10]">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#D6CEBF] bg-[#F6F3EC] text-[#6B3E26]">
                    <Phone size={18} />
                  </span>
                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-[#6B3E26]">
                      Pune &amp; Other Cities
                    </p>
                    <a href={`tel:${SITE_CONFIG.phones.puneAndOthers}`} className="font-semibold hover:text-[#C97A16]">
                      {SITE_CONFIG.phones.puneAndOthers}
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#D6CEBF] bg-[#F6F3EC] text-[#6B3E26]">
                    <Phone size={18} />
                  </span>
                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-[#6B3E26]">
                      Bangalore Desk
                    </p>
                    <a href={`tel:${SITE_CONFIG.phones.bangalore}`} className="font-semibold hover:text-[#C97A16]">
                      {SITE_CONFIG.phones.bangalore}
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#D6CEBF] bg-[#F6F3EC] text-[#6B3E26]">
                    <Mail size={18} />
                  </span>
                  <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="font-medium hover:text-[#C97A16]">
                    {SITE_CONFIG.supportEmail}
                  </a>
                </div>

                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#D6CEBF] bg-[#F6F3EC] text-[#6B3E26]">
                    <MapPin size={18} />
                  </span>
                  <span>{SITE_CONFIG.origin}</span>
                </div>
              </div>

              <a
                href={buildCorporateWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold mt-8 h-[50px] px-6 text-[15px]"
              >
                <MessageCircle size={18} />
                <span>Chat on WhatsApp</span>
              </a>
            </motion.div>

            {/* Right Form Card — slides from right */}
            <motion.div
              initial={{ opacity: 0, x: 42, scale: 0.97 }}
              whileInView={{ opacity: 1, x: 0, scale: 1 }}
              viewport={{ once: false, amount: 0.16 }}
              transition={{ duration: 0.72, delay: 0.06, ease: EASE }}
              className="lg:col-span-7"
            >
              <div className="rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-7 shadow-[0_20px_50px_rgba(44,26,16,0.08)] sm:p-10">
                {sent ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="py-12 text-center"
                  >
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#E1EAE0] text-[#234B26]">
                      <Check size={24} />
                    </div>
                    <h2 className="type-h3 text-[#2C1A10]">Message received</h2>
                    <p className="mt-2 text-[17px] text-[#66584D]">
                      Thank you for writing to RatnaSagar Mangoes. Our team will respond shortly.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSent(false)}
                      className="btn-gold mt-6 h-[48px] cursor-pointer px-7 text-[15px]"
                    >
                      Send another message
                    </button>
                  </motion.div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-5">
                    <div>
                      <label htmlFor="contact-name" className="mb-2 block text-[15px] font-medium text-[#2C1A10]">
                        Full name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Aarav Deshmukh"
                        className="w-full rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-3.5 text-[16px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="mb-2 block text-[15px] font-medium text-[#2C1A10]">
                        Email address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="name@example.com"
                        className="w-full rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-3.5 text-[16px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-msg" className="mb-2 block text-[15px] font-medium text-[#2C1A10]">
                        Message
                      </label>
                      <textarea
                        id="contact-msg"
                        rows={5}
                        value={form.message}
                        onChange={(e) => setForm({ ...form, message: e.target.value })}
                        placeholder="Tell us about your order, city or bulk enquiry..."
                        className="w-full resize-y rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-3.5 text-[16px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                      />
                    </div>

                    {error && (
                      <p className="text-[14px] font-medium text-[#C97A16]" role="alert">
                        {error}
                      </p>
                    )}

                    <motion.button
                      type="submit"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      className="btn-gold h-[54px] w-full cursor-pointer text-[17px]"
                    >
                      Send message
                    </motion.button>
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        </div>
          </section>
        </div>
      </GlidePanel>

      <GlidePanel
        id="glide-footer"
        zIndex={40}
        bgClass="bg-[#2C1A10] border-t border-[#E8AB37]/30 shadow-[0_-18px_46px_rgba(20,10,5,0.28)]"
      >
        <Footer />
      </GlidePanel>
    </GlideStack>
  )
}
