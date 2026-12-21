import { Router } from 'express';
import multer from 'multer';
import { tx } from '../db.js';
import { allow } from '../auth.js';
import { bad, conflict, forbidden, parse, wrap, z, HttpError } from '../http.js';
import {
  SYSTEM, actorOf, addUpdate, adminIds, checkPhotos, departmentUserIds, loadComplaints, lockComplaint,
  notify, notifyMany, savePhotos, setStatus,
} from '../services.js';

const STATUSES = ['Submitted', 'Under Review', 'In Progress', 'Resolution Submitted', 'Resolved', 'Reopened'];
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 3 } });
const empty = (v) => (v === '' || v === undefined || v === 'undefined' ? undefined : v);
const day = (n) => `now() + (${Number(n)} * interval '1 day')`;

export function complaintRoutes(deps, auth) {
  const { pool, storage } = deps;
  const r = Router();

  // ---------- list (always limited to what the caller may see) ----------
  r.get('/complaints', auth, wrap(async (req, res) => {
    const q = parse(z.object({
      status: z.preprocess(empty, z.enum(STATUSES).optional()),
      departmentId: z.preprocess(empty, z.string().uuid().optional()),
      q: z.preprocess(empty, z.string().max(100).optional()),
      from: z.preprocess(empty, z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
      to: z.preprocess(empty, z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
      overdue: z.string().optional(), unaccepted: z.string().optional(),
    }), req.query);
    const u = req.user; const conds = ['not c.is_fake']; const params = [];
    const add = (sql, v) => { params.push(v); conds.push(sql.replace('?', `$${params.length}`)); };
    if (u.role === 'citizen') add('c.citizen_id = ?', u.id);
    else if (u.role === 'department') add('c.department_id = ?', u.department_id);
    else if (q.departmentId) add('c.department_id = ?', q.departmentId);
    if (q.status) add('c.status = ?::complaint_status', q.status);
    if (q.from) add(`c.created_at >= (?::date)::timestamp at time zone 'Asia/Kolkata'`, q.from);
    if (q.to) add(`c.created_at < ((?::date) + 1)::timestamp at time zone 'Asia/Kolkata'`, q.to);
    if (q.q) add(`(c.id ilike ? or c.title ilike ? or c.address ilike ?)`.replace(/\?/g, '$' + (params.length + 1)), `%${q.q}%`);
    if (q.overdue === 'true') conds.push(`c.status in ('In Progress','Reopened') and c.accepted_at is not null and c.expected_completion < now()`);
    if (q.unaccepted === 'true') conds.push(`c.status = 'Under Review' and c.accepted_at is null and c.acceptance_deadline < now()`);
    res.json(await loadComplaints(deps, { where: conds.join(' and '), params }, u));
  }));

  r.get('/complaints/:id', auth, wrap(async (req, res) => {
    const u = req.user; const params = [req.params.id]; let where = 'c.id = $1';
    if (u.role !== 'admin') where += ' and not c.is_fake';
    if (u.role === 'citizen') { params.push(u.id); where += ` and c.citizen_id = $${params.length}`; }
    if (u.role === 'department') { params.push(u.department_id); where += ` and c.department_id = $${params.length}`; }
    const [c] = await loadComplaints(deps, { where, params, detail: true }, u);
    if (!c) throw new HttpError(404, 'Complaint not found.');
    res.json(c);
  }));

  // ---------- citizen: report a complaint (goes straight to the chosen department) ----------
  r.post('/complaints', auth, allow('citizen'), upload.array('images', 3), wrap(async (req, res) => {
    const b = parse(z.object({
      departmentId: z.string().uuid('Choose a department.'),
      title: z.string().trim().min(3, 'The title is too short.').max(150),
      description: z.string().trim().min(10, 'Please describe the problem in at least 10 characters.').max(2000),
      lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180),
      accuracy: z.preprocess(empty, z.coerce.number().min(0).optional()),
      address: z.preprocess(empty, z.string().trim().max(300).optional()),
      sources: z.preprocess(empty, z.string().optional()),
    }), req.body);
    const photos = await checkPhotos(req.files, { min: 1, max: 3 });
    let sources = []; try { sources = JSON.parse(b.sources || '[]'); } catch { sources = []; }
    const me = req.user;

    const id = await tx(pool, async (db) => {
      const dept = (await db.query('select * from departments where id = $1 and active', [b.departmentId])).rows[0];
      if (!dept) throw bad('Please choose a department.');
      // spam protection: one complaint per minute, and no identical repeats within 24 hours
      if ((await db.query(`select 1 from complaints where citizen_id = $1 and created_at > now() - interval '1 minute'`, [me.id])).rowCount)
        throw new HttpError(429, 'Please wait a minute before submitting another complaint.');
      if ((await db.query(`select 1 from complaints where citizen_id = $1 and department_id = $2 and title = $3 and description = $4 and created_at > now() - interval '24 hours'`,
        [me.id, dept.id, b.title, b.description])).rowCount) throw conflict('You have already submitted an identical complaint.');

      const ins = await db.query(
        `insert into complaints (title, description, citizen_id, department_id, location, accuracy_m, address, assigned_at, acceptance_deadline)
         values ($1,$2,$3,$4, st_setsrid(st_makepoint($6,$5),4326)::geography, $7, coalesce($8,'Chennai'), now(), ${day(dept.accept_days)}) returning id`,
        [b.title, b.description, me.id, dept.id, b.lat, b.lng, b.accuracy ?? null, b.address ?? null],
      );
      const cid = ins.rows[0].id;
      const c = { id: cid, status: null };
      await setStatus(db, c, 'Submitted', actorOf(me), 'Complaint submitted');
      await setStatus(db, c, 'Under Review', SYSTEM, `Received by ${dept.name}`);
      await addUpdate(db, cid, 'assignment', SYSTEM, `Assigned to ${dept.name} (chosen by the citizen)`);
      await savePhotos(db, storage, cid, photos, 'original', sources, b.accuracy ?? null);
      await notifyMany(db, await departmentUserIds(db, dept.id), 'assignment', `New assignment: ${cid}`, b.title, cid);
      await notify(db, me.id, 'status', `Complaint ${cid} submitted`, b.title, cid);
      return cid;
    });
    const [c] = await loadComplaints(deps, { where: 'c.id = $1', params: [id], detail: true }, me);
    res.status(201).json(c);
  }));

  // ---------- citizen: "I am affected too" ----------
  r.post('/complaints/:id/support', auth, allow('citizen'), wrap(async (req, res) => {
    await tx(pool, async (db) => {
      const c = (await db.query('select * from complaints where id = $1 and not is_fake', [req.params.id])).rows[0];
      if (!c) throw new HttpError(404, 'Complaint not found.');
      if (c.citizen_id === req.user.id) throw bad('You reported this complaint yourself.');
      if (c.status === 'Resolved') throw bad('This complaint is already resolved.');
      try { await db.query('insert into complaint_supports (user_id, complaint_id) values ($1,$2)', [req.user.id, c.id]); }
      catch (e) { if (e.code === '23505') throw conflict('You have already supported this complaint.'); throw e; }
      await notify(db, c.citizen_id, 'support', `Someone else is affected too: ${c.id}`, `${req.user.name} supported your complaint.`, c.id);
    });
    res.json({ ok: true });
  }));

  // ---------- admin: assign or reassign ----------
  r.post('/complaints/:id/assign', auth, allow('admin'), wrap(async (req, res) => {
    const b = parse(z.object({ departmentId: z.string().uuid('Choose a department.'), note: z.string().max(500).optional() }), req.body);
    await tx(pool, async (db) => {
      const c = await lockComplaint(db, req.params.id, req.user);
      const dept = (await db.query('select * from departments where id = $1', [b.departmentId])).rows[0];
      if (!dept) throw bad('Department not found.');
      if (!dept.active) throw bad('This department is deactivated.');
      if (['Resolved', 'Resolution Submitted'].includes(c.status)) throw bad('This complaint cannot be reassigned in its current status.');
      const prev = c.department_id;
      if (prev && prev !== dept.id) await notifyMany(db, await departmentUserIds(db, prev), 'assignment', `Complaint ${c.id} was reassigned`, `The administrator moved it to ${dept.name}.`, null, '/department/complaints');
      await db.query(
        `update complaints set department_id = $2, assigned_at = now(), acceptance_deadline = ${day(dept.accept_days)},
           accepted_at = null, resolution_days = null, expected_completion = null where id = $1`, [c.id, dept.id]);
      await setStatus(db, c, 'Under Review', actorOf(req.user), prev ? `Reassigned to ${dept.name}` : `Assigned to ${dept.name}`);
      await addUpdate(db, c.id, 'assignment', actorOf(req.user), `${prev ? 'Reassigned' : 'Assigned'} to ${dept.name}${b.note ? `. Note: ${b.note}` : ''}`);
      await notifyMany(db, await departmentUserIds(db, dept.id), 'assignment', `New assignment: ${c.id}`, c.title, c.id);
      await notify(db, c.citizen_id, 'assignment', `Complaint ${c.id} assigned`, `Now with ${dept.name}`, c.id);
    });
    res.json({ ok: true });
  }));

  // ---------- department: accept (and start work), reject ----------
  r.post('/complaints/:id/accept', auth, allow('department'), wrap(async (req, res) => {
    const { days } = parse(z.object({ days: z.coerce.number().int('Enter the number of days needed to resolve this issue (1 to 15).').min(1, 'Enter the number of days needed to resolve this issue (1 to 15).').max(15, 'Enter the number of days needed to resolve this issue (1 to 15).') }), req.body);
    await tx(pool, async (db) => {
      const c = await lockComplaint(db, req.params.id, req.user);
      if (c.status !== 'Under Review' || c.accepted_at) throw bad('Nothing to accept.');
      const upd = (await db.query(`update complaints set accepted_at = now(), resolution_days = $2, expected_completion = ${day(days)} where id = $1 returning expected_completion`, [c.id, days])).rows[0];
      const when = new Date(upd.expected_completion).toDateString();
      await addUpdate(db, c.id, 'acceptance', actorOf(req.user), `Assignment accepted. Promised resolution within ${days} day${days === 1 ? '' : 's'} (by ${when}).`);
      await setStatus(db, c, 'In Progress', actorOf(req.user), `Accepted and started work. Expected completion by ${when}`);
      await notify(db, c.citizen_id, 'status', `Work started on ${c.id}`, `Expected completion by ${when}.`, c.id);
    });
    res.json({ ok: true });
  }));

  r.post('/complaints/:id/reject', auth, allow('department'), wrap(async (req, res) => {
    const { reason } = parse(z.object({ reason: z.string().trim().min(5, 'Please give a reason (at least 5 characters).').max(500) }), req.body);
    await tx(pool, async (db) => {
      const c = await lockComplaint(db, req.params.id, req.user);
      if (c.status !== 'Under Review' || c.accepted_at) throw bad('Only complaints waiting for acceptance can be rejected.');
      await addUpdate(db, c.id, 'rejection', actorOf(req.user), reason);
      await db.query('update complaints set department_id = null, assigned_at = null, acceptance_deadline = null, accepted_at = null, resolution_days = null, expected_completion = null where id = $1', [c.id]);
      await setStatus(db, c, 'Submitted', actorOf(req.user), `Assignment rejected: ${reason}`);
      await notifyMany(db, await adminIds(db), 'rejection', `Assignment rejected: ${c.id}`, reason, c.id);
    });
    res.json({ ok: true });
  }));

  // ---------- department: resume after reopening, progress notes, evidence ----------
  r.post('/complaints/:id/start', auth, allow('department'), wrap(async (req, res) => {
    await tx(pool, async (db) => {
      const c = await lockComplaint(db, req.params.id, req.user);
      if (c.status !== 'Reopened') throw bad('Only a reopened complaint needs to be resumed.');
      await setStatus(db, c, 'In Progress', actorOf(req.user), 'Work resumed after reopening');
      await notify(db, c.citizen_id, 'status', `Work resumed on ${c.id}`, c.title, c.id);
    });
    res.json({ ok: true });
  }));

  r.post('/complaints/:id/notes', auth, allow('department'), wrap(async (req, res) => {
    const { note } = parse(z.object({ note: z.string().trim().min(1, 'Please write a progress note.').max(1000) }), req.body);
    await tx(pool, async (db) => {
      const c = await lockComplaint(db, req.params.id, req.user);
      if (c.status !== 'In Progress') throw bad('Notes can be added while work is in progress.');
      await addUpdate(db, c.id, 'progress', actorOf(req.user), note);
      await notify(db, c.citizen_id, 'progress', `Progress update on ${c.id}`, note, c.id);
    });
    res.json({ ok: true });
  }));

  r.post('/complaints/:id/resolution', auth, allow('department'), upload.array('images', 3), wrap(async (req, res) => {
    const note = (req.body.note || '').toString().trim().slice(0, 1000);
    const photos = await checkPhotos(req.files, { min: 1, max: 3 });
    await tx(pool, async (db) => {
      const c = await lockComplaint(db, req.params.id, req.user);
      if (c.status !== 'In Progress') throw bad('Work must be in progress to submit a resolution.');
      await savePhotos(db, storage, c.id, photos, 'resolution');
      await addUpdate(db, c.id, 'resolution', actorOf(req.user), note || 'Work completed. Photos attached for verification.');
      await setStatus(db, c, 'Resolution Submitted', actorOf(req.user), 'Resolution evidence submitted');
      await notify(db, c.citizen_id, 'resolution', `Please verify the fix: ${c.id}`, 'The department says the issue is resolved. Review the photos.', c.id);
    });
    res.json({ ok: true });
  }));

  // ---------- citizen: confirm or reject the fix ----------
  r.post('/complaints/:id/verify', auth, allow('citizen'), wrap(async (req, res) => {
    const b = parse(z.object({ decision: z.enum(['confirmed', 'rejected']), comment: z.string().trim().max(1000).optional() }), req.body);
    if (b.decision === 'rejected' && (b.comment || '').length < 10) throw bad('Please explain why the issue is not resolved (at least 10 characters).');
    await tx(pool, async (db) => {
      const c = await lockComplaint(db, req.params.id, req.user);
      if (c.status !== 'Resolution Submitted') throw bad('There is no resolution waiting for your review.');
      const attempt = (await db.query('select count(*)::int n from resolution_verifications where complaint_id = $1', [c.id])).rows[0].n + 1;
      await db.query('insert into resolution_verifications (complaint_id, attempt, verdict, reason, citizen_id) values ($1,$2,$3,$4,$5)',
        [c.id, attempt, b.decision, b.comment || null, req.user.id]);
      const depts = await departmentUserIds(db, c.department_id);
      if (b.decision === 'confirmed') {
        await setStatus(db, c, 'Resolved', actorOf(req.user), 'Citizen confirmed the resolution', 'resolved_at = now()');
        await notifyMany(db, depts, 'resolution', `Resolution confirmed: ${c.id}`, c.title, c.id);
      } else {
        await db.query('update complaints set reopen_count = reopen_count + 1 where id = $1', [c.id]);
        await setStatus(db, c, 'Reopened', actorOf(req.user), `Citizen rejected resolution: ${b.comment}`);
        await notifyMany(db, depts, 'reopened', `Complaint reopened: ${c.id}`, b.comment, c.id);
        await notifyMany(db, await adminIds(db), 'reopened', `Complaint reopened: ${c.id}`, b.comment, c.id);
      }
    });
    res.json({ ok: true });
  }));

  // ---------- department: report a complaint as fake ----------
  r.post('/complaints/:id/report-fake', auth, allow('department'), wrap(async (req, res) => {
    const { reason } = parse(z.object({ reason: z.string().trim().min(10, 'Please explain why you believe this complaint is fake (at least 10 characters).').max(1000) }), req.body);
    await tx(pool, async (db) => {
      const c = await lockComplaint(db, req.params.id, req.user);
      if (c.status === 'Resolved') throw bad('A resolved complaint cannot be reported.');
      try {
        await db.query('insert into fake_reports (complaint_id, department_id, reported_by, reason) values ($1,$2,$3,$4)', [c.id, req.user.department_id, req.user.id, reason]);
      } catch (e) { if (e.code === '23505') throw conflict('Your department has already reported this complaint.'); throw e; }
      const dn = (await db.query('select name from departments where id = $1', [req.user.department_id])).rows[0]?.name || 'A department';
      await notifyMany(db, await adminIds(db), 'fake_report', `Fake complaint reported: ${c.id}`, `${dn}: ${reason.slice(0, 120)}`, c.id, '/admin/fake-complaints');
    });
    res.json({ ok: true });
  }));

  r.get('/complaints/:id/my-fake-report', auth, allow('department'), wrap(async (req, res) => {
    const { rows } = await pool.query('select * from fake_reports where complaint_id = $1 and department_id = $2', [req.params.id, req.user.department_id]);
    const f = rows[0];
    res.json(f ? { id: f.id, complaintId: f.complaint_id, reason: f.reason, decision: f.decision, adminNote: f.admin_note, at: f.created_at } : null);
  }));

  return r;
}
