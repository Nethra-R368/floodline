import test from 'node:test';
import assert from 'node:assert/strict';
import { noTitle, PracticeLine, aloud, risksIn, soundOf, COACH_LANG, CALLER_LANG } from './practice-line.mjs';
import { CAST, COACH, VOICE } from './cast.mjs';
import { CALLERS, callerById, checkLine, review, Call } from '../js/core/caller.js';

// ---------- a telephone made of memory: a clock that moves when told to, and a check that every message is one Twilio accepts ----------
const FIELDS = { text: ['type', 'token', 'last', 'lang', 'interruptible', 'preemptible'], play: ['type', 'source', 'loop', 'preemptible', 'interruptible'], config: ['type', 'language', 'session'], hints: ['type', 'hints'], end: ['type', 'handoffData'] };
function valid(m) {
  assert.ok(FIELDS[m.type], `unknown message ${m.type}`);
  for (const [k, v] of Object.entries(JSON.parse(JSON.stringify(m)))) assert.ok(FIELDS[m.type].includes(k) && v !== null, `${m.type}.${k}`);
  if (m.type === 'text') { assert.ok(m.token.trim()); assert.equal(typeof m.last, 'boolean'); assert.ok(m.lang === undefined || [COACH_LANG, CALLER_LANG].includes(m.lang)); assert.doesNotMatch(m.token, /\d/, `digits are spelled out: ${m.token}`); }
  if (m.type === 'play') assert.match(m.source, /^https:\/\//);
}
function phone(more = {}) {
  const sent = [], seen = [], jobs = new Map(); let now = 0, id = 0;
  const clock = { after: (ms, f) => { jobs.set(++id, { at: now + ms, f }); return id; }, cancel: (i) => jobs.delete(i), now: () => now };
  const line = new PracticeLine({ send: (m) => { valid(m); sent.push({ ...m, at: now }); }, watch: (e) => seen.push(e), clock, pick: () => 0, sounds: 'https://example.org/sounds', voiceOf: (v) => `${v}-v4`, ...more });
  const settle = async () => { for (let i = 0; i < 12; i++) await new Promise((ok) => setImmediate(ok)); };
  const p = { line, sent, seen, settle,
    async pass(ms) { const end = now + ms; for (;;) { await settle(); const next = [...jobs].filter(([, j]) => j.at <= end).sort((a, b) => a[1].at - b[1].at)[0]; if (!next) break; jobs.delete(next[0]); now = Math.max(now, next[1].at); next[1].f(); } now = end; await settle(); },
    async speaking(on) { line.on({ type: 'info', name: 'agentSpeaking', value: on ? 'on' : 'off' }); await settle(); },
    async you(text) { const from = sent.length; await p.speaking(false); line.on({ type: 'prompt', voicePrompt: text, lang: 'en-IN', last: true }); await settle(); return p.spoken(from); },
    async press(d) { const from = sent.length; for (const x of d) line.on({ type: 'dtmf', digit: x }); await settle(); return p.spoken(from); },
    spoken: (from = 0) => sent.slice(from).filter((m) => m.type === 'text').map((m) => m.token.replace(/^\[[^\]]*\] /, '')).join(' ').replace(/\s+/g, ' '),
    async begin() { line.on({ type: 'setup', sessionId: 'VX1', callSid: 'CA1', from: '+15005550006' }); return p.you('Ready'); } };
  return p;
}
const GOOD = ['Where are you?', 'Which street, and what can I see from a boat?', 'How high is the water on your body?', 'How many people are there', 'Is anyone ill, pregnant, very old, a baby or unable to walk?', 'Which number can we call back?'];

