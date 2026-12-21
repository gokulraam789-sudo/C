// Tiny in-browser store standing in for the database in Phase 1.
// It saves to localStorage and notifies subscribers, which also mimics "realtime" updates (even across tabs).
import { buildSeed } from './demoData';

const KEY = 'civicloop-demo-v9';
const listeners = new Set();

function load() {
  try {
    const raw = typeof localStorage !== 'undefined' && localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore corrupted data */ }
  return buildSeed();
}

let state = load();
const persist = () => {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full: keep in memory */ }
};
const notifyAll = () => listeners.forEach((l) => l());

export const getState = () => state;
export function update(fn) {
  const next = structuredClone(state);
  fn(next);
  state = next;
  persist();
  notifyAll();
}
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function resetState() {
  state = buildSeed();
  persist();
  notifyAll();
}
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) { state = load(); notifyAll(); }
  });
}
