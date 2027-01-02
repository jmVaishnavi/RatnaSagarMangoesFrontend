import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  Shield,
  Trash2,
  User,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useLocationContext } from '../context/LocationContext'
import { addressesService, orderService, STORE_UPDATE_EVENT } from '../services/firebaseService'
import {
  deleteLiveAddress,
  fetchCustomerOrders,
  fetchSavedAddresses,
  saveLiveAddress,
} from '../services/firestore/customerApi'
import { buildCorporateWhatsAppUrl, SITE_CONFIG } from '../config/siteConfig'

const EMPTY_ADDR = {
  id: null,
  label: 'Home',
  fullName: '',
  phone: '',
  street: '',
  addressLine2: '',
  landmark: '',
  city: 'Pune',
  state: 'Maharashtra',
  pincode: '',
  isDefault: false,
}

export default function Profile() {
  const {
    user,
    isAuthenticated,
    isFirebaseAuth,
    authReady,
    profileLoading,
    profileError,
    retryProfileInit,
    logout,
    updateProfile,
    changePassword,
    linkGoogleProvider,
    linkPasswordProvider,
    deleteAccount,
  } = useAuth()
  const { district, getLocationName, setDistrict, supportedDistricts, checkPincodeAsync } = useLocationContext()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('details')
  const [ordersCount, setOrdersCount] = useState(0)
  const [deliveredCount, setDeliveredCount] = useState(0)

  // Profile details state
  const [name, setName] = useState(user?.name || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [defaultCity, setDefaultCity] = useState(user?.defaultCity || district || 'Pune')
  const [defaultAddress, setDefaultAddress] = useState(user?.defaultAddress || '')
  const [pincode, setPincode] = useState(user?.pincode || '')
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' })
  const [savingProfile, setSavingProfile] = useState(false)

  // Saved addresses book state (users/{uid}/addresses)
  const [addresses, setAddresses] = useState([])
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR)
  const [showAddrForm, setShowAddrForm] = useState(false)
  const [addrMsg, setAddrMsg] = useState({ type: '', text: '' })

  // Password & provider-linking state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [pwdMsg, setPwdMsg] = useState({ type: '', text: '' })
  const [savingPwd, setSavingPwd] = useState(false)
  const [linkMsg, setLinkMsg] = useState({ type: '', text: '' })
  const [linkingProvider, setLinkingProvider] = useState('')
  const [linkPassword, setLinkPassword] = useState('')
  const [linkPasswordConfirm, setLinkPasswordConfirm] = useState('')

  const providerIds = user?.providerIds || []
  const hasGoogleLinked = providerIds.includes('google.com')
  const hasPasswordLinked = !isFirebaseAuth || providerIds.includes('password')

  // Delete confirmation state
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (!authReady || profileLoading) return
    if (profileError) return
    if (!isAuthenticated) {
      navigate('/login', {
        replace: true,
        state: {
          from: '/profile',
          reason: 'Please log in to manage your profile and saved addresses.',
        },
      })
      return
    }
    const refresh = async () => {
      if (isFirebaseAuth && user?.uid) {
        const [ordRes, addrRes] = await Promise.all([
          fetchCustomerOrders(user.uid),
          fetchSavedAddresses(user.uid),
        ])
        if (ordRes.ok) {
          setOrdersCount(ordRes.orders.length)
          setDeliveredCount(ordRes.orders.filter((o) => o.fulfilmentStatus === 'delivered' || o.status === 'delivered').length)
        }
        if (addrRes.ok) {
          setAddresses(
            addrRes.addresses.map((a) => {
              const cleanCity = getLocationName(a.city) || a.city || 'Saved Address'
              return {
                ...a,
                city: cleanCity,
                label: cleanCity,
                phone: a.mobile || a.phone || '',
                street: a.addressLine1 || a.street || '',
              }
            })
          )
        }
        return
      }
      const list = orderService.getOrders(user?.id || null)
      setOrdersCount(list.length)
      setDeliveredCount(list.filter((o) => o.status === 'delivered').length)
      setAddresses(addressesService.getAll(user?.id))
    }
    refresh()
    window.addEventListener(STORE_UPDATE_EVENT, refresh)
    return () => window.removeEventListener(STORE_UPDATE_EVENT, refresh)
  }, [authReady, profileLoading, isAuthenticated, isFirebaseAuth, user?.id, user?.uid, navigate, getLocationName])

  useEffect(() => {
    setName(user?.name || '')
    setPhone(user?.phone || '')
    setDefaultCity(user?.defaultCity || district || 'Pune')
    setDefaultAddress(user?.defaultAddress || '')
    setPincode(user?.pincode || '')
  }, [user, district])

  const initials = (user?.name || 'R')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setProfileMsg({ type: '', text: '' })
    if (phone.trim() && !/^[6-9]\d{9}$/.test(phone.replace(/\D/g, '').slice(-10))) {
      setProfileMsg({ type: 'error', text: 'Please enter a valid 10-digit Indian mobile number.' })
      return
    }
    if (pincode.trim() && !/^\d{6}$/.test(pincode.trim())) {
      setProfileMsg({ type: 'error', text: 'Please enter a valid 6-digit pincode.' })
      return
    }
    setSavingProfile(true)
    const res = await updateProfile({ name, phone, defaultCity, defaultAddress, pincode })
    setSavingProfile(false)
    if (!res.ok) {
      setProfileMsg({ type: 'error', text: res.error })
      return
    }
    if (defaultCity && [...supportedDistricts, 'Other'].includes(defaultCity)) {
      setDistrict(defaultCity)
    }
    setProfileMsg({ type: 'success', text: 'Profile details saved successfully.' })
  }

  const handleSaveAddress = async (e) => {
    e.preventDefault()
    setAddrMsg({ type: '', text: '' })
    if (!addrForm.fullName.trim()) {
      setAddrMsg({ type: 'error', text: 'Recipient full name is required.' })
      return
    }
    if (!/^[6-9]\d{9}$/.test(addrForm.phone.replace(/\D/g, '').slice(-10))) {
      setAddrMsg({ type: 'error', text: 'Enter a valid 10-digit mobile number.' })
      return
    }
    if (addrForm.street.trim().length < 6) {
      setAddrMsg({ type: 'error', text: 'Enter a complete street address.' })
      return
    }
    if (!/^\d{6}$/.test(addrForm.pincode.trim())) {
      setAddrMsg({ type: 'error', text: 'Enter a valid 6-digit pincode.' })
      return
    }
    const pinCheck = await checkPincodeAsync(addrForm.pincode.trim())
    const derivedState =
      (addrForm.state || '').trim() ||
      (pinCheck.state || (pinCheck.locationId === 'Bangalore' ? 'Karnataka' : 'Maharashtra'))

    if (isFirebaseAuth && user?.uid) {
      const cleanCityName =
        getLocationName(addrForm.city) ||
        pinCheck.city ||
        getLocationName(pinCheck.locationId) ||
        'Pune'
      const res = await saveLiveAddress(user.uid, {
        id: addrForm.id,
        fullName: addrForm.fullName,
        mobile: addrForm.phone,
        addressLine1: addrForm.street,
        addressLine2: addrForm.addressLine2 || '',
        landmark: addrForm.landmark || '',
        city: cleanCityName,
        state: derivedState,
        pincode: addrForm.pincode,
      })
      if (!res.ok) {
        setAddrMsg({ type: 'error', text: res.error })
        return
      }
      const listRes = await fetchSavedAddresses(user.uid)
      if (listRes.ok) {
        setAddresses(
          listRes.addresses.map((a) => {
            const cleanCity = getLocationName(a.city) || a.city || 'Saved Address'
            return {
              ...a,
              city: cleanCity,
              label: cleanCity,
              phone: a.mobile || '',
              street: a.addressLine1 || '',
            }
          })
        )
      }
      setShowAddrForm(false)
      setAddrForm(EMPTY_ADDR)
      setAddrMsg({
        type: 'success',
        text: pinCheck.serviceable
          ? 'Address saved to Firebase!'
          : 'Address saved (note: pincode is outside serviceable delivery zones).',
      })
      return
    }

    const res = addressesService.save(user.id, {
      ...addrForm,
      city: pinCheck.serviceable && pinCheck.locationId ? pinCheck.locationId : addrForm.city,
    })
    if (res.ok) {
      setAddresses(res.list)
      setShowAddrForm(false)
      setAddrForm(EMPTY_ADDR)
      setAddrMsg({
        type: 'success',
        text: pinCheck.serviceable
          ? 'Address saved to your account!'
          : 'Address saved (note: pincode is outside direct checkout zones).',
      })
    }
  }

  const handleSavePassword = async (e) => {
    e.preventDefault()
    setPwdMsg({ type: '', text: '' })
    if (newPassword !== confirmPassword) {
      setPwdMsg({ type: 'error', text: 'New password and confirmation do not match.' })
      return
    }
    setSavingPwd(true)
    const res = await changePassword({ currentPassword, newPassword })
    setSavingPwd(false)
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    if (!res.ok) {
      setPwdMsg({ type: 'error', text: res.error })
      return
    }
    setPwdMsg({ type: 'success', text: 'Password updated successfully.' })
  }

  const handleLinkGoogle = async () => {
    setLinkMsg({ type: '', text: '' })
    setLinkingProvider('google')
    const res = await linkGoogleProvider()
    setLinkingProvider('')
    if (!res.ok) {
      setLinkMsg({ type: 'error', text: res.error })
      return
    }
    setLinkMsg({
      type: 'success',
      text: `Google sign-in linked to your existing account (UID unchanged: ${res.uid}).`,
    })
  }

  const handleLinkPassword = async (e) => {
    e.preventDefault()
    setLinkMsg({ type: '', text: '' })
    if (linkPassword.length < 6) {
      setLinkPassword('')
      setLinkPasswordConfirm('')
      setLinkMsg({ type: 'error', text: 'Password must be at least 6 characters long.' })
      return
    }
    if (linkPassword !== linkPasswordConfirm) {
      setLinkPassword('')
      setLinkPasswordConfirm('')
      setLinkMsg({ type: 'error', text: 'Password and confirmation do not match.' })
      return
    }
    const pwdToLink = linkPassword
    setLinkPassword('')
    setLinkPasswordConfirm('')
    setLinkingProvider('password')
    const res = await linkPasswordProvider({ newPassword: pwdToLink })
    setLinkingProvider('')
    if (!res.ok) {
      setLinkMsg({ type: 'error', text: res.error })
      return
    }
    setLinkMsg({
      type: 'success',
      text: `Email & password sign-in added to your existing account (UID unchanged: ${res.uid}).`,
    })
  }

  const tabs = [
    { id: 'details', label: 'Profile details', icon: User },
    { id: 'addresses', label: `Saved addresses (${addresses.length})`, icon: MapPin },
    { id: 'password', label: hasPasswordLinked ? 'Change password' : 'Sign-in methods', icon: Lock },
    { id: 'security', label: 'Account & settings', icon: Shield },
  ]

  if (!authReady || profileLoading) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-[#EBE7DC] pt-[106px] pb-24">
        <div className="flex flex-col items-center gap-3 text-[#6B3E26]">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#D6CEBF] border-t-[#E8AB37]" />
          <p className="text-[15px] font-semibold">Loading your profile...</p>
        </div>
      </section>
    )
  }

  if (isAuthenticated && profileError) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-[#EBE7DC] px-5 pt-[106px] pb-24">
        <div className="w-full max-w-[540px] rounded-[28px] border border-[#9E2711]/30 bg-[#F6F3EC] p-8 text-center shadow-[0_18px_46px_rgba(44,26,16,0.07)]">
          <h1 className="type-h3 text-[#2C1A10]">Could not load your profile.</h1>
          <p role="alert" className="mt-3 text-[15px] text-[#9E2711]">{profileError}</p>
          <p className="mt-2 text-[13px] text-[#66584D]">
            Signed in as <strong>{user?.email || user?.uid}</strong>. Protected pages stay paused until your Firestore profile finishes loading.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={retryProfileInit} className="btn-gold h-[48px] cursor-pointer px-7 text-[15px]">
              Retry loading profile
            </button>
            <button
              type="button"
              onClick={async () => {
                await logout()
                navigate('/login')
              }}
              className="btn-crate-outline h-[48px] cursor-pointer px-7 text-[15px]"
            >
              Sign out
            </button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="min-h-screen bg-[#EBE7DC] pt-[106px] pb-24 md:pt-[122px]">
      <div className="mx-auto max-w-[1000px] px-5 md:px-8 lg:px-10">
        {profileError && (
          <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[#9E2711]/30 bg-[#F4D8CC] px-5 py-3.5 text-[14px] font-medium text-[#9E2711]">
            <span>{profileError}</span>
            <button type="button" onClick={retryProfileInit} className="cursor-pointer font-bold underline">Retry</button>
          </div>
        )}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="type-eyebrow mb-2">Your account</p>
            <h1 className="type-h2 text-[#2C1A10]">My profile.</h1>
            <p className="mt-3 text-[17px] text-[#66584D]">
              Manage personal details, multiple saved addresses, password, and account preferences.
            </p>
          </div>
          <Link to="/orders" className="btn-crate-outline h-[48px] px-6 text-[15px]">
            <Package size={16} />
            <span>View my orders</span>
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] shadow-[0_18px_46px_rgba(44,26,16,0.07)]"
        >
          {/* Identity Banner */}
          <div className="flex flex-col justify-between gap-5 bg-[#2C1A10] p-6 text-[#F6F3EC] sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-[#E8AB37] bg-[#3C2416] font-editorial-semi text-[26px] text-[#E8AB37]">
                {initials}
              </div>
              <div>
                <h2 className="font-editorial-semi text-[26px] leading-tight text-[#F6F3EC]">
                  {user?.name || 'RatnaSagar Member'}
                </h2>
                <p className="mt-0.5 text-[14.5px] text-[#CBBBA8]">{user?.email}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/orders"
                className="rounded-full border border-[#E8AB37]/35 bg-[#382215] px-4 py-1.5 text-[13px] font-semibold text-[#E8AB37] transition-colors hover:border-[#E8AB37]"
              >
                {ordersCount} {ordersCount === 1 ? 'order' : 'orders'}
              </Link>
              <span className="rounded-full border border-[#E1EAE0]/25 bg-[#234B26]/65 px-4 py-1.5 text-[13px] font-semibold text-[#E1EAE0]">
                {deliveredCount} delivered
              </span>
            </div>
          </div>

          {/* Tab Bar */}
          <div
            role="tablist"
            aria-label="Profile settings sections"
            className="flex flex-wrap gap-2 border-b border-[#D6CEBF] bg-[#EBE7DC]/75 px-5 py-3.5 sm:px-8"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveTab(tab.id)
                    setProfileMsg({ type: '', text: '' })
                    setPwdMsg({ type: '', text: '' })
                    setAddrMsg({ type: '', text: '' })
                    setConfirmDelete(false)
                  }}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-[14px] font-semibold transition-all duration-200 ${
                    active
                      ? 'bg-[#2C1A10] text-[#E8AB37] shadow-sm'
                      : 'bg-transparent text-[#66584D] hover:bg-[#F6F3EC] hover:text-[#2C1A10]'
                  }`}
                >
                  <Icon size={15} />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          {/* Tab Body */}
          <div className="p-6 sm:p-8">
            <AnimatePresence mode="wait">
              {activeTab === 'details' && (
                <motion.form
                  key="details"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  onSubmit={handleSaveProfile}
                  className="space-y-5"
                >
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="prof-name" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                        Full name
                      </label>
                      <input
                        id="prof-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-3 text-[15px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="prof-email" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                        Email address
                      </label>
                      <input
                        id="prof-email"
                        type="email"
                        value={user?.email || ''}
                        disabled
                        className="w-full cursor-not-allowed rounded-[14px] border border-[#D6CEBF] bg-[#EBE7DC]/70 px-4 py-3 text-[15px] text-[#66584D]"
                      />
                    </div>
                    <div>
                      <label htmlFor="prof-phone" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                        Mobile number
                      </label>
                      <input
                        id="prof-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98XXX XXXXX"
                        className="w-full rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-3 text-[15px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="prof-city" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                        Preferred delivery location
                      </label>
                      <select
                        id="prof-city"
                        value={defaultCity}
                        onChange={(e) => setDefaultCity(e.target.value)}
                        className="w-full rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-3 text-[15px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                      >
                        {supportedDistricts.map((city) => (
                          <option key={city} value={city}>
                            {getLocationName(city)} (Direct online ordering)
                          </option>
                        ))}
                        <option value="Other">Other city (WhatsApp orders)</option>
                      </select>
                    </div>
                  </div>

                  {!isFirebaseAuth && (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <label htmlFor="prof-addr" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                          Primary delivery address
                        </label>
                        <input
                          id="prof-addr"
                          type="text"
                          value={defaultAddress}
                          onChange={(e) => setDefaultAddress(e.target.value)}
                          placeholder="Flat / House no., street, area"
                          className="w-full rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-3 text-[15px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="prof-pin" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                          Pincode
                        </label>
                        <input
                          id="prof-pin"
                          type="text"
                          maxLength={6}
                          value={pincode}
                          onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="411004"
                          className="w-full rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-3 text-[15px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                  {isFirebaseAuth && (
                    <p className="rounded-[14px] border border-[#D6CEBF] bg-[#EBE7DC]/70 px-4 py-3 text-[13.5px] text-[#66584D]">
                      Profile saves only <strong>name</strong> and <strong>phone</strong> to{' '}
                      <span className="font-mono text-[12px]">users/{'{uid}'}</span> per security rules (email cannot be edited here).
                      Manage delivery addresses under the{' '}
                      <button
                        type="button"
                        onClick={() => setActiveTab('addresses')}
                        className="cursor-pointer font-semibold text-[#6B3E26] underline"
                      >
                        Saved addresses
                      </button>{' '}
                      tab.
                    </p>
                  )}

                  {profileMsg.text && (
                    <p
                      role="status"
                      className={`rounded-[14px] px-4 py-3 text-[14px] font-medium ${
                        profileMsg.type === 'success'
                          ? 'bg-[#E1EAE0] text-[#234B26]'
                          : 'bg-[#F4D8CC] text-[#9E2711]'
                      }`}
                    >
                      {profileMsg.text}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <motion.button
                      type="submit"
                      disabled={savingProfile}
                      whileTap={{ scale: 0.97 }}
                      className="btn-gold h-[48px] cursor-pointer px-7 text-[15px] disabled:opacity-60"
                    >
                      {savingProfile ? 'Saving...' : 'Save profile changes'}
                    </motion.button>
                    <span className="inline-flex items-center gap-1.5 text-[13px] text-[#66584D]">
                      <MapPin size={14} className="text-[#234B26]" />
                      Syncs with Firestore <span className="font-mono text-[12px]">users/{'{uid}'}</span> once connected
                    </span>
                  </div>
                </motion.form>
              )}

              {activeTab === 'addresses' && (
                <motion.div
                  key="addresses"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-[18px] font-semibold text-[#2C1A10]">Saved delivery addresses</h3>
                      <p className="text-[14px] text-[#66584D]">
                        Add home, office or family addresses for one-tap fill during checkout.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAddrForm({
                          ...EMPTY_ADDR,
                          fullName: user?.name || '',
                          phone: user?.phone || '',
                          city: getLocationName(supportedDistricts[0]) || 'Pune',
                        })
                        setShowAddrForm(true)
                        setAddrMsg({ type: '', text: '' })
                      }}
                      className="btn-gold h-[42px] cursor-pointer px-5 text-[14px]"
                    >
                      <Plus size={15} />
                      <span>Add address</span>
                    </button>
                  </div>

                  {addrMsg.text && (
                    <p
                      role="status"
                      className={`rounded-[14px] px-4 py-3 text-[14px] font-medium ${
                        addrMsg.type === 'success'
                          ? 'bg-[#E1EAE0] text-[#234B26]'
                          : 'bg-[#F4D8CC] text-[#9E2711]'
                      }`}
                    >
                      {addrMsg.text}
                    </p>
                  )}

                  {showAddrForm && (
                    <form
                      onSubmit={handleSaveAddress}
                      className="rounded-[22px] border border-[#C97A16]/40 bg-[#EBE7DC] p-5 space-y-4"
                    >
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[13px] font-semibold">Label</label>
                          <input
                            type="text"
                            value={addrForm.label}
                            onChange={(e) => setAddrForm((p) => ({ ...p, label: e.target.value }))}
                            placeholder="Home / Office / Parents"
                            className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[13px] font-semibold">Full name *</label>
                          <input
                            type="text"
                            value={addrForm.fullName}
                            onChange={(e) => setAddrForm((p) => ({ ...p, fullName: e.target.value }))}
                            className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[13px] font-semibold">Mobile *</label>
                          <input
                            type="tel"
                            value={addrForm.phone}
                            onChange={(e) => setAddrForm((p) => ({ ...p, phone: e.target.value }))}
                            placeholder="98XXXXXXXX"
                            className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-[13px] font-semibold">Street / Flat address *</label>
                          <input
                            type="text"
                            value={addrForm.street}
                            onChange={(e) => setAddrForm((p) => ({ ...p, street: e.target.value }))}
                            className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[13px] font-semibold">Landmark</label>
                          <input
                            type="text"
                            value={addrForm.landmark}
                            onChange={(e) => setAddrForm((p) => ({ ...p, landmark: e.target.value }))}
                            className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
                        <div>
                          <label className="mb-1 block text-[13px] font-semibold">City</label>
                          <select
                            value={addrForm.city}
                            onChange={(e) => setAddrForm((p) => ({ ...p, city: e.target.value }))}
                            className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]"
                          >
                            {supportedDistricts.map((city) => {
                              const label = getLocationName(city)
                              return <option key={city} value={label}>{label}</option>
                            })}
                            <option value="Other">Other</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-[13px] font-semibold">Pincode *</label>
                          <input
                            type="text"
                            maxLength={6}
                            value={addrForm.pincode}
                            onChange={(e) => setAddrForm((p) => ({ ...p, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
                            placeholder="411004"
                            className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]"
                          />
                        </div>
                        <label className="inline-flex cursor-pointer items-center gap-2 pb-2 text-[13.5px] font-medium text-[#2C1A10]">
                          <input
                            type="checkbox"
                            checked={addrForm.isDefault}
                            onChange={(e) => setAddrForm((p) => ({ ...p, isDefault: e.target.checked }))}
                            className="h-4 w-4 accent-[#2C1A10]"
                          />
                          <span>Set as default</span>
                        </label>
                      </div>
                      <div className="flex gap-2.5">
                        <button type="submit" className="btn-gold h-[42px] cursor-pointer px-5 text-[14px]">
                          Save address
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowAddrForm(false)}
                          className="btn-crate-outline h-[42px] cursor-pointer px-5 text-[14px]"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {addresses.length === 0 ? (
                    <div className="rounded-[20px] border border-dashed border-[#B89572] bg-white/60 p-8 text-center">
                      <MapPin size={26} className="mx-auto text-[#6B3E26]" />
                      <p className="mt-2 text-[15px] font-semibold text-[#2C1A10]">No saved addresses yet</p>
                      <p className="mt-1 text-[13.5px] text-[#66584D]">
                        Save an address once for quicker checkout across Pune &amp; Bangalore.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {addresses.map((addr) => (
                        <article
                          key={addr.id}
                          className={`rounded-[20px] border p-5 ${
                            addr.isDefault
                              ? 'border-[#2C1A10] bg-[#EBE7DC]/75'
                              : 'border-[#D6CEBF] bg-white'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[16px] font-bold text-[#2C1A10]">{getLocationName(addr.label) || addr.label}</span>
                              {addr.isDefault && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#234B26] px-2.5 py-0.5 text-[11px] font-semibold text-[#E1EAE0]">
                                  <CheckCircle2 size={11} /> Default
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setAddrForm(addr)
                                  setShowAddrForm(true)
                                }}
                                aria-label={`Edit ${addr.label}`}
                                className="cursor-pointer rounded-full p-1.5 text-[#6B3E26] hover:bg-[#EBE7DC]"
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  if (isFirebaseAuth && user?.uid) {
                                    const res = await deleteLiveAddress(user.uid, addr.id)
                                    if (res.ok) setAddresses((prev) => prev.filter((a) => a.id !== addr.id))
                                    return
                                  }
                                  const res = addressesService.remove(user.id, addr.id)
                                  if (res.ok) setAddresses(res.list)
                                }}
                                aria-label={`Delete ${addr.label}`}
                                className="cursor-pointer rounded-full p-1.5 text-[#9E2711] hover:bg-[#F4D8CC]"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                          <p className="mt-2 text-[14px] font-medium text-[#2C1A10]">{addr.fullName} · {addr.phone}</p>
                          <p className="mt-1 text-[13.5px] leading-snug text-[#66584D]">
                            {addr.street}{addr.landmark ? `, ${addr.landmark}` : ''}, {getLocationName(addr.city) || addr.city} – {addr.pincode}
                          </p>
                          {!addr.isDefault && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = addressesService.setDefault(user.id, addr.id)
                                if (res.ok) setAddresses(res.list)
                              }}
                              className="mt-3 cursor-pointer text-[12.5px] font-semibold text-[#6B3E26] underline hover:text-[#2C1A10]"
                            >
                              Make default address
                            </button>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'password' && (
                <motion.div
                  key="password"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="max-w-[560px] space-y-6"
                >
                  {isFirebaseAuth && (
                    <div className="rounded-[20px] border border-[#D6CEBF] bg-[#EBE7DC]/75 p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-[16px] font-semibold text-[#2C1A10]">Linked sign-in methods</h3>
                          <p className="mt-0.5 text-[12.5px] text-[#66584D]">
                            Account UID: <span className="font-mono text-[#2C1A10]">{user?.uid}</span>
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <span
                            className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
                              hasGoogleLinked ? 'bg-[#E1EAE0] text-[#234B26]' : 'bg-white text-[#66584D]'
                            }`}
                          >
                            Google: {hasGoogleLinked ? 'Linked' : 'Not linked'}
                          </span>
                          <span
                            className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
                              hasPasswordLinked ? 'bg-[#E1EAE0] text-[#234B26]' : 'bg-white text-[#66584D]'
                            }`}
                          >
                            Password: {hasPasswordLinked ? 'Linked' : 'Not linked'}
                          </span>
                        </div>
                      </div>

                      {!hasGoogleLinked && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#D6CEBF] bg-white p-4">
                          <div>
                            <p className="text-[14.5px] font-semibold text-[#2C1A10]">Link Google sign-in</p>
                            <p className="text-[13px] text-[#66584D]">
                              Sign in with Google using this exact same UID and order history.
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={linkingProvider !== ''}
                            onClick={handleLinkGoogle}
                            className="btn-crate-outline h-[40px] shrink-0 cursor-pointer px-4 text-[13.5px] disabled:opacity-60"
                          >
                            {linkingProvider === 'google' ? 'Linking...' : 'Link Google'}
                          </button>
                        </div>
                      )}

                      {linkMsg.text && (
                        <p
                          role="status"
                          className={`rounded-[14px] px-4 py-3 text-[13.5px] font-medium ${
                            linkMsg.type === 'success'
                              ? 'bg-[#E1EAE0] text-[#234B26]'
                              : 'bg-[#F4D8CC] text-[#9E2711]'
                          }`}
                        >
                          {linkMsg.text}
                        </p>
                      )}
                    </div>
                  )}

                  {!hasPasswordLinked ? (
                    <form onSubmit={handleLinkPassword} className="space-y-4">
                      <div>
                        <h3 className="text-[17px] font-semibold text-[#2C1A10]">Add password sign-in</h3>
                        <p className="mt-1 text-[13.5px] text-[#66584D]">
                          You signed in with Google. Add a password to also log in with{' '}
                          <strong>{user?.email}</strong> using your existing account UID.
                        </p>
                      </div>
                      <div>
                        <label htmlFor="link-pwd-new" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                          New password
                        </label>
                        <input
                          id="link-pwd-new"
                          type="password"
                          value={linkPassword}
                          onChange={(e) => setLinkPassword(e.target.value)}
                          placeholder="At least 6 characters"
                          className="w-full rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-3 text-[15px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="link-pwd-confirm" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                          Confirm password
                        </label>
                        <input
                          id="link-pwd-confirm"
                          type="password"
                          value={linkPasswordConfirm}
                          onChange={(e) => setLinkPasswordConfirm(e.target.value)}
                          placeholder="Re-enter password"
                          className="w-full rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-3 text-[15px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                        />
                      </div>
                      <motion.button
                        type="submit"
                        disabled={linkingProvider !== ''}
                        whileTap={{ scale: 0.97 }}
                        className="btn-gold h-[48px] cursor-pointer px-7 text-[15px] disabled:opacity-60"
                      >
                        {linkingProvider === 'password' ? 'Adding password...' : 'Add password'}
                      </motion.button>
                    </form>
                  ) : (
                    <form onSubmit={handleSavePassword} className="space-y-5">
                      <div>
                        <label htmlFor="pwd-current" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                          Current password
                        </label>
                        <div className="relative">
                          <input
                            id="pwd-current"
                            type={showCurrent ? 'text' : 'password'}
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            placeholder="Enter current password"
                            className="w-full rounded-[14px] border border-[#D6CEBF] bg-white py-3 pr-11 pl-4 text-[15px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowCurrent((v) => !v)}
                            aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                            className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#66584D] hover:text-[#2C1A10]"
                          >
                            {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="pwd-new" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                          New password
                        </label>
                        <div className="relative">
                          <input
                            id="pwd-new"
                            type={showNew ? 'text' : 'password'}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="At least 6 characters"
                            className="w-full rounded-[14px] border border-[#D6CEBF] bg-white py-3 pr-11 pl-4 text-[15px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowNew((v) => !v)}
                            aria-label={showNew ? 'Hide new password' : 'Show new password'}
                            className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#66584D] hover:text-[#2C1A10]"
                          >
                            {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="pwd-confirm" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                          Confirm new password
                        </label>
                        <input
                          id="pwd-confirm"
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter new password"
                          className="w-full rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-3 text-[15px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                        />
                      </div>

                      {pwdMsg.text && (
                        <p
                          role="status"
                          className={`rounded-[14px] px-4 py-3 text-[14px] font-medium ${
                            pwdMsg.type === 'success'
                              ? 'bg-[#E1EAE0] text-[#234B26]'
                              : 'bg-[#F4D8CC] text-[#9E2711]'
                          }`}
                        >
                          {pwdMsg.text}
                        </p>
                      )}

                      <motion.button
                        type="submit"
                        disabled={savingPwd}
                        whileTap={{ scale: 0.97 }}
                        className="btn-gold h-[48px] cursor-pointer px-7 text-[15px] disabled:opacity-60"
                      >
                        {savingPwd ? 'Updating...' : 'Update password'}
                      </motion.button>
                    </form>
                  )}
                </motion.div>
              )}

              {activeTab === 'security' && (
                <motion.div
                  key="security"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-5"
                >
                  <div className="flex flex-col justify-between gap-4 rounded-[20px] border border-[#D6CEBF] bg-[#EBE7DC]/65 p-5 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="text-[16px] font-semibold text-[#2C1A10]">
                        Need help with an order?
                      </h3>
                      <p className="mt-1 text-[14px] text-[#66584D]">
                        Reach our Ratnagiri team on WhatsApp or at {SITE_CONFIG.supportEmail}.
                      </p>
                    </div>
                    <a
                      href={buildCorporateWhatsAppUrl(`Account support for ${user?.email || ''}`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-crate-outline h-[44px] shrink-0 px-5 text-[14px]"
                    >
                      <MessageCircle size={16} />
                      <span>WhatsApp support</span>
                    </a>
                  </div>

                  <div className="flex flex-col justify-between gap-4 rounded-[20px] border border-[#D6CEBF] bg-white p-5 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="text-[16px] font-semibold text-[#2C1A10]">
                        Sign out of this device
                      </h3>
                      <p className="mt-1 text-[14px] text-[#66584D]">
                        You can log back in anytime to check tracking and order history.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await logout()
                        navigate('/')
                      }}
                      className="btn-crate-outline h-[44px] shrink-0 cursor-pointer px-5 text-[14px]"
                    >
                      <LogOut size={16} />
                      <span>Sign out</span>
                    </button>
                  </div>

                  <div className="rounded-[20px] border border-[#C97A16]/35 bg-[#F4D8CC]/35 p-5">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <h3 className="text-[16px] font-semibold text-[#9E2711]">Delete account</h3>
                        <p className="mt-1 text-[14px] text-[#6B3E26]">
                          {isFirebaseAuth
                            ? 'Customer profile deletion is disabled by Firestore security rules. Contact support to request removal.'
                            : 'Removes your local demo login profile from this browser.'}
                        </p>
                      </div>
                      {isFirebaseAuth ? (
                        <a
                          href={buildCorporateWhatsAppUrl(`Account deletion request for ${user?.email || user?.uid || ''}`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-crate-outline h-[42px] shrink-0 px-5 text-[14px]"
                        >
                          <MessageCircle size={15} />
                          <span>Request removal</span>
                        </a>
                      ) : !confirmDelete ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(true)}
                          className="inline-flex h-[42px] shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[#9E2711]/50 px-5 text-[14px] font-semibold text-[#9E2711] transition-colors hover:bg-[#9E2711] hover:text-white"
                        >
                          <Trash2 size={15} />
                          <span>Delete account</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(false)}
                            className="cursor-pointer rounded-full border border-[#D6CEBF] bg-white px-4 py-2 text-[13px] font-semibold text-[#2C1A10]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteAccount()
                              navigate('/')
                            }}
                            className="cursor-pointer rounded-full bg-[#9E2711] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#7D1E0C]"
                          >
                            Confirm delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
