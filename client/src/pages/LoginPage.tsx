import { useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import { startSession } from '../services/authService';

const DEMOS = [['Login as City Manager (full access)', 'CITY_MANAGER'], ['Login as Hub Supervisor (restricted)', 'POD_SUPERVISOR']];

export default function LoginPage() {
  const [signup, setSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(task: () => Promise<unknown>) {
    setBusy(true);
    setMessage('');
    try { await task(); }
    catch (err) { setMessage((err as Error).message); }
    finally { setBusy(false); }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    run(() => startSession(signup ? '/auth/signup' : '/auth/login', { name, email, password }));
  }

  return (
    <main className="grid min-h-screen md:grid-cols-2">
      <section className="flex flex-col justify-center bg-slate-950 p-12">
        <h1 className="text-5xl font-bold text-[#FC8019]">SwiftOps</h1>
        <p className="mt-3 text-slate-300">Hyperlocal fleet and logistics command center. Concept project with sample data.</p>
      </section>
      <form onSubmit={submit} className="m-auto w-full max-w-md space-y-3 p-6">
        <div className="flex gap-2">
          <button type="button" className={signup ? 'ghost' : 'btn'} onClick={() => setSignup(false)}>Log in</button>
          <button type="button" className={signup ? 'btn' : 'ghost'} onClick={() => setSignup(true)}>Create account</button>
        </div>
        {signup && <>
          <input className="field" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} required />
          <p className="text-sm text-slate-400">Your account gets its own workspace and you are its City Manager.</p>
        </>}
        <input className="field" type="email" placeholder="Work email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="field" type="password" placeholder="Password (8+ characters)" minLength={signup ? 8 : 1} value={password} onChange={(e) => setPassword(e.target.value)} required />
        {!signup && <button type="button" className="text-sm text-[#FC8019]" onClick={() => run(async () => {
          if (!email) throw new Error('Enter your email first.');
          await api('/auth/forgot', { email }, null);
          setMessage('If this email is registered, a reset link has been sent.');
        })}>Forgot password?</button>}
        <button className="btn" disabled={busy}>{signup ? 'Create account' : 'Log in'}</button>
        <p className="pt-3 text-center text-sm text-slate-400">Instant recruiter access (no signup)</p>
        {DEMOS.map(([label, role]) => <button type="button" key={role} className="ghost" disabled={busy} onClick={() => run(() => startSession('/auth/demo', { role }))}>{label}</button>)}
        {message && <p role="status" className="text-amber-300">{message}</p>}
      </form>
    </main>
  );
}
