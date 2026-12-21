// Turns the frontend's Phase 1 demo data into rows for the Supabase tables.
// This file only reshapes data. It does not talk to the database, so it is easy to test.
import { createHash } from 'node:crypto';

// The same text always gives the same id. This makes the seed script safe to run again and again.
export function stableUuid(name) {
  const h = createHash('sha1').update(`civicloop:${name}`).digest('hex');
  const variant = ((parseInt(h.slice(16, 18), 16) & 0x3f) | 0x80).toString(16).padStart(2, '0');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${variant}${h.slice(18, 20)}-${h.slice(20, 32)}`;
}

const SEED_ACTOR = 'Demo setup (seeded)';

function notificationType(title) {
  const t = title.toLowerCase();
  if (t.startsWith('new assignment') || t.includes('was reassigned') || /complaint .* assigned/.test(t)) return 'assignment';
  if (t.startsWith('assignment rejected')) return 'rejection';
  if (t.startsWith('complaint reopened')) return 'reopened';
  if (t.startsWith('please verify') || t.startsWith('resolution confirmed')) return 'resolution';
  if (t.startsWith('progress update')) return 'progress';
  if (t.startsWith('someone else is affected')) return 'support';
  if (t.startsWith('fake complaint reported')) return 'fake_report';
  if (t.startsWith('your report on')) return 'fake_decision';
  if (t.startsWith('account removed')) return 'account';
  return 'status';
}

/**
 * @param seed     the object returned by buildSeed() in src/data/demoData.js
 * @param authIds  Map: demo user id (like "u-roads") -> the real Supabase Auth user id
 */
export function buildRows(seed, authIds) {
  const userId = (id) => {
    const v = authIds.get(id);
    if (!v) throw new Error(`No Supabase user for demo user "${id}"`);
    return v;
  };
  const deptId = new Map(seed.departments.map((d) => [d.id, stableUuid(`dept:${d.code}`)]));
  const dId = (id) => (id ? deptId.get(id) : null);
  const userByName = new Map(seed.users.map((u) => [u.name, u.id]));
  const actorId = (name) => (userByName.has(name) ? userId(userByName.get(name)) : null);

  const departments = seed.departments.map((d) => ({
    id: dId(d.id), name: d.name, code: d.code, email: d.email, accept_days: d.acceptDays, active: d.active,
  }));

  const profiles = seed.users.map((u) => ({
    id: userId(u.id), email: u.email, role: u.role, department_id: dId(u.departmentId),
    name: u.name, mobile: u.mobile || null, active: u.active, created_at: u.createdAt,
  }));

  const complaints = []; const images = []; const supports = []; const updates = []; const history = []; const verifications = [];

  for (const c of seed.complaints) {
    complaints.push({
      id: c.id, title: c.title, description: c.description, status: c.status,
      citizen_id: userId(c.citizenId), department_id: dId(c.departmentId),
      location: `SRID=4326;POINT(${c.lng} ${c.lat})`, accuracy_m: c.accuracy ?? null, address: c.address,
      created_at: c.createdAt, assigned_at: c.assignedAt, acceptance_deadline: c.acceptanceDeadline,
      accepted_at: c.acceptedAt, resolution_days: c.resolutionDays, expected_completion: c.expectedCompletion,
      resolved_at: c.resolvedAt, reopen_count: c.reopenCount || 0, is_fake: !!c.isFake, fake_at: c.fakeAt || null,
    });

    c.images.forEach((img, i) => images.push({
      id: stableUuid(`img:${c.id}:o${i}`), complaint_id: c.id, kind: 'original', capture_method: i === 0 ? 'camera' : 'gallery',
      storage_path: null, caption: img.caption || 'Reported photo', gps_accuracy_m: i === 0 ? c.accuracy ?? null : null, captured_at: c.createdAt,
    }));
    (c.resolutionImages || []).forEach((img, i) => images.push({
      id: stableUuid(`img:${c.id}:r${i}`), complaint_id: c.id, kind: 'resolution', capture_method: 'camera',
      storage_path: null, caption: img.caption || 'After repair', gps_accuracy_m: null,
      captured_at: (c.history.filter((h) => h.status === 'Resolution Submitted').pop() || {}).at || c.createdAt,
    }));

    c.supporters.forEach((uid, i) => supports.push({
      user_id: userId(uid), complaint_id: c.id, created_at: new Date(new Date(c.createdAt).getTime() + (i + 1) * 3600000).toISOString(),
    }));

    c.updates.forEach((u) => updates.push({
      complaint_id: c.id, actor_id: actorId(u.actor), actor_name: u.actor, update_type: u.type, description: u.note, created_at: u.at,
    }));

    let previous = null;
    [...c.history].sort((a, b) => new Date(a.at) - new Date(b.at)).forEach((h) => {
      history.push({
        complaint_id: c.id, previous_status: previous, new_status: h.status, actor_id: actorId(h.actor), actor_name: h.actor,
        note: h.note || '', created_at: h.at,
      });
      previous = h.status;
    });

    c.verifications.forEach((v, i) => verifications.push({
      complaint_id: c.id, attempt: i + 1, verdict: v.decision, reason: v.comment || null, citizen_id: userId(c.citizenId), created_at: v.at,
    }));
  }

  const notifications = seed.notifications.map((n) => ({
    id: stableUuid(`notification:${n.id}`), user_id: userId(n.userId), type: notificationType(n.title), title: n.title, body: n.body || '',
    complaint_id: n.complaintId || null, link: n.link || null, read: !!n.read, created_at: n.createdAt,
  }));

  const fakeReports = seed.fakeReports.map((r) => ({
    id: stableUuid(`fake:${r.id}`), complaint_id: r.complaintId, department_id: dId(r.departmentId), reported_by: userId(r.reportedBy),
    reason: r.reason, decision: r.decision, reviewed_by: r.reviewedBy ? userId(r.reviewedBy) : null, reviewed_at: r.reviewedAt,
    admin_note: r.adminNote || '', account_removed: null, created_at: r.at,
  }));

  const accountLog = seed.accountLog.map((l) => ({
    id: stableUuid(`log:${l.id}`), kind: l.kind,
    target_id: l.kind === 'department' ? dId(l.targetId) : userId(l.targetId),
    target_name: l.targetName, target_email: l.targetEmail || '', detail: l.detail || '',
    created_by: null, created_by_name: SEED_ACTOR, created_by_email: '', created_at: l.at || new Date().toISOString(),
  }));

  const settings = [{ id: 1, duplicate_radius_m: seed.settings.duplicateRadius }];

  return { departments, profiles, settings, complaints, images, supports, updates, history, verifications, notifications, fakeReports, accountLog, complaintSeq: seed.seq };
}