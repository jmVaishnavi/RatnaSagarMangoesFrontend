import { createContext, useContext, useState } from 'react'

const HeatContext = createContext(null)

export function HeatProvider({ children }) {
  const [heatLevel, setHeatLevel] = useState('street') // 'mild' | 'street' | 'fire'

  return (
    <HeatContext.Provider value={{ heatLevel, setHeatLevel }}>
      {children}
    </HeatContext.Provider>
  )
}

export function useHeat() {
  const ctx = useContext(HeatContext)
  if (!ctx) throw new Error('useHeat must be used within HeatProvider')
  return ctx
}
