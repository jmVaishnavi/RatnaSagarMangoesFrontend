import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  locationsService,
  serviceAreasService,
  shippingService,
  STORE_UPDATE_EVENT,
} from '../services/firebaseService'
import {
  checkLiveServiceArea,
  fetchActiveLocations,
  fetchLiveLocationCatalogue,
} from '../services/firestore/catalogueApi'
import { isFirebaseConfigured } from '../firebase/client'

const LOCATION_KEY = 'kh_location_v1'
const PINCODE_KEY = 'kh_pincode_v1'
const LocationContext = createContext(null)

export function LocationProvider({ children }) {
  const fbActive = isFirebaseConfigured()
  const [locations, setLocations] = useState(() => locationsService.getAll())
  const [usingLiveLocations, setUsingLiveLocations] = useState(false)
  const [liveCatalogue, setLiveCatalogue] = useState([])
  const [liveCatalogueLoading, setLiveCatalogueLoading] = useState(false)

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

  const refreshLocal = useCallback(() => {
    if (!usingLiveLocations) setLocations(locationsService.getAll())
    setShippingMap(shippingService.getAll())
  }, [usingLiveLocations])

  const refreshLiveCatalogue = useCallback(async (overrideLocId) => {
    if (!fbActive) return
    const res = await fetchActiveLocations()
    if (res.ok && res.locations.length > 0) {
      setLocations(res.locations)
      setUsingLiveLocations(true)
      const targetLoc =
        overrideLocId ||
        (district === 'Other' || res.locations.some((l) => l.id === district)
          ? district
          : res.locations[0].id)
      if (targetLoc !== district) setDistrictState(targetLoc)
      if (targetLoc && targetLoc !== 'Other') {
        setLiveCatalogueLoading(true)
        const catRes = await fetchLiveLocationCatalogue(targetLoc)
        if (catRes.ok) setLiveCatalogue(catRes.items || [])
        setLiveCatalogueLoading(false)
      }
    }
  }, [fbActive, district])

  // Load live active locations from Firestore once configured & refresh on admin updates
  useEffect(() => {
    if (!fbActive) return
    let active = true
    ;(async () => {
      const res = await fetchActiveLocations()
      if (!active) return
      if (res.ok && res.locations.length > 0) {
        setLocations(res.locations)
        setUsingLiveLocations(true)
        setDistrictState((cur) => {
          if (cur === 'Other' || res.locations.some((l) => l.id === cur)) return cur
          return res.locations[0].id
        })
      }
    })()
    const onLiveRefresh = () => {
      refreshLiveCatalogue()
    }
    window.addEventListener('rs-live-refresh', onLiveRefresh)
    window.addEventListener('focus', onLiveRefresh)
    return () => {
      active = false
      window.removeEventListener('rs-live-refresh', onLiveRefresh)
      window.removeEventListener('focus', onLiveRefresh)
    }
  }, [fbActive, refreshLiveCatalogue])

  // Load live active location catalogue whenever active location changes
  useEffect(() => {
    if (!fbActive || !usingLiveLocations || !district || district === 'Other') {
      setLiveCatalogue([])
      return
    }
    let active = true
    setLiveCatalogueLoading(true)
    ;(async () => {
      const res = await fetchLiveLocationCatalogue(district)
      if (!active) return
      if (res.ok) setLiveCatalogue(res.items || [])
      else setLiveCatalogue([])
      setLiveCatalogueLoading(false)
    })()
    return () => {
      active = false
    }
  }, [fbActive, usingLiveLocations, district])

  useEffect(() => {
    const onStorage = (e) => {
      if (!e.key || e.key === 'rs_locations_v2' || e.key === 'rs_shipping_rules_v2' || e.key === 'rs_service_areas_v2') {
        refreshLocal()
      }
    }
    window.addEventListener(STORE_UPDATE_EVENT, refreshLocal)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(STORE_UPDATE_EVENT, refreshLocal)
      window.removeEventListener('storage', onStorage)
    }
  }, [refreshLocal])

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

  // Sync check (legacy callers)
  const checkPincode = useCallback((rawPin) => {
    return serviceAreasService.checkPincode(rawPin)
  }, [])

  // Async live check against `serviceAreas/{pincode}` with graceful fallback if unseeded
  const checkPincodeAsync = useCallback(
    async (rawPin) => {
      if (fbActive && usingLiveLocations) {
        return checkLiveServiceArea(rawPin)
      }
      return serviceAreasService.checkPincode(rawPin)
    },
    [fbActive, usingLiveLocations]
  )

  const getLocationName = useCallback(
    (idOrName) => {
      if (!idOrName) return ''
      if (idOrName === 'Other') return 'Other city'
      const match =
        locations.find((l) => l.id === idOrName) ||
        locations.find((l) => String(l.name || '').toLowerCase() === String(idOrName).toLowerCase())
      return match?.name || idOrName
    },
    [locations]
  )

  const districtName = district === 'Other' ? 'Other city' : getLocationName(district)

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
        usingLiveLocations,
        liveCatalogue,
        liveCatalogueLoading,
        refreshLiveCatalogue,
        district,
        districtName,
        getLocationName,
        setDistrict,
        pincode,
        setPincode,
        checkPincode,
        checkPincodeAsync,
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