test('phone: numbers are spelled out, the way people say them', () => {
  assert.equal(aloud('Call 51762 04398 or 112. 3rd Cross Street, 11th Avenue, 20 of us, she is 83.'), 'Call five one seven six two, zero four three nine eight or one one two. third Cross Street, eleventh Avenue, twenty of us, she is eighty-three.');
  assert.equal(aloud('20th, 21st'), 'twentieth, twenty-first');
});
test('phone: every small sound of a caller gives nothing away, and every coach line can be spoken', () => {
  for (const c of CALLERS) for (const t of [...CAST[c.id].wait, ...CAST[c.id].quiet, CAST[c.id].low]) assert.equal(checkLine(t, c, { kind: 'idle', steps: [], heard: '' }, new Set()), '', `${c.id}: ${t}`);
  for (const c of CALLERS) assert.match(VOICE[c.id], /^[A-Za-z0-9]{20}$/);
  assert.equal(new Set(Object.values(VOICE)).size, 9);
  assert.ok(COACH.greeting.split(' ').length <= 55 && /112/.test(COACH.greeting) && /A\.I\./.test(COACH.greeting));
});
test('phone: ready, a ring, then the caller in another voice', async () => {
  const p = phone(); await p.begin(); const [ring, open] = p.sent;
  assert.equal(ring.type, 'play'); assert.equal(open.lang, CALLER_LANG); assert.match(open.token, /^\[panicked, out of breath\] Hello\? Hello! Finally somebody!/); assert.equal(p.line.stage, 'call');
});
test('phone: a careful call, a card said in one go, and the same marking as the web page', async () => {
  for (const c of CALLERS) {
    const p = phone({ first: c.id }); await p.begin(); for (const q of GOOD) await p.you(q);
    assert.match(await p.you('Thank you. I will pass this on. Goodbye.'), /You have hung up. Now pass it on/, c.id);
    const risk = { medical: 'one person is very ill', elderly: 'one person is very old', disabled: 'who cannot walk', pregnant: 'one is pregnant', infant: 'with a baby' }, level = { neck: 'chest', roof: 'terrace', knee: 'knee', waist: 'waist' };
    await p.you(`${c.street}, ${callerArea(c)}. Water is ${c.water === 'roof' ? 'high and they are on the terrace' : `at the ${level[c.water]}`}, ${c.people} ${c.people === 1 ? 'person' : 'people'}, ${c.risk.map((r) => risk[r]).join(', ') || 'nobody is sick'}, call ${c.phone.split('').join(' ')}`);
    for (let i = 0; i < 8 && p.line.stage === 'card'; i++) await p.you({ where: `${c.street}, ${callerArea(c)}`, water: `at the ${level[c.water]}`, people: String(c.people), risk: c.risk.map((r) => risk[r]).join(' and ') || 'nobody', phone: c.phone }[p.line.asked]);
    assert.equal(p.line.stage, 'check', `${c.id} ${p.line.stage}`); const back = await p.you('Yes, that is right.');
    assert.match(back, /All five/, `${c.id}: ${back}`); assert.doesNotMatch(back, /That was a guess/, c.id); assert.equal(p.line.result.right, 5);
    const web = new Call(c); for (const q of GOOD) await web.ask(q); const r = review(web, { area: callerArea(c), street: c.street, water: c.water, people: c.people, risks: c.risk, none: !c.risk.length, phone: c.phone });
    assert.equal(p.line.result.mine.rank, r.mine.rank, c.id); assert.equal(r.right, 5);
  }
});
test('phone: talked over before she has said it, so it was not said', async () => {
  const p = phone(); await p.begin(); await p.you('What number can we call you on?'); assert.ok(p.line.call.told.has('phone'));
  p.line.on({ type: 'interrupt', utteranceUntilInterrupt: 'This phone is dying. Call my', durationUntilInterruptMs: 1500 });
  assert.ok(!p.line.call.told.has('phone')); assert.deepEqual(p.seen.at(-1).lost, ['phone']);
  assert.match(await p.you('Sorry, which number was that?'), /five one seven six two, zero four three nine eight/);
  p.line.on({ type: 'interrupt', utteranceUntilInterrupt: '[panicked, out of breath] This phone is dying. Call my neighbour: five one seven six two, zero four three nine eight.', durationUntilInterruptMs: 6000 });
  assert.ok(p.line.call.told.has('phone')); await p.press('#'); await p.you('Velachery'); await p.press('######');
  assert.doesNotMatch(p.spoken(), /You spoke while/); assert.equal(p.line.stage, 'check');
});
test('phone: a fact lost by talking over the caller is named in the result', async () => {
  const p = phone(); await p.begin(); await p.you('How many people are you?'); p.line.on({ type: 'interrupt', utteranceUntilInterrupt: 'Fo', durationUntilInterruptMs: 200 });
  await p.press('#'); while (p.line.stage === 'card') await p.you("I don't know"); assert.match(await p.you('Yes'), /You spoke while Meena was still talking, and lost how many people/);
});
test('phone: silence is answered by the caller, then by a hint, then the line is dead', async () => {
  const p = phone(); await p.begin(); const from = p.sent.length; await p.speaking(false); await p.pass(60000);
  const said = p.sent.slice(from).filter((m) => m.type === 'text'); assert.match(said[0].token, /Are you there/); assert.match(said[1].token, /say something/); assert.equal(said[2].token, 'Ask where they are.'); assert.equal(said[2].lang, COACH_LANG); assert.match(said[3].token, /line is dead/);
});
test('phone: while the caller is still speaking nobody is asked to hurry', async () => {
  const p = phone(); await p.begin(); await p.speaking(true); const n = p.sent.length; await p.pass(30000); assert.equal(p.sent.length, n);
});
test('phone: the battery warns once and dies after eight questions, whatever they were', async () => {
  const p = phone(); await p.begin(); for (let i = 0; i < 8; i++) await p.you('Please tell me what is happening over there now?');
  assert.equal(p.spoken().split('My battery is going').length - 1, 1); assert.equal(p.line.stage, 'card'); assert.match(p.spoken(), /The line is dead/);
  const q = phone(); await q.begin(); for (const x of ['Hello?', 'Okay.', 'Yes yes.']) await q.you(x); assert.equal(q.line.call.left, 8); await q.you('Okay.'); assert.equal(q.line.call.left, 7);
});
test('phone: a lie of the AI is never spoken, and a trainer can see that it was stopped', async () => {
  const p = phone({ speak: async () => '{"say": "Four of us, and my two children! Call 50765 43210!"}' }); await p.begin(); const back = await p.you('How many people are you?');
  assert.doesNotMatch(p.spoken(), /children|nine eight seven/); assert.match(back, /[Ff]our/); const e = p.seen.at(-1); assert.match(e.why, /children|phone number/); assert.match(e.draft, /made-up number, hidden/); assert.doesNotMatch(JSON.stringify(p.seen), /98765/);
});
test('phone: a slow AI is covered by a small sound, a silent one by a line written in advance', async () => {
  const p = phone({ speak: () => new Promise(() => {}) }); await p.begin(); const from = p.sent.length; await p.speaking(false); p.line.on({ type: 'prompt', voicePrompt: 'Where are you?', last: true });
  await p.pass(900); assert.equal(p.sent.length, from + 1); assert.deepEqual([p.sent.at(-1).last, p.sent.at(-1).token], [false, '[panicked, out of breath] Yes, yes... ']);
  await p.pass(1800); assert.equal(p.sent.at(-1).last, true); assert.equal(p.sent.at(-1).lang, undefined); assert.match(p.sent.at(-1).token, /Velachery/); assert.ok(p.sent.at(-1).at - p.sent[from].at < 2000);
});
test('phone: a quick AI is spoken as it is, without a filler', async () => {
  const p = phone({ speak: async (prompt) => (/you are in Velachery/.test(prompt) ? '{"say":"Velachery, Velachery only! Please hurry!"}' : '{"say":"Hurry!"}') }); await p.begin();
  assert.equal(await p.you('Where are you?'), 'Velachery, Velachery only! Please hurry!'); assert.equal(p.seen.at(-1).by, 'ai');
});
test('phone: are you a robot? The coach answers that, and it is free', async () => {
  const p = phone(); await p.begin(); assert.match(await p.you('Are you a robot?'), /This is practice. Meena is made up/); assert.equal(p.sent.at(-1).lang, COACH_LANG); assert.equal(p.line.call.left, 8);
});
test('phone: someone in real trouble who dials this number is sent to 112 at once', async () => {
  for (const t of ['Yes please help us, water is inside the house', 'We are trapped', 'I need a boat']) { const p = phone(); p.line.on({ type: 'setup' }); const back = await p.you(t); assert.match(back, /Nobody here can send help.*one one two/); assert.equal(p.line.stage, 'intro'); }
});
test('phone: sorry? repeats the line and costs nothing', async () => {
  const p = phone(); await p.begin(); const a = await p.you('Where are you?'), left = p.line.call.left; assert.equal(await p.you('Sorry, could you say that again?'), a); assert.equal(p.line.call.left, left);
});
test('phone: a misheard name counts when the caller really said it, and only then', async () => {
  assert.equal(soundOf('village area'), soundOf('Velachery'));
  const p = phone(); await p.begin(); await p.you('Where are you?'); await p.press('#'); await p.you('village area'); assert.equal(p.line.card.get('area'), 'velachery');
  const q = phone(); await q.begin(); await q.press('#'); await q.you('village area'); assert.equal(q.line.card.get('area'), null);
});
test('phone: the number can be typed, and a wrong card can be corrected', async () => {
  const p = phone({ first: 'selvam' }); await p.begin(); for (const q of GOOD) await p.you(q); await p.press('#');
  await p.you('Pillaiyar Koil Street, Saidapet, the yellow house opposite the post office'); await p.you('neck level'); await p.you('three'); await p.you('his mother is very old'); assert.equal(p.line.asked, 'phone');
  assert.match(await p.press('5290471536'), /Three people.*Is that right/); assert.match(await p.you('No, two people'), /Two people.*Is it right now/); assert.match(await p.you('Yes'), /All five/);
});
test('phone: what was missed decides who rings next, with that caller\'s own voice', async () => {
  const p = phone(); await p.begin(); for (const q of ['Where are you?', 'Which street?', 'How high is the water?', 'How many people?', 'Is everybody okay?', 'Your phone number?']) await p.you(q); await p.you('bye');
  await p.you('3rd Cross Street behind the ration shop in Velachery, water at the chest, four people, call 51762 04398'); while (p.line.stage === 'card') await p.you('I did not ask');
  const back = await p.you('yes'); assert.match(back, /four of the five.*dialysis.*Is everybody okay.*The next caller hides exactly that/s); const from = p.sent.length; await p.you('Next');
  assert.deepEqual(p.sent[from].language, { code: CALLER_LANG, voice: `${VOICE.divya}-v4` }); assert.equal(p.line.call.c.id, 'divya'); assert.match(p.spoken(from), /boat people/);
});
test('phone: a number said in two breaths is put together', async () => {
  const p = phone(); await p.begin(); for (const q of GOOD) await p.you(q); await p.press('#'); await p.you('3rd Cross Street behind the ration shop, Velachery'); await p.you('chest'); await p.you('four'); await p.you('her father is ill');
  assert.match(await p.you('five one seven six two'), /half of it/); assert.match(await p.you('zero four three nine eight'), /five one seven six two, zero four three nine eight/);
});
test('phone: what the volunteer does not have is asked once, not twice', async () => {
  const p = phone(); await p.begin(); await p.you('Where are you?'); await p.press('#'); await p.you('Velachery, 3rd Cross Street, chest high, four people, her father is ill');
  assert.match(await p.you('I do not have it'), /read it back.*No number to call/);
});
test('phone: who is at risk, and who is not', () => {
  for (const [t, yes, denied] of [['Her father missed his dialysis', ['medical'], false], ['nobody is ill or pregnant', [], true], ['Nobody is pregnant, but her father is not well', ['medical'], false], ['She is 83 and cannot walk', ['elderly', 'disabled'], false], ['the baby is twelve days old', ['infant'], false], ['an old building near the bridge', [], false], ['no baby, no old people', [], true], ['his mother is on oxygen', ['medical'], false]])
    assert.deepEqual([risksIn(t).yes.sort(), risksIn(t).denied], [yes.sort(), denied], t);
});
test('phone: a promised boat is believed, and comes back in the result', async () => {
  const p = phone(); await p.begin(); assert.match(await p.you('Do not worry, a boat is coming in ten minutes'), /climb down/); await p.press('#'); while (p.line.stage === 'card') await p.press('#'); assert.match(await p.you('yes'), /You cannot know that/);
});
test('phone: goodbye ends the call, and nothing is sent after it', async () => {
  const p = phone(); await p.begin(); await p.press('#'); while (p.line.stage === 'card') await p.press('#'); await p.you('yes'); await p.you('No thanks, bye'); await p.speaking(true); await p.speaking(false);
  assert.equal(p.sent.at(-1).type, 'end'); const n = p.sent.length; await p.you('Hello?'); await p.pass(60000); assert.equal(p.sent.length, n);
});
function callerArea(c) { return { velachery: 'Velachery', saidapet: 'Saidapet', mudichur: 'Mudichur', kotturpuram: 'Kotturpuram', madipakkam: 'Madipakkam', 'ashok-nagar': 'Ashok Nagar', perungudi: 'Perungudi', pallikaranai: 'Pallikaranai' }[callerById(c.id).area]; }
test('phone: nobody is called sir and then madam', () => {
  for (const [a, b] of [['Velachery! I am in Velachery, madam!', 'Velachery! I am in Velachery!'], ['Chest high, sir! I put my father up on the table!', 'Chest high! I put my father up on the table!'], ['Sir, please hurry. Madam, we are four.', 'Please hurry. We are four.'], ['Yes sir.', 'Yes.'], ['Behind the ration shop.', 'Behind the ration shop.']]) assert.equal(noTitle(a), b);
});
test('phone: a lucky guess is named, because the boat crew would believe it', async () => {
  const guess = async (more) => { const p = phone(more); await p.begin(); await p.you('Where are you?'); await p.press('#'); await p.you('Velachery, four people'); while (p.line.stage === 'card') await p.you("I don't know"); return p.you('Yes'); };
  assert.match(await guess(), /Careful\. Meena never told you how many people\. That was a guess/);
  assert.doesNotMatch(await guess({ first: 'meena', history: [{ id: 'meena', missed: ['risk'] }] }), /That was a guess/);
});
