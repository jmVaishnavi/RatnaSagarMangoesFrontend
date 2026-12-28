import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  locationsService,
  serviceAreasService,
  shippingService,
  STORE_UPDATE_EVENT,
} from '../services/firebaseService'

const LOCATION_KEY = 'kh_location_v1'
const PINCODE_KEY = 'kh_pincode_v1'
const LocationContext = createContext(null)

export function LocationProvider({ children }) {
  const [locations, setLocations] = useState(() => locationsService.getAll())
  const [district, setDistrictState] = useState(() => {
    try {
      return localStorage.getItem(LOCATION_KEY) || 'Pune'
    } catch {
      return 'Pune'
    }
  })
  const [pincode, setPincodeState] = useState(() => {
    try {
      return localStorage.getItem(PINCODE_KEY) || ''
    } catch {
      return ''
    }
  })
  const [customCity, setCustomCity] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [shippingMap, setShippingMap] = useState(() => shippingService.getAll())

  const refresh = useCallback(() => {
    setLocations(locationsService.getAll())
    setShippingMap(shippingService.getAll())
  }, [])

  useEffect(() => {
    const onStorage = (e) => {
      if (!e.key || e.key === 'rs_locations_v2' || e.key === 'rs_shipping_rules_v2' || e.key === 'rs_service_areas_v2') {
        refresh()
      }
    }
    window.addEventListener(STORE_UPDATE_EVENT, refresh)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(STORE_UPDATE_EVENT, refresh)
      window.removeEventListener('storage', onStorage)
    }
  }, [refresh])

  useEffect(() => {
    try {
      localStorage.setItem(LOCATION_KEY, district)
    } catch {
      // Ignore
    }
  }, [district])

  useEffect(() => {
    try {
      if (pincode) localStorage.setItem(PINCODE_KEY, pincode)
      else localStorage.removeItem(PINCODE_KEY)
    } catch {
      // Ignore
    }
  }, [pincode])

  const activeLocations = useMemo(
    () => locations.filter((l) => l.isActive !== false),
    [locations]
  )

  const supportedDistricts = useMemo(
    () => activeLocations.map((l) => l.id),
    [activeLocations]
  )

  const setDistrict = useCallback((next) => {
    setDistrictState(next)
  }, [])

  const setPincode = useCallback((pin) => {
    setPincodeState(String(pin || '').replace(/\D/g, '').slice(0, 6))
  }, [])

  const checkPincode = useCallback((rawPin) => {
    return serviceAreasService.checkPincode(rawPin)
  }, [])

  const isServiceable = supportedDistricts.includes(district)

  const shippingRule = useMemo(
    () =>
      shippingMap[district] || {
        locationId: district,
        flatFee: 0,
        freeShippingThreshold: 0,
        isActive: false,
      },
    [shippingMap, district]
  )

  return (
    <LocationContext.Provider
      value={{
        locations,
        activeLocations,
        district,
        setDistrict,
        pincode,
        setPincode,
        checkPincode,
        customCity,
        setCustomCity,
        isServiceable,
        shippingRule,
        pickerOpen,
        openPicker: () => setPickerOpen(true),
        closePicker: () => setPickerOpen(false),
        supportedDistricts,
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
