import { createContext, useContext, useState } from 'react'

const PlatformAuthContext = createContext(null)

export function PlatformAuthProvider({ children }) {
  const [token, setToken] = useState(
    () => localStorage.getItem('platformAccessToken')
  )
  const [admin, setAdmin] = useState(() => {
    const saved = localStorage.getItem('platformAdmin')
    return saved ? JSON.parse(saved) : null
  })

  const platformLogin = (adminData, accessToken) => {
    setAdmin(adminData)
    setToken(accessToken)
    localStorage.setItem('platformAccessToken', accessToken)
    localStorage.setItem('platformAdmin', JSON.stringify(adminData))
  }

  const platformLogout = () => {
    setAdmin(null)
    setToken(null)
    localStorage.removeItem('platformAccessToken')
    localStorage.removeItem('platformAdmin')
  }

  return (
    <PlatformAuthContext.Provider value={{ admin, token, platformLogin, platformLogout }}>
      {children}
    </PlatformAuthContext.Provider>
  )
}

export function usePlatformAuth() {
  const ctx = useContext(PlatformAuthContext)
  if (!ctx) throw new Error('usePlatformAuth must be used within PlatformAuthProvider')
  return ctx
}
