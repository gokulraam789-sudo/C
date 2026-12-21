// Turns database rows into the JSON shapes the React pages already expect.
export const userOut = (p) => ({
  id: p.id, name: p.name, email: p.email, mobile: p.mobile || '', role: p.role, departmentId: p.department_id,
  active: p.active, removedForMisuse: p.removed_for_misuse, createdAt: p.created_at,
});

export const deptOut = (d, full) => ({
  id: d.id, name: d.name, code: d.code, acceptDays: d.accept_days, active: d.active,
  ...(full ? { email: d.email, createdAt: d.created_at } : {}),
});

/** signed: Map(storage_path -> temporary URL). viewer: the logged-in user (controls what private data is shown). */
export function complaintOut(r, signed, viewer) {
  const images = Array.isArray(r.images) ? r.images : [];
  const pic = (i) => ({ url: i.path ? signed.get(i.path) || null : null, caption: i.caption, source: i.method });
  const supporters = (r.supporters || []);
  return {
    id: r.id, title: r.title, description: r.description, status: r.status,
    citizenId: r.citizen_id, citizenName: r.citizen_name, departmentId: r.department_id, departmentName: r.department_name,
    lat: r.latitude, lng: r.longitude, accuracy: r.accuracy_m, address: r.address,
    createdAt: r.created_at, assignedAt: r.assigned_at, acceptanceDeadline: r.acceptance_deadline, acceptedAt: r.accepted_at,
    resolutionDays: r.resolution_days, expectedCompletion: r.expected_completion, resolvedAt: r.resolved_at,
    reopenCount: r.reopen_count, isFake: r.is_fake, fakeAt: r.fake_at,
    supportCount: supporters.length,
    // other citizens' ids are never shown: only whether the viewer supported it
    supporters: viewer.role === 'admin' ? supporters : supporters.filter((s) => s === viewer.id),
    images: images.filter((i) => i.kind === 'original').map(pic),
    resolutionImages: images.filter((i) => i.kind === 'resolution').map(pic),
    history: r.history || [], updates: r.updates || [], verifications: r.verifications || [],
    groupId: null, group: null, groupMembers: [],
  };
}

export const notificationOut = (n) => ({
  id: n.id, userId: n.user_id, type: n.type, title: n.title, body: n.body, complaintId: n.complaint_id, link: n.link, read: n.read, createdAt: n.created_at,
});
