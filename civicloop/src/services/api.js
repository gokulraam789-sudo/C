/**
 * CENTRAL API LAYER (Phase 3): every function calls the Express backend.
 * The function names and results are the same as in Phase 1, so the pages did not need to change.
 */
import { http, subscribe, notifyChange } from '../lib/http';

export { http };

const get = async (url, params) => (await http.get(url, { params })).data;
// Every successful change tells open pages to reload their data.
const send = async (method, url, data) => { const r = await http({ method, url, data }); notifyChange(); return r.data; };

// Photos: the pages hold them as data URLs; the server receives real files and checks them.
async function form(fields, images = []) {
  const f = new FormData();
  Object.entries(fields).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') f.append(k, v); });
  const sources = [];
  for (const [i, img] of images.entries()) {
    const blob = await (await fetch(img.url)).blob();
    const ext = blob.type.includes('png') ? 'png' : blob.type.includes('webp') ? 'webp' : 'jpg';
    f.append('images', blob, `photo-${i}.${ext}`);
    sources.push(img.source === 'camera' ? 'camera' : 'gallery');
  }
  f.append('sources', JSON.stringify(sources));
  return f;
}
const sendForm = async (url, f) => { const r = await http.post(url, f); notifyChange(); return r.data; };

export const api = {
  subscribe,

  // Complaints
  listComplaints: (f = {}) => get('/complaints', f),
  getComplaint: (id) => get(`/complaints/${id}`),
  nearbyComplaints: ({ lat, lng, departmentId, radius, openOnly }) => get('/nearby', { lat, lng, departmentId, radius, openOnly }),
  async createComplaint({ departmentId, title, description, images, location }) {
    return sendForm('/complaints', await form({
      departmentId, title, description, lat: location?.lat, lng: location?.lng, accuracy: location?.accuracy, address: location?.address,
    }, images));
  },
  supportComplaint: (id) => send('post', `/complaints/${id}/support`),

  // Department / admin workflow
  assignComplaint: (id, departmentId, actor, note = '') => send('post', `/complaints/${id}/assign`, { departmentId, note }),
  acceptAssignment: (id, user, days) => send('post', `/complaints/${id}/accept`, { days }),
  rejectAssignment: (id, user, reason) => send('post', `/complaints/${id}/reject`, { reason }),
  startWork: (id) => send('post', `/complaints/${id}/start`),
  addProgressNote: (id, user, note) => send('post', `/complaints/${id}/notes`, { note }),
  async submitResolution(id, user, { note, images }) { return sendForm(`/complaints/${id}/resolution`, await form({ note }, images)); },
  verifyResolution: (id, user, { decision, comment }) => send('post', `/complaints/${id}/verify`, { decision, comment }),

  // Notifications
  getNotifications: () => get('/notifications'),
  markNotificationsRead: (userId, id = null) => send('post', '/notifications/read', { id }),

  // Reference data
  getDepartments: () => get('/departments'),
  saveDepartment: (d) => (d.id ? send('put', `/departments/${d.id}`, d) : send('post', '/departments', d)),
  setDepartmentActive: (id, active) => send('patch', `/departments/${id}/active`, { active }),

  // Users
  getUsers: () => get('/users'),
  setUserActive: (id, active) => send('patch', `/users/${id}/active`, { active }),
  createDepartmentUser: (d) => send('post', '/users/department', d),
  createAdminUser: (actor, d) => send('post', '/users/admin', d),
  getAccountHistory: () => get('/account-history'),
  updateProfile: (id, { name, mobile }) => send('patch', '/me', { name, mobile }),

  // Fake complaints
  reportFake: (id, reason) => send('post', `/complaints/${id}/report-fake`, { reason }),
  getMyFakeReport: (id) => get(`/complaints/${id}/my-fake-report`),
  getFakeReports: () => get('/fake-reports'),
  reviewFakeReport: (id, decision, note) => send('post', `/fake-reports/${id}/review`, { decision, note }),

  // Settings, statistics, department "Nearby Complaints"
  getSettings: () => get('/settings'),
  saveSettings: ({ duplicateRadius }) => send('put', '/settings', { duplicateRadius }),
  getNearbyGroups: () => get('/department/nearby-groups'),
  getAdminStats: () => get('/stats/admin'),
  getDepartmentStats: () => get('/stats/department'),
  getPublicStats: () => get('/public/stats'),
  getPublicComplaints: () => get('/public/complaints'),

  // Not available with the real database (kept so older pages do not crash)
  resetDemo: () => Promise.reject(new Error('Resetting demo data is not available with the real database.')),
  getDuplicateGroups: () => Promise.resolve([]),
  setGroupPrimary: () => Promise.resolve(true),
  detachFromGroup: () => Promise.resolve(true),
  linkComplaints: () => Promise.reject(new Error('Duplicate groups are not used any more.')),
};
