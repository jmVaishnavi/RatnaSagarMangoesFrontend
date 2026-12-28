import { createContext, useCallback, useContext, useState } from 'react'
import { authService } from '../services/firebaseService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authService.getSession())

  const signup = useCallback(async ({ name, email, password }) => {
    const res = await authService.signup({ name, email, password })
    if (res.ok) setUser(res.user)
    return res
  }, [])

  const login = useCallback(async ({ email, password }) => {
    const res = await authService.login({ email, password })
    if (res.ok) setUser(res.user)
    return res
  }, [])

  const logout = useCallback(async () => {
    await authService.logout()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
