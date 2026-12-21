// Checks that the security rules really work, by logging in as different people with the PUBLIC (anon) key.
// Run from the "backend" folder:   npm run verify
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import { buildSeed } from '../../src/data/demoData.js';

const { SUPABASE_URL: url, SUPABASE_ANON_KEY: anonKey, SUPABASE_SERVICE_ROLE_KEY: serviceKey } = process.env;
if (!url || !anonKey || !serviceKey) {
  console.error('Fill SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY in backend/.env first.');
  process.exit(1);
}
const opts = { auth: { autoRefreshToken: false, persistSession: false } };
const admin = createClient(url, serviceKey, opts);            // sees everything: used only to know the right answers
const seed = buildSeed();

let passed = 0; let failed = 0;
const check = (name, ok, extra = '') => { ok ? (passed += 1) : (failed += 1); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? `  -> ${extra}` : ''}`); };
const blocked = (r) => !!r.error || (r.data || []).length === 0;
const count = async (q) => (await q).count;

async function loginAs(email) {
  const client = createClient(url, anonKey, opts);
  const { error } = await client.auth.signInWithPassword({ email, password: 'demo1234' });
  if (error) throw new Error(`Cannot log in as ${email}: ${error.message}. Did you run "npm run seed"?`);
  return client;
}
const demo = (role) => seed.users.find((u) => u.role === role);
const profileOf = async (email) => (await admin.from('profiles').select('id, department_id').eq('email', email).single()).data;

const totalAll = await count(admin.from('complaints').select('*', { count: 'exact', head: true }));
const totalLive = await count(admin.from('complaints').select('*', { count: 'exact', head: true }).eq('is_fake', false));

console.log('\n--- Visitor without login ---');
const anon = createClient(url, anonKey, opts);
check('cannot read complaints', blocked(await anon.from('complaints').select('id')));
check('cannot read profiles', blocked(await anon.from('profiles').select('id')));
check('cannot read departments (they hold emails)', blocked(await anon.from('departments').select('id')));
const pub = await anon.from('public_complaints').select('*');
check('can read the public complaints view', !pub.error && pub.data.length === totalLive, `${pub.data?.length} of ${totalLive}`);
check('public view shows no private fields', pub.data?.length > 0 && !('citizen_id' in pub.data[0]) && !('description' in pub.data[0]));
check('public_stats works', !(await anon.rpc('public_stats')).error);
const scores = await anon.rpc('public_department_scores');
check('department scores are public', !scores.error && scores.data.length === seed.departments.filter((d) => d.active).length);

console.log('\n--- Citizen ---');
const cz = demo('citizen'); const czClient = await loginAs(cz.email); const czP = await profileOf(cz.email);
const mine = await czClient.from('complaints').select('id, citizen_id');
const expectMine = await count(admin.from('complaints').select('*', { count: 'exact', head: true }).eq('citizen_id', czP.id).eq('is_fake', false));
check('sees only their own complaints', !mine.error && mine.data.length === expectMine && mine.data.every((r) => r.citizen_id === czP.id), `${mine.data?.length} rows`);
check('cannot become an admin', !!(await czClient.from('profiles').update({ role: 'admin' }).eq('id', czP.id)).error);
check('cannot create a complaint directly', !!(await czClient.from('complaints').insert({ title: 'Direct insert', description: 'This should not be allowed', citizen_id: czP.id, location: 'SRID=4326;POINT(80.2 13.0)' })).error);
check('cannot read fake reports', blocked(await czClient.from('fake_reports').select('id')));
check('cannot read account history', blocked(await czClient.from('account_creation_log').select('id')));
check('can search nearby complaints', !(await czClient.rpc('nearby_complaints', { p_lat: 13.0418, p_lng: 80.2341, p_radius: 5000 })).error);

console.log('\n--- Department (Roads) ---');
const rd = seed.users.find((u) => u.email.startsWith('roads@')); const rdClient = await loginAs(rd.email); const rdP = await profileOf(rd.email);
const rdRows = await rdClient.from('complaints').select('id, department_id, is_fake');
const expectRd = await count(admin.from('complaints').select('*', { count: 'exact', head: true }).eq('department_id', rdP.department_id).eq('is_fake', false));
check('sees only its own department complaints', !rdRows.error && rdRows.data.length === expectRd && rdRows.data.every((r) => r.department_id === rdP.department_id && !r.is_fake), `${rdRows.data?.length} rows`);
const groups = await rdClient.rpc('department_nearby_groups', { p_radius: 100 });
check('Nearby Complaints groups work', !groups.error, `${groups.data?.length} rows`);
check('cannot change a complaint', !!(await rdClient.from('complaints').update({ status: 'Resolved' }).eq('department_id', rdP.department_id)).error);

console.log('\n--- Administrator ---');
const ad = demo('admin'); const adClient = await loginAs(ad.email);
const all = await adClient.from('complaints').select('id');
check('sees all complaints (including fake)', !all.error && all.data.length === totalAll, `${all.data?.length} rows`);
check('can read account history', !(await adClient.from('account_creation_log').select('id')).error && (await adClient.from('account_creation_log').select('id')).data.length > 0);
check('can read fake reports', (await adClient.from('fake_reports').select('id')).data?.length > 0);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);