import jwt from 'jsonwebtoken';
import { SECRET } from '../config/env.js';
import { fail } from '../utils/http.js';

export function requireAuth(req, res, next) {
  try {
    req.user = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET);
    if (req.user.role === 'RIDER') return fail(res, 403, 'Staff access only');
    next();
  } catch {
    fail(res, 401, 'Please log in');
  }
}
