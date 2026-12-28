import { lazy, Suspense } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import CartDrawer from './components/CartDrawer'
import LocationModal from './components/LocationModal'
import ScrollToTop from './components/ScrollToTop'
import { PageTransition, ScrollProgressBar } from './components/MotionPrimitives'

import Home from './pages/Home'
import Shop from './pages/Shop'
import ProductDetails from './pages/ProductDetails'
import OurStory from './pages/OurStory'
import Contact from './pages/Contact'
import Auth from './pages/Auth'
import Checkout from './pages/Checkout'
import Orders from './pages/Orders'
import Profile from './pages/Profile'
import InfoPage from './pages/InfoPage'

// Code-split Admin Console: customers never download admin JS bundles
const AdminLayout = lazy(() => import('./admin/AdminLayout'))
const AdminLoginPage = lazy(() => import('./admin/AdminLoginPage'))
const AdminOverviewPage = lazy(() => import('./admin/OverviewPage'))
const AdminAnalyticsPage = lazy(() => import('./admin/AnalyticsPage'))
const AdminOrdersPage = lazy(() => import('./admin/OrdersPage'))
const AdminPricingPage = lazy(() => import('./admin/PricingPage'))
const AdminEnquiriesPage = lazy(() => import('./admin/EnquiriesPage'))
const AdminExportsPage = lazy(() => import('./admin/ExportsPage'))
const AdminInventoryPage = lazy(() => import('./admin/InventoryPage'))
const AdminCataloguePage = lazy(() => import('./admin/CataloguePage'))
const AdminLocationsPage = lazy(() => import('./admin/LocationsPage'))
const AdminBulkUpdatePage = lazy(() => import('./admin/BulkUpdatePage'))
const AdminSettingsAuditPage = lazy(() => import('./admin/SettingsAuditPage'))

function AdminLoadingFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#EBE7DC] text-[#2C1A10]">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#D6CEBF] border-t-[#E8AB37]" />
        <p className="text-[14px] font-semibold text-[#6B3E26]">Loading console...</p>
      </div>
    </div>
  )
}

export default function App() {
  const { pathname } = useLocation()
  const isAdminRoute = pathname.startsWith('/admin')

  // Standalone lazy-loaded Admin Console (separate header, footer & auth session)
  if (isAdminRoute) {
    return (
      <>
        <ScrollToTop />
        <Suspense fallback={<AdminLoadingFallback />}>
          <Routes>
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="inventory" element={<AdminInventoryPage />} />
              <Route path="catalogue" element={<AdminCataloguePage />} />
              <Route path="pricing" element={<AdminPricingPage />} />
              <Route path="bulk-update" element={<AdminBulkUpdatePage />} />
              <Route path="locations" element={<AdminLocationsPage />} />
              <Route path="enquiries" element={<AdminEnquiriesPage />} />
              <Route path="exports" element={<AdminExportsPage />} />
              <Route path="settings" element={<AdminSettingsAuditPage />} />
            </Route>
            <Route path="*" element={<AdminLoginPage />} />
          </Routes>
        </Suspense>
      </>
    )
  }

  const hasInlineFooter =
    pathname === '/' ||
    pathname.startsWith('/shop') ||
    pathname === '/story' ||
    pathname === '/contact' ||
    ![
      '/login',
      '/signup',
      '/checkout',
      '/orders',
      '/profile',
      '/shipping-and-returns',
      '/connect-your-store',
      '/style-guide',
      '/privacy',
      '/terms',
    ].includes(pathname)

  return (
    <div className="flex min-h-screen flex-col bg-[#EBE7DC] text-[#2C1A10]">
      <ScrollToTop />
      <ScrollProgressBar />
      <Navbar />
      <main className="flex-1 bg-[#EBE7DC]">
        <PageTransition key={pathname}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/shop/:slug" element={<ProductDetails />} />
            <Route path="/story" element={<OurStory />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/login" element={<Auth initialMode="login" />} />
            <Route path="/signup" element={<Auth initialMode="signup" />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/profile" element={<Profile />} />
            <Route
              path="/shipping-and-returns"
              element={<InfoPage page="shipping" />}
            />
            <Route
              path="/connect-your-store"
              element={<InfoPage page="connect" />}
            />
            <Route path="/style-guide" element={<InfoPage page="style" />} />
            <Route path="/privacy" element={<InfoPage page="privacy" />} />
            <Route path="/terms" element={<InfoPage page="terms" />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </PageTransition>
      </main>
      {!hasInlineFooter && (
        <div
          id="glide-footer"
          className="relative z-[40] border-t border-[#E8AB37]/30 bg-[#2C1A10] shadow-[0_-18px_46px_rgba(20,10,5,0.28)]"
        >
          <Footer />
        </div>
      )}
      <CartDrawer />
      <LocationModal />
    </div>
  )
}
