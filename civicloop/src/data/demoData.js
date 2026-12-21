// Demo data for Phase 1. In Phase 2 this moves into Supabase seed scripts.
import { DAY, HOUR } from '../utils/helpers';

export const DEMO_PASSWORD = 'demo1234';

// Demo only: which department each kind of demo complaint was sent to by the citizen who reported it.
const CAT_DEPT = { road: 'd-roads', garbage: 'd-waste', water: 'd-water', drainage: 'd-water', light: 'd-lights' };

// Demo only: the number of days each demo department "promised" when it accepted a complaint.
const DEMO_PROMISE = { road: 7, garbage: 3, water: 4, drainage: 5, light: 3 };

const DEPARTMENTS = [
    { id: 'd-roads', name: 'Roads & Highways Department', code: 'ROADS', email: 'roads@civicloop.demo', acceptDays: 5, active: true },
  { id: 'd-waste', name: 'Solid Waste Management', code: 'WASTE', email: 'waste@civicloop.demo', acceptDays: 7, active: true },
  { id: 'd-water', name: 'Water Supply & Sewerage', code: 'WATER', email: 'water@civicloop.demo', acceptDays: 3, active: true },
  { id: 'd-lights', name: 'Street Lighting Department', code: 'LIGHTS', email: 'lights@civicloop.demo', acceptDays: 3, active: true },
];

const u = (id, name, email, mobile, role, departmentId = null) => ({
  id, name, email, mobile, role, departmentId, active: true, password: DEMO_PASSWORD, createdAt: new Date(Date.now() - 90 * DAY).toISOString(),
});
const USERS = [
  u('u-tharika', 'tharika', 'tharika@civicloop.demo', '9840012345', 'citizen'),
  u('u-arjun', 'Arjun Krishnan', 'arjun@civicloop.demo', '9841123456', 'citizen'),
  u('u-meena', 'Meena Subramanian', 'meena@civicloop.demo', '9840234567', 'citizen'),
  u('u-karthik', 'Karthik Velu', 'karthik@civicloop.demo', '9962345678', 'citizen'),
  u('u-fatima', 'Fatima Sheikh', 'fatima@civicloop.demo', '9884456789', 'citizen'),
  u('u-roads', 'Roads Dept Officer', 'roads@civicloop.demo', '9444000001', 'department', 'd-roads'),
  u('u-waste', 'Waste Mgmt Officer', 'waste@civicloop.demo', '9444000002', 'department', 'd-waste'),
  u('u-water', 'Water Dept Officer', 'water@civicloop.demo', '9444000003', 'department', 'd-water'),
  u('u-lights', 'Lighting Dept Officer', 'lights@civicloop.demo', '9444000004', 'department', 'd-lights'),
  u('u-admin', 'CivicLoop Administrator', 'admin@civicloop.demo', '9444000000', 'admin'),
];
const CITIZENS = USERS.slice(0, 5);

const LOCS = {
  tnagar: ['T. Nagar', 13.0418, 80.2341], adyar: ['Adyar', 13.0067, 80.2575], velachery: ['Velachery', 12.9815, 80.218],
  annanagar: ['Anna Nagar', 13.085, 80.2101], mylapore: ['Mylapore', 13.0368, 80.2676], tambaram: ['Tambaram', 12.9249, 80.1],
  guindy: ['Guindy', 13.0067, 80.2206], besant: ['Besant Nagar', 13.0002, 80.2668], perambur: ['Perambur', 13.1143, 80.2329],
  kodambakkam: ['Kodambakkam', 13.0521, 80.2255], porur: ['Porur', 13.0382, 80.1565], egmore: ['Egmore', 13.0732, 80.2609],
};

const DESC = {
  road: 'The road surface is badly damaged and is a hazard for two-wheelers and pedestrians, especially at night.',
  garbage: 'Garbage has been piling up for days and is attracting stray animals. The smell is affecting nearby residents.',
  water: 'Drinking water is leaking continuously from the pipeline and flowing onto the road.',
  drainage: 'The drain is blocked and dirty water is overflowing onto the street after even light rain.',
  light: 'The streetlights are not working, which makes the stretch unsafe after dark.',
};

