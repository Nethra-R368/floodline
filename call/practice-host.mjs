// The practice line without a place to live: requests in, responses out, and one object per call. Two small files run it:
//   practice-server.mjs   Node, on any machine
//   worker.mjs            Cloudflare, where it never sleeps and remembers people between calls
// What a person missed is kept for 30 days under a scrambled number, so that calling again brings the right caller. Say "forget me" and it
// is gone. No call is recorded, and no phone number is stored or shown.
import { createHmac, randomBytes, randomInt } from 'node:crypto';
import { PracticeLine, COACH_LANG, CALLER_LANG, HINTS, aloud, welcome } from './practice-line.mjs';
import { VOICE } from './cast.mjs';
import { accessToken, same, sign, twiml, xml } from './twilio.mjs';
import { CALLERS, pickNext } from '../js/core/caller.js';
import { areaById } from '../js/core/gazetteer.js';
import { takes } from '../js/core/practice_run.js';

const DAY = 864e5, KEEP = 30 * DAY, HOUR = 36e5, TAKES = takes(), utf8 = new TextEncoder();
/** A number belongs to a made-up person or to the volunteer; the page that shows a call needs neither, said as digits or as words. */
const DIGIT = '(?:zero|oh|one|two|three|four|five|six|seven|eight|nine|(?:double|triple) \\w+|\\d)', NUMBER = new RegExp(`\\b(?:${DIGIT}[\\s,.-]*){4,}${DIGIT}\\b`, 'gi');
export const noNumbers = (e) => Object.fromEntries(Object.entries(e).map(([k, v]) => [k, typeof v === 'string' ? v.replace(NUMBER, '[number]') : Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? noNumbers(x) : typeof x === 'string' ? x.replace(NUMBER, '[number]') : x)) : v]));
/** What the page may load. The addresses in connect-src and media-src are the ones Twilio's browser library needs. */
const TWILIO = 'https://media.twiliocdn.com https://sdk.twilio.com', CSP = `default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net; connect-src 'self' https://eventgw.twilio.com wss://voice-js.roaming.twilio.com ${TWILIO}; media-src mediastream: blob: ${TWILIO}`;

/**
 * files   { page, ring, dead }                                  what is handed out as it is
 * store   { get(key), put(key, value), delete(key), old(at) }   optional memory that outlives a restart
 * phone   { accountSid, keySid, keySecret, appSid, code }       optional: calling from a browser, for people who know the code
 */
