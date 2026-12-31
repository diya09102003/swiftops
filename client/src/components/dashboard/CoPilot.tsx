import { useEffect, useState } from 'react';
import { Bot } from 'lucide-react';
import { api } from '../../lib/api';

const PROMPTS = [
  ['Shift brief', 'Give a 3 bullet shift brief: which zones are late and how many riders are free.'],
  ['Late orders and free riders', 'Har zone mein kitne orders late hain aur kaunsa rider free hai?'],
  ['Delay summary', 'Late orders abhi kis stage par atke hain?'],
];

export default function CoPilot() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [used, setUsed] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setUsed(true), 3000);
    return () => clearTimeout(timer);
  }, []);
  const [asked, setAsked] = useState('');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);

  async function ask(text: string, shown: string) {
    setAsked(shown);
    setBusy(true);
    setReply('Checking live data…');
    try {
      const { answer, ai } = await api('/copilot', { question: text });
      setReply(ai ? answer : `Live summary (AI is offline right now):\n${answer}`);
    } catch (err) { setReply((err as Error).message); }
    setBusy(false);
  }

  return (
    <>
      {!open && (
        <div className="fixed bottom-20 right-3 z-[1050] flex items-center gap-2 md:bottom-6 md:right-6">
          {!used && <span className="rounded-2xl rounded-br-none bg-white px-3 py-2 text-sm font-medium text-slate-900 shadow-lg">How may I help you?</span>}
          <button className="grid h-14 w-14 cursor-pointer place-items-center rounded-full bg-[#FC8019] text-slate-900 shadow-lg" aria-label="Open Ops Co-Pilot" onClick={() => { setOpen(true); setUsed(true); }}><Bot size={30} /></button>
        </div>
      )}
      {open && (
        <aside className="fixed inset-y-0 right-0 z-[1200] flex w-full flex-col bg-slate-950 sm:max-w-sm sm:border-l sm:border-slate-700">
          <header className="flex items-center justify-between border-b border-slate-800 p-4">
            <div><b className="text-lg">Ops Co-Pilot</b><p className="text-xs text-slate-400">Live orders and riders</p></div>
            <button className="ghost !w-auto" aria-label="Close" onClick={() => setOpen(false)}>✕</button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto p-4" role="status">
            <p className="card mr-6">{asked ? 'Ask me anything else about orders or riders.' : 'Hello! How can I help with your shift?'}</p>
            {asked && <p className="ml-10 rounded-xl bg-[#FC8019] p-3 text-slate-900">{asked}</p>}
            {reply && <p className="card mr-6 whitespace-pre-wrap leading-relaxed">{reply}</p>}
          </div>
          <footer className="space-y-2 border-t border-slate-800 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="flex flex-wrap gap-2">
              {PROMPTS.map(([label, text]) => <button key={label} className="ghost !w-auto shrink-0 !rounded-full !px-3 !py-1 text-sm" disabled={busy} onClick={() => ask(text, label)}>{label}</button>)}
            </div>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(question, question); setQuestion(''); }}>
              <input className="field min-w-0" aria-label="Question" placeholder="Type something…" maxLength={300} value={question} onChange={(e) => setQuestion(e.target.value)} required />
              <button className="btn !w-auto" disabled={busy}>Ask</button>
            </form>
            <small className="block text-slate-400">AI can make mistakes. Check numbers on the dashboard.</small>
          </footer>
        </aside>
      )}
    </>
  );
}
