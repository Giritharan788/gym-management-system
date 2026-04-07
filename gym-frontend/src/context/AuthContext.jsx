import { createContext, useContext, useState, useEffect } from 'react'
import OneSignal from 'react-onesignal'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('accessToken'))
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('user')
    return savedUser ? JSON.parse(savedUser) : null
  })

  const login = (userData, accessToken) => {
    setUser(userData)
    setToken(accessToken)
    localStorage.setItem('accessToken', accessToken)
    localStorage.setItem('user', JSON.stringify(userData))

    // Link browser to this user for push notifications
    try {
      const id = userData.userId || userData._id || userData.id;
      if (id) {
        OneSignal.login(String(id));
        OneSignal.User.addTags({
          orgId: userData.orgId,
          role: userData.role
        });
      }
    } catch (err) {
      console.warn('OneSignal login error:', err);
    }
  }

  const logout = () => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('accessToken')
    localStorage.removeItem('user')

    // Detach browser from user
    try {
      OneSignal.logout()
    } catch (err) {
      console.warn('OneSignal logout error:', err)
    }
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}