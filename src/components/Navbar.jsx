import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, LogOut, MapPin, Menu, Package, User, X } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useLocationContext } from '../context/LocationContext'
import BrandLogo from './BrandLogo'

const NAV_LINKS = [
  { to: '/shop', label: 'Shop' },
  { to: '/story', label: 'Our story' },
  { to: '/contact', label: 'Contact' },
]

export default function Navbar() {
  const { totalCount, openCart } = useCart()
  const { user, isAuthenticated, logout } = useAuth()
  const { district, districtName, isServiceable, openPicker } = useLocationContext()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const accountRef = useRef(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    const onClickOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  const firstName = user?.name ? user.name.trim().split(/\s+/)[0] : 'Account'

  const handleLogout = async () => {
    await logout()
    setMenuOpen(false)
    setMobileOpen(false)
    navigate('/')
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled || mobileOpen
          ? 'bg-[#F6F3EC]/96 backdrop-blur-md border-b border-[#D6CEBF]'
          : 'bg-[#EBE7DC]/92 backdrop-blur-sm border-b border-[#D6CEBF]/50'
      } text-[#2C1A10]`}
    >
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between gap-4 px-5 md:h-[84px] md:px-8 lg:px-10">
        {/* Brand Logo Slot */}
        <Link to="/" className="transition-opacity hover:opacity-85">
          <BrandLogo />
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-9">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `text-[18px] font-medium leading-[1.2] text-[#2C1A10] transition-colors hover:text-[#C97A16] ${
                  isActive ? 'text-[#6B3E26] underline underline-offset-[7px] decoration-[2px]' : ''
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Location Pill */}
          <button
            type="button"
            onClick={openPicker}
            className={`hidden sm:inline-flex h-[44px] items-center gap-1.5 rounded-full border px-4 text-[15px] font-semibold leading-none transition-colors cursor-pointer ${
              isServiceable
                ? 'border-[#D6CEBF] bg-[#F6F3EC] text-[#2C1A10] hover:border-[#6B3E26]'
                : 'border-[#C97A16] bg-[#2C1A10] text-[#E8AB37]'
            }`}
            aria-label="Change delivery location"
          >
            <MapPin size={15} className={isServiceable ? 'text-[#234B26]' : 'text-[#E8AB37]'} />
            <span>{district === 'Other' ? 'Other city' : districtName}</span>
            <ChevronDown size={14} className="opacity-70" />
          </button>

          {/* Account / Log in */}
          {isAuthenticated ? (
            <div ref={accountRef} className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex h-[44px] items-center gap-2 rounded-full border border-[#D6CEBF] bg-[#F6F3EC] px-4 text-[16px] font-medium leading-none text-[#2C1A10] transition-colors hover:border-[#6B3E26] cursor-pointer"
                aria-expanded={menuOpen}
              >
                <User size={16} className="text-[#6B3E26]" />
                <span>{firstName}</span>
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-[224px] rounded-[20px] border border-[#D6CEBF] bg-[#F6F3EC] p-2 text-[#2C1A10] shadow-[0_18px_42px_rgba(44,26,16,0.16)]"
                  >
                    <div className="border-b border-[#D6CEBF] px-3 py-2.5">
                      <p className="truncate text-[15px] font-semibold">{user.name}</p>
                      <p className="truncate text-[13px] text-[#66584D]">{user.email}</p>
                    </div>
                    <Link
                      to="/orders"
                      onClick={() => setMenuOpen(false)}
                      className="mt-1 flex w-full items-center gap-2 rounded-[12px] px-3 py-2.5 text-left text-[15px] font-medium text-[#2C1A10] transition-colors hover:bg-[#EBE7DC]"
                    >
                      <Package size={16} className="text-[#6B3E26]" />
                      <span>My Orders</span>
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex w-full items-center gap-2 rounded-[12px] px-3 py-2.5 text-left text-[15px] font-medium text-[#2C1A10] transition-colors hover:bg-[#EBE7DC]"
                    >
                      <User size={16} className="text-[#6B3E26]" />
                      <span>My Profile</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-[12px] px-3 py-2.5 text-left text-[15px] font-medium text-[#6B3E26] transition-colors hover:bg-[#EBE7DC] cursor-pointer"
                    >
                      <LogOut size={16} />
                      <span>Sign out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link
              to="/login"
              state={{ from: pathname }}
              className="hidden md:inline-flex h-[44px] items-center justify-center rounded-full px-4 text-[17px] font-semibold leading-none text-[#2C1A10] transition-colors hover:text-[#6B3E26]"
            >
              Log in
            </Link>
          )}

          {/* Cart Button */}
          <button
            type="button"
            onClick={openCart}
            className="inline-flex h-[44px] items-center gap-2 rounded-full bg-[#2C1A10] pl-4 pr-3.5 text-[16px] font-semibold leading-none text-[#F6F3EC] transition-colors hover:bg-[#6B3E26] cursor-pointer"
            aria-label={`Open cart, ${totalCount} items`}
          >
            <span>Cart</span>
            <motion.span
              key={totalCount}
              initial={{ scale: 0.75 }}
              animate={{ scale: 1 }}
              className="yaji-cart-bump inline-flex h-[24px] min-w-[24px] items-center justify-center rounded-full bg-[#E8AB37] px-1.5 text-[13px] font-bold text-[#2C1A10] tabular-nums"
            >
              {totalCount}
            </motion.span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#2C1A10] hover:bg-[#D6CEBF]/40 lg:hidden cursor-pointer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Mobile navigation"
            className="overflow-hidden border-t border-[#D6CEBF] bg-[#F6F3EC] lg:hidden"
          >
            <div className="flex flex-col gap-1 px-5 py-6">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `font-editorial-semi py-2 text-[32px] leading-[1.15] tracking-[-0.02em] transition-colors ${
                      isActive ? 'text-[#C97A16]' : 'text-[#2C1A10]'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}

              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false)
                  openPicker()
                }}
                className="mt-3 flex items-center justify-between rounded-[16px] border border-[#D6CEBF] bg-[#EBE7DC] px-4 py-3 text-left text-[16px] font-semibold text-[#2C1A10] cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <MapPin size={17} className="text-[#234B26]" />
                  Deliver to: {district === 'Other' ? 'Other city (WhatsApp)' : districtName}
                </span>
                <ChevronDown size={16} />
              </button>

              <div className="mt-4 border-t border-[#D6CEBF] pt-4">
                {isAuthenticated ? (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[17px] font-semibold text-[#2C1A10]">{user.name}</p>
                        <p className="text-[14px] text-[#66584D]">{user.email}</p>
                      </div>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="btn-crate-outline px-4 py-2 text-[14px]"
                      >
                        Sign out
                      </button>
                    </div>
                    <Link
                      to="/orders"
                      onClick={() => setMobileOpen(false)}
                      className="btn-gold h-[46px] w-full text-[15px]"
                    >
                      <Package size={17} />
                      <span>My Orders &amp; Tracking</span>
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setMobileOpen(false)}
                      className="btn-crate-outline h-[44px] w-full text-[15px]"
                    >
                      <User size={16} />
                      <span>My Profile &amp; Password</span>
                    </Link>
                  </div>
                ) : (
                  <div className="flex gap-3">
                    <Link
                      to="/login"
                      state={{ from: pathname }}
                      className="btn-gold h-[48px] flex-1 text-[16px]"
                    >
                      Log in
                    </Link>
                    <Link
                      to="/signup"
                      state={{ from: pathname }}
                      className="btn-crate-outline h-[48px] flex-1 text-[16px]"
                    >
                      Sign up
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
