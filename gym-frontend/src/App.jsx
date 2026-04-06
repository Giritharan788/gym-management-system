import { useEffect } from 'react'
import OneSignal from 'react-onesignal'
import AppRouter from './router/AppRouter'

function App() {
  useEffect(() => {
    OneSignal.init({
      appId: '283d942c-eb11-45ce-8524-2cde642e8a5e',
      allowLocalhostAsSecureOrigin: true,
      autoResubscribe: true
    }).catch(err => console.warn('OneSignal init error:', err))
  }, [])

  return <AppRouter />
}

export default App