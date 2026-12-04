import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import { createApiApp } from '../server';

test('chat answers greetings, retrieves real library entries and recovers from provider failure', async t => {
  const oldKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = '';
  const fetchLocal = globalThis.fetch;
  const server = createApiApp({ repository: null, auth: null }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  t.after(() => {
    server.close();
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = oldKey;
  });
  const ask = (prompt: unknown, context: unknown = []) => fetchLocal(`http://127.0.0.1:${address.port}/api/ai/ask`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt, mode: 'chat', context }),
  });
  assert.equal((await ask({})).status, 400);
  assert.equal((await ask(' ')).status, 400);
  assert.equal((await ask('a'.repeat(4001))).status, 413);
  const greeting = await (await ask('Hello!')).json();
  assert.match(greeting.answer, /^Hello!/);
  assert.deepEqual(greeting.sources, []);
  const question = 'Find Mojekwu v. Mojekwu';
  const match = await (await ask(question)).json();
  assert.equal(match.links[0].path, '/case-law/case/case-008');
  const follow = await (await ask('What was the decision?', [{ role: 'user', text: question }])).json();
  assert.match(follow.answer, /dismissed the appeal/);
  const unrelated = await (await ask('strawberry sundae recipe')).json();
  assert.deepEqual(unrelated.links, []);
  assert.match(unrelated.answer, /more specific/);
  process.env.GEMINI_API_KEY = 'test-key';
  let fail = false;
  t.mock.method(globalThis, 'fetch', async (request: Request) => {
    assert.match(String(request instanceof Request ? request.url : request), /^https:\/\/generativelanguage.googleapis.com\//);
    if (fail) throw new Error('Private upstream error');
    return Response.json({ candidates: [{ content: { role: 'model', parts: [{ text: 'Provider answer' }] }, finishReason: 'STOP' }] });
  });
  assert.equal((await (await ask(question)).json()).answer, 'Provider answer');
  fail = true;
  assert.deepEqual(await (await ask(question)).json(), match);
});
