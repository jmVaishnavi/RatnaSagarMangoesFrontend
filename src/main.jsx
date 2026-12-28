import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { AuthProvider } from './context/AuthContext'
import { LocationProvider } from './context/LocationContext'
import { HeatProvider } from './context/HeatContext'
import { CartProvider } from './context/CartContext'
import App from './App.jsx'
import './styles/index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionConfig reducedMotion="never">
      <BrowserRouter>
        <AuthProvider>
          <LocationProvider>
            <HeatProvider>
              <CartProvider>
                <App />
              </CartProvider>
            </HeatProvider>
          </LocationProvider>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  </StrictMode>
)
