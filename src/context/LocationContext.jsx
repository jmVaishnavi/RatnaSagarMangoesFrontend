import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { SITE_CONFIG } from '../config/siteConfig'

const LOCATION_KEY = 'kh_location_v1'
const LocationContext = createContext(null)

export function LocationProvider({ children }) {
  const [district, setDistrictState] = useState(() => {
    try {
      return localStorage.getItem(LOCATION_KEY) || 'Pune'
    } catch {
      return 'Pune'
    }
  })
  const [customCity, setCustomCity] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(LOCATION_KEY, district)
    } catch {
      // Ignore
    }
  }, [district])

  const setDistrict = useCallback((next) => {
    setDistrictState(next)
  }, [])

  const isServiceable = SITE_CONFIG.serviceableDistricts.includes(district)

  return (
    <LocationContext.Provider
      value={{
        district,
        setDistrict,
        customCity,
        setCustomCity,
        isServiceable,
        pickerOpen,
        openPicker: () => setPickerOpen(true),
        closePicker: () => setPickerOpen(false),
        supportedDistricts: SITE_CONFIG.serviceableDistricts,
      }}
    >
      {children}
    </LocationContext.Provider>
  )
}

export function useLocationContext() {
  const ctx = useContext(LocationContext)
  if (!ctx) throw new Error('useLocationContext must be used inside LocationProvider')
  return ctx
}
