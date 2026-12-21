import { useEffect, useState } from 'react';
import { api } from '../services/api';

/** Runs an API call, and runs it again whenever the data changes (our "realtime"). Has a manual refresh. */
export function useApi(fn, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => api.subscribe(() => setTick((t) => t + 1)), []);
  useEffect(() => {
    let live = true;
    Promise.resolve(fn())
      .then((d) => { if (live) { setData(d); setError(''); setLoading(false); } })
      .catch((e) => { if (live) { setError(e.message); setLoading(false); } });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data, error, loading, refresh: () => setTick((t) => t + 1) };
}
