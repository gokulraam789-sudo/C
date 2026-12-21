import { createClient } from '@supabase/supabase-js';
import { config } from './config.js';
import { createPool } from './db.js';
import { createApp } from './app.js';
import { supabaseTokenVerifier } from './auth.js';
import { HttpError } from './http.js';

for (const k of ['supabaseUrl', 'serviceKey', 'databaseUrl']) {
  if (!config[k]) { console.error(`Missing setting: ${k}. Check backend/.env (see .env.example).`); process.exit(1); }
}
const supabase = createClient(config.supabaseUrl, config.serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

const storage = {
  async upload(path, buffer, mime) {
    const { error } = await supabase.storage.from(config.bucket).upload(path, buffer, { contentType: mime, upsert: false });
    if (error) throw new Error(`Photo upload failed: ${error.message}`);
  },
  async signedUrls(paths, seconds) {
    const map = new Map();
    const { data } = await supabase.storage.from(config.bucket).createSignedUrls(paths, seconds);
    (data || []).forEach((d) => { if (d.signedUrl) map.set(d.path, d.signedUrl); });
    return map;
  },
};

const authAdmin = {
  async createUser({ email, password, name }) {
    const { data, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } });
    if (error) throw new HttpError(/already|registered|exists/i.test(error.message) ? 409 : 400, /already|registered|exists/i.test(error.message) ? 'That email is already registered.' : error.message);
    return { id: data.user.id };
  },
};

const app = createApp({ pool: createPool(config.databaseUrl), verifyToken: supabaseTokenVerifier(supabase), storage, authAdmin, frontendOrigins: config.frontendOrigins });
app.listen(config.port, () => console.log(`CivicLoop API running on port ${config.port}  (allowed origins: ${config.frontendOrigins.join(', ')})`));
