import { createContext, useContext, useEffect, useState } from 'react';
import { auth } from '../services/auth';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => { auth.restore().then(setUser).finally(() => setReady(true)); }, []);
  if (!ready) return <p className="p-6 text-sm text-gray-600" role="status">Loading CivicLoop…</p>;
  const value = {
    user,
    async login(email, password) { const u = await auth.login(email, password); setUser(u); return u; },
    async register(data) { const u = await auth.register(data); setUser(u); return u; },
    logout() { auth.logout(); setUser(null); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
