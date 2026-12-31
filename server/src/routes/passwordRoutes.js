import { Router } from 'express';
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { fail } from '../utils/http.js';

const sha = (v) => createHash('sha256').update(v).digest('hex');

async function sendLink(email, link) {
  // Render's free plan blocks SMTP ports, so send through Brevo's HTTPS API
  if (process.env.BREVO_API_KEY) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ sender: { email: process.env.MAIL_FROM, name: 'SwiftOps' }, to: [{ email }], subject: 'Reset your SwiftOps password', textContent: `This link works for 15 minutes: ${link}` }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`Brevo returned ${res.status}`);
    return;
  }
  if (process.env.SMTP_URL) return nodemailer.createTransport(process.env.SMTP_URL).sendMail({ from: process.env.MAIL_FROM, to: email, subject: 'Reset your SwiftOps password', text: `This link works for 15 minutes: ${link}` });
  if (process.env.NODE_ENV !== 'production') console.log(`Password reset link for ${email}: ${link}`);
}

export function passwordRoutes(query) {
  const router = Router();

  router.post('/forgot', async (req, res) => {
    const email = String(req.body?.email).toLowerCase();
    const token = randomBytes(32).toString('hex');
    const rows = await query("UPDATE users SET reset_hash = $1, reset_expires = now() + interval '15 minutes' WHERE email = $2 AND email NOT LIKE '%.demo@example.com' RETURNING id", [sha(token), email]);
    // APP_URL is fixed by config so the link cannot be redirected by request headers
    if (rows.length) sendLink(email, `${process.env.APP_URL || 'http://localhost:5173'}/reset#${token}`).catch((err) => console.error('Email failed:', err.message));
    res.json({ ok: true });
  });

  router.post('/reset', async (req, res) => {
    const { token, password } = req.body ?? {};
    if (typeof password !== 'string' || password.length < 8) return fail(res, 400, 'Password must be 8+ characters');
    const rows = await query('UPDATE users SET password_hash = $1, reset_hash = NULL, reset_expires = NULL WHERE reset_hash = $2 AND reset_expires > now() RETURNING id', [await bcrypt.hash(password, 10), sha(String(token))]);
    return rows.length ? res.json({ ok: true }) : fail(res, 400, 'Reset link is invalid or expired');
  });

  return router;
}
