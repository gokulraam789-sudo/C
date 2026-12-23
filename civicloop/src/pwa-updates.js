// Asks the browser to look for a new version every hour and whenever the app comes back to the screen,
// so an installed app that stays open in the background still updates. It never reloads the page.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.ready.then((reg) => {
    const check = () => { if (navigator.onLine) reg.update().catch(() => {}); };
    setInterval(check, 60 * 60 * 1000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  });
}