export function createPracticeHost({ publicUrl, authToken, speak = null, voices = {}, maxCalls = 3, maxPerPerson = 12, maxMinutes = 240, now = Date.now, model = '-v4', salt = randomBytes(32), store = null, phone = null, files = {} }) {
  if (!authToken || !publicUrl) throw new Error('Set PUBLIC_URL and TWILIO_AUTH_TOKEN.');
  const base = publicUrl.replace(/\/$/, ''), address = base.split('://')[1], voice = { ...VOICE, ...voices }, voiceOf = (id) => `${id}${model}`;
  const people = new Map(), sessions = new Map(), shows = new Map(), showOf = new Map(), wrong = new Map();
  let used = { day: 0, ms: 0 }, sockets = 0;
  const today = () => { const day = Math.floor(now() / DAY); if (used.day !== day) used = { day, ms: 0 }; return used; };
  const scramble = (text, n = 22) => createHmac('sha256', salt).update(String(text)).digest('base64url').slice(0, n);

  // ----- who has called before -----
  async function person(from) {
    const id = scramble(from), at = now(), day = Math.floor(at / DAY); for (const [k, p] of people) if (at - p.at > KEEP) people.delete(k);
    if (!people.has(id)) { const p = store && await store.get(id); if (!people.has(id)) people.set(id, p && at - p.at <= KEEP ? p : { history: [], calls: 0, at }); }
    const p = people.get(id); if (p.day !== day) { Object.assign(p, { day, calls: 0 }); store?.old?.(at - KEEP); } return { id, p };
  }
  const remember = ({ id, p }) => (p.history.length ? store?.put(id, { ...p }) : store?.delete(id));

  // ----- the page a trainer can follow: six digits, given out by the coach when somebody presses star -----
  const show = () => { let code; do code = String(randomInt(1e5, 1e6)); while (shows.has(code)); const s = { code, events: [], open: new Set(), ended: 0 }; shows.set(code, s); return s; };
  const pass = (s, text) => { for (const c of s.open) try { c.enqueue(utf8.encode(text)); } catch { s.open.delete(c); } };
  const shut = (s) => { for (const c of s.open) try { c.close(); } catch { /* already gone */ } s.open.clear(); };
  const tell = (s, e) => { const line = `data: ${JSON.stringify({ at: now(), ...noNumbers(e) })}\n\n`; s.events.push(line); if (s.events.length > 400) s.events.shift(); pass(s, line); if (e.type === 'end') { s.ended = now(); setTimeout(() => { shut(s); shows.delete(s.code); for (const [k, v] of showOf) if (v === s) showOf.delete(k); }, 600000).unref?.(); } };

  // ----- answers -----
  const answer = (code, type, body, more = {}) => new Response(body, { status: code, headers: { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...more } });
  const json = (code, body) => answer(code, 'application/json', JSON.stringify(body)), none = () => answer(404, 'text/plain', 'not found');
  const relayTwiml = (first, greeting) => twiml(`<Connect action="${xml(`${base}/practice/done`)}"><ConversationRelay url="${xml(`${base.replace(/^http/, 'ws')}/practice/relay`)}" welcomeGreeting="${xml(aloud(greeting))}" welcomeGreetingInterruptible="any" ttsLanguage="${COACH_LANG}" transcriptionLanguage="${CALLER_LANG}" interruptible="any" dtmfDetection="true" turnDetection="true" ignoreBackchannel="true" echoPromptFiltering="true" events="speaker-events" applicationReconnect="true" hints="${xml([...CALLERS.map((c) => areaById(c.area).name), ...HINTS].join(','))}"><Language code="${COACH_LANG}" ttsProvider="ElevenLabs" voice="${xml(voiceOf(voice.coach))}"/><Language code="${CALLER_LANG}" ttsProvider="ElevenLabs" voice="${xml(voiceOf(voice[first]))}" transcriptionProvider="Deepgram" speechModel="nova-3-general"/><Parameter name="first" value="${xml(first)}"/></ConversationRelay></Connect>`);
  const sorry = (text) => twiml(`<Say language="en-IN">${xml(text)}</Say><Hangup/>`);

  // ----- calling from a browser -----
  const tries = (key) => { const at = now(), t = wrong.get(key); if (!t || at - t.at > HOUR) { if (wrong.size > 5000) wrong.clear(); const fresh = { n: 0, at }; wrong.set(key, fresh); return fresh; } return t; };
  /** A name for one browser that only this server can hand out: "w_<random>.<seal>". It holds nothing about the person. */
  const named = (me) => { const [id, seal] = String(me || '').split('.'); return /^w_[a-f0-9]{16}$/.test(id) && same(seal, scramble(`browser ${id}`)) ? id : null; };
  function browserPass(body, ip) {
    let b; try { b = JSON.parse(body); } catch { return json(400, { error: 'bad request' }); }
    const here = tries(`ip ${ip}`), all = tries('all'); if (here.n >= 10 || all.n >= 200) return json(429, { error: 'Too many wrong codes. Try again in an hour.' });
    if (!same(scramble(String(b?.code || '').trim().toUpperCase()), scramble(phone.code.toUpperCase()))) { here.n++; all.n++; return json(403, { error: 'That code does not open the line.' }); }
    const id = named(b.me) || `w_${randomBytes(8).toString('hex')}`;
    return json(200, { token: accessToken({ ...phone, identity: id, now: now() }), me: `${id}.${scramble(`browser ${id}`)}` });
  }

  /** One request. ip is only used to count wrong codes, for an hour. */
  async function handle(req, ip = '') {
    const url = new URL(req.url), path = url.pathname;
    if (req.method === 'GET') {
      if (path === '/health') return answer(200, 'text/plain', 'ok');
      const wav = path.match(/^\/sounds\/(ring|dead)\.wav$/); if (wav && files[wav[1]]) return answer(200, 'audio/wav', files[wav[1]], { 'cache-control': 'public, max-age=86400' });
      if ((path === '/watch' || (path === '/phone' && phone)) && files.page) return answer(200, 'text/html; charset=utf-8', files.page, { 'content-security-policy': CSP, 'referrer-policy': 'no-referrer' });
      if (path === '/watch/events') {
        const s = url.searchParams.has('me') ? showOf.get(named(url.searchParams.get('me'))) : shows.get(url.searchParams.get('code') || '');
        if (!s || s.open.size >= 20) { await new Promise((ok) => setTimeout(ok, 400)); return answer(404, 'text/plain', 'no such call'); }
        let mine; const stream = new ReadableStream({ start(c) { mine = c; c.enqueue(utf8.encode(s.events.join('') || ': waiting\n\n')); s.open.add(c); }, cancel() { s.open.delete(mine); } });
        return answer(200, 'text/event-stream', stream, { 'x-accel-buffering': 'no' });
      }
      return none();
    }
    if (req.method !== 'POST' || !['/practice', '/practice/done', ...(phone ? ['/phone/pass'] : [])].includes(path)) return none();
    const body = await req.text(); if (body.length > 2e4) return answer(413, 'text/plain', 'too long');
    if (path === '/phone/pass') return browserPass(body, ip);
    const form = Object.fromEntries(new URLSearchParams(body));
    if (!same(req.headers.get('x-twilio-signature'), sign(authToken, base + path, form))) return answer(403, 'text/plain', 'bad signature');
    if (path === '/practice/done') return answer(200, 'text/xml', form.SessionStatus === 'failed' ? sorry('Sorry, the practice line had a problem. Please call again.') : twiml('<Hangup/>'));
    const { p } = await person(form.From); p.at = now(); p.calls++;
    if (sessions.size >= maxCalls || p.calls > maxPerPerson || today().ms > maxMinutes * 60000) return answer(200, 'text/xml', sorry('All practice lines are busy. Please try again later. In a real emergency, call one one two.'));
    return answer(200, 'text/xml', relayTwiml(pickNext(p.history).caller.id, welcome(p.history)));
  }

  /** May this websocket be opened? Only Twilio can sign for it. */
  const allowed = (path, signature) => path === '/practice/relay' && sockets <= maxCalls * 2 && ['wss', 'https', 'ws', 'http'].some((p) => same(signature, sign(authToken, `${p}://${address}/practice/relay`)));
  /** One websocket. ws is { send(text), open }; what comes back takes its messages. A call that drops is picked up again within 20 seconds. */
  function socket(ws) {
    let s = null, gone = false; sockets++;
    const begin = (m) => {
      const who = { id: scramble(m.from), p: people.get(scramble(m.from)) || { history: [], calls: 1, at: now() } }, v = show(); people.set(who.id, who.p); if (String(m.from).startsWith('client:')) showOf.set(String(m.from).slice(7), v);
      s = { ws, began: now(), show: v }; sessions.set(m.sessionId, s);
      s.line = new PracticeLine({ send: (x) => { if (s.ws.open) s.ws.send(JSON.stringify(x)); }, speak, takes: (id) => TAKES.filter((t) => t.id === id), history: who.p.history, first: m.customParameters?.first, sounds: `${base}/sounds`, voice, voiceOf, watch: (e) => tell(v, e), watchCode: v.code });
      s.over = () => { if (!sessions.delete(m.sessionId)) return undefined; who.p.history = s.line.history.slice(-8); who.p.at = now(); today().ms += now() - s.began; s.line.drop(); return remember(who); };
    };
    return {
      message(raw) {
        let m; try { m = JSON.parse(raw); } catch { return; }
        if (m.type === 'setup') { s = sessions.get(m.sessionId); if (s) { clearTimeout(s.gone); s.ws = ws; return; } begin(m); } // the same call may come back on a new connection
        if (s) s.line.on(m);
      },
      closed(code) {
        if (gone) return undefined; gone = true; sockets--; if (!s || s.ws !== ws) return undefined;
        if (s.line.ended || code === 1000) return s.over(); s.gone = setTimeout(s.over, 20000); s.gone.unref?.(); return undefined;
      },
    };
  }
  const close = () => { for (const s of [...sessions.values()]) { clearTimeout(s.gone); s.over(); } for (const s of shows.values()) shut(s); };
  return { base, handle, allowed, socket, sessions, shows, people, close };
}