// [kind, title, locality, offset, status, daysAgo, citizenIdx, daysToResolution, options]
const SPECS = [
  ['road', 'Deep pothole at Usman Road junction', 'tnagar', [0, 0], 'Resolved', 40, 0, 6],
  ['road', 'Road caved in after rains near bus stop', 'guindy', [1, 0], 'Resolved', 38, 1, 9],
  ['garbage', 'Overflowing bins behind the market', 'mylapore', [0, 0], 'Resolved', 36, 2, 2],
  ['water', 'Pipeline leak flooding the side lane', 'adyar', [0, 0], 'Resolved', 34, 3, 3],
  ['light', 'Streetlights off along 3rd Main Road', 'annanagar', [0, 0], 'Resolved', 32, 4, 2],
  ['drainage', 'Blocked storm drain near the school', 'velachery', [0, 0], 'Resolved', 30, 0, 4],
  ['garbage', 'Uncleared garbage heap on service road', 'porur', [0, 0], 'Resolved', 28, 1, 5],
  ['road', 'Broken tar surface on arterial road', 'tambaram', [0, 0], 'Resolved', 27, 2, 5, { prior: true }],
  ['road', 'Pothole cluster outside metro station', 'tnagar', [3, 3], 'Reopened', 20, 3, 6],
  ['garbage', 'Construction debris dumped on footpath', 'kodambakkam', [0, 0], 'Reopened', 18, 4, 3],
  ['water', 'Contaminated water in household taps', 'perambur', [0, 0], 'Reopened', 16, 0, 4],
  ['light', 'Dark stretch with broken pole lights', 'besant', [0, 0], 'In Progress', 15, 1, 0, { d: 12 }],
  ['road', 'Missing manhole cover near bus depot', 'egmore', [0, 0], 'In Progress', 12, 2],
  ['garbage', 'Garbage being burned near apartments', 'velachery', [1, 1], 'In Progress', 11, 3, 0, { g: 'DG-002', d: 15 }],
  ['drainage', 'Sewage overflow onto the road', 'adyar', [1, 0], 'In Progress', 9, 4, 0, { d: 12 }],
  ['water', 'Water leak at the street corner', 'adyar', [0, 1], 'In Progress', 8, 0, 0, { g: 'DG-003' }],
  ['road', 'Pothole near Pondy Bazaar', 'tnagar', [0, 1], 'Resolution Submitted', 10, 0, 6, { g: 'DG-001' }],
  ['light', 'Flickering streetlight at the park', 'mylapore', [1, 1], 'Resolution Submitted', 8, 2, 4],
  ['garbage', 'Dead animal and waste near the canal', 'guindy', [0, 1], 'Resolution Submitted', 7, 3, 3],
  ['road', 'Damaged speed breaker', 'annanagar', [1, 1], 'In Progress', 6, 4, 0],
  ['water', 'Low pressure and leakage in main pipe', 'tambaram', [1, 1], 'Under Review', 5, 0, 0],
  ['water', 'Leaking pipe near transformer', 'adyar', [1, 1], 'In Progress', 4, 1, 0, { g: 'DG-003', d: 6 }],
  ['light', 'Streetlight pole leaning dangerously', 'porur', [1, 1], 'Under Review', 4, 2, 0],
  ['road', 'Another report: pothole near Usman Road', 'tnagar', [0, 0.4], 'Submitted', 3, 3, 0, { g: 'DG-001', rejected: true }],
  ['road', 'Road damage near T. Nagar bus terminus', 'tnagar', [0.5, 0.5], 'Under Review', 2, 4, 0, { g: 'DG-001' }],
  ['garbage', 'Garbage dumped inside the park', 'mylapore', [0, 1], 'Under Review', 2, 0],
  ['garbage', 'Overflowing bin at Velachery bypass', 'velachery', [1, 0], 'Under Review', 1, 1, 0, { g: 'DG-002' }],
  ['light', 'Light not working near bus stop', 'kodambakkam', [1, 1], 'Under Review', 1, 2],
  ['drainage', 'Stagnant water on road after rain', 'perambur', [1, 1], 'Under Review', 0, 3],
];
const GROUP_PRIMARY = { 'DG-001': 17, 'DG-002': 14, 'DG-003': 16 };
const idOf = (n) => `CL-2026-${String(n).padStart(4, '0')}`;
const NOTES = ['Site inspected by the field team.', 'Materials requested from the store.', 'Crew scheduled for work tomorrow morning.', 'Work in progress at the location.'];

