import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
if (!url || !anonKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Create the file civicloop/.env (see .env.example) and restart "npm run dev".');
}
// The anon key is public by design. Security comes from the database rules, not from hiding this key.
export const supabase = createClient(url, anonKey);
