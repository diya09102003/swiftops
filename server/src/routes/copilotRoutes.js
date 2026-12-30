import { Router } from 'express';
import { fail } from '../utils/http.js';

// All numbers come from SQL; the model only words the answer. hub is null for managers.
async function liveFacts(query, hub) {
  const zones = await query(`SELECT h.name AS zone,
      count(o.id) FILTER (WHERE o.delivered_at IS NULL)::int AS active,
      count(o.id) FILTER (WHERE o.delivered_at IS NULL AND o.created_at < now() - interval '35 minutes')::int AS late,
      count(o.id) FILTER (WHERE o.delivered_at IS NULL AND o.created_at < now() - interval '35 minutes' AND o.rider_id IS NULL)::int AS late_without_rider,
      count(o.id) FILTER (WHERE o.delivered_at IS NULL AND o.created_at < now() - interval '35 minutes' AND o.rider_id IS NOT NULL AND o.picked_at IS NULL)::int AS late_not_picked_up
    FROM hubs h LEFT JOIN orders o ON o.hub_id = h.id WHERE $1::int IS NULL OR h.id = $1 GROUP BY h.id ORDER BY h.id`, [hub]);
  const free = await query(`SELECT h.name AS zone, r.name FROM riders r JOIN hubs h ON h.id = r.hub_id
    WHERE ($1::int IS NULL OR r.hub_id = $1) AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.rider_id = r.id AND o.delivered_at IS NULL) ORDER BY r.id`, [hub]);
  return zones.map((z) => ({ ...z, free_riders: free.filter((r) => r.zone === z.zone).map((r) => r.name) }));
}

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
        { role: 'system', content: 'You are an operations assistant. Answer only from the JSON data, in the language of the question, in at most 3 short bullet points, plain text. An order is late after 35 minutes. The data has no delay causes: never invent traffic or kitchen reasons. If the data cannot answer, say so.' },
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
    const facts = await liveFacts(query, req.user.hub);
    if (!process.env.GROQ_API_KEY) return res.json({ answer: plain(facts), ai: false });
    try {
      res.json({ answer: await askGroq(question, facts), ai: true });
    } catch (err) {
      console.error('Co-pilot:', err.message);
      res.json({ answer: plain(facts), ai: false });
    }
  });
  return router;
}
