import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Eye,
  EyeOff,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Shield,
  Trash2,
  User,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useLocationContext } from '../context/LocationContext'
import { orderService } from '../services/firebaseService'
import { buildCorporateWhatsAppUrl, SITE_CONFIG } from '../config/siteConfig'

export default function Profile() {
  const { user, isAuthenticated, logout, updateProfile, changePassword, deleteAccount } = useAuth()
  const { district, setDistrict } = useLocationContext()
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

  // Password state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [pwdMsg, setPwdMsg] = useState({ type: '', text: '' })
  const [savingPwd, setSavingPwd] = useState(false)

  // Delete confirmation state
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', {
        replace: true,
        state: {
          from: '/profile',
          reason: 'Please log in to manage your profile and password.',
        },
      })
      return
    }
    const list = orderService.getOrders(user?.id || null)
    setOrdersCount(list.length)
    setDeliveredCount(list.filter((o) => o.status === 'delivered').length)
  }, [isAuthenticated, user?.id, navigate])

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
    const res = await updateProfile({
      name,
      phone,
      defaultCity,
      defaultAddress,
      pincode,
    })
    setSavingProfile(false)
    if (!res.ok) {
      setProfileMsg({ type: 'error', text: res.error })
      return
    }
    if (defaultCity && ['Pune', 'Bangalore', 'Other'].includes(defaultCity)) {
      setDistrict(defaultCity)
    }
    setProfileMsg({ type: 'success', text: 'Profile details saved successfully.' })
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
    if (!res.ok) {
      setPwdMsg({ type: 'error', text: res.error })
      return
    }
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setPwdMsg({ type: 'success', text: 'Password updated successfully.' })
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const handleDeleteAccount = async () => {
    await deleteAccount()
    navigate('/')
  }

  const tabs = [
    { id: 'details', label: 'Profile details', icon: User },
    { id: 'password', label: 'Change password', icon: Lock },
    { id: 'security', label: 'Account & settings', icon: Shield },
  ]

  return (
    <section className="min-h-screen bg-[#EBE7DC] pt-[106px] pb-24 md:pt-[122px]">
      <div className="mx-auto max-w-[1000px] px-5 md:px-8 lg:px-10">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="type-eyebrow mb-2">Your account</p>
            <h1 className="type-h2 text-[#2C1A10]">My profile.</h1>
            <p className="mt-3 text-[17px] text-[#66584D]">
              Manage your personal details, default delivery address, password, and account preferences.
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
          {/* Top Profile Identity Banner */}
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

          {/* Clean Tab Bar */}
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
                        <option value="Pune">Pune (Direct online ordering)</option>
                        <option value="Bangalore">Bangalore (Direct online ordering)</option>
                        <option value="Other">Other city (WhatsApp orders)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label htmlFor="prof-addr" className="mb-1.5 block text-[14px] font-semibold text-[#2C1A10]">
                        Default delivery address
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
                      Syncs with Firebase Firestore once connected
                    </span>
                  </div>
                </motion.form>
              )}

              {activeTab === 'password' && (
                <motion.form
                  key="password"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  onSubmit={handleSavePassword}
                  className="max-w-[520px] space-y-5"
                >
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
                </motion.form>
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
                      onClick={handleLogout}
                      className="btn-crate-outline h-[44px] shrink-0 cursor-pointer px-5 text-[14px]"
                    >
                      <LogOut size={16} />
                      <span>Sign out</span>
                    </button>
                  </div>

                  <div className="rounded-[20px] border border-[#C97A16]/35 bg-[#F4D8CC]/35 p-5">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <h3 className="text-[16px] font-semibold text-[#9E2711]">
                          Delete account
                        </h3>
                        <p className="mt-1 text-[14px] text-[#6B3E26]">
                          Removes your local demo login profile from this browser.
                        </p>
                      </div>
                      {!confirmDelete ? (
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
                            onClick={handleDeleteAccount}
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
