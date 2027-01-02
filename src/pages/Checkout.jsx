import { useEffect, useRef, useState } from 'react'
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
  Plus,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Tag,
} from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useLocationContext } from '../context/LocationContext'
import { addressesService, orderService } from '../services/firebaseService'
import {
  createPendingOrderCallable,
  fetchCheckoutQuote,
  fetchSavedAddresses,
  generateIdempotencyKey,
  saveLiveAddress,
  verifyRazorpayFailureCallable,
  verifyRazorpayPaymentCallable,
} from '../services/firestore/customerApi'
import { buildOtherCityWhatsAppUrl, SITE_CONFIG } from '../config/siteConfig'
import { formatINR, PRODUCTS } from '../data/products'
import { formatPaiseINR } from '../utils/money'

const PAYMENT_METHODS = [
  { id: 'UPI', label: 'UPI', note: 'GPay, PhonePe, Paytm or BHIM', icon: Smartphone },
  { id: 'Card', label: 'Credit / Debit Card', note: 'Visa, Mastercard or RuPay', icon: CreditCard },
  { id: 'Net Banking', label: 'Net Banking', note: 'All major Indian banks', icon: Building2 },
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
  } = useCart()
  const { user, isAuthenticated, isFirebaseAuth, authReady, profileLoading, profileError, retryProfileInit } = useAuth()
  const { district, districtName, getLocationName, setDistrict, pincode: ctxPin, checkPincodeAsync, isServiceable, openPicker, customCity } = useLocationContext()
  const navigate = useNavigate()

  // Live backend checkout mode activates whenever Firebase Auth is active AND items carry live catalogItemIds
  const hasLiveCatalogItems = items.length > 0 && items.every((i) => Boolean(i.catalogItemId))
  const useLiveCheckout = Boolean(isFirebaseAuth && hasLiveCatalogItems)

  const [savedAddresses, setSavedAddresses] = useState([])
  const [selectedAddressId, setSelectedAddressId] = useState('')
  const [showNewAddressForm, setShowNewAddressForm] = useState(false)
  const [saveAddressToBook, setSaveAddressToBook] = useState(false)

  const [fullName, setFullName] = useState(user?.name || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [street, setStreet] = useState('')
  const [addressLine2, setAddressLine2] = useState('')
  const [landmark, setLandmark] = useState('')
  const [city, setCity] = useState(districtName === 'Other city' ? 'Pune' : (districtName || 'Pune'))
  const [stateName, setStateName] = useState(districtName === 'Bangalore' ? 'Karnataka' : 'Maharashtra')
  const [pincode, setPincode] = useState(ctxPin || '')
  const [pinStatus, setPinStatus] = useState(null)

  // Authoritative backend quote state
  const [liveQuote, setLiveQuote] = useState(null)
  const [quoteLoading, setQuoteLoading] = useState(false)
  const [quoteError, setQuoteError] = useState('')

  // Distinct payment outcome states (per Customer Integration Guide §8)
  const [paymentOutcome, setPaymentOutcome] = useState(null) // { state: 'failed' | 'pending' | 'abandoned', message, orderId }
  const idempotencyKeyRef = useRef(generateIdempotencyKey('rs'))

  // Demo-only payment method inputs (used only when live Razorpay backend isn't active)
  const [paymentMethod, setPaymentMethod] = useState('UPI')
  const [upiId, setUpiId] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvv, setCardCvv] = useState('')
  const [bank, setBank] = useState(BANKS[0])

  const [error, setError] = useState('')
  const [processing, setProcessing] = useState(false)

  // Backend reservation window defaults to 10 minutes (`RAZORPAY_RESERVATION_MINUTES=10`)
  const [secondsLeft, setSecondsLeft] = useState(10 * 60)

  useEffect(() => {
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0))
    }, 1000)
    return () => clearInterval(t)
  }, [])

  // Keep `city` human-readable (never raw Firestore locationId) once locations resolve
  useEffect(() => {
    setCity((prev) => {
      if (!prev || prev === district) {
        return districtName === 'Other city' ? 'Pune' : (districtName || 'Pune')
      }
      const mapped = getLocationName(prev)
      return mapped && mapped !== prev ? mapped : prev
    })
  }, [district, districtName, getLocationName])

  // Load saved addresses from Firebase or local demo (wait for auth & profile init first)
  useEffect(() => {
    if (!authReady || profileLoading || profileError) return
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
    let active = true
    ;(async () => {
      if (isFirebaseAuth && user?.uid) {
        const res = await fetchSavedAddresses(user.uid)
        if (!active) return
        if (res.ok) {
          const mapped = res.addresses.map((a) => {
            const cleanCity = getLocationName(a.city) || a.city || 'Saved'
            return {
              ...a,
              city: cleanCity,
              label: cleanCity,
              phone: a.mobile || '',
              street: a.addressLine1 || '',
            }
          })
          setSavedAddresses(mapped)
          if (mapped.length > 0) {
            const first = mapped[0]
            setSelectedAddressId(first.id)
            setFullName(first.fullName || user?.name || '')
            setPhone(first.mobile || '')
            setStreet(first.addressLine1 || '')
            setAddressLine2(first.addressLine2 || '')
            setLandmark(first.landmark || '')
            setCity(first.city || (districtName === 'Other city' ? 'Pune' : districtName) || 'Pune')
            setStateName(first.state || 'Maharashtra')
            setPincode(first.pincode || '')
          } else {
            setShowNewAddressForm(true)
          }
        }
        return
      }
      const list = addressesService.getAll(user?.id)
      setSavedAddresses(list)
      const def = list.find((a) => a.isDefault) || list[0]
      if (def) {
        setSelectedAddressId(def.id)
        setFullName(def.fullName || user?.name || '')
        setPhone(def.phone || '')
        setStreet(def.street || '')
        setLandmark(def.landmark || '')
        setPincode(def.pincode || '')
      }
    })()
    return () => {
      active = false
    }
  }, [authReady, profileLoading, isAuthenticated, isFirebaseAuth, user?.uid, user?.id, navigate])

  // Fetch authoritative quote from Python Cloud Function whenever cart/pincode changes in live mode
  useEffect(() => {
    if (!useLiveCheckout || !/^\d{6}$/.test(pincode)) {
      setLiveQuote(null)
      setQuoteError('')
      return
    }
    let active = true
    setQuoteLoading(true)
    setQuoteError('')
    ;(async () => {
      const res = await fetchCheckoutQuote({
        pincode,
        items: items.map((i) => ({ catalogItemId: i.catalogItemId, quantity: i.quantity })),
      })
      if (!active) return
      setQuoteLoading(false)
      if (res.ok && res.quote) {
        setLiveQuote(res.quote)
      } else {
        setLiveQuote(null)
        setQuoteError(res.error || 'Could not validate quote for this pincode.')
      }
    })()
    return () => {
      active = false
    }
  }, [useLiveCheckout, pincode, items])

  const applySavedAddress = async (addr) => {
    setSelectedAddressId(addr.id)
    setShowNewAddressForm(false)
    setFullName(addr.fullName || '')
    setPhone(addr.mobile || addr.phone || '')
    setStreet(addr.addressLine1 || addr.street || '')
    setAddressLine2(addr.addressLine2 || '')
    setLandmark(addr.landmark || '')
    const resolvedCity = getLocationName(addr.city) || (districtName === 'Other city' ? 'Pune' : districtName) || 'Pune'
    setCity(resolvedCity)
    setStateName(addr.state || (resolvedCity === 'Bangalore' ? 'Karnataka' : 'Maharashtra'))
    setPincode(addr.pincode || '')
    if (addr.pincode) {
      const res = await checkPincodeAsync(addr.pincode)
      setPinStatus(res)
      if (res.serviceable && res.locationId) setDistrict(res.locationId)
    }
  }

  const handlePincodeChange = async (val) => {
    const clean = val.replace(/\D/g, '').slice(0, 6)
    setPincode(clean)
    if (clean.length === 6) {
      const res = await checkPincodeAsync(clean)
      setPinStatus(res)
      if (res.serviceable) {
        const cleanCity = res.city || getLocationName(res.locationId)
        if (cleanCity && cleanCity !== 'Other city') setCity(cleanCity)
        if (res.state) setStateName(res.state)
      }
    } else {
      setPinStatus(null)
    }
  }

  const handleSaveNewLiveAddress = async () => {
    setError('')
    if (fullName.trim().length < 2) { setError('Please enter recipient full name.'); return null }
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, '').slice(-10))) { setError('Enter a valid 10-digit mobile number.'); return null }
    if (street.trim().length < 5) { setError('Enter address line 1.'); return null }
    if (!/^\d{6}$/.test(pincode.trim())) { setError('Enter a valid 6-digit pincode.'); return null }
    if (isFirebaseAuth && user?.uid) {
      const cleanCity = getLocationName(city) || (districtName === 'Other city' ? 'Pune' : districtName) || 'Pune'
      const res = await saveLiveAddress(user.uid, {
        fullName,
        mobile: phone,
        addressLine1: street,
        addressLine2,
        landmark,
        city: cleanCity,
        state: stateName || 'Maharashtra',
        pincode,
      })
      if (!res.ok) { setError(res.error); return null }
      const refreshed = await fetchSavedAddresses(user.uid)
      if (refreshed.ok) {
        setSavedAddresses(
          refreshed.addresses.map((a) => {
            const cName = getLocationName(a.city) || a.city || 'Saved'
            return { ...a, city: cName, label: cName, phone: a.mobile || '', street: a.addressLine1 || '' }
          })
        )
      }
      setSelectedAddressId(res.address.id)
      setShowNewAddressForm(false)
      return res.address.id
    }
    return null
  }

  const openLiveRazorpayCheckout = (pendingOrder) => {
    if (!window.Razorpay) {
      setPaymentOutcome({
        state: 'pending',
        orderId: pendingOrder.orderId,
        message: 'Razorpay Checkout script is still loading. Do not place another order — retry opening payment in a moment.',
      })
      setProcessing(false)
      return
    }

    const rzp = new window.Razorpay({
      key: pendingOrder.razorpayKeyId,
      amount: pendingOrder.amountPaise ?? pendingOrder.totalPaise,
      currency: pendingOrder.currency || 'INR',
      name: SITE_CONFIG.brandName,
      description: `Order ${pendingOrder.orderNumber}`,
      order_id: pendingOrder.razorpayOrderId,
      prefill: {
        name: fullName.trim(),
        email: user?.email || '',
        contact: phone.trim(),
      },
      theme: { color: '#2C1A10' },
      handler: async (response) => {
        setProcessing(true)
        const verifyRes = await verifyRazorpayPaymentCallable({
          orderId: pendingOrder.orderId,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpayOrderId: response.razorpay_order_id,
          razorpaySignature: response.razorpay_signature,
        })
        setProcessing(false)
        if (verifyRes.ok && verifyRes.result?.verified && verifyRes.result?.paymentStatus === 'paid') {
          idempotencyKeyRef.current = generateIdempotencyKey('rs')
          clearCart()
          navigate('/orders', { replace: true, state: { newOrderId: pendingOrder.orderNumber || pendingOrder.orderId } })
          return
        }
        // Uncertain / pending verification — never assume failure!
        setPaymentOutcome({
          state: 'pending',
          orderId: pendingOrder.orderId,
          message: verifyRes.error || 'Payment verification is pending review. Please check My Orders — do not pay again yet.',
        })
      },
      modal: {
        ondismiss: () => {
          setProcessing(false)
          setPaymentOutcome({
            state: 'abandoned',
            orderId: pendingOrder.orderId,
            message: 'Payment window was closed before confirming completion. Do not assume payment failed — check My Orders before retrying.',
          })
        },
      },
    })

    rzp.on('payment.failed', async (failResp) => {
      const meta = failResp?.error?.metadata || {}
      const paymentId = meta.payment_id
      const orderId = meta.order_id || pendingOrder.razorpayOrderId
      if (paymentId && orderId) {
        const failRes = await verifyRazorpayFailureCallable({
          orderId: pendingOrder.orderId,
          razorpayPaymentId: paymentId,
          razorpayOrderId: orderId,
        })
        setProcessing(false)
        if (failRes.ok && failRes.result?.paymentStatus === 'failed') {
          idempotencyKeyRef.current = generateIdempotencyKey('rs')
          setPaymentOutcome({
            state: 'failed',
            orderId: pendingOrder.orderId,
            message: failRes.result.message || 'Payment failed and was verified with Razorpay. You can safely retry checkout.',
          })
          return
        }
        setPaymentOutcome({
          state: 'pending',
          orderId: pendingOrder.orderId,
          message: failRes.result?.message || failRes.error || 'Payment status is still being confirmed. Please check My Orders.',
        })
        return
      }
      setProcessing(false)
      setPaymentOutcome({
        state: 'pending',
        orderId: pendingOrder.orderId,
        message: 'Payment attempt did not complete. Please check My Orders to confirm final status.',
      })
    })

    rzp.open()
  }

  const handlePayAndOrder = async (e) => {
    e.preventDefault()
    if (!checkoutEnabled) {
      setError(maintenanceNote || 'Checkout is currently paused. Please try again later.')
      return
    }
    if (!isServiceable) { openPicker(); return }

    // --- LIVE BACKEND + RAZORPAY CHECKOUT FLOW ---
    if (useLiveCheckout) {
      setError('')
      setPaymentOutcome(null)
      let activeAddressId = selectedAddressId
      if (!activeAddressId || showNewAddressForm) {
        const savedId = await handleSaveNewLiveAddress()
        if (!savedId) return
        activeAddressId = savedId
      }
      if (!liveQuote) {
        setError(quoteError || 'Please wait for the authoritative backend quote before paying.')
        return
      }
      setProcessing(true)
      const pendingRes = await createPendingOrderCallable({
        addressId: activeAddressId,
        items: items.map((i) => ({ catalogItemId: i.catalogItemId, quantity: i.quantity })),
        idempotencyKey: idempotencyKeyRef.current,
      })
      if (!pendingRes.ok) {
        setProcessing(false)
        setError(pendingRes.error)
        return
      }
      if (pendingRes.order?.reservationExpiresAt) {
        setSecondsLeft(10 * 60)
      }
      openLiveRazorpayCheckout(pendingRes.order)
      return
    }

    // --- FALLBACK DEMO FLOW (while Firestore catalogue isn't seeded yet) ---
    if (fullName.trim().length < 2) { setError('Please enter your full name.'); return }
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, '').slice(-10))) { setError('Please enter a valid 10-digit mobile number.'); return }
    if (street.trim().length < 6) { setError('Please enter your complete delivery address.'); return }
    if (!/^\d{6}$/.test(pincode.trim())) { setError('Please enter a valid 6-digit pincode.'); return }

    const pinCheck = await checkPincodeAsync(pincode.trim())
    if (!pinCheck.serviceable) {
      setPinStatus(pinCheck)
      setError(`Pincode ${pincode.trim()} is not currently serviceable for direct checkout. Please contact us on WhatsApp.`)
      return
    }

    let paymentDetail = ''
    if (paymentMethod === 'UPI') {
      if (!/^[\w.-]+@[\w.-]+$/.test(upiId.trim())) { setError('Please enter a valid UPI ID (for example: name@okhdfcbank).'); return }
      paymentDetail = upiId.trim()
    } else if (paymentMethod === 'Card') {
      const digits = cardNumber.replace(/\D/g, '')
      if (digits.length < 12) { setError('Please enter a valid card number.'); return }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) { setError('Please enter card expiry in MM/YY format.'); return }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) { setError('Please enter a valid 3 or 4 digit CVV.'); return }
      paymentDetail = `•••• ${digits.slice(-4)}`
    } else {
      paymentDetail = bank
    }

    setError('')
    setProcessing(true)
    await new Promise((res) => setTimeout(res, 700))

    if (saveAddressToBook && user?.id && !isFirebaseAuth) {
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
      navigate('/orders', { replace: true, state: { newOrderId: result.order.id } })
    }
  }

  const timerDisplay = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`

  if (!authReady || profileLoading) {
    return (
      <section className="flex min-h-[calc(100vh-84px)] items-center justify-center bg-[#EBE7DC] pt-[120px] pb-24">
        <div className="flex flex-col items-center gap-3 text-[#6B3E26]">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#D6CEBF] border-t-[#E8AB37]" />
          <p className="text-[15px] font-semibold">Preparing your checkout...</p>
        </div>
      </section>
    )
  }

  if (isAuthenticated && profileError) {
    return (
      <section className="flex min-h-[calc(100vh-84px)] items-center justify-center bg-[#EBE7DC] px-5 pt-[120px] pb-24">
        <div className="w-full max-w-[520px] rounded-[28px] border border-[#9E2711]/30 bg-[#F6F3EC] p-8 text-center">
          <h1 className="type-h3 text-[#2C1A10]">Could not load your profile.</h1>
          <p role="alert" className="mt-3 text-[15px] text-[#9E2711]">{profileError}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={retryProfileInit} className="btn-gold h-[48px] cursor-pointer px-7 text-[15px]">
              Retry
            </button>
            <Link to="/profile" className="btn-crate-outline h-[48px] px-7 text-[15px]">
              Account options
            </Link>
          </div>
        </div>
      </section>
    )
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
            {useLiveCheckout ? 'Live Razorpay Checkout · No COD' : 'Razorpay-Ready Online Payment · No COD'}
          </span>
        </div>

        {/* Distinct Payment Outcome Banners */}
        {paymentOutcome && (
          <div
            role="alert"
            className={`mb-7 flex flex-wrap items-center justify-between gap-3 rounded-[22px] border p-5 ${
              paymentOutcome.state === 'failed'
                ? 'border-[#9E2711]/35 bg-[#F4D8CC] text-[#7D1E0C]'
                : 'border-[#C97A16]/45 bg-[#FEF3D6] text-[#8C5208]'
            }`}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle size={20} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-bold">
                  {paymentOutcome.state === 'failed'
                    ? 'Payment failed (verified)'
                    : paymentOutcome.state === 'abandoned'
                      ? 'Payment window closed — status pending'
                      : 'Payment outcome pending verification'}
                </p>
                <p className="mt-1 text-[14px]">{paymentOutcome.message}</p>
              </div>
            </div>
            <Link to="/orders" className="btn-crate-outline h-10 shrink-0 bg-white px-4 text-[13.5px]">
              Check My Orders
            </Link>
          </div>
        )}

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

        {profileError && (
          <div role="alert" className="mb-6 rounded-[18px] border border-[#9E2711]/30 bg-[#F4D8CC] px-5 py-3.5 text-[14px] font-medium text-[#9E2711]">
            {profileError}
          </div>
        )}

        {!useLiveCheckout && isFirebaseAuth && (
          <div className="mb-6 flex items-start gap-3 rounded-[20px] border border-[#C97A16]/50 bg-[#FEF3D6] px-5 py-4 text-[14px] text-[#8C5208]">
            <AlertTriangle size={20} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-bold">Razorpay live payment requires seeded Firestore catalogue items</p>
              <p className="mt-0.5">
                Live Firestore (<code className="rounded bg-white/70 px-1">ratnasagar-mangoes</code>) currently has no active <code className="rounded bg-white/70 px-1">locations</code> / <code className="rounded bg-white/70 px-1">products</code> / <code className="rounded bg-white/70 px-1">locationCatalog</code> items, so cart items don&apos;t have a backend <code className="rounded bg-white/70 px-1">catalogItemId</code> yet. Seed them in Admin to trigger the real Razorpay UPI/Card checkout popup.
              </p>
            </div>
          </div>
        )}

        {user?.emailVerified === false && (
          <div className="mb-6 flex items-center gap-3 rounded-[18px] border border-[#C97A16]/40 bg-[#FEF3D6]/70 px-5 py-3 text-[14px] font-medium text-[#6B3E26]">
            <MailCheck size={18} className="shrink-0 text-[#C97A16]" />
            <span>Please verify your email ({user?.email}) for full account protection.</span>
          </div>
        )}

        {!isServiceable ? (
          <div className="rounded-[28px] border border-[#C97A16] bg-[#2C1A10] p-8 text-[#F6F3EC]">
            <h2 className="type-h3 text-[#E8AB37]">Online checkout is for serviceable districts only.</h2>
            <p className="mt-3 max-w-[560px] text-[16px] text-[#CBBBA8]">
              Please switch your delivery district to a serviceable location, or enquire directly on WhatsApp for other cities.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={openPicker} className="btn-gold h-[50px] cursor-pointer px-6 text-[16px]">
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
              {/* Step 1: Delivery Details & Saved Addresses */}
              <div className="rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 sm:p-8">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-editorial-semi text-[28px] leading-none text-[#2C1A10]">
                    1. Delivery details
                  </h2>
                  <button
                    type="button"
                    onClick={openPicker}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D6CEBF] bg-[#EBE7DC] px-3.5 py-1.5 text-[13px] font-semibold text-[#2C1A10]"
                  >
                    <MapPin size={14} className="text-[#234B26]" />
                    {districtName}
                  </button>
                </div>

                {savedAddresses.length > 0 && (
                  <div className="mb-5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-[12.5px] font-bold tracking-[0.05em] text-[#6B3E26] uppercase">
                        Select a saved address
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setShowNewAddressForm((v) => {
                            const nextOpen = !v
                            if (nextOpen) {
                              setCity(districtName === 'Other city' ? 'Pune' : (districtName || 'Pune'))
                            }
                            return nextOpen
                          })
                          setSelectedAddressId('')
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 text-[13px] font-semibold text-[#6B3E26] hover:text-[#2C1A10]"
                      >
                        <Plus size={14} /> Add new
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {savedAddresses.map((addr) => {
                        const active = selectedAddressId === addr.id && !showNewAddressForm
                        return (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => applySavedAddress(addr)}
                            className={`cursor-pointer rounded-[16px] border p-3.5 text-left transition-all ${
                              active
                                ? 'border-[#2C1A10] bg-[#2C1A10] text-[#F6F3EC]'
                                : 'border-[#D6CEBF] bg-white text-[#2C1A10] hover:border-[#C97A16]'
                            }`}
                          >
                            <p className="text-[14px] font-bold">{addr.fullName} · {addr.pincode}</p>
                            <p className={`mt-1 line-clamp-2 text-[12.5px] ${active ? 'text-[#CBBBA8]' : 'text-[#66584D]'}`}>
                              {addr.addressLine1 || addr.street}, {getLocationName(addr.city) || addr.city}
                            </p>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {(showNewAddressForm || savedAddresses.length === 0 || !useLiveCheckout) && (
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
                        Address line 1 *
                      </label>
                      <input
                        id="co-street"
                        type="text"
                        value={street}
                        onChange={(e) => setStreet(e.target.value)}
                        placeholder="Flat / House number, Building, Street name"
                        className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="co-line2" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                        Area / Address line 2
                      </label>
                      <input
                        id="co-line2"
                        type="text"
                        value={addressLine2}
                        onChange={(e) => setAddressLine2(e.target.value)}
                        placeholder="Colony or sector (optional)"
                        className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none"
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
                      <label htmlFor="co-city" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                        City *
                      </label>
                      <input
                        id="co-city"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="co-state" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                        State *
                      </label>
                      <input
                        id="co-state"
                        type="text"
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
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
                        <p className={`mt-1.5 text-[12px] font-medium ${pinStatus.serviceable ? 'text-[#234B26]' : 'text-[#9E2711]'}`}>
                          {pinStatus.message}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {!useLiveCheckout && (
                  <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-[13.5px] font-medium text-[#6B3E26]">
                    <input
                      type="checkbox"
                      checked={saveAddressToBook}
                      onChange={(e) => setSaveAddressToBook(e.target.checked)}
                      className="h-4 w-4 accent-[#2C1A10]"
                    />
                    <span>Save this address to my Profile address book</span>
                  </label>
                )}
              </div>

              {/* Step 2: Online Payment Method */}
              <div className="rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 sm:p-8">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h2 className="font-editorial-semi text-[28px] leading-none text-[#2C1A10]">
                    2. Online payment
                  </h2>
                  <ShieldCheck size={20} className="text-[#234B26]" />
                </div>

                {useLiveCheckout ? (
                  <div className="mt-4 rounded-[20px] border border-[#234B26]/20 bg-[#E1EAE0]/70 p-5 text-[14.5px] text-[#234B26]">
                    <p className="font-semibold">Powered by Razorpay Standard Checkout</p>
                    <p className="mt-1 text-[#2C1A10]/85">
                      When you click Pay below, our backend reserves your stock for <strong>10 minutes</strong>, calculates the authoritative total, and opens Razorpay (UPI, Card, Net Banking). Payment is verified server-side.
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="mb-6 text-[14px] text-[#66584D]">
                      Prepaid online payment only. Cash on Delivery is not accepted.
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {PAYMENT_METHODS.map((pm) => {
                        const Icon = pm.icon
                        const active = paymentMethod === pm.id
                        return (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() => { setPaymentMethod(pm.id); setError('') }}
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
                            <label htmlFor="co-upi" className="mb-2 block text-[14px] font-semibold text-[#2C1A10]">Enter UPI ID</label>
                            <input id="co-upi" type="text" value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="yourname@okhdfcbank" className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none" />
                          </div>
                        )}
                        {paymentMethod === 'Card' && (
                          <div className="grid grid-cols-2 gap-4">
                            <div className="col-span-2">
                              <label htmlFor="co-card" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">Card number</label>
                              <input id="co-card" type="text" maxLength={19} value={cardNumber} onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim())} placeholder="4532 1234 5678 9010" className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none" />
                            </div>
                            <div>
                              <label htmlFor="co-exp" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">Expiry (MM/YY)</label>
                              <input id="co-exp" type="text" maxLength={5} value={cardExpiry} onChange={(e) => { let v = e.target.value.replace(/\D/g, ''); if (v.length >= 3) v = `${v.slice(0, 2)}/${v.slice(2, 4)}`; setCardExpiry(v) }} placeholder="05/28" className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none" />
                            </div>
                            <div>
                              <label htmlFor="co-cvv" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">CVV</label>
                              <input id="co-cvv" type="password" maxLength={4} value={cardCvv} onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))} placeholder="•••" className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] focus:border-[#2C1A10] focus:outline-none" />
                            </div>
                          </div>
                        )}
                        {paymentMethod === 'Net Banking' && (
                          <div>
                            <label htmlFor="co-bank" className="mb-2 block text-[14px] font-semibold text-[#2C1A10]">Select your bank</label>
                            <select id="co-bank" value={bank} onChange={(e) => setBank(e.target.value)} className="h-[50px] w-full rounded-full border border-[#D6CEBF] bg-white px-5 text-[15px] text-[#2C1A10] focus:border-[#2C1A10] focus:outline-none">
                              {BANKS.map((b) => <option key={b} value={b}>{b}</option>)}
                            </select>
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                    <p className="mt-4 text-[12px] text-[#66584D]">
                      Note: Firestore catalogue items are not seeded yet, so checkout is running in preview mode until live products are added in Admin.
                    </p>
                  </>
                )}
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
                        <p className="truncate text-[16px] font-semibold text-[#F6F3EC]">{item.name}</p>
                        <p className="truncate text-[13px] text-[#CBBBA8]">{item.subtitle} × {item.quantity}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[16px] font-semibold tabular-nums text-[#E8AB37]">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>

                {useLiveCheckout ? (
                  <div className="mt-5 space-y-2.5 border-t border-[#B89572]/25 pt-5 text-[15px]">
                    {quoteLoading ? (
                      <div className="flex items-center gap-2 text-[#CBBBA8]">
                        <RefreshCw size={15} className="animate-spin" />
                        <span>Calculating authoritative quote...</span>
                      </div>
                    ) : quoteError ? (
                      <p className="text-[13.5px] text-[#E8AB37]">{quoteError}</p>
                    ) : liveQuote ? (
                      <>
                        {liveQuote.discountPaise > 0 && (
                          <div className="flex justify-between font-semibold text-[#E8AB37]">
                            <span className="inline-flex items-center gap-1"><Tag size={13} /> Discount</span>
                            <span className="tabular-nums">− {formatPaiseINR(liveQuote.discountPaise)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-[#CBBBA8]">
                          <span>Items subtotal</span>
                          <span className="font-semibold text-[#F6F3EC] tabular-nums">{formatPaiseINR(liveQuote.subtotalPaise)}</span>
                        </div>
                        <div className="flex justify-between text-[#CBBBA8]">
                          <span>Shipping ({liveQuote.locationName || district})</span>
                          <span className="font-semibold text-[#F6F3EC] tabular-nums">{formatPaiseINR(liveQuote.shipping?.feePaise || 0)}</span>
                        </div>
                        <div className="flex justify-between border-t border-[#B89572]/25 pt-3 text-[22px] font-semibold text-[#F6F3EC]">
                          <span>Total payable</span>
                          <span className="font-editorial text-[#E8AB37] tabular-nums">{formatPaiseINR(liveQuote.totalPaise)}</span>
                        </div>
                      </>
                    ) : (
                      <p className="text-[13.5px] text-[#CBBBA8]">Enter or select a 6-digit pincode to fetch the backend quote.</p>
                    )}
                  </div>
                ) : (
                  <div className="mt-5 space-y-2.5 border-t border-[#B89572]/25 pt-5 text-[15px]">
                    {discountSavings > 0 && (
                      <>
                        <div className="flex justify-between text-[#CBBBA8]">
                          <span>Original subtotal</span>
                          <span className="line-through tabular-nums">{formatINR(originalSubtotal)}</span>
                        </div>
                        <div className="flex justify-between font-semibold text-[#E8AB37]">
                          <span className="inline-flex items-center gap-1"><Tag size={13} /> {discountLabel || 'Discount savings'}</span>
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
                        Shipping ({districtName})
                        {!shippingInfo.isFree && shippingInfo.freeThreshold ? ` · Free ${formatINR(shippingInfo.freeThreshold)}+` : ''}
                      </span>
                      <span className={`font-semibold tabular-nums ${shippingFee === 0 ? 'text-[#E1EAE0]' : 'text-[#F6F3EC]'}`}>
                        {shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[#B89572]/25 pt-3 text-[22px] font-semibold text-[#F6F3EC]">
                      <span>Total payable</span>
                      <span className="font-editorial text-[#E8AB37] tabular-nums">{formatINR(grandTotal)}</span>
                    </div>
                  </div>
                )}

                {(error || (useLiveCheckout && quoteError)) && (
                  <p role="alert" className="mt-4 rounded-[14px] bg-[#E8AB37]/15 px-4 py-2.5 text-[14px] font-medium text-[#E8AB37]">
                    {error || quoteError}
                  </p>
                )}

                <motion.button
                  type="submit"
                  disabled={processing || !checkoutEnabled || (useLiveCheckout && (quoteLoading || !liveQuote))}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  className="btn-gold mt-6 h-[56px] w-full cursor-pointer text-[17px] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {processing ? (
                    <span>{useLiveCheckout ? 'Preparing Razorpay...' : 'Confirming payment...'}</span>
                  ) : !checkoutEnabled ? (
                    <span>Checkout temporarily paused</span>
                  ) : (
                    <>
                      <CheckCircle2 size={19} />
                      <span>
                        Pay{' '}
                        {useLiveCheckout && liveQuote
                          ? formatPaiseINR(liveQuote.totalPaise)
                          : formatINR(grandTotal)}{' '}
                        &amp; Place Order
                      </span>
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
