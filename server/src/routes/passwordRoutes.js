import { Router } from 'express';
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { fail } from '../utils/http.js';

const sha = (v) => createHash('sha256').update(v).digest('hex');

const html = (link) => `<div style="background:#f1f5f9;padding:32px 16px;font-family:Arial,sans-serif">
  <div style="max-width:480px;margin:auto;background:#ffffff;border-radius:12px;overflow:hidden">
    <div style="background:#0f172a;padding:20px;color:#FC8019;font-size:24px;font-weight:bold">SwiftOps</div>
    <div style="padding:24px;color:#0f172a;line-height:1.6">
      <h2 style="margin-top:0">Reset your password</h2>
      <p>We received a request to reset your SwiftOps password.</p>
      <p><a href="${link}" style="display:inline-block;background:#FC8019;color:#0f172a;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold">Reset password</a></p>
      <p style="color:#64748b;font-size:13px">This link works for 15 minutes. If you did not ask for this, you can ignore this email.</p>
    </div>
  </div>
</div>`;

async function sendLink(email, link) {
  // Render's free plan blocks SMTP ports, so send through Brevo's HTTPS API
  if (process.env.BREVO_API_KEY) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ sender: { email: process.env.MAIL_FROM, name: 'SwiftOps' }, to: [{ email }], subject: 'Reset your SwiftOps password', textContent: `This link works for 15 minutes: ${link}`, htmlContent: html(link) }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`Brevo returned ${res.status}`);
    return;
  }
  if (process.env.SMTP_URL) return nodemailer.createTransport(process.env.SMTP_URL).sendMail({ from: process.env.MAIL_FROM, to: email, subject: 'Reset your SwiftOps password', text: `This link works for 15 minutes: ${link}`, html: html(link) });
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
