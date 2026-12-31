import { Router } from 'express';
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { fail } from '../utils/http.js';

const sha = (v) => createHash('sha256').update(v).digest('hex');

// Tables and inline styles, because email apps ignore most modern CSS
const html = (link) => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">Your SwiftOps password reset link, valid for 15 minutes.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9"><tr><td align="center" style="padding:32px 16px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden">
    <tr><td align="center" bgcolor="#0f172a" style="padding:28px">
      <div style="font-size:28px;font-weight:bold;color:#FC8019">SwiftOps</div>
      <div style="font-size:13px;color:#cbd5e1;padding-top:4px">Fleet and delivery control tower</div>
    </td></tr>
    <tr><td align="center" style="padding:32px 28px 8px;color:#0f172a">
      <div style="font-size:40px">&#128274;</div>
      <h1 style="font-size:22px;margin:12px 0">Reset your password</h1>
      <p style="font-size:15px;line-height:1.6;color:#475569;margin:0 0 24px">Hi there, we received a request to reset the password for your SwiftOps account. Tap the button below to choose a new one.</p>
      <table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#FC8019" style="border-radius:999px">
        <a href="${link}" style="display:inline-block;padding:14px 36px;font-size:16px;font-weight:bold;color:#0f172a;text-decoration:none">Reset password</a>
      </td></tr></table>
      <p style="font-size:13px;color:#64748b;margin:24px 0 8px">This link expires in 15 minutes.</p>
      <p style="font-size:13px;color:#64748b;margin:0 0 16px">Button not working? <a href="${link}" style="color:#ea6a00">Open the reset page</a></p>
    </td></tr>
    <tr><td align="center" style="padding:20px 28px;border-top:1px solid #e2e8f0;font-size:12px;line-height:1.5;color:#94a3b8">
      If you did not ask for this, ignore this email. Your password stays the same.
    </td></tr>
  </table>
</td></tr></table></body></html>`;

async function sendLink(email, link) {
  const subject = `Reset your SwiftOps password (${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', second: '2-digit' })})`;
  // Render's free plan blocks SMTP ports, so send through Brevo's HTTPS API
  if (process.env.BREVO_API_KEY) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ sender: { email: process.env.MAIL_FROM, name: 'SwiftOps' }, to: [{ email }], subject, textContent: `Reset your SwiftOps password (valid for 15 minutes): ${link}`, htmlContent: html(link) }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`Brevo returned ${res.status}`);
    return;
  }
  if (process.env.SMTP_URL) return nodemailer.createTransport(process.env.SMTP_URL).sendMail({ from: process.env.MAIL_FROM, to: email, subject, text: `Reset your SwiftOps password (valid for 15 minutes): ${link}`, html: html(link) });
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
