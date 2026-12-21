import { fileTypeFromBuffer } from 'file-type';
import { bad, notFound, forbidden } from './http.js';
import { complaintOut } from './mappers.js';

// ---------- loading complaints ----------
const BASE = `
  select c.id, c.title, c.description, c.status, c.citizen_id, c.department_id, c.latitude, c.longitude, c.accuracy_m, c.address,
         c.created_at, c.assigned_at, c.acceptance_deadline, c.accepted_at, c.resolution_days, c.expected_completion,
         c.resolved_at, c.reopen_count, c.is_fake, c.fake_at,
         d.name as department_name, p.name as citizen_name,
         coalesce((select array_agg(s.user_id) from complaint_supports s where s.complaint_id = c.id), '{}') as supporters`;
const DETAIL = `,
  coalesce((select json_agg(json_build_object('status', h.new_status, 'actor', h.actor_name, 'at', h.created_at, 'note', h.note) order by h.created_at, h.id)
            from complaint_status_history h where h.complaint_id = c.id), '[]'::json) as history,
  coalesce((select json_agg(json_build_object('type', u.update_type, 'actor', u.actor_name, 'at', u.created_at, 'note', u.description) order by u.created_at, u.id)
            from complaint_updates u where u.complaint_id = c.id), '[]'::json) as updates,
  coalesce((select json_agg(json_build_object('decision', v.verdict, 'comment', coalesce(v.reason, ''), 'by', pr.name, 'at', v.created_at) order by v.attempt)
            from resolution_verifications v join profiles pr on pr.id = v.citizen_id where v.complaint_id = c.id), '[]'::json) as verifications,
  coalesce((select json_agg(json_build_object('kind', i.kind, 'path', i.storage_path, 'caption', i.caption, 'method', i.capture_method) order by i.created_at, i.id)
            from complaint_images i where i.complaint_id = c.id), '[]'::json) as images`;
const LITE = `,
  coalesce((select json_agg(json_build_object('kind', i.kind, 'path', i.storage_path, 'caption', i.caption, 'method', i.capture_method))
            from (select * from complaint_images x where x.complaint_id = c.id and x.kind = 'original' order by x.created_at limit 1) i), '[]'::json) as images`;
const FROM = ` from complaints c left join departments d on d.id = c.department_id join profiles p on p.id = c.citizen_id`;

export async function loadComplaints({ pool, storage }, { where = 'true', params = [], detail = false, limit = null }, viewer) {
  const sql = BASE + (detail ? DETAIL : LITE) + FROM + ` where ${where} order by c.created_at desc ${limit ? `limit ${Number(limit)}` : ''}`;
  const { rows } = await pool.query(sql, params);
  const paths = rows.flatMap((r) => (r.images || []).map((i) => i.path)).filter(Boolean);
  const signed = paths.length ? await storage.signedUrls(paths, 3600) : new Map();
  return rows.map((r) => complaintOut(r, signed, viewer));
}

// ---------- history, updates, notifications ----------
export const SYSTEM = { id: null, name: 'System' };
export const actorOf = (u) => ({ id: u.id, name: u.name });

export async function setStatus(db, c, status, actor, note = '', extraSql = '') {
  // extraSql: fixed text such as "resolved_at = now()", so the status and its date change in ONE statement (the database requires this)
  await db.query(`update complaints set status = $2${extraSql ? `, ${extraSql}` : ''} where id = $1`, [c.id, status]);
  await db.query(
    'insert into complaint_status_history (complaint_id, previous_status, new_status, actor_id, actor_name, note) values ($1,$2,$3,$4,$5,$6)',
    [c.id, c.status, status, actor.id, actor.name, note],
  );
  c.status = status;
}
export const addUpdate = (db, id, type, actor, description) =>
  db.query('insert into complaint_updates (complaint_id, actor_id, actor_name, update_type, description) values ($1,$2,$3,$4,$5)', [id, actor.id, actor.name, type, description]);

export const notify = (db, userId, type, title, body = '', complaintId = null, link = null) =>
  db.query('insert into notifications (user_id, type, title, body, complaint_id, link) values ($1,$2,$3,$4,$5,$6)', [userId, type, title, body, complaintId, link]);
export const departmentUserIds = async (db, deptId) =>
  (await db.query("select id from profiles where role = 'department' and department_id = $1 and active", [deptId])).rows.map((r) => r.id);
export const adminIds = async (db) =>
  (await db.query("select id from profiles where role = 'admin' and active")).rows.map((r) => r.id);
export async function notifyMany(db, ids, type, title, body, complaintId, link) {
  for (const id of ids) await notify(db, id, type, title, body, complaintId, link);
}
export const logCreation = (db, kind, targetId, name, email, detail, actor) =>
  db.query(
    'insert into account_creation_log (kind, target_id, target_name, target_email, detail, created_by, created_by_name, created_by_email) values ($1,$2,$3,$4,$5,$6,$7,$8)',
    [kind, targetId, name, email, detail, actor.id, actor.name, actor.email],
  );

// ---------- locking a complaint and checking the caller may act on it ----------
export async function lockComplaint(db, id, user) {
  const { rows } = await db.query('select * from complaints where id = $1 for update', [id]);
  const c = rows[0];
  if (!c || (c.is_fake && user.role !== 'admin')) throw notFound('Complaint not found.');
  if (user.role === 'department' && c.department_id !== user.department_id) throw forbidden('You can only act on complaints assigned to your department.');
  if (user.role === 'citizen' && c.citizen_id !== user.id) throw forbidden('This is not your complaint.');
  return c;
}

// ---------- photos: check the real file type, then store in the private bucket ----------
const ALLOWED = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export async function checkPhotos(files, { min = 1, max = 3 } = {}) {
  if (!files || files.length < min) throw bad(`Please add at least ${min} photo${min > 1 ? 's' : ''}.`);
  if (files.length > max) throw bad(`You can add at most ${max} photos.`);
  const out = [];
  for (const f of files) {
    const t = await fileTypeFromBuffer(f.buffer);            // looks at the file's real content, not just its name
    if (!t || !ALLOWED[t.mime]) throw bad('Only JPEG, PNG or WebP photos are allowed.');
    out.push({ buffer: f.buffer, mime: t.mime, ext: ALLOWED[t.mime] });
  }
  return out;
}
export async function savePhotos(db, storage, complaintId, photos, kind, sources = [], accuracy = null) {
  for (const [i, ph] of photos.entries()) {
    const path = `complaints/${complaintId}/${kind}-${Date.now()}-${i}.${ph.ext}`;
    await storage.upload(path, ph.buffer, ph.mime);
    await db.query(
      'insert into complaint_images (complaint_id, kind, capture_method, storage_path, caption, gps_accuracy_m) values ($1,$2,$3,$4,$5,$6)',
      [complaintId, kind, sources[i] === 'camera' ? 'camera' : 'gallery', path, kind === 'original' ? 'Reported photo' : 'After repair', i === 0 ? accuracy : null],
    );
  }
}
