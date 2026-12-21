import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { authenticate } from './auth.js';
import { errorHandler } from './http.js';
import { complaintRoutes } from './routes/complaints.js';
import { adminRoutes } from './routes/admin.js';
import { miscRoutes } from './routes/misc.js';

/**
 * deps = { pool, verifyToken, storage, authAdmin, frontendOrigins }
 * Everything outside the server (database, Supabase login, photo storage) is passed in,
 * which keeps this file easy to test.
 */
export function createApp(deps) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({
    origin(origin, cb) { cb(null, !origin || deps.frontendOrigins.includes(origin)); },   // allowlist only
    credentials: false,
  }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many requests. Please slow down.' } }));

  app.get('/health', async (req, res) => {
    try { await deps.pool.query('select 1'); res.json({ status: 'ok', database: 'ok', time: new Date().toISOString() }); }
    catch { res.status(503).json({ status: 'error', database: 'down' }); }
  });

  const auth = authenticate(deps, true);
  auth.optional = authenticate(deps, false);
  const api = express.Router();
  api.use(complaintRoutes(deps, auth));
  api.use(adminRoutes(deps, auth));
  api.use(miscRoutes(deps, auth));
  app.use('/api', api);

  app.use((req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use(errorHandler);
  return app;
}
