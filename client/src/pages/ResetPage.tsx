import { useState, type FormEvent } from 'react';
import { api } from '../lib/api';

export default function ResetPage() {
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  function submit(e: FormEvent) {
    e.preventDefault();
    api('/auth/reset', { token: location.hash.slice(1), password }, null)
      .then(() => setMessage('Password changed. You can log in now.'))
      .catch((err: Error) => setMessage(err.message));
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-3 p-6">
      <h1 className="text-xl font-bold">Set a new password</h1>
      <input className="field" type="password" aria-label="New password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
      <button className="btn">Save password</button>
      <p role="status">{message}</p>
      <a className="underline" href="/login">Back to login</a>
    </form>
  );
}
