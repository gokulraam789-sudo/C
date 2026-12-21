import { Router } from 'express';
import { tx } from '../db.js';
import { allow } from '../auth.js';
import { bad, conflict, notFound, parse, wrap, z, HttpError } from '../http.js';
import { deptOut, userOut } from '../mappers.js';
import { actorOf, adminIds, loadComplaints, logCreation, notify, notifyMany } from '../services.js';

const MISUSE_LIMIT = { citizen: 5, department: 7 };   // kept on the server only, never sent to citizens or departments
const passwordRule = z.string().min(8, 'Password must be at least 8 characters.').max(72);
const emailRule = z.string().trim().email('Enter a valid email.');

export function adminRoutes(deps, auth) {
  const { pool, authAdmin } = deps;
  const r = Router();
  const admin = [auth, allow('admin')];

  // ---------- departments ----------
  r.get('/departments', auth.optional, wrap(async (req, res) => {
    const isAdmin = req.user?.role === 'admin';
    const { rows } = await pool.query(`select * from departments ${isAdmin ? '' : 'where active'} order by name`);
    res.json(rows.map((d) => deptOut(d, isAdmin)));
  }));

  const deptBody = z.object({
    name: z.string().trim().min(2, 'Enter a department name.').max(100), code: z.string().trim().max(10).optional(),
    email: emailRule, acceptDays: z.coerce.number().refine((n) => [3, 5, 7].includes(n), 'Acceptance period must be 3, 5 or 7 days.'),
  });
  r.post('/departments', ...admin, wrap(async (req, res) => {
    const b = parse(deptBody, req.body);
    const d = await tx(pool, async (db) => {
      const code = (b.code || b.name.slice(0, 5)).toUpperCase().replace(/\s+/g, '');
      let row;
      try {
        row = (await db.query('insert into departments (name, code, email, accept_days) values ($1,$2,$3,$4) returning *', [b.name, code, b.email, b.acceptDays])).rows[0];
      } catch (e) { if (e.code === '23505') throw conflict('A department with this name or code already exists.'); throw e; }
      await logCreation(db, 'department', row.id, row.name, row.email, `Code ${row.code} · accepts within ${row.accept_days} days`, req.user);
      return row;
    });
    res.status(201).json(deptOut(d, true));
  }));
  r.put('/departments/:id', ...admin, wrap(async (req, res) => {
    const b = parse(deptBody, req.body);
    const { rows } = await pool.query('update departments set name=$2, code=coalesce($3, code), email=$4, accept_days=$5 where id=$1 returning *',
      [req.params.id, b.name, b.code ? b.code.toUpperCase() : null, b.email, b.acceptDays]);
    if (!rows[0]) throw notFound('Department not found.');
    res.json(deptOut(rows[0], true));
  }));
  r.patch('/departments/:id/active', ...admin, wrap(async (req, res) => {
    const { active } = parse(z.object({ active: z.boolean() }), req.body);
    const { rowCount } = await pool.query('update departments set active = $2 where id = $1', [req.params.id, active]);
    if (!rowCount) throw notFound('Department not found.');
    res.json({ ok: true });
  }));

  // ---------- users ----------
  r.get('/users', ...admin, wrap(async (req, res) => {
    res.json((await pool.query('select * from profiles order by created_at')).rows.map(userOut));
  }));
  r.patch('/users/:id/active', ...admin, wrap(async (req, res) => {
    const { active } = parse(z.object({ active: z.boolean() }), req.body);
    if (req.params.id === req.user.id) throw bad('You cannot change your own account.');
    const { rowCount } = await pool.query(
      `update profiles set active = $2, removed_for_misuse = case when $2 then false else removed_for_misuse end where id = $1`, [req.params.id, active]);
    if (!rowCount) throw notFound('User not found.');
    res.json({ ok: true });
  }));

  async function createAccount(req, res, role) {
    const schema = role === 'department'
      ? z.object({ name: z.string().trim().min(1, 'Enter a name.').max(100), email: emailRule, password: passwordRule, departmentId: z.string().uuid('Choose a department.') })
      : z.object({ name: z.string().trim().min(1, 'Enter a name.').max(100), email: emailRule, password: passwordRule });
    const b = parse(schema, req.body);
    if (role === 'department' && !(await pool.query('select 1 from departments where id = $1', [b.departmentId])).rowCount) throw bad('Department not found.');
    const authUser = await authAdmin.createUser({ email: b.email, password: b.password, name: b.name });   // Supabase Auth account
    const out = await tx(pool, async (db) => {
      const row = (await db.query(
        `update profiles set role = $2, department_id = $3, name = $4, active = true, created_by = $5 where id = $1 returning *`,
        [authUser.id, role, role === 'department' ? b.departmentId : null, b.name, req.user.id])).rows[0];
      const deptName = role === 'department' ? (await db.query('select name from departments where id = $1', [b.departmentId])).rows[0].name : 'Administrator';
      await logCreation(db, role === 'department' ? 'department_account' : 'admin_account', row.id, row.name, row.email, deptName, req.user);
      return row;
    });
    res.status(201).json(userOut(out));
  }
  r.post('/users/department', ...admin, wrap((req, res) => createAccount(req, res, 'department')));
  r.post('/users/admin', ...admin, wrap((req, res) => createAccount(req, res, 'admin')));   // any admin can create more admins

  r.get('/account-history', ...admin, wrap(async (req, res) => {
    const { rows } = await pool.query('select * from account_creation_log order by created_at desc');
    res.json(rows.map((l) => ({ id: l.id, kind: l.kind, targetId: l.target_id, targetName: l.target_name, targetEmail: l.target_email, detail: l.detail,
      createdBy: l.created_by, createdByName: l.created_by_name, createdByEmail: l.created_by_email, at: l.created_at })));
  }));

  // ---------- settings ----------
  r.get('/settings', auth, wrap(async (req, res) => {
    const s = (await pool.query('select duplicate_radius_m from settings where id = 1')).rows[0];
    res.json({ duplicateRadius: s.duplicate_radius_m });
  }));
  r.put('/settings', ...admin, wrap(async (req, res) => {
    const { duplicateRadius } = parse(z.object({ duplicateRadius: z.coerce.number().int().min(10, 'Duplicate radius must be between 10 and 1000 metres.').max(1000, 'Duplicate radius must be between 10 and 1000 metres.') }), req.body);
    await pool.query('update settings set duplicate_radius_m = $1 where id = 1', [duplicateRadius]);
    res.json({ ok: true });
  }));

  // ---------- fake complaint reports ----------
  r.get('/fake-reports', ...admin, wrap(async (req, res) => {
    const { rows } = await pool.query(
      `select f.*, d.name as department_name, rb.name as reported_by_name, rv.name as reviewed_by_name,
              c.citizen_id, citizen_fake_count(c.citizen_id) as citizen_count, department_misuse_count(f.reported_by) as dept_count
       from fake_reports f join complaints c on c.id = f.complaint_id join departments d on d.id = f.department_id
       join profiles rb on rb.id = f.reported_by left join profiles rv on rv.id = f.reviewed_by order by f.created_at desc`);
    const out = [];
    for (const f of rows) {
      const [complaint] = await loadComplaints(deps, { where: 'c.id = $1', params: [f.complaint_id], detail: true }, req.user);
      out.push({
        id: f.id, complaintId: f.complaint_id, departmentId: f.department_id, departmentName: f.department_name, reportedBy: f.reported_by,
        reportedByName: f.reported_by_name, reason: f.reason, at: f.created_at, decision: f.decision, reviewedBy: f.reviewed_by,
        reviewedByName: f.reviewed_by_name, reviewedAt: f.reviewed_at, adminNote: f.admin_note, accountRemoved: f.account_removed,
        complaint, citizenFakeThisMonth: f.citizen_count, citizenLimit: MISUSE_LIMIT.citizen, deptWrongThisMonth: f.dept_count, deptLimit: MISUSE_LIMIT.department,
      });
    }
    res.json(out);
  }));

  r.post('/fake-reports/:id/review', ...admin, wrap(async (req, res) => {
    const b = parse(z.object({ decision: z.enum(['confirmed', 'not_fake'], { message: 'Choose a decision.' }), note: z.string().trim().max(500).optional() }), req.body);
    await tx(pool, async (db) => {
      const f = (await db.query('select * from fake_reports where id = $1 for update', [req.params.id])).rows[0];
      if (!f) throw notFound('Report not found.');
      if (f.decision !== 'pending') throw conflict('This report has already been reviewed.');
      const c = (await db.query('select * from complaints where id = $1 for update', [f.complaint_id])).rows[0];
      let removed = null; let removedUserId = null;
      const removeAccount = async (userId, reason) => {
        const u = await db.query('update profiles set active = false, removed_for_misuse = true, removed_reason = $2, removed_at = now() where id = $1 and active returning id', [userId, reason]);
        return u.rowCount > 0;
      };
      if (b.decision === 'confirmed') {
        await db.query('update complaints set is_fake = true, fake_at = now() where id = $1', [c.id]);   // kept as a record, hidden everywhere else
        await db.query('delete from notifications where complaint_id = $1', [c.id]);
        const n = (await db.query('select citizen_fake_count($1) as n', [c.citizen_id])).rows[0].n;
        if (n >= MISUSE_LIMIT.citizen && await removeAccount(c.citizen_id, 'Repeated false complaints')) { removed = 'citizen'; removedUserId = c.citizen_id; }
      } else {
        await db.query("update fake_reports set decision = 'not_fake', reviewed_by = $2, reviewed_at = now() where id = $1", [f.id, req.user.id]);   // so the count below includes it
        const n = (await db.query('select department_misuse_count($1) as n', [f.reported_by])).rows[0].n;
        if (n >= MISUSE_LIMIT.department && await removeAccount(f.reported_by, 'Repeated false reports')) { removed = 'department'; removedUserId = f.reported_by; }
      }
      await db.query('update fake_reports set decision = $2, reviewed_by = $3, reviewed_at = now(), admin_note = $4, account_removed = $5 where id = $1',
        [f.id, b.decision, req.user.id, b.note || '', removed]);
      await notify(db, f.reported_by, 'fake_decision', `Your report on ${c.id} was reviewed`,
        b.decision === 'confirmed' ? 'The administrator confirmed that this complaint is fake. It has been removed from your lists.' : 'The administrator decided that this complaint is genuine.',
        null, b.decision === 'confirmed' ? '/department/complaints' : `/department/complaints/${c.id}`);
      if (removed) {
        const who = (await db.query('select name from profiles where id = $1', [removedUserId])).rows[0]?.name || 'An account';
        await notifyMany(db, await adminIds(db), 'account', `Account removed: ${who}`, `Reached the monthly limit of ${removed === 'citizen' ? 'fake complaints' : 'wrong reports'}.`, null, '/admin/users');
      }
    });
    res.json({ ok: true });
  }));

  return r;
}
