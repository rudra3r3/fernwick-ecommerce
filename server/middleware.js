import jwt from 'jsonwebtoken';

export const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
export const fail = (status, message) => Object.assign(new Error(message), { status });

export function requireAuth(req, res, next) {
  const raw = req.headers.authorization || '';
  try {
    req.user = jwt.verify(raw.replace('Bearer ', ''), process.env.JWT_SECRET);
    next();
  } catch {
    next(fail(401, 'Please log in'));
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user?.isAdmin) return next(fail(403, 'Admins only'));
  next();
}
