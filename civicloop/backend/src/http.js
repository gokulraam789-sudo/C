import { z } from 'zod';

export class HttpError extends Error {
  constructor(status, message, code) { super(message); this.status = status; this.code = code; }
}
export const bad = (m) => new HttpError(400, m);
export const forbidden = (m = 'You are not allowed to do this.') => new HttpError(403, m, 'FORBIDDEN');
export const notFound = (m = 'Not found.') => new HttpError(404, m);
export const conflict = (m) => new HttpError(409, m);

export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Validates data with a Zod schema; the first problem becomes a friendly 400 error. */
export function parse(schema, data) {
  const r = schema.safeParse(data);
  if (!r.success) throw bad(r.error.issues[0].message);
  return r.data;
}
export { z };

export function errorHandler(err, req, res, _next) {   // eslint-disable-line no-unused-vars
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, code: err.code });
  if (err?.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'Each photo must be 5 MB or smaller.' });
  if (err?.name === 'MulterError') return res.status(400).json({ error: 'Upload problem: ' + err.message });
  if (err?.code === '23505') return res.status(409).json({ error: 'This already exists.' });
  console.error(err);                                   // full detail stays in the server log
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
}
