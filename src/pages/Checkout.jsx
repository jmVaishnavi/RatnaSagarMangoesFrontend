import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  MailCheck,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Tag,
} from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useLocationContext } from '../context/LocationContext'
import { addressesService, orderService } from '../services/firebaseService'
import { buildOtherCityWhatsAppUrl } from '../config/siteConfig'
import { formatINR, PRODUCTS } from '../data/products'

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
  const {
    items,
    originalSubtotal,
    subtotal,
    discountSavings,
    discountLabel,
    shippingFee,
    shippingInfo,
    grandTotal,
    clearCart,
    checkoutEnabled,
    maintenanceNote,
    reservationMinutes,
  } = useCart()
  const { user, isAuthenticated } = useAuth()
  const { district, setDistrict, pincode: ctxPin, checkPincode, isServiceable, openPicker, customCity } = useLocationContext()
  const navigate = useNavigate()

  const [savedAddresses, setSavedAddresses] = useState([])
  const [saveAddressToBook, setSaveAddressToBook] = useState(false)

  const [fullName, setFullName] = useState(user?.name || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [street, setStreet] = useState(user?.defaultAddress || '')
  const [landmark, setLandmark] = useState('')
  const [pincode, setPincode] = useState(ctxPin || user?.pincode || '')
  const [pinStatus, setPinStatus] = useState(null)

  const [paymentMethod, setPaymentMethod] = useState('UPI')
  const [upiId, setUpiId] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvv, setCardCvv] = useState('')
  const [bank, setBank] = useState(BANKS[0])

  const [error, setError] = useState('')
  const [processing, setProcessing] = useState(false)

  // Live reservation countdown UI timer (demonstrates V1.1 20-min stock hold)
  const [secondsLeft, setSecondsLeft] = useState((reservationMinutes || 20) * 60)

  useEffect(() => {
    setSecondsLeft((reservationMinutes || 20) * 60)
  }, [reservationMinutes])

  useEffect(() => {
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0))
    }, 1000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', {
        replace: true,
        state: {
          from: '/checkout',
          reason: 'Please log in or sign up to complete your online payment.',
        },
      })
      return
    }
    const list = addressesService.getAll(user?.id)
    setSavedAddresses(list)
    const def = list.find((a) => a.isDefault) || list[0]
    if (def && !street) {
      setFullName(def.fullName || user?.name || '')
      setPhone(def.phone || '')
      setStreet(def.street || '')
      setLandmark(def.landmark || '')
      setPincode(def.pincode || '')
    }
  }, [isAuthenticated, user?.id, navigate])

  const applySavedAddress = (addr) => {
    setFullName(addr.fullName || '')
    setPhone(addr.phone || '')
    setStreet(addr.street || '')
    setLandmark(addr.landmark || '')
    setPincode(addr.pincode || '')
    if (addr.city) setDistrict(addr.city)
    if (addr.pincode) setPinStatus(checkPincode(addr.pincode))
  }

  const handlePincodeChange = (val) => {
    const clean = val.replace(/\D/g, '').slice(0, 6)
    setPincode(clean)
    if (clean.length === 6) {
      setPinStatus(checkPincode(clean))
    } else {
      setPinStatus(null)
    }
  }

  const timerDisplay = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`

  const handlePayAndOrder = async (e) => {
    e.preventDefault()
    if (!checkoutEnabled) {
      setError(maintenanceNote || 'Checkout is currently paused. Please try again later.')
      return
    }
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
    const pinCheck = checkPincode(pincode.trim())
    if (!pinCheck.serviceable) {
      setPinStatus(pinCheck)
      setError(`Pincode ${pincode.trim()} is not currently serviceable for direct checkout. Please contact us on WhatsApp.`)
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

    // Brief realistic payment processing delay (swap with Razorpay Checkout handoff via Cloud Functions later)
    await new Promise((res) => setTimeout(res, 900))

    if (saveAddressToBook && user?.id) {
      addressesService.save(user.id, {
        label: `Delivery (${district})`,
        fullName: fullName.trim(),
        phone: phone.trim(),
        street: street.trim(),
        landmark: landmark.trim(),
        pincode: pincode.trim(),
        city: district,
      })
    }

    const result = await orderService.placeOrder({
      user,
      items,
      subtotal,
      originalSubtotal,
      discountSavings,
      shippingFee,
      totalAmount: grandTotal,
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

        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="type-eyebrow mb-2">Secure online checkout</p>
            <h1 className="type-h2 text-[#2C1A10]">Complete your order.</h1>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#E1EAE0] px-4 py-2 text-[14px] font-semibold text-[#234B26]">
            <Lock size={15} />
            Razorpay-Ready Online Payment · No COD
          </span>
        </div>

        {/* Maintenance Blocker if Checkout disabled in Admin Settings */}
        {!checkoutEnabled && (
          <div className="mb-8 flex items-start gap-3 rounded-[24px] border border-[#C97A16] bg-[#FEF3D6] p-6 text-[#8C5208]">
            <AlertTriangle size={22} className="mt-0.5 shrink-0" />
            <div>
              <h2 className="text-[18px] font-bold">Checkout is temporarily paused</h2>
              <p className="mt-1 text-[15px]">
                {maintenanceNote || 'We are updating orchard harvest stock. Please try placing your order again shortly or contact us on WhatsApp.'}
              </p>
            </div>
          </div>
        )}

        {/* Email verification notice (V1.1 requires verified email in Firebase Auth) */}
        {user?.emailVerified === false && (
          <div className="mb-6 flex items-center gap-3 rounded-[18px] border border-[#C97A16]/40 bg-[#FEF3D6]/70 px-5 py-3 text-[14px] font-medium text-[#6B3E26]">
            <MailCheck size={18} className="shrink-0 text-[#C97A16]" />
            <span>Please verify your email ({user?.email}) before completing live Razorpay payments.</span>
          </div>
        )}

        {!isServiceable ? (
          <div className="rounded-[28px] border border-[#C97A16] bg-[#2C1A10] p-8 text-[#F6F3EC]">
            <h2 className="type-h3 text-[#E8AB37]">Online checkout is for serviceable districts only.</h2>
            <p className="mt-3 max-w-[560px] text-[16px] text-[#CBBBA8]">
              Please switch your delivery district to a serviceable location, or enquire directly on WhatsApp for other cities.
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
            {/* Left Column */}
            <div className="space-y-6 lg:col-span-7">
              {/* Step 1: Delivery Details */}
              <div className="rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 sm:p-8">
                <div className="mb-5 flex items-center justify-between gap-3">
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

                {/* Saved Addresses Selector */}
                {savedAddresses.length > 0 && (
                  <div className="mb-5">
                    <p className="mb-2 text-[12.5px] font-bold tracking-[0.05em] text-[#6B3E26] uppercase">
                      Quick fill from saved addresses
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {savedAddresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => applySavedAddress(addr)}
                          className="cursor-pointer rounded-full border border-[#D6CEBF] bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#2C1A10] transition-colors hover:border-[#C97A16] hover:bg-[#FEF3D6]/50"
                        >
                          {addr.label} · {addr.pincode}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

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
                      inputMode="numeric"
                      value={pincode}
                      onChange={(e) => handlePincodeChange(e.target.value)}
                      placeholder={district === 'Bangalore' ? '560001' : '411038'}
                      className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none"
                    />
                    {pinStatus && (
                      <p
                        className={`mt-1.5 text-[12px] font-medium ${
                          pinStatus.serviceable ? 'text-[#234B26]' : 'text-[#9E2711]'
                        }`}
                      >
                        {pinStatus.message}
                      </p>
                    )}
                  </div>
                </div>

                <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-[13.5px] font-medium text-[#6B3E26]">
                  <input
                    type="checkbox"
                    checked={saveAddressToBook}
                    onChange={(e) => setSaveAddressToBook(e.target.checked)}
                    className="h-4 w-4 accent-[#2C1A10]"
                  />
                  <span>Save this address to my Profile address book</span>
                </label>
              </div>

              {/* Step 2: Online Payment Methods */}
              <div className="rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 sm:p-8">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h2 className="font-editorial-semi text-[28px] leading-none text-[#2C1A10]">
                    2. Online payment method
                  </h2>
                  <ShieldCheck size={20} className="text-[#234B26]" />
                </div>
                <p className="mb-6 text-[14px] text-[#66584D]">
                  Prepaid online payment only (Razorpay Checkout integration point). Cash on Delivery is not accepted.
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
                        <Icon size={20} className={active ? 'text-[#E8AB37]' : 'text-[#6B3E26]'} />
                        <span className="mt-3 text-[16px] font-semibold">{pm.label}</span>
                        <span className={`mt-1 text-[12px] leading-snug ${active ? 'text-[#CBBBA8]' : 'text-[#66584D]'}`}>
                          {pm.note}
                        </span>
                      </button>
                    )
                  })}
                </div>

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
                  UI placeholder ready for Razorpay Checkout &amp; backend signature verification.
                </p>
              </div>
            </div>

            {/* Right Column: Order Summary */}
            <div className="lg:col-span-5">
              <div className="sticky top-[104px] rounded-[28px] border border-[#B89572]/35 bg-[#2C1A10] p-7 text-[#F6F3EC] sm:p-8">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-editorial-semi text-[28px] leading-none text-[#E8AB37]">
                    Order summary
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3E2719] px-3 py-1 text-[12px] font-semibold text-[#E8AB37] tabular-nums">
                    <Clock size={12} />
                    Hold {timerDisplay}
                  </span>
                </div>

                <ul className="mt-6 divide-y divide-[#B89572]/25">
                  {items.map((item) => (
                    <li key={item.id} className="flex items-center gap-4 py-4 first:pt-0">
                      <div className="flex h-16 w-14 shrink-0 items-center justify-center rounded-[12px] bg-[#3E2719] p-1.5">
                        <img
                          src={
                            (item.image && !String(item.image).startsWith('/src/'))
                              ? item.image
                              : (PRODUCTS.find((p) => p.id === item.productId || p.slug === item.slug)?.image || PRODUCTS[0].image)
                          }
                          alt={item.name}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[16px] font-semibold text-[#F6F3EC]">
                          {item.name}
                        </p>
                        <p className="truncate text-[13px] text-[#CBBBA8]">
                          {item.subtitle} × {item.quantity}
                        </p>
                      </div>
                      <div className="text-right">
                        {item.hasDiscount && (
                          <span className="block text-[11.5px] text-[#CBBBA8] line-through tabular-nums">
                            {formatINR(item.originalPrice * item.quantity)}
                          </span>
                        )}
                        <span className="text-[16px] font-semibold tabular-nums text-[#E8AB37]">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 space-y-2.5 border-t border-[#B89572]/25 pt-5 text-[15px]">
                  {discountSavings > 0 && (
                    <>
                      <div className="flex justify-between text-[#CBBBA8]">
                        <span>Original subtotal</span>
                        <span className="line-through tabular-nums">{formatINR(originalSubtotal)}</span>
                      </div>
                      <div className="flex justify-between font-semibold text-[#E8AB37]">
                        <span className="inline-flex items-center gap-1">
                          <Tag size={13} />
                          {discountLabel || 'Discount savings'}
                        </span>
                        <span className="tabular-nums">− {formatINR(discountSavings)}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-[#CBBBA8]">
                    <span>Items subtotal</span>
                    <span className="font-semibold text-[#F6F3EC] tabular-nums">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#CBBBA8]">
                    <span>
                      Shipping ({district})
                      {!shippingInfo.isFree && shippingInfo.freeThreshold ? ` · Free ${formatINR(shippingInfo.freeThreshold)}+` : ''}
                    </span>
                    <span className={`font-semibold tabular-nums ${shippingFee === 0 ? 'text-[#E1EAE0]' : 'text-[#F6F3EC]'}`}>
                      {shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#B89572]/25 pt-3 text-[22px] font-semibold text-[#F6F3EC]">
                    <span>Total payable</span>
                    <span className="font-editorial text-[#E8AB37] tabular-nums">
                      {formatINR(grandTotal)}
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
                  disabled={processing || !checkoutEnabled}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  className="btn-gold mt-6 h-[56px] w-full cursor-pointer text-[17px] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {processing ? (
                    <span>Confirming payment...</span>
                  ) : !checkoutEnabled ? (
                    <span>Checkout temporarily paused</span>
                  ) : (
                    <>
                      <CheckCircle2 size={19} />
                      <span>Pay {formatINR(grandTotal)} &amp; Place Order</span>
                    </>
                  )}
                </motion.button>

                <p className="mt-3 text-center text-[12px] text-[#CBBBA8]">
                  After payment, track your order anytime in <strong>My Orders</strong>. Final totals will be verified server-side on live launch.
                </p>
              </div>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}
