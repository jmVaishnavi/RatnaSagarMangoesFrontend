import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { AuthProvider } from './context/AuthContext'
import { LocationProvider } from './context/LocationContext'
import { HeatProvider } from './context/HeatContext'
import { CartProvider } from './context/CartContext'
import { PricingProvider } from './context/PricingContext'
import { AdminAuthProvider } from './admin/AdminAuthContext'
import App from './App.jsx'
import './styles/index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionConfig reducedMotion="never">
      <HashRouter>
        <AuthProvider>
          <AdminAuthProvider>
            <LocationProvider>
              <PricingProvider>
                <HeatProvider>
                  <CartProvider>
                    <App />
                  </CartProvider>
                </HeatProvider>
              </PricingProvider>
            </LocationProvider>
          </AdminAuthProvider>
        </AuthProvider>
      </HashRouter>
    </MotionConfig>
  </StrictMode>
)
