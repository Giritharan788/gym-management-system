import { useState, useEffect } from 'react';
import OneSignal from 'react-onesignal';
import { BellRing } from 'lucide-react';

export default function PushNotificationBanner() {
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    // Only show if the browser supports notifications AND permission is not yet granted
    if (typeof window !== 'undefined' && window.Notification && Notification.permission !== 'granted') {
      setShowBanner(true);
    }
  }, []);

  const handleEnable = async () => {
    // If already granted (e.g. user allowed it some other way), just hide
    if (Notification.permission === 'granted') {
      setShowBanner(false);
      return;
    }

    try {
      // Use the native browser API directly — this is the most reliable way
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setShowBanner(false);
      }
    } catch (err) {
      console.warn('Notification permission error:', err);
    }
  };

  if (!showBanner) return null;

  return (
    <div 
      className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md border-b z-40 relative"
      style={{ backgroundColor: '#2563eb', borderColor: '#1d4ed8' }}
    >
      <div className="flex items-center gap-3 text-white">
        <BellRing size={20} className="animate-pulse" />
        <p className="text-sm font-medium">
          You are missing out on real-time alerts from your trainer! Enable push notifications to stay updated instantly.
        </p>
      </div>
      <div className="flex items-center self-end sm:self-auto">
        <button 
          onClick={handleEnable}
          className="bg-white text-blue-700 px-4 py-1.5 rounded-lg text-sm font-bold shadow-sm hover:bg-gray-100 transition-all cursor-pointer active:scale-95 hover:shadow-md"
        >
          Enable Push Alerts
        </button>
      </div>
    </div>
  );
}
