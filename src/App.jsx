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

export default function App() {
  const { pathname } = useLocation()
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
