import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { createPracticeServer, noNumbers } from './practice-server.mjs';
import { sign } from './twilio.mjs';
import { VOICE } from './cast.mjs';

const TOKEN = 'test-token-not-a-secret', PUBLIC = 'https://practice.example.org';
async function up(more = {}) {
  const s = createPracticeServer({ publicUrl: PUBLIC, authToken: TOKEN, ...more }); await new Promise((ok) => s.server.listen(0, '127.0.0.1', ok)); const local = `http://127.0.0.1:${s.server.address().port}`;
  const post = (path, form, sig = sign(TOKEN, PUBLIC + path, form)) => fetch(local + path, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-twilio-signature': sig }, body: new URLSearchParams(form) });
  const dial = (id, { first = 'meena', from = '+15005550006', sig = sign(TOKEN, 'wss://practice.example.org/practice/relay'), type = 'initial' } = {}) => new Promise((ok, no) => {
    const ws = new WebSocket(`${local.replace('http', 'ws')}/practice/relay`, { headers: { 'x-twilio-signature': sig } }), got = []; ws.on('message', (d) => got.push(JSON.parse(d)));
    const say = async (t) => { const n = got.length; ws.send(JSON.stringify({ type: 'prompt', voicePrompt: t, last: true })); for (let i = 0; i < 100 && got.length === n; i++) await new Promise((r) => setTimeout(r, 10)); await new Promise((r) => setTimeout(r, 15)); return got.slice(n).filter((m) => m.type === 'text').map((m) => m.token).join(' '); };
    ws.on('open', () => { ws.send(JSON.stringify({ type: 'setup', sessionId: id, callSid: 'CA1', from, connectionType: type, customParameters: { first } })); setTimeout(() => ok({ ws, got, say }), 30); }); ws.on('error', no);
  });
  return { ...s, local, post, dial, stop: s.close };
}
test('line: only Twilio gets an answer', async () => {
  const s = await up(); try {
    assert.equal((await s.post('/practice', { From: '+15005550006' }, 'wrong')).status, 403); assert.equal((await s.post('/practice/done', { SessionStatus: 'completed' }, '')).status, 403);
    await assert.rejects(s.dial('VX1', { sig: 'wrong' })); assert.equal((await fetch(`${s.local}/health`)).status, 200); assert.equal((await fetch(`${s.local}/.env`)).status, 404); assert.equal((await fetch(`${s.local}/sounds/..%2Fcast.mjs`)).status, 404);
  } finally { s.stop(); }
});
test('line: the first answer sets up two voices, the greeting and what the recogniser should expect', async () => {
  const s = await up(); try {
    const r = await s.post('/practice', { From: '+15005550006', CallSid: 'CA1' }), x = await r.text(); assert.equal(r.headers.get('content-type'), 'text/xml');
    assert.match(x, /<Connect action="https:\/\/practice\.example\.org\/practice\/done"><ConversationRelay url="wss:\/\/practice\.example\.org\/practice\/relay"/); assert.ok(x.includes(`voice="${VOICE.coach}-v4"`) && x.includes(`voice="${VOICE.meena}-v4"`));
    assert.match(x, /welcomeGreeting="FloodLine practice\..*call one one two\./); assert.match(x, /hints="Velachery,Saidapet/); assert.match(x, /<Parameter name="first" value="meena"\/>/);
    assert.equal((x.match(/</g) || []).length, (x.match(/>/g) || []).length);
  } finally { s.stop(); }
});
test('line: a whole call through the socket, followed on the page, without a single phone number', async () => {
  const s = await up(); try {
    const c = await s.dial('VX1'); c.ws.send(JSON.stringify({ type: 'dtmf', digit: '*' })); await new Promise((r) => setTimeout(r, 60)); assert.match(c.got.at(-1).token, /watch page and type/);
    const code = [...s.shows.keys()][0], feed = await fetch(`${s.local}/watch/events?code=${code}`); assert.equal(feed.status, 200);
    assert.match(await c.say('Ready'), /Finally somebody/); assert.equal(c.got.find((m) => m.type === 'play').source, `${PUBLIC}/sounds/ring.wav`);
    assert.match(await c.say('Which number can we call?'), /five one seven six two/); assert.match(await c.say('Goodbye'), /Now pass it on/); await c.say('Call 51762 04398'); assert.equal((await fetch(`${s.local}/watch/events?code=123`)).status, 404);
    c.ws.close(1000); await new Promise((r) => setTimeout(r, 60)); s.server.closeAllConnections(); const text = await feed.text().catch(() => ''); const seen = [...s.shows.values()][0].events.join('');
    assert.match(seen, /"type":"ring"/); assert.match(seen, /\[number\]/); assert.doesNotMatch(seen + text, /51762|04398|5176204398/); assert.equal(s.sessions.size, 0);
  } finally { s.stop(); }
});
test('line: the page never shows a number, however it was said', () => {
  for (const t of ['51762 04398', '5176204398', 'five one seven six two', 'Call five one, seven six two, zero four three nine eight', '5 1 7 6 2', 'double five one seven six two']) assert.doesNotMatch(JSON.stringify(noNumbers({ text: `She said ${t}.`, rows: [{ truth: t }] })), /5|seven/, t);
  assert.deepEqual(noNumbers({ text: 'Four of us, and 83 years. 3rd Cross Street.', left: 5, at: 1798088507338, facts: ['people'] }), { text: 'Four of us, and 83 years. 3rd Cross Street.', left: 5, at: 1798088507338, facts: ['people'] });
});
test('line: a dropped connection picks the same call up again', async () => {
  const s = await up(); try {
    const a = await s.dial('VX7'); await a.say('Ready'); await a.say('Where are you?'); a.ws.terminate(); await new Promise((r) => setTimeout(r, 40)); assert.equal(s.sessions.size, 1);
    const b = await s.dial('VX7', { type: 'reconnect' }); assert.equal(b.got.length, 0); assert.match(await b.say('How many people are you?'), /Four/); assert.equal(s.sessions.get('VX7').line.call.left, 6);
  } finally { s.stop(); }
});
test('line: calling again brings the caller who hides what was missed, and the number itself is not kept', async () => {
  const s = await up(); try {
    const c = await s.dial('VX1'); await c.say('Ready'); await c.say('Goodbye'); for (let i = 0; i < 5; i++) await c.say('I do not know'); assert.match(await c.say('Yes'), /none of the five/); await c.say('bye'); c.ws.close(1000); await new Promise((r) => setTimeout(r, 60));
    assert.match(await (await s.post('/practice', { From: '+15005550006' })).text(), /name="first" value="divya"/); assert.match(await (await s.post('/practice', { From: '+15005550001' })).text(), /name="first" value="meena"/); assert.doesNotMatch(JSON.stringify([...s.people]), /5005550006/);
  } finally { s.stop(); }
});
test('line: twelve calls a day for one person, and a new day starts again', async () => {
  let at = 1798088507338; const s = await up({ now: () => at }); try {
    const call = async () => /ConversationRelay/.test(await (await s.post('/practice', { From: '+15005550006' })).text()); const today = []; for (let i = 0; i < 13; i++) today.push(await call());
    assert.deepEqual(today, [...Array(12).fill(true), false]); at += 864e5; assert.equal(await call(), true);
  } finally { s.stop(); }
});
test('line: busy means busy, and says 112', async () => {
  const s = await up({ maxCalls: 1 }); try { await s.dial('VX1'); assert.match(await (await s.post('/practice', { From: '+1' })).text(), /<Say[^>]*>All practice lines are busy.*one one two/); } finally { s.stop(); }
});
