import { useEffect } from 'react'
import OneSignal from 'react-onesignal'
import AppRouter from './router/AppRouter'

function App() {
  useEffect(() => {
    if (window.OneSignalInitialized) return;
    window.OneSignalInitialized = true;

    const initOneSignal = async () => {
      try {
        await OneSignal.init({
          appId: '283d942c-eb11-45ce-8524-2cde642e8a5e',
          allowLocalhostAsSecureOrigin: true
        });
        
        // Force the browser to ask the user for notification permissions
        OneSignal.Slidedown.promptPush();

        // Safely link the user to the browser ONLY AFTER initialization completes
        const savedUser = localStorage.getItem('user');
        if (savedUser) {
          const u = JSON.parse(savedUser);
          const id = u.userId || u._id || u.id;
          if (id) {
            await OneSignal.login(String(id));
            OneSignal.User.addTags({ orgId: u.orgId, role: u.role });
          }
        }
      } catch (err) {
        // Ignore the "already initialized" error that happens in React StrictMode
        if (err.message !== 'SDK already initialized') {
          console.warn('OneSignal init error:', err);
        }
      }
    };
    
    initOneSignal();
  }, [])

  return <AppRouter />
}

export default App