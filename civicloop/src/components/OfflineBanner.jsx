import { useEffect, useState } from 'react';

/** Shows "You are offline." at the top of the screen whenever the device has no connection. */
export default function OfflineBanner() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);
  if (online) return null;
  return <div role="alert" className="fixed inset-x-0 top-0 z-[60] bg-red-700 px-4 py-2 text-center text-sm font-bold text-white">You are offline.</div>;
}
