// Reverse geocoding via Nominatim. Cached, and limited to ~1 request per second.
const cache = new Map();
let last = 0;
let chain = Promise.resolve();

export function reverseGeocode(lat, lng) {
  const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  if (cache.has(key)) return Promise.resolve(cache.get(key));
  const job = chain.then(async () => {
    const wait = Math.max(0, 1100 - (Date.now() - last));
    if (wait) await new Promise((r) => setTimeout(r, wait));
    last = Date.now();
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=en&lat=${lat}&lon=${lng}`
    );
    if (!res.ok) throw new Error('Address lookup failed');
    const data = await res.json();
    const address = data.display_name || '';
    cache.set(key, address);
    return address;
  });
  chain = job.catch(() => {});
  return job;
}
