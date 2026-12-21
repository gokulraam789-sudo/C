import axios from 'axios';
import { supabase } from './supabase';

// ---------- one Axios instance for the Express API: adds the login token to every call ----------
export const http = axios.create({ baseURL: `${import.meta.env.VITE_API_URL || ''}/api`, timeout: 20000 });

http.interceptors.request.use(async (config) => {
  const { data } = await supabase.auth.getSession();
  if (data.session) config.headers.Authorization = `Bearer ${data.session.access_token}`;
  return config;
});

http.interceptors.response.use((r) => r, async (err) => {
  const code = err.response?.data?.code;
  if (code === 'ACCOUNT_DEACTIVATED' || code === 'BAD_TOKEN') {            // removed or expired: sign out
    await supabase.auth.signOut();
    if (!window.location.pathname.startsWith('/login')) window.location.assign('/login');
  }
  const message = err.response?.data?.error
    || (err.code === 'ERR_NETWORK' ? 'Cannot reach the server. Please check your connection and try again.' : err.message);
  return Promise.reject(new Error(message));
});

// ---------- "live" updates: pages re-load their data when something changes ----------
const listeners = new Set();
export const subscribe = (cb) => { listeners.add(cb); return () => listeners.delete(cb); };
export const notifyChange = () => listeners.forEach((cb) => cb());

// Fallback if Realtime is disconnected: refresh every 30 seconds while the tab is visible.
setInterval(() => { if (document.visibilityState === 'visible' && listeners.size) notifyChange(); }, 30000);

// Supabase Realtime: the database tells the browser when rows change (only rows this user may read).
let channel = null; let timer = null;
const soon = () => { clearTimeout(timer); timer = setTimeout(notifyChange, 400); };
export function startRealtime() {
  if (channel) return;
  try {
    channel = supabase.channel('civicloop-live');
    ['complaints', 'complaint_updates', 'complaint_status_history', 'notifications', 'fake_reports'].forEach((table) => {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, soon);
    });
    channel.subscribe();
  } catch { channel = null; }
}
export function stopRealtime() {
  if (channel) { supabase.removeChannel(channel); channel = null; }
}
