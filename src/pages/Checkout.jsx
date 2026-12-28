import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Smartphone,
} from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useLocationContext } from '../context/LocationContext'
import { orderService } from '../services/firebaseService'
import { buildOtherCityWhatsAppUrl } from '../config/siteConfig'
import { formatINR } from '../data/products'

const PAYMENT_METHODS = [
  {
    id: 'UPI',
    label: 'UPI',
    note: 'GPay, PhonePe, Paytm or BHIM',
    icon: Smartphone,
  },
  {
    id: 'Card',
    label: 'Credit / Debit Card',
    note: 'Visa, Mastercard or RuPay',
    icon: CreditCard,
  },
  {
    id: 'Net Banking',
    label: 'Net Banking',
    note: 'All major Indian banks',
    icon: Building2,
  },
]

const BANKS = ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra Bank']

export default function Checkout() {
  const { items, subtotal, clearCart } = useCart()
  const { user, isAuthenticated } = useAuth()
  const { district, isServiceable, openPicker, customCity } = useLocationContext()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState(user?.name || '')
  const [phone, setPhone] = useState('')
  const [street, setStreet] = useState('')
  const [landmark, setLandmark] = useState('')
  const [pincode, setPincode] = useState('')

  const [paymentMethod, setPaymentMethod] = useState('UPI')
  const [upiId, setUpiId] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvv, setCardCvv] = useState('')
  const [bank, setBank] = useState(BANKS[0])

  const [error, setError] = useState('')
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', {
        replace: true,
        state: {
          from: '/checkout',
          reason: 'Please log in or sign up to complete your online payment.',
        },
      })
    }
  }, [isAuthenticated, navigate])

  const handlePayAndOrder = async (e) => {
    e.preventDefault()
    if (!isServiceable) {
      openPicker()
      return
    }
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.')
      return
    }
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, '').slice(-10))) {
      setError('Please enter a valid 10-digit mobile number.')
      return
    }
    if (street.trim().length < 6) {
      setError('Please enter your complete delivery address.')
      return
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      setError('Please enter a valid 6-digit pincode.')
      return
    }

    let paymentDetail = ''
    if (paymentMethod === 'UPI') {
      if (!/^[\w.-]+@[\w.-]+$/.test(upiId.trim())) {
        setError('Please enter a valid UPI ID (for example: name@okhdfcbank).')
        return
      }
      paymentDetail = upiId.trim()
    } else if (paymentMethod === 'Card') {
      const digits = cardNumber.replace(/\D/g, '')
      if (digits.length < 12) {
        setError('Please enter a valid card number.')
        return
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setError('Please enter card expiry in MM/YY format.')
        return
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        setError('Please enter a valid 3 or 4 digit CVV.')
        return
      }
      paymentDetail = `•••• ${digits.slice(-4)}`
    } else {
      paymentDetail = bank
    }

    setError('')
    setProcessing(true)

    // Brief realistic payment processing delay (swap with Razorpay/Firebase payment API later)
    await new Promise((res) => setTimeout(res, 900))

    const result = await orderService.placeOrder({
      user,
      items,
      subtotal,
      district,
      address: {
        fullName: fullName.trim(),
        phone: phone.trim(),
        street: street.trim(),
        landmark: landmark.trim(),
        pincode: pincode.trim(),
        city: district,
      },
      paymentMethod,
      paymentDetail,
    })

    setProcessing(false)

    if (result.ok) {
      clearCart()
      navigate('/orders', {
        replace: true,
        state: { newOrderId: result.order.id },
      })
    }
  }

  if (items.length === 0) {
    return (
      <section className="min-h-[calc(100vh-84px)] bg-[#EBE7DC] pt-[120px] pb-24">
        <div className="mx-auto max-w-[600px] rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-10 text-center">
          <h1 className="type-h3 text-[#2C1A10]">Your basket is empty.</h1>
          <p className="mt-3 text-[16px] text-[#66584D]">
            Select your Ratnagiri Alphonso, Pairi or Devgad mango boxes before proceeding to online checkout.
          </p>
          <Link to="/shop" className="btn-gold mt-7 h-[52px] px-8 text-[16px]">
            Browse mangoes
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="min-h-screen bg-[#EBE7DC] pt-[104px] pb-24 md:pt-[118px]">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8 lg:px-10">
        <Link
          to="/shop"
          className="mb-6 inline-flex items-center gap-2 text-[16px] font-medium text-[#6B3E26] transition-colors hover:text-[#2C1A10]"
        >
          <ArrowLeft size={16} /> Back to shop
        </Link>

        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="type-eyebrow mb-2">Secure online checkout</p>
            <h1 className="type-h2 text-[#2C1A10]">Complete your order.</h1>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#E1EAE0] px-4 py-2 text-[14px] font-semibold text-[#234B26]">
            <Lock size={15} />
            Online Payment Only · No Cash on Delivery
          </span>
        </div>

        {!isServiceable ? (
          <div className="rounded-[28px] border border-[#C97A16] bg-[#2C1A10] p-8 text-[#F6F3EC]">
            <h2 className="type-h3 text-[#E8AB37]">Online checkout is for Pune &amp; Bangalore.</h2>
            <p className="mt-3 max-w-[560px] text-[16px] text-[#CBBBA8]">
              Please switch your delivery district to Pune or Bangalore, or enquire directly on WhatsApp for locations outside these cities.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={openPicker}
                className="btn-gold h-[50px] cursor-pointer px-6 text-[16px]"
              >
                Change location
              </button>
              <a
                href={buildOtherCityWhatsAppUrl(customCity)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-[50px] items-center gap-2 rounded-full border border-[#B89572]/50 px-6 text-[16px] font-semibold text-[#F6F3EC] hover:bg-white/10"
              >
                <MessageCircle size={18} />
                Order via WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePayAndOrder} noValidate className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left Column: Delivery Address + Online Payment */}
            <div className="space-y-6 lg:col-span-7">
              {/* Step 1: Delivery Details */}
              <div className="rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 sm:p-8">
                <div className="mb-6 flex items-center justify-between gap-3">
                  <h2 className="font-editorial-semi text-[28px] leading-none text-[#2C1A10]">
                    1. Delivery details
                  </h2>
                  <button
                    type="button"
                    onClick={openPicker}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D6CEBF] bg-[#EBE7DC] px-3.5 py-1.5 text-[13px] font-semibold text-[#2C1A10]"
                  >
                    <MapPin size={14} className="text-[#234B26]" />
                    {district}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="co-name" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                      Full name *
                    </label>
                    <input
                      id="co-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Rohan Kulkarni"
                      className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="co-phone" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                      Mobile number *
                    </label>
                    <input
                      id="co-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98XXXXXXXX"
                      className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="co-street" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                      Delivery address *
                    </label>
                    <textarea
                      id="co-street"
                      rows={2}
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      placeholder="Flat / House number, Building, Street name"
                      className="w-full rounded-[20px] border border-[#D6CEBF] bg-white px-5 py-3 text-[15px] focus:border-[#2C1A10] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="co-landmark" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                      Landmark (optional)
                    </label>
                    <input
                      id="co-landmark"
                      type="text"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="Near Kothrud Stand"
                      className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="co-pincode" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                      Pincode *
                    </label>
                    <input
                      id="co-pincode"
                      type="text"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                      placeholder={district === 'Bangalore' ? '560001' : '411038'}
                      className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Step 2: Online Payment Methods ONLY */}
              <div className="rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 sm:p-8">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h2 className="font-editorial-semi text-[28px] leading-none text-[#2C1A10]">
                    2. Online payment method
                  </h2>
                  <ShieldCheck size={20} className="text-[#234B26]" />
                </div>
                <p className="mb-6 text-[14px] text-[#66584D]">
                  All orders are confirmed exclusively through prepaid online payment. Cash on Delivery is not accepted.
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {PAYMENT_METHODS.map((pm) => {
                    const Icon = pm.icon
                    const active = paymentMethod === pm.id
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(pm.id)
                          setError('')
                        }}
                        className={`flex cursor-pointer flex-col items-start rounded-[20px] border p-4 text-left transition-all ${
                          active
                            ? 'border-[#2C1A10] bg-[#2C1A10] text-[#F6F3EC]'
                            : 'border-[#D6CEBF] bg-white text-[#2C1A10] hover:border-[#6B3E26]'
                        }`}
                      >
                        <Icon
                          size={20}
                          className={active ? 'text-[#E8AB37]' : 'text-[#6B3E26]'}
                        />
                        <span className="mt-3 text-[16px] font-semibold">{pm.label}</span>
                        <span
                          className={`mt-1 text-[12px] leading-snug ${
                            active ? 'text-[#CBBBA8]' : 'text-[#66584D]'
                          }`}
                        >
                          {pm.note}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* Method-specific input fields */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={paymentMethod}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="mt-6 rounded-[20px] border border-[#D6CEBF] bg-[#EBE7DC] p-5"
                  >
                    {paymentMethod === 'UPI' && (
                      <div>
                        <label htmlFor="co-upi" className="mb-2 block text-[14px] font-semibold text-[#2C1A10]">
                          Enter UPI ID
                        </label>
                        <input
                          id="co-upi"
                          type="text"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="yourname@okhdfcbank"
                          className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none"
                        />
                        <p className="mt-2 text-[12px] text-[#66584D]">
                          Supports Google Pay, PhonePe, Paytm, BHIM and all UPI apps.
                        </p>
                      </div>
                    )}

                    {paymentMethod === 'Card' && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                          <label htmlFor="co-card" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                            Card number
                          </label>
                          <input
                            id="co-card"
                            type="text"
                            maxLength={19}
                            value={cardNumber}
                            onChange={(e) =>
                              setCardNumber(
                                e.target.value
                                  .replace(/\D/g, '')
                                  .replace(/(.{4})/g, '$1 ')
                                  .trim()
                              )
                            }
                            placeholder="4532 1234 5678 9010"
                            className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label htmlFor="co-exp" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                            Expiry (MM/YY)
                          </label>
                          <input
                            id="co-exp"
                            type="text"
                            maxLength={5}
                            value={cardExpiry}
                            onChange={(e) => {
                              let v = e.target.value.replace(/\D/g, '')
                              if (v.length >= 3) v = `${v.slice(0, 2)}/${v.slice(2, 4)}`
                              setCardExpiry(v)
                            }}
                            placeholder="05/28"
                            className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label htmlFor="co-cvv" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                            CVV
                          </label>
                          <input
                            id="co-cvv"
                            type="password"
                            maxLength={4}
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                            placeholder="•••"
                            className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {paymentMethod === 'Net Banking' && (
                      <div>
                        <label htmlFor="co-bank" className="mb-2 block text-[14px] font-semibold text-[#2C1A10]">
                          Select your bank
                        </label>
                        <select
                          id="co-bank"
                          value={bank}
                          onChange={(e) => setBank(e.target.value)}
                          className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] text-[#2C1A10] focus:border-[#2C1A10] focus:outline-none"
                        >
                          {BANKS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                <p className="mt-4 text-[12px] text-[#66584D]">
                  Payment gateway placeholder — ready to connect your live Razorpay / Firebase payment API later.
                </p>
              </div>
            </div>

            {/* Right Column: Order Summary */}
            <div className="lg:col-span-5">
              <div className="sticky top-[104px] rounded-[28px] border border-[#B89572]/35 bg-[#2C1A10] p-7 text-[#F6F3EC] sm:p-8">
                <h2 className="font-editorial-semi text-[28px] leading-none text-[#E8AB37]">
                  Order summary
                </h2>

                <ul className="mt-6 divide-y divide-[#B89572]/25">
                  {items.map((item) => (
                    <li key={item.id} className="flex items-center gap-4 py-4 first:pt-0">
                      <div className="flex h-16 w-14 shrink-0 items-center justify-center rounded-[12px] bg-[#3E2719] p-1.5">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-[16px] font-semibold text-[#F6F3EC]">
                          {item.name}
                        </p>
                        <p className="truncate text-[13px] text-[#CBBBA8]">
                          {item.subtitle} × {item.quantity}
                        </p>
                      </div>
                      <span className="text-[16px] font-semibold tabular-nums text-[#E8AB37]">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 space-y-2.5 border-t border-[#B89572]/25 pt-5 text-[15px]">
                  <div className="flex justify-between text-[#CBBBA8]">
                    <span>Delivery ({district})</span>
                    <span className="font-semibold text-[#E1EAE0]">Included</span>
                  </div>
                  <div className="flex justify-between pt-2 text-[22px] font-semibold text-[#F6F3EC]">
                    <span>Total payable</span>
                    <span className="font-editorial text-[#E8AB37] tabular-nums">
                      {formatINR(subtotal)}
                    </span>
                  </div>
                </div>

                {error && (
                  <p role="alert" className="mt-4 rounded-[14px] bg-[#E8AB37]/15 px-4 py-2.5 text-[14px] font-medium text-[#E8AB37]">
                    {error}
                  </p>
                )}

                <motion.button
                  type="submit"
                  disabled={processing}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  className="btn-gold mt-6 h-[56px] w-full cursor-pointer text-[17px] disabled:opacity-60"
                >
                  {processing ? (
                    <span>Confirming payment...</span>
                  ) : (
                    <>
                      <CheckCircle2 size={19} />
                      <span>Pay {formatINR(subtotal)} &amp; Place Order</span>
                    </>
                  )}
                </motion.button>

                <p className="mt-3 text-center text-[12px] text-[#CBBBA8]">
                  After payment, track your order status anytime in <strong>My Orders</strong>.
                </p>
              </div>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}
