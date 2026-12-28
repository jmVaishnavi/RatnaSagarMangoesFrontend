import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  ExternalLink,
  FileSpreadsheet,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Package,
  X,
} from 'lucide-react'
import { SITE_CONFIG } from '../config/siteConfig'
import { useAdminAuth } from './AdminAuthContext'

const NAV_LINKS = [
  { label: 'Overview', to: '/admin', end: true, icon: LayoutDashboard },
  { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
  { label: 'Orders', to: '/admin/orders', icon: Package },
  { label: 'Prices & Discounts', to: '/admin/pricing', icon: IndianRupee },
  { label: 'Enquiries', to: '/admin/enquiries', icon: MessageSquareText },
  { label: 'Data Export', to: '/admin/exports', icon: FileSpreadsheet },
]

export default function AdminLayout() {
  const { admin, isAdminAuthenticated, logout } = useAdminAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!isAdminAuthenticated) {
      navigate('/admin/login', { replace: true })
    }
  }, [isAdminAuthenticated, navigate])

  if (!isAdminAuthenticated) return null

  const handleLogout = async () => {
    await logout()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#EBE7DC] text-[#2C1A10]">
      {/* Sticky Konkan Harvest Admin Header (adapted from reference Layout.jsx) */}
      <header className="sticky top-0 z-40 border-b border-[#D6CEBF] bg-[#F6F3EC]/96 shadow-[0_6px_24px_rgba(44,26,16,0.06)] backdrop-blur-md">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex min-h-[72px] items-center justify-between gap-3 py-2">
            {/* Brand */}
            <Link to="/admin" className="flex shrink-0 items-center gap-3">
              <img
                src={SITE_CONFIG.logoUrl}
                alt={SITE_CONFIG.brandName}
                className="h-[44px] w-auto object-contain"
              />
              <div className="hidden border-l border-[#D6CEBF] pl-3 sm:block">
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#C97A16] uppercase">
                  Admin Console
                </p>
                <p className="text-[13px] font-semibold text-[#2C1A10]">
                  RatnaSagar Control
                </p>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav aria-label="Admin navigation" className="hidden flex-1 items-center justify-center gap-1.5 xl:flex">
              {NAV_LINKS.map((link) => {
                const Icon = link.icon
                return (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.end}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition-all ${
                        isActive
                          ? 'bg-[#2C1A10] text-[#E8AB37] shadow-sm'
                          : 'text-[#66584D] hover:bg-[#EBE7DC] hover:text-[#2C1A10]'
                      }`
                    }
                  >
                    <Icon size={16} />
                    <span>{link.label}</span>
                  </NavLink>
                )
              })}
            </nav>

            {/* Right Controls */}
            <div className="flex shrink-0 items-center gap-2">
              <Link
                to="/"
                className="hidden h-10 items-center gap-1.5 rounded-full border border-[#D6CEBF] bg-[#EBE7DC] px-4 text-[13.5px] font-semibold text-[#2C1A10] transition-colors hover:border-[#6B3E26] sm:inline-flex"
              >
                <span>View store</span>
                <ExternalLink size={14} />
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="hidden h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#6B3E26]/35 px-4 text-[13.5px] font-semibold text-[#6B3E26] transition-colors hover:bg-[#2C1A10] hover:text-[#E8AB37] md:inline-flex"
              >
                <LogOut size={15} />
                <span>Sign out</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D6CEBF] text-[#2C1A10] hover:bg-[#EBE7DC] xl:hidden"
                aria-label={mobileOpen ? 'Close admin menu' : 'Open admin menu'}
              >
                {mobileOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>

          {/* Mobile Nav */}
          {mobileOpen && (
            <nav
              aria-label="Mobile admin navigation"
              className="grid grid-cols-2 gap-2 border-t border-[#D6CEBF] py-3 sm:grid-cols-3 xl:hidden"
            >
              {NAV_LINKS.map((link) => {
                const Icon = link.icon
                return (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.end}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 rounded-[14px] px-3.5 py-2.5 text-[14px] font-semibold ${
                        isActive
                          ? 'bg-[#2C1A10] text-[#E8AB37]'
                          : 'bg-[#EBE7DC] text-[#2C1A10]'
                      }`
                    }
                  >
                    <Icon size={15} />
                    <span>{link.label}</span>
                  </NavLink>
                )
              })}
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-[14px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px] font-semibold text-[#2C1A10] sm:hidden"
              >
                <ExternalLink size={15} />
                <span>View store</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex cursor-pointer items-center gap-2 rounded-[14px] border border-[#9E2711]/30 bg-[#F4D8CC]/50 px-3.5 py-2.5 text-[14px] font-semibold text-[#9E2711] md:hidden"
              >
                <LogOut size={15} />
                <span>Sign out</span>
              </button>
            </nav>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        <Outlet />
      </main>

      {/* Compact Admin Footer */}
      <footer className="mt-auto border-t border-[#D6CEBF] bg-[#F6F3EC] py-4">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 text-[13px] text-[#66584D] sm:px-6 lg:px-8">
          <span>
            © {new Date().getFullYear()} {SITE_CONFIG.brandName} · Admin Console ({admin?.email})
          </span>
          <span className="rounded-full bg-[#E1EAE0] px-3 py-0.5 text-[12px] font-semibold text-[#234B26]">
            Firebase-Ready Local Store
          </span>
        </div>
      </footer>
    </div>
  )
}
