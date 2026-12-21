/**
 * AUTHENTICATION LAYER (Phase 3): real Supabase Auth.
 * Email confirmation is off for the initial build; email OTP comes in a later version.
 */
import { supabase } from '../lib/supabase';
import { http, startRealtime, stopRealtime } from '../lib/http';

const loadProfile = async () => {
  const { data } = await http.get('/me');          // the server checks the token and rejects deactivated accounts
  startRealtime();
  return data;
};

export const auth = {
  /** Called once when the app opens: restores the saved login, if any. */
  async restore() {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return null;
    try { return await loadProfile(); } catch { await supabase.auth.signOut(); return null; }
  },
  async login(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email: (email || '').trim(), password });
    if (error) throw new Error(/invalid login|credentials/i.test(error.message) ? 'Incorrect email or password.' : error.message);
    try { return await loadProfile(); } catch (e) { await supabase.auth.signOut(); throw e; }
  },
  async register({ name, mobile, email, password }) {
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { name: name.trim(), mobile } } });
    if (error) throw new Error(/already/i.test(error.message) ? 'An account with this email already exists.' : error.message);
    if (!data.session) throw new Error('Your account was created. Please confirm your email address, then log in.');
    return loadProfile();
  },
  async logout() { stopRealtime(); await supabase.auth.signOut(); },
};
