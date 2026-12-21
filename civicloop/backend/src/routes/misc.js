import { Router } from 'express';
import { wrap, parse, z, HttpError } from '../http.js';
import { notificationOut, userOut } from '../mappers.js';
import { performanceFor } from '../perf.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ist = (d) => new Date(new Date(d).getTime() + 330 * 60000);                 // India time
const ym = (d) => { const x = ist(d); return `${x.getUTCFullYear()}-${x.getUTCMonth()}`; };

function statsFor(rows) {
  const now = Date.now();
  const count = (key) => { const m = {}; rows.forEach((c) => { const k = key(c); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).map(([name, value]) => ({ name, value })); };
  const resolved = rows.filter((c) => c.status === 'Resolved');
  const overdue = rows.filter((c) => ['In Progress', 'Reopened'].includes(c.status) && c.accepted_at && c.expected_completion && new Date(c.expected_completion) < now).length;
  const avg = resolved.length ? resolved.reduce((s, c) => s + (new Date(c.resolved_at) - new Date(c.created_at)) / 86400000, 0) / resolved.length : null;
  const months = [];
  const base = ist(now);
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() - i, 1));
    const key = `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
    months.push({ key, month: MONTHS[d.getUTCMonth()], reported: rows.filter((c) => ym(c.created_at) === key).length, resolved: resolved.filter((c) => ym(c.resolved_at) === key).length });
  }
  return {
    total: rows.length, resolved: resolved.length, open: rows.length - resolved.length, overdue, avgResolutionDays: avg,
    byStatus: count((c) => c.status), byDepartment: count((c) => c.department_name || 'Not assigned'), monthly: months,
  };
}
const unacceptedCount = (rows) => rows.filter((c) => c.status === 'Under Review' && !c.accepted_at && c.acceptance_deadline && new Date(c.acceptance_deadline) < Date.now()).length;

export function miscRoutes(deps, auth) {
  const { pool } = deps;
  const r = Router();
  const rowsFor = async (where = '', params = []) => (await pool.query(
    `select c.status, c.created_at, c.resolved_at, c.accepted_at, c.expected_completion, c.acceptance_deadline, d.name as department_name,
            exists (select 1 from complaint_updates u where u.complaint_id = c.id and u.update_type = 'rejection') as was_rejected
     from complaints c left join departments d on d.id = c.department_id where not c.is_fake ${where}`, params)).rows;
  const perfAll = async (onlyActive) => {
    const depts = (await pool.query(`select id, name, active from departments ${onlyActive ? 'where active' : ''} order by name`)).rows;
    return Promise.all(depts.map(async (d) => ({ id: d.id, name: d.name, active: d.active, ...(await performanceFor(pool, d.id)) })));
  };

  // ---------- me ----------
  r.get('/me', auth, wrap(async (req, res) => res.json(userOut(req.user))));
  r.patch('/me', auth, wrap(async (req, res) => {
    const b = parse(z.object({ name: z.string().trim().min(1, 'Name is required.').max(100), mobile: z.string().regex(/^\d{10}$/, 'Mobile number must be 10 digits.') }), req.body);
    await pool.query('update profiles set name = $2, mobile = $3 where id = $1', [req.user.id, b.name, b.mobile]);
    res.json({ ok: true });
  }));

  // ---------- notifications ----------
  r.get('/notifications', auth, wrap(async (req, res) => {
    const { rows } = await pool.query('select * from notifications where user_id = $1 order by created_at desc limit 200', [req.user.id]);
    res.json(rows.map(notificationOut));
  }));
  r.post('/notifications/read', auth, wrap(async (req, res) => {
    const id = req.body?.id && /^[0-9a-f-]{36}$/i.test(req.body.id) ? req.body.id : null;
    await pool.query('update notifications set read = true where user_id = $1 and ($2::uuid is null or id = $2::uuid)', [req.user.id, id]);
    res.json({ ok: true });
  }));

  // ---------- complaints near a point (suggestions and the Nearby Issues map) ----------
  r.get('/nearby', auth, wrap(async (req, res) => {
    const q = parse(z.object({
      lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180),
      radius: z.coerce.number().min(10).max(200000).optional(), departmentId: z.preprocess((v) => (v === '' ? undefined : v), z.string().uuid().optional()),
      openOnly: z.string().optional(),
    }), req.query);
    const radius = q.radius ?? (await pool.query('select duplicate_radius_m from settings where id = 1')).rows[0].duplicate_radius_m;
    const { rows } = await pool.query(
      `select c.id, c.title, c.department_id, d.name as department_name, c.status, c.latitude, c.longitude, c.address, c.created_at,
              (select count(*)::int from complaint_supports s where s.complaint_id = c.id) as support_count,
              st_distance(c.location, pt.p) as distance, c.citizen_id = $1 as is_mine,
              exists (select 1 from complaint_supports s where s.complaint_id = c.id and s.user_id = $1) as supported_by_me
       from complaints c left join departments d on d.id = c.department_id
       cross join (select st_setsrid(st_makepoint($3, $2), 4326)::geography as p) pt
       where not c.is_fake and st_dwithin(c.location, pt.p, $4) and ($5::uuid is null or c.department_id = $5) and (not $6 or c.status <> 'Resolved')
       order by distance`, [req.user.id, q.lat, q.lng, radius, q.departmentId ?? null, q.openOnly === 'true']);
    res.json(rows.map((c) => ({ id: c.id, title: c.title, departmentId: c.department_id, departmentName: c.department_name, status: c.status, lat: c.latitude, lng: c.longitude,
      address: c.address, createdAt: c.created_at, supportCount: c.support_count, distance: c.distance, isMine: c.is_mine, supportedByMe: c.supported_by_me })));
  }));

  // ---------- department: Nearby Complaints (chained groups within 100 m) ----------
  r.get('/department/nearby-groups', auth, wrap(async (req, res) => {
    if (req.user.role !== 'department') throw new HttpError(403, 'Only department users can view nearby complaints.', 'FORBIDDEN');
    const RADIUS = 100;
    const { rows } = await pool.query(
      `with mine as (
         select c.id, c.title, c.status, c.address, c.accepted_at, c.acceptance_deadline, c.expected_completion, st_transform(c.location::geometry, 32644) as g
         from complaints c where c.department_id = $1 and not c.is_fake and c.status <> 'Resolved'),
       clustered as (select m.*, st_clusterdbscan(m.g, eps := $2, minpoints := 2) over () as cid from mine m),
       grouped as (
         select cl.*, count(*) over (partition by cl.cid) as n, min(cl.id) over (partition by cl.cid) as gkey,
                st_centroid(st_collect(cl.g) over (partition by cl.cid)) as centre,
                (select coalesce(max(st_distance(cl.g, o.g)), 0) from clustered o where o.cid = cl.cid) as row_spread
         from clustered cl where cl.cid is not null)
       select gr.gkey, gr.n::int as n, max(gr.row_spread) over (partition by gr.cid) as spread, gr.id, gr.title, gr.status, gr.address,
              gr.accepted_at, gr.acceptance_deadline, gr.expected_completion, st_distance(gr.g, gr.centre) as dist
       from grouped gr order by gr.n desc, gr.gkey, dist`, [req.user.department_id, RADIUS]);
    const groups = new Map();
    rows.forEach((x) => {
      if (!groups.has(x.gkey)) groups.set(x.gkey, { key: x.gkey, address: x.address, count: x.n, spread: x.spread, rows: [] });
      groups.get(x.gkey).rows.push({ id: x.id, title: x.title, status: x.status, address: x.address, acceptedAt: x.accepted_at,
        acceptanceDeadline: x.acceptance_deadline, expectedCompletion: x.expected_completion, distance: x.dist });
    });
    const list = [...groups.values()];
    res.json({ radius: RADIUS, groups: list, grouped: list.reduce((t, g) => t + g.count, 0) });
  }));

  // ---------- statistics ----------
  r.get('/stats/admin', auth, wrap(async (req, res) => {
    if (req.user.role !== 'admin') throw new HttpError(403, 'You are not allowed to do this.', 'FORBIDDEN');
    const rows = await rowsFor();
    const acc = (await pool.query(`select count(*) filter (where role='citizen')::int citizens, count(*) filter (where role='department')::int dept_users, count(*) filter (where role='admin')::int admins,
                                          (select count(*)::int from departments) departments from profiles`)).rows[0];
    res.json({ ...statsFor(rows), unaccepted: unacceptedCount(rows), rejected: rows.filter((c) => c.status === 'Submitted' && c.was_rejected).length,
      departments: await perfAll(false), accounts: { citizens: acc.citizens, departments: acc.departments, departmentUsers: acc.dept_users, admins: acc.admins } });
  }));
  r.get('/stats/department', auth, wrap(async (req, res) => {
    if (req.user.role !== 'department') throw new HttpError(403, 'You are not allowed to do this.', 'FORBIDDEN');
    const rows = await rowsFor('and c.department_id = $1', [req.user.department_id]);
    res.json({ ...statsFor(rows), performance: { id: req.user.department_id, ...(await performanceFor(pool, req.user.department_id)) }, unaccepted: unacceptedCount(rows) });
  }));

  // ---------- public (no login): totals and map points only ----------
  r.get('/public/stats', wrap(async (req, res) => res.json({ ...statsFor(await rowsFor()), departments: await perfAll(true) })));
  r.get('/public/complaints', wrap(async (req, res) => {
    const { rows } = await pool.query(
      `select c.id, c.title, c.department_id, d.name as department_name, c.status, c.latitude, c.longitude, c.address, c.created_at,
              (select count(*)::int from complaint_supports s where s.complaint_id = c.id) as support_count
       from complaints c left join departments d on d.id = c.department_id where not c.is_fake order by c.created_at desc`);
    res.json(rows.map((c) => ({ id: c.id, title: c.title, departmentId: c.department_id, departmentName: c.department_name, status: c.status,
      lat: c.latitude, lng: c.longitude, address: c.address, createdAt: c.created_at, supportCount: c.support_count })));
  }));

  return r;
}
