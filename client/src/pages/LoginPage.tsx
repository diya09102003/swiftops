import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import { startSession } from '../services/authService';

const DEMOS = [['City Manager', 'CITY_MANAGER'], ['Hub Supervisor', 'POD_SUPERVISOR']];

export default function LoginPage() {
  const [signup, setSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [art, setArt] = useState(true);
  const [installer, setInstaller] = useState<any>((window as any).installPrompt);
  useEffect(() => {
    const ready = () => setInstaller((window as any).installPrompt);
    addEventListener('can-install', ready);
    return () => removeEventListener('can-install', ready);
  }, []);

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
    <main className="flex min-h-dvh flex-col bg-slate-950 md:grid md:place-items-center md:p-3">
      <div className="flex w-full flex-1 flex-col md:grid md:max-w-5xl md:flex-none md:grid-cols-2 md:overflow-hidden md:rounded-[2rem] md:bg-slate-900 md:shadow-2xl">
        <section className="flex flex-col items-center justify-center bg-gradient-to-br from-[#fff7ed] to-[#ffe4c7] px-6 pb-12 pt-8 text-center text-slate-900 md:rounded-r-[45%_50%] md:p-6">
          <h1 className="text-4xl font-extrabold text-[#ea6a00] md:text-5xl">SwiftOps</h1>
          <p className="mt-2 max-w-xs text-sm font-medium md:text-base">Riders, orders and delays, live on one screen.</p>
          {art ? <img src="/login-hero.png" alt="" onError={() => setArt(false)} className="mt-4 max-h-48 w-full max-w-md object-contain md:max-h-[48vh]" />
            : <div aria-hidden className="mt-4 text-6xl md:text-8xl">🛵</div>}
        </section>

        <form onSubmit={submit} className="-mt-6 flex-1 space-y-3 rounded-t-3xl bg-slate-900 px-6 py-7 md:mt-0 md:py-4 md:self-center md:rounded-none md:px-12">
          <div className="mx-auto w-full max-w-sm space-y-3 md:space-y-2">
            {installer && <button type="button" className="ghost !rounded-full" onClick={() => { installer.prompt(); (window as any).installPrompt = null; setInstaller(null); }}>📲 Install SwiftOps app</button>}
            <h2 className="text-3xl font-bold md:text-2xl">{signup ? 'Create account' : 'Welcome back'}</h2>
            <p className="text-sm text-slate-400">{signup ? 'You get your own workspace as City Manager.' : 'Log in to your control tower.'}</p>
            {signup && <input className="field !rounded-full !px-5 !py-3 md:!py-2" aria-label="Full name" autoComplete="name" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} required />}
            <input className="field !rounded-full !px-5 !py-3 md:!py-2" type="email" aria-label="Email" autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <div className="relative">
              <input className="field !rounded-full !px-5 !py-3 md:!py-2 !pr-20" type={show ? 'text' : 'password'} aria-label="Password" autoComplete={signup ? 'new-password' : 'current-password'} placeholder={signup ? 'Password (8+ characters)' : 'Password'} minLength={signup ? 8 : 1} value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-[#FC8019]" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
            </div>
            {!signup && <button type="button" className="block w-full text-right text-sm text-[#FC8019]" onClick={() => run(async () => {
              if (!email) throw new Error('Enter your email first.');
              await api('/auth/forgot', { email }, null);
              setMessage(`Check your inbox. If an account exists for ${email}, a reset link is on its way. Nothing yet? Check Spam and the spelling.`);
            })}>Forgot password?</button>}
            <button className="btn w-full !rounded-full !py-3 md:!py-2" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}</button>
            {message && <p role="status" className="text-center text-sm text-amber-300">{message}</p>}
            <p className="text-center text-sm text-slate-400">{signup ? 'Already have an account?' : 'New to SwiftOps?'}{' '}
              <button type="button" className="font-semibold text-[#FC8019]" onClick={() => { setSignup(!signup); setMessage(''); }}>{signup ? 'Log in' : 'Create account'}</button>
            </p>
            <p className="pt-2 text-center text-xs uppercase tracking-wide text-slate-500">Try the demo, no signup</p>
            <div className="grid grid-cols-2 gap-2">
              {DEMOS.map(([label, role]) => <button type="button" key={role} className="ghost !rounded-full !px-2 text-sm" disabled={busy} onClick={() => run(() => startSession('/auth/demo', { role }))}>{label}</button>)}
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
