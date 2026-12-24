// The practice line on a real telephone number: Twilio rings us, ConversationRelay turns speech into text and back, practice-line.mjs runs the call.
//   PUBLIC_URL, TWILIO_AUTH_TOKEN           needed
//   LLM_BASE_URL, LLM_API_KEY, LLM_MODEL    any OpenAI-compatible model; without one, recorded and written lines are used
//   VOICES                                  optional, {"coach":"<voice id>", "meena":"<voice id>"}
// Nothing is written to a disk. What a person missed is kept for a day under a scrambled number, so that calling again brings the right caller.
import http from 'node:http';
import { createHmac, randomBytes, randomInt } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';
import { PracticeLine, COACH_LANG, CALLER_LANG, HINTS, aloud } from './practice-line.mjs';
import { COACH, VOICE } from './cast.mjs';
import { makeVoice } from './ai.mjs';
import { same, sign, twiml, xml } from './twilio.mjs';
import { CALLERS, pickNext } from '../js/core/caller.js';
import { areaById } from '../js/core/gazetteer.js';
import { takes } from '../js/core/practice_run.js';

const DAY = 864e5, file = (n) => readFileSync(new URL(n, import.meta.url)), TAKES = takes();
/** A number belongs to a made-up person or to the volunteer; the page that shows a call needs neither, said as digits or as words. */
const DIGIT = '(?:zero|oh|one|two|three|four|five|six|seven|eight|nine|(?:double|triple) \\w+|\\d)', NUMBER = new RegExp(`\\b(?:${DIGIT}[\\s,.-]*){4,}${DIGIT}\\b`, 'gi');
export const noNumbers = (e) => Object.fromEntries(Object.entries(e).map(([k, v]) => [k, typeof v === 'string' ? v.replace(NUMBER, '[number]') : Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? noNumbers(x) : typeof x === 'string' ? x.replace(NUMBER, '[number]') : x)) : v]));