export function buildSeed() {
  const now = Date.now();
  const iso = (t) => new Date(t).toISOString();
  const complaints = SPECS.map((s, i) => {
    const [catId, title, loc, j, status, ago, ci, res = 0, opt = {}] = s;
    const n = i + 1;
    const citizen = CITIZENS[ci];
    const L = LOCS[loc];
    const created = now - ago * DAY - (i % 5) * 2 * HOUR;
    const deptId = CAT_DEPT[catId];
    const dept = DEPARTMENTS.find((d) => d.id === deptId);
    const deptUser = USERS.find((x) => x.departmentId === deptId);
    const r = ['Submitted', 'Under Review', 'In Progress', 'Resolution Submitted', 'Resolved', 'Reopened'].indexOf(status);
    const c = {
      id: idOf(n), title, description: `${DESC[catId]} Reported near ${L[0]}.`, status, citizenId: citizen.id,
      departmentId: null, lat: L[1] + j[0] * 0.0004, lng: L[2] + j[1] * 0.0004, accuracy: [8, 12, 25, 40, 65][i % 5],
      address: `${L[0]}, Chennai, Tamil Nadu`, createdAt: iso(created), acceptanceDeadline: null, resolutionDays: null,
      expectedCompletion: null, assignedAt: null, acceptedAt: null, resolvedAt: null, reopenCount: 0, supporters: [],
      images: Array.from({ length: 1 + (n % 2) }, () => ({ url: null, caption: 'Reported photo' })), resolutionImages: [],
      groupId: opt.g || null, history: [], updates: [], verifications: [],
    };
    const push = (t, st, actor, note = '') => c.history.push({ status: st, actor, at: iso(t), note });
    const act = (t, type, actor, note) => c.updates.push({ type, actor, at: iso(t), note });
    push(created, 'Submitted', citizen.name, 'Complaint submitted');

    // Routed to the department (Under Review and beyond). Complaints that were rejected were routed first, then sent back.
    if (deptId && (r >= 1 || opt.rejected)) {
      const t = created + HOUR;
      c.departmentId = deptId; c.assignedAt = iso(t); c.acceptanceDeadline = iso(t + dept.acceptDays * DAY);
      if (r >= 1) push(t, 'Under Review', 'System', `Received by ${dept.name}`);
      act(t, 'assignment', 'System', `Assigned to ${dept.name}`);
    }
    if (status === 'Submitted') {
      if (opt.rejected) {
        const t = created + 30 * HOUR;
        const reason = 'This stretch is under the zonal corporation roads wing, not our department.';
        act(t, 'rejection', deptUser.name, reason);
        push(t, 'Submitted', deptUser.name, `Assignment rejected: ${reason}`);
        c.departmentId = null; c.assignedAt = null; c.acceptanceDeadline = null;
      } else {
        act(created + HOUR, 'assignment', 'System', 'Waiting for the administrator to assign a department.');
      }
    }
    // Accepted by the department: this is also the moment work starts (In Progress)
    if (r >= 2 && deptId) {
      const days = opt.d ?? DEMO_PROMISE[catId];
      c.acceptedAt = iso(created + 6 * HOUR); c.resolutionDays = days; c.expectedCompletion = iso(created + 6 * HOUR + days * DAY);
      act(created + 6 * HOUR, 'acceptance', deptUser.name, `Assignment accepted. Promised resolution within ${days} days.`);
      push(created + 6 * HOUR, 'In Progress', deptUser.name, `Accepted and started work. Promised ${days} days.`);
    }
    if (r >= 2) {
      act(created + 30 * HOUR, 'progress', deptUser.name, NOTES[n % 4]);
      if (status === 'In Progress' && ago > 9) act(created + 3 * DAY, 'progress', deptUser.name, NOTES[(n + 1) % 4]);
    }
    if (opt.prior) {
      push(created + 2 * DAY, 'Resolution Submitted', deptUser.name, 'Resolution evidence submitted');
      c.resolutionImages.push({ url: null, caption: 'After repair (first attempt)' });
      c.verifications.push({ decision: 'rejected', comment: 'Only half the damaged area was repaired.', by: citizen.name, at: iso(created + 2.5 * DAY) });
      push(created + 2.5 * DAY, 'Reopened', citizen.name, 'Citizen rejected resolution');
      push(created + 2.7 * DAY, 'In Progress', deptUser.name, 'Work resumed after reopening');
      c.reopenCount = 1;
    }
    if (r >= 3) {
      push(created + res * DAY - 12 * HOUR, 'Resolution Submitted', deptUser.name, 'Resolution evidence submitted');
      c.resolutionImages.push({ url: null, caption: 'After repair' });
      act(created + res * DAY - 12 * HOUR, 'resolution', deptUser.name, 'Repair completed. Photos attached for verification.');
    }
    if (status === 'Resolved') {
      c.resolvedAt = iso(created + res * DAY);
      push(created + res * DAY, 'Resolved', citizen.name, 'Citizen confirmed the resolution');
      c.verifications.push({ decision: 'confirmed', comment: 'Work completed satisfactorily.', by: citizen.name, at: iso(created + res * DAY) });
    }
    if (status === 'Reopened') {
      push(created + res * DAY, 'Reopened', citizen.name, 'Citizen rejected resolution');
      c.verifications.push({ decision: 'rejected', comment: 'The repair did not last; the problem has returned.', by: citizen.name, at: iso(created + res * DAY) });
      c.reopenCount += 1;
    }
    for (let k = 1; k <= n % 4; k += 1) c.supporters.push(CITIZENS[(ci + k) % 5].id);
    return c;
  });

  const groups = Object.entries(GROUP_PRIMARY).map(([id, pn]) => ({ id, primaryId: idOf(pn), createdAt: new Date(now - 5 * DAY).toISOString() }));

  let nid = 0;
  const notifications = [];
  complaints.forEach((c) => {
    const wasRejected = c.updates.some((x) => x.type === 'rejection');
    if (c.status === 'Submitted' && !wasRejected) return;
    const unread = ['Resolution Submitted', 'Under Review', 'Reopened'].includes(c.status);
    if (c.status !== 'Submitted') notifications.push({ id: `n-${(nid += 1)}`, userId: c.citizenId, title: `Complaint ${c.id} is now ${c.status}`, body: c.title, complaintId: c.id, read: !unread, createdAt: c.history[c.history.length - 1].at });
    if (c.status === 'Under Review' && c.departmentId && !c.acceptedAt) {
      const du = USERS.find((x) => x.departmentId === c.departmentId);
      notifications.push({ id: `n-${(nid += 1)}`, userId: du.id, title: `New assignment: ${c.id}`, body: c.title, complaintId: c.id, read: false, createdAt: c.assignedAt });
    }
    if (c.updates.some((x) => x.type === 'rejection')) {
      notifications.push({ id: `n-${(nid += 1)}`, userId: 'u-admin', title: `Assignment rejected: ${c.id}`, body: c.title, complaintId: c.id, read: false, createdAt: c.history[c.history.length - 1].at });
    }
  });

  // Demo reports that departments have sent to the administrator as "fake"
  const fakeReports = [];
  const fakeIds = new Set();
  const pickIn = (deptId, noGroup = false) => complaints.find((c) => c.departmentId === deptId && c.status === 'In Progress' && (!noGroup || !c.groupId));  const addFake = (c, reason, daysAgo, decision = 'pending', note = '') => {
    if (!c) return;
    if (decision === 'confirmed') { c.isFake = true; c.fakeAt = iso(now - (daysAgo - 1) * DAY); fakeIds.add(c.id); }
    const du = USERS.find((x) => x.role === 'department' && x.departmentId === c.departmentId);
    const done = decision !== 'pending';
    fakeReports.push({
      id: `fr-seed-${fakeReports.length + 1}`, complaintId: c.id, departmentId: c.departmentId, reportedBy: du.id, reportedByName: du.name, reason,
      at: iso(now - daysAgo * DAY), decision, reviewedBy: done ? 'u-admin' : null, reviewedByName: done ? 'CivicLoop Administrator' : null,
      reviewedAt: done ? iso(now - (daysAgo - 1) * DAY) : null, adminNote: note,
    });
  };
  addFake(pickIn('d-roads'), 'Our officers visited the location twice and found no damaged road at this spot.', 2);
  addFake(pickIn('d-waste'), 'No garbage was found at the marked location. The photo appears to have been taken somewhere else.', 1);
  addFake(pickIn('d-lights'), 'The streetlight at this location works. We checked it during the night patrol.', 6, 'not_fake', 'The photo shows a different pole about 40 m away. Department should check that pole.');
  addFake(pickIn('d-water', true), 'The pipe at this address was inspected. There is no leakage and the owner says nobody reported it.', 9, 'confirmed', 'Verified with the ward office. This complaint is fake.');

    // Notifications for the fake-complaint reports (admins are told about pending ones, departments about decisions)
  fakeReports.forEach((r) => {
    if (r.decision === 'pending') {
      notifications.push({ id: `n-${(nid += 1)}`, userId: 'u-admin', title: `Fake complaint reported: ${r.complaintId}`, body: r.reason.slice(0, 120), complaintId: r.complaintId, link: '/admin/fake-complaints', read: false, createdAt: r.at });
    } else {
      notifications.push({ id: `n-${(nid += 1)}`, userId: r.reportedBy, title: `Your report on ${r.complaintId} was reviewed`, body: r.decision === 'confirmed' ? 'The administrator confirmed that this complaint is fake. It has been removed from your lists.' : 'The administrator decided that this complaint is genuine.', complaintId: null, link: '/department/complaints', read: true, createdAt: r.reviewedAt });
    }
  });
  
  return {
    users: USERS, departments: DEPARTMENTS, complaints, groups, notifications: notifications.filter((n) => !fakeIds.has(n.complaintId)), fakeReports,
    accountLog: [
      ...DEPARTMENTS.map((d) => ({ id: `log-${d.id}`, kind: 'department', targetId: d.id, targetName: d.name, targetEmail: d.email, detail: `Code ${d.code} · accepts within ${d.acceptDays} days`, createdBy: null, createdByName: 'Demo setup (seeded)', createdByEmail: '', at: new Date(Date.now() - 60 * DAY).toISOString() })),
      ...USERS.filter((x) => x.role !== 'citizen').map((x) => ({ id: `log-${x.id}`, kind: x.role === 'admin' ? 'admin_account' : 'department_account', targetId: x.id, targetName: x.name, targetEmail: x.email, detail: x.role === 'admin' ? 'Administrator' : (DEPARTMENTS.find((d) => d.id === x.departmentId)?.name || ''), createdBy: null, createdByName: 'Demo setup (seeded)', createdByEmail: '', at: new Date(Date.now() - 60 * DAY).toISOString() })),
    ],
    settings: { duplicateRadius: 100 }, seq: SPECS.length, nid,
  };
}
