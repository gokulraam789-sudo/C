// Loads the Chennai demo data into your Supabase project.
// Safe to run again and again: accounts are looked up by email, rows are updated in place.
//
// Run from the "backend" folder:   npm run seed
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import { buildSeed } from '../../src/data/demoData.js';   // the same demo data the frontend used in Phase 1
import { buildRows } from './lib/buildRows.js';

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

// The service-role key can do anything, so this script runs only on the server side (never in the browser).
const db = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
const DEMO_PASSWORD = 'demo1234';
const seed = buildSeed();

function must(label, result) {
  if (result.error) {
    console.error(`✗ ${label}: ${result.error.message}`);
    process.exit(1);
  }
  console.log(`✓ ${label}`);
}

// 1) Create (or find) the login accounts using the Supabase Admin API.
async function ensureAuthUsers() {
  const existing = new Map();
  for (let page = 1; ; page += 1) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) { console.error(`✗ list users: ${error.message}`); process.exit(1); }
    data.users.forEach((u) => existing.set((u.email || '').toLowerCase(), u));
    if (data.users.length < 200) break;
  }
  const ids = new Map();
  for (const u of seed.users) {
    const meta = { name: u.name, mobile: u.mobile };
    const found = existing.get(u.email.toLowerCase());
    if (found) {
      must(`account exists, password reset: ${u.email}`, await db.auth.admin.updateUserById(found.id, { password: DEMO_PASSWORD, email_confirm: true, user_metadata: meta }));
      ids.set(u.id, found.id);
    } else {
      const res = await db.auth.admin.createUser({ email: u.email, password: DEMO_PASSWORD, email_confirm: true, user_metadata: meta });
      must(`account created: ${u.email}`, res);
      ids.set(u.id, res.data.user.id);
    }
  }
  return ids;
}

const authIds = await ensureAuthUsers();
const rows = buildRows(seed, authIds);

// 2) Departments, profiles (role + department), settings
must('departments', await db.from('departments').upsert(rows.departments, { onConflict: 'id' }));
must('profiles (roles and departments)', await db.from('profiles').upsert(rows.profiles, { onConflict: 'id' }));
must('settings', await db.from('settings').upsert(rows.settings, { onConflict: 'id' }));

// 3) Complaints, then everything that belongs to them
must('complaints', await db.from('complaints').upsert(rows.complaints, { onConflict: 'id' }));
const complaintIds = rows.complaints.map((c) => c.id);
for (const table of ['complaint_images', 'complaint_supports', 'complaint_updates', 'complaint_status_history', 'resolution_verifications']) {
  must(`clear old ${table}`, await db.from(table).delete().in('complaint_id', complaintIds));
}
must('complaint_images', await db.from('complaint_images').insert(rows.images));
must('complaint_supports', await db.from('complaint_supports').insert(rows.supports));
must('complaint_updates', await db.from('complaint_updates').insert(rows.updates));
must('complaint_status_history', await db.from('complaint_status_history').insert(rows.history));
must('resolution_verifications', await db.from('resolution_verifications').insert(rows.verifications));

// 4) Notifications, fake reports, account history
must('notifications', await db.from('notifications').upsert(rows.notifications, { onConflict: 'id' }));
must('fake_reports', await db.from('fake_reports').upsert(rows.fakeReports, { onConflict: 'id' }));
must('account_creation_log', await db.from('account_creation_log').upsert(rows.accountLog, { onConflict: 'id' }));

// 5) New complaints must continue after the demo ones (CL-2026-0030, ...)
must('complaint number sequence', await db.rpc('admin_set_complaint_seq', { p_value: rows.complaintSeq }));

console.log('\nDone. Demo accounts (password for all: demo1234):');
seed.users.forEach((u) => console.log(`  ${u.role.padEnd(10)} ${u.email}`));
console.log('\nThese accounts are for demonstration only. Change or deactivate them after the event.');