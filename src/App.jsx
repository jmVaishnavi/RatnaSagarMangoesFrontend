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
import InfoPage from './pages/InfoPage'

export default function App() {
  const { pathname } = useLocation()

  return (
    <div className="flex min-h-screen flex-col bg-[#EBE7DC] text-[#2C1A10]">
      <ScrollToTop />
      <ScrollProgressBar />
      <Navbar />
      {/* Elevated bottom-curved page curtain: glides smoothly off the dark Footer on every page */}
      <div className="relative flex flex-1 flex-col bg-[#2C1A10]">
        <main className="relative z-[31] flex-1 rounded-b-[32px] bg-[#EBE7DC] shadow-[0_32px_72px_rgba(18,9,4,0.42)] md:rounded-b-[52px]">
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
      </div>
      <Footer />
      <CartDrawer />
      <LocationModal />
    </div>
  )
}
