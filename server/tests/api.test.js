import test from 'node:test';
import assert from 'node:assert';
import { createDb } from '../src/config/db.js';
import { createApp } from '../src/app.js';

test('roles, zone access and double assignment', async (t) => {
  const server = createApp(await createDb('memory://')).listen(0);
  t.after(() => server.close());
  const call = async (path, body, token) => {
    const res = await fetch(`http://localhost:${server.address().port}/api${path}`, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
    return { status: res.status, ...(await res.json()) };
  };
  const user = await call('/auth/signup', { name: 'A', email: 'a@example.com', password: 'password123', role: 'CITY_MANAGER' });
  assert.equal(user.profile.role, 'CITY_MANAGER');
  // A new account starts empty and never sees demo data
  assert.equal((await call('/dashboard', null, user.token)).orders.length, 0);
  assert.equal((await call('/workspace/demo', {}, user.token)).status, 200);
  const mine = await call('/dashboard', null, user.token);
  assert.equal(mine.orders.length, 12);
  const sup = await call('/auth/demo', { role: 'POD_SUPERVISOR' });
  assert.equal((await call('/workspace/clear', {}, sup.token)).status, 403);
  assert.equal((await call(`/orders/${mine.orders[0].id}/deliver`, {}, sup.token)).status, 409);
  const data = await call('/dashboard', null, sup.token);
  assert.ok(data.orders.every((o) => o.zone === 'Malviya Nagar'));
  assert.equal((await call('/orders', { zone: 'C-Scheme' }, sup.token)).status, 409);
  const waiting = data.orders.find((o) => !o.riderId);
  const busy = data.orders.find((o) => o.riderId);
  assert.equal((await call(`/orders/${waiting.id}/assign`, { riderId: busy.riderId }, sup.token)).status, 409);
  assert.equal((await call('/dashboard', null, 'bad')).status, 401);

  // Two managers assign the same waiting order: only the first one wins
  const admin = await call('/auth/demo', { role: 'CITY_MANAGER' });
  const all = await call('/dashboard', null, admin.token);
  const taken = new Set(all.orders.filter((o) => !o.delivered).map((o) => o.riderId));
  const [first, second] = all.riders.filter((r) => r.zone === waiting.zone && !taken.has(r.id));
  const assign = (riderId) => call(`/orders/${waiting.id}/assign`, { riderId, expectedRiderId: null }, admin.token);
  const results = await Promise.all([assign(first.id), assign((second ?? first).id)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);

  // Surge: supervisors are blocked, managers are saved and new orders use it
  const boss = await call('/auth/demo', { role: 'CITY_MANAGER' });
  const surge = { zone: 'C-Scheme', surge: 1.5 };
  assert.equal((await call('/hubs/surge', surge, sup.token)).status, 403);
  assert.equal((await call('/hubs/surge', surge, boss.token)).status, 200);
  await call('/orders', { zone: 'C-Scheme' }, boss.token);
  assert.ok((await call('/dashboard', null, boss.token)).orders.some((o) => o.amount === 375));
  // Auto-dispatch: the only free C-Scheme rider (11) got the oldest waiting order there
  const after = await call('/dashboard', null, boss.token);
  assert.ok(after.orders.some((o) => o.zone === 'C-Scheme' && o.riderId === 11 && !o.delivered));

  // Rider links: location is saved, and a rider cannot open staff APIs
  const { token: rider } = await call('/rider/1/link', {}, boss.token);
  assert.equal((await call('/rider/location', { lat: 26.9, lng: 75.8 }, rider)).status, 200);
  assert.equal((await call('/dashboard', null, rider)).status, 403);
  await call('/rider/deliver', {}, rider);
  assert.equal((await call('/rider/me', null, rider)).order.picked, false);
  await call('/rider/pickup', {}, rider);
  assert.equal((await call('/rider/me', null, rider)).order.picked, true);
  assert.equal((await call('/rider/2/link', {}, sup.token)).status, 404);
  assert.equal((await call('/auth/reset', { token: 'fake', password: 'password123' })).status, 400);

  // A new rider link cancels the old one
  const { token: newer } = await call('/rider/1/link', {}, boss.token);
  assert.equal((await call('/rider/me', null, rider)).status, 401);
  assert.equal((await call('/rider/me', null, newer)).status, 200);

  // Co-pilot without an API key returns database facts, limited to the user's zone
  delete process.env.GROQ_API_KEY;
  const brief = await call('/copilot', { question: 'status' }, sup.token);
  assert.equal(brief.ai, false);
  assert.ok(brief.answer.includes('Malviya Nagar') && !brief.answer.includes('C-Scheme'));

  // Repeated wrong passwords get blocked
  let last;
  for (let i = 0; i < 12; i++) last = await call('/auth/login', { email: 'a@example.com', password: 'wrong' });
  assert.equal(last.status, 429);
});
