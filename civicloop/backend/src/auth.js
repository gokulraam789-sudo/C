import { HttpError } from './http.js';

/** Real token check: asks Supabase Auth who the token belongs to. */
export const supabaseTokenVerifier = (supabase) => async (token) => {
  const { data, error } = await supabase.auth.getUser(token);
  return error || !data?.user ? null : data.user.id;
};

/** Loads the logged-in user's profile. Deactivated accounts are rejected on every request. */
export function authenticate({ pool, verifyToken }, required = true) {
  return async (req, res, next) => {
    try {
      const header = req.headers.authorization || '';
      const token = header.startsWith('Bearer ') ? header.slice(7) : null;
      if (!token) {
        if (required) throw new HttpError(401, 'Please log in.', 'NO_TOKEN');
        return next();
      }
      const userId = await verifyToken(token);
      if (!userId) throw new HttpError(401, 'Your session has expired. Please log in again.', 'BAD_TOKEN');
      const { rows } = await pool.query('select * from profiles where id = $1', [userId]);
      const p = rows[0];
      if (!p) throw new HttpError(403, 'No profile found for this account.', 'NO_PROFILE');
      if (!p.active) throw new HttpError(403, 'This account has been deactivated. Please contact the administrator.', 'ACCOUNT_DEACTIVATED');
      req.user = p;
      next();
    } catch (e) { next(e); }
  };
}

export const allow = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : next(new HttpError(403, 'You are not allowed to do this.', 'FORBIDDEN'));
