import { useState } from 'react';
import { api } from '../../lib/api';

const PROMPTS = [
  ['Shift brief', 'Give a 3 bullet shift brief: which zones are late and how many riders are free.'],
  ['Late orders and free riders', 'Har zone mein kitne orders late hain aur kaunsa rider free hai?'],
  ['Delay summary', 'Late orders abhi kis stage par atke hain?'],
];

export default function CoPilot() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);

  async function ask(text: string) {
    setBusy(true);
    setReply('Checking live data…');
    try {
      const { answer, ai } = await api('/copilot', { question: text });
      setReply(ai ? answer : `AI is unavailable. Live data:\n${answer}`);
    } catch (err) { setReply((err as Error).message); }
    setBusy(false);
  }

  return (
    <>
      <button className="ghost !w-auto" onClick={() => setOpen(true)}>✨ Ops Co-Pilot</button>
      {open && (
        <aside className="fixed inset-y-0 right-0 z-[1001] w-full max-w-sm space-y-3 overflow-y-auto bg-slate-950 p-6">
          <button className="ghost" onClick={() => setOpen(false)}>Close</button>
          {PROMPTS.map(([label, text]) => <button key={label} className="ghost" disabled={busy} onClick={() => ask(text)}>{label}</button>)}
          <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); ask(question); }}>
            <input className="field" aria-label="Question" placeholder="Ask about orders or riders" maxLength={300} value={question} onChange={(e) => setQuestion(e.target.value)} required />
            <button className="btn" disabled={busy}>Ask</button>
          </form>
          <p role="status" className="whitespace-pre-wrap">{reply}</p>
          <small className="text-slate-400">AI can make mistakes. Check numbers on the dashboard.</small>
        </aside>
      )}
    </>
  );
}
