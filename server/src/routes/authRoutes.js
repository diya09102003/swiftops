import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { SECRET } from '../config/env.js';
import { fail } from '../utils/http.js';

export function authRoutes(query) {
  const router = Router();
  const session = async (res, user) => {
    const [hub] = await query('SELECT name FROM hubs WHERE id = $1', [user.hub_id]);
    const profile = { name: user.name, role: user.role, assignedHub: hub?.name ?? 'All Jaipur', own: user.org_id > 0 };
    res.json({ profile, token: jwt.sign({ role: user.role, hub: user.hub_id, org: user.org_id }, SECRET, { expiresIn: '8h' }) });
  };

  router.post('/signup', async (req, res) => {
    const { name, email, password } = req.body ?? {};
    if (![name, email, password].every((v) => typeof v === 'string') || !name.trim() || !email.includes('@') || password.length < 8)
      return fail(res, 400, 'Name, valid email and a password of 8+ characters are required');
    // Signup creates a new, empty workspace that only this account can see
    let [user] = await query(`INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'CITY_MANAGER')
      ON CONFLICT (email) DO NOTHING RETURNING *`, [name.trim(), email.toLowerCase(), await bcrypt.hash(password, 10)]);
    if (user) [user] = await query('UPDATE users SET org_id = id WHERE id = $1 RETURNING *', [user.id]);
    return user ? session(res, user) : fail(res, 409, 'Email is already registered');
  });

  router.post('/login', async (req, res) => {
    const [user] = await query('SELECT * FROM users WHERE email = $1', [String(req.body?.email).toLowerCase()]);
    if (!user || !(await bcrypt.compare(String(req.body?.password), user.password_hash))) return fail(res, 401, 'Incorrect email or password');
    return session(res, user);
  });

  router.post('/demo', async (req, res) => {
    if (process.env.DEMO_LOGIN === 'false') return fail(res, 403, 'Demo login is disabled');
    const email = req.body?.role === 'CITY_MANAGER' ? 'manager.demo@example.com' : 'hub.demo@example.com';
    const [user] = await query('SELECT * FROM users WHERE email = $1', [email]);
    return session(res, user);
  });

  return router;
}
