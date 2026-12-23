import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

const DISMISSED = 'civicloop-install-dismissed';
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;

/**
 * Android / Chrome / Edge: shows an "Install app" button (uses the browser's beforeinstallprompt).
 * iPhone / iPad (Safari): shows how to use "Add to Home Screen".
 * Hidden once the app is installed or after the person closes it.
 */
export default function InstallPrompt() {
  const [event, setEvent] = useState(null);
  const [hidden, setHidden] = useState(() => isStandalone() || localStorage.getItem(DISMISSED) === '1');

  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setEvent(e); };
    const onInstalled = () => { setEvent(null); setHidden(true); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);

  const close = () => { localStorage.setItem(DISMISSED, '1'); setHidden(true); };
  const install = async () => { event.prompt(); await event.userChoice; setEvent(null); };

  if (hidden || (!event && !isIos())) return null;
  return (
    <div className="fixed bottom-20 right-3 z-50 flex max-w-xs items-start gap-3 rounded border border-gray-300 bg-white p-3 text-sm shadow md:bottom-4" role="region" aria-label="Install CivicLoop">
      <Download size={20} className="mt-0.5 shrink-0 text-navy" aria-hidden="true" />
      <div className="space-y-2">
        <p className="font-bold">Install CivicLoop on this device</p>
        {event
          ? <button type="button" className="btn btn-primary" onClick={install}>Install app</button>
          : <p>Tap the <b>Share</b> button in Safari, then choose <b>Add to Home Screen</b>.</p>}
      </div>
      <button type="button" className="flex h-8 w-8 shrink-0 items-center justify-center" aria-label="Close" onClick={close}><X size={16} aria-hidden="true" /></button>
    </div>
  );
}