export function createPracticeServer({ publicUrl, authToken, speak = null, voices = {}, maxCalls = 3, maxPerPerson = 12, maxMinutes = 240, now = Date.now, model = '-v4' }) {
  if (!authToken || !publicUrl) throw new Error('Set PUBLIC_URL and TWILIO_AUTH_TOKEN.');
  const base = publicUrl.replace(/\/$/, ''), host = base.split('://')[1], voice = { ...VOICE, ...voices }, salt = randomBytes(32), voiceOf = (id) => `${id}${model}`;
  const people = new Map(), sessions = new Map(), shows = new Map(), sounds = { ring: file('./sounds/ring.wav'), dead: file('./sounds/dead.wav') }, page = file('./watch.html');
  let used = { day: 0, ms: 0 };
  const today = () => { const day = Math.floor(now() / DAY); if (used.day !== day) used = { day, ms: 0 }; return used; };
  const person = (from) => { const id = createHmac('sha256', salt).update(String(from)).digest('base64').slice(0, 16), at = now(); for (const [k, p] of people) if (at - p.at > DAY) people.delete(k); const p = people.get(id) || { history: [], calls: 0, at }, day = Math.floor(at / DAY); if (p.day !== day) Object.assign(p, { day, calls: 0 }); people.set(id, p); return p; };

  // ----- the page a trainer can follow: six digits, given out by the coach when somebody presses star -----
  const show = () => { let code; do code = String(randomInt(1e5, 1e6)); while (shows.has(code)); const s = { code, events: [], open: new Set(), ended: 0 }; shows.set(code, s); return s; };
  const tell = (s, e) => { const line = `data: ${JSON.stringify({ at: now(), ...noNumbers(e) })}\n\n`; s.events.push(line); if (s.events.length > 400) s.events.shift(); for (const r of s.open) r.write(line); if (e.type === 'end') { s.ended = now(); setTimeout(() => { for (const r of s.open) r.end(); shows.delete(s.code); }, 600000).unref(); } };

  const relayTwiml = (first) => twiml(`<Connect action="${xml(`${base}/practice/done`)}"><ConversationRelay url="${xml(`wss://${host}/practice/relay`)}" welcomeGreeting="${xml(aloud(COACH.greeting))}" welcomeGreetingInterruptible="any" ttsLanguage="${COACH_LANG}" transcriptionLanguage="${CALLER_LANG}" interruptible="any" dtmfDetection="true" turnDetection="true" ignoreBackchannel="true" echoPromptFiltering="true" events="speaker-events" applicationReconnect="true" hints="${xml([...CALLERS.map((c) => areaById(c.area).name), ...HINTS].join(','))}"><Language code="${COACH_LANG}" ttsProvider="ElevenLabs" voice="${xml(voiceOf(voice.coach))}"/><Language code="${CALLER_LANG}" ttsProvider="ElevenLabs" voice="${xml(voiceOf(voice[first]))}" transcriptionProvider="Deepgram" speechModel="nova-3-general"/><Parameter name="first" value="${xml(first)}"/></ConversationRelay></Connect>`);
  const sorry = (text) => twiml(`<Say language="en-IN">${xml(text)}</Say><Hangup/>`);

  const server = http.createServer((req, res) => {
    const send = (code, type, body, more = {}) => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...more }); res.end(body); }, url = new URL(req.url, base);
    if (req.method === 'GET') {
      if (url.pathname === '/health') return send(200, 'text/plain', 'ok');
      const wav = url.pathname.match(/^\/sounds\/(ring|dead)\.wav$/); if (wav) return send(200, 'audio/wav', sounds[wav[1]], { 'cache-control': 'public, max-age=86400' });
      if (url.pathname === '/watch') return send(200, 'text/html; charset=utf-8', page, { 'content-security-policy': "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'", 'referrer-policy': 'no-referrer' });
      if (url.pathname === '/watch/events') {
        const s = shows.get(url.searchParams.get('code') || ''); if (!s || s.open.size >= 20) return setTimeout(() => send(404, 'text/plain', 'no such call'), 400);
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' }); res.write(s.events.join('') || ': waiting\n\n'); s.open.add(res); return res.on('close', () => s.open.delete(res));
      }
      return send(404, 'text/plain', 'not found');
    }
    if (req.method !== 'POST' || !['/practice', '/practice/done'].includes(url.pathname)) return send(404, 'text/plain', 'not found');
    let body = ''; req.on('data', (d) => { body += d; if (body.length > 2e4) req.destroy(); });
    return req.on('end', () => {
      const form = Object.fromEntries(new URLSearchParams(body));
      if (!same(req.headers['x-twilio-signature'], sign(authToken, `${base}${url.pathname}`, form))) return send(403, 'text/plain', 'bad signature');
      if (url.pathname === '/practice/done') return send(200, 'text/xml', form.SessionStatus === 'failed' ? sorry('Sorry, the practice line had a problem. Please call again.') : twiml('<Hangup/>'));
      const p = person(form.From); p.at = now(); p.calls++;
      if (sessions.size >= maxCalls || p.calls > maxPerPerson || today().ms > maxMinutes * 60000) return send(200, 'text/xml', sorry('All practice lines are busy. Please try again later. In a real emergency, call one one two.'));
      return send(200, 'text/xml', relayTwiml(pickNext(p.history).caller.id));
    });
  });

  const relay = new WebSocketServer({ noServer: true, maxPayload: 2e4 });
  server.on('upgrade', (req, sock, head) => {
    const ok = req.url === '/practice/relay' && ['wss', 'https'].some((p) => same(req.headers['x-twilio-signature'], sign(authToken, `${p}://${host}/practice/relay`)));
    if (!ok || relay.clients.size > maxCalls * 2) { sock.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n', () => sock.destroy()); return; }
    relay.handleUpgrade(req, sock, head, (ws) => {
      let s = null;
      ws.on('message', (raw) => {
        let m; try { m = JSON.parse(raw); } catch { return; }
        if (m.type === 'setup') {
          s = sessions.get(m.sessionId); if (s) { clearTimeout(s.gone); s.ws = ws; return; } // the same call, on a new connection
          const p = person(m.from), v = show(); s = { ws, began: now(), show: v }; sessions.set(m.sessionId, s);
          s.line = new PracticeLine({ send: (x) => { if (s.ws.readyState === 1) s.ws.send(JSON.stringify(x)); }, speak, takes: (id) => TAKES.filter((t) => t.id === id), history: p.history, first: m.customParameters?.first, sounds: `${base}/sounds`, voice, voiceOf, watch: (e) => tell(v, e), watchCode: v.code });
          s.over = () => { if (!sessions.delete(m.sessionId)) return; p.history = s.line.history.slice(-8); p.at = now(); today().ms += now() - s.began; s.line.drop(); };
        }
        if (s) s.line.on(m);
      });
      ws.on('close', (code) => { if (!s || s.ws !== ws) return; if (s.line.ended || code === 1000) s.over(); else { s.gone = setTimeout(s.over, 20000); s.gone.unref?.(); } });
      ws.on('error', () => {});
    });
  });
  const close = () => { for (const s of [...sessions.values()]) { clearTimeout(s.gone); s.over(); } for (const ws of relay.clients) ws.terminate(); server.closeAllConnections(); server.close(); };
  return { server, sessions, shows, people, close };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const e = process.env, speak = makeVoice({ baseUrl: e.LLM_BASE_URL, apiKey: e.LLM_API_KEY, model: e.LLM_MODEL });
  const { server } = createPracticeServer({ publicUrl: e.PUBLIC_URL, authToken: e.TWILIO_AUTH_TOKEN, speak, voices: JSON.parse(e.VOICES || '{}') });
  server.listen(e.PORT || 8080, () => console.log(`Practice line ready; the caller's lines come from ${speak ? e.LLM_MODEL : 'recorded calls'}`));
}
