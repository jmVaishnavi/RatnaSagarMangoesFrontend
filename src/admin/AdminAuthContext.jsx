import { createContext, useCallback, useContext, useState } from 'react'
import { adminAuthService } from '../services/firebaseService'

const AdminAuthContext = createContext(null)

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => adminAuthService.getSession())

  const login = useCallback(async ({ email, password }) => {
    const res = await adminAuthService.login({ email, password })
    if (res.ok) setAdmin(res.admin)
    return res
  }, [])

  const logout = useCallback(async () => {
    await adminAuthService.logout()
    setAdmin(null)
  }, [])

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        isAdminAuthenticated: Boolean(admin),
        login,
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  )
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext)
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider')
  return ctx
}
