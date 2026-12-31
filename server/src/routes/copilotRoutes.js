import { Router } from 'express';
import { fail } from '../utils/http.js';

// All numbers come from SQL; the model only words the answer. hub is null for managers.
async function liveFacts(query, hub, org) {
  const zones = await query(`SELECT h.name AS zone,
      count(o.id) FILTER (WHERE o.delivered_at IS NULL)::int AS active,
      count(o.id) FILTER (WHERE o.delivered_at IS NULL AND o.created_at < now() - interval '35 minutes')::int AS late,
      count(o.id) FILTER (WHERE o.delivered_at IS NULL AND o.created_at < now() - interval '35 minutes' AND o.rider_id IS NULL)::int AS late_without_rider,
      count(o.id) FILTER (WHERE o.delivered_at IS NULL AND o.created_at < now() - interval '35 minutes' AND o.rider_id IS NOT NULL AND o.picked_at IS NULL)::int AS late_not_picked_up
    FROM hubs h LEFT JOIN orders o ON o.hub_id = h.id WHERE h.org_id = $2 AND ($1::int IS NULL OR h.id = $1) GROUP BY h.id ORDER BY h.id`, [hub, org]);
  const free = await query(`SELECT h.name AS zone, r.name FROM riders r JOIN hubs h ON h.id = r.hub_id
    WHERE h.org_id = $2 AND ($1::int IS NULL OR r.hub_id = $1) AND r.online AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.rider_id = r.id AND o.delivered_at IS NULL) ORDER BY r.id`, [hub, org]);
  return zones.map((z) => ({ ...z, free_riders: free.filter((r) => r.zone === z.zone).map((r) => r.name) }));
}

// The panel shows plain text, so remove any markdown the model still adds
const clean = (text) => text.replace(/\*\*|__|`|^#+\s*/gm, '').replace(/^\s*[-*]\s+/gm, '• ');

const GREETING = /^(hi+|hii+|hello+|hey+|namaste|good (morning|afternoon|evening))[\s!.]*$/i;
const WELCOME = 'Hello! I am your Ops Co-Pilot. I can help you with:\n• Late orders in each zone\n• Free and busy riders\n• A quick shift brief\nWhat would you like to check?';

const plain = (facts) => facts.map((z) => `${z.zone}: ${z.active} active, ${z.late} late, free riders: ${z.free_riders.join(', ') || 'none'}`).join('\n');

async function askGroq(question, facts) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
      reasoning_effort: 'low',
      temperature: 0.2,
      max_completion_tokens: 900,
      messages: [
        { role: 'system', content: 'You are Ops Co-Pilot, a professional assistant for a delivery operations team. Reply in the language and script of the question (Hinglish gets Hinglish). Start with a one-line direct answer, then at most 4 short lines, each starting with "• ". Plain text only: no markdown, no asterisks, no headings. Use only the JSON data. An order is late after 35 minutes. The data has no delay causes: if asked why, say the cause is not recorded and report the stage where late orders are stuck. Never invent traffic or kitchen reasons. For questions outside orders and riders, say politely what you can help with.' },
        { role: 'user', content: `Data: ${JSON.stringify(facts)}\nQuestion: ${question}` },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Groq returned ${res.status}`);
  const text = (await res.json()).choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Empty answer');
  return text;
}

export function copilotRoutes(query) {
  const router = Router();
  router.post('/', async (req, res) => {
    const question = String(req.body?.question ?? '').trim();
    if (!question || question.length > 300) return fail(res, 400, 'Ask a question of up to 300 characters');
    if (GREETING.test(question)) return res.json({ answer: WELCOME, ai: true });
    const facts = await liveFacts(query, req.user.hub, req.user.org);
    if (!process.env.GROQ_API_KEY) return res.json({ answer: plain(facts), ai: false });
    try {
      res.json({ answer: clean(await askGroq(question, facts)), ai: true });
    } catch (err) {
      console.error('Co-pilot:', err.message);
      res.json({ answer: plain(facts), ai: false });
    }
  });
  return router;
}
