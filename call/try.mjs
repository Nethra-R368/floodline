// A telephone in the terminal: type what you would say, read what you would hear. No Twilio account, no key, no cost.
//   node try.mjs                          then type; an empty line is silence, "#", "*" or digits are keys
//   node try.mjs "Ready" "Where are you?" plays these sentences and stops
// With LLM_BASE_URL, LLM_API_KEY and LLM_MODEL set, that model words the caller's lines. The page at /watch shows the same call.
import readline from 'node:readline';
import { WebSocket } from 'ws';
import { createPracticeServer } from './practice-server.mjs';
import { makeVoice } from './ai.mjs';
import { sign } from './twilio.mjs';
import { COACH_LANG } from './practice-line.mjs';
import { COACH } from './cast.mjs';

const e = process.env, port = Number(e.PORT) || 8090, token = 'only-for-this-terminal', url = `http://localhost:${port}`, script = process.argv.slice(2);
const s = createPracticeServer({ publicUrl: url, authToken: token, speak: globalThis.trySpeak || makeVoice({ baseUrl: e.LLM_BASE_URL, apiKey: e.LLM_API_KEY, model: e.LLM_MODEL, timeout: 6000 }) });
await new Promise((ok) => s.server.listen(port, ok));
const ws = new WebSocket(`${url.replace('http', 'ws')}/practice/relay`, { headers: { 'x-twilio-signature': sign(token, `wss://localhost:${port}/practice/relay`) } });
const send = (m) => ws.readyState === 1 && ws.send(JSON.stringify(m)), sleep = (ms) => new Promise((ok) => setTimeout(ok, ms)); let heard = 0;
ws.on('message', (d) => { const m = JSON.parse(d); if (m.type === 'text') { heard = Date.now(); process.stdout.write(`${m.lang === COACH_LANG ? 'coach   ' : m.lang ? 'caller  ' : '        '}${m.token}${m.last ? '\n' : ''}`); } if (m.type === 'play') console.log(`        (${m.source.split('/').pop()})`); if (m.type === 'end') { console.log('        (the call is over)'); s.close(); process.exit(0); } });
await new Promise((ok) => ws.on('open', ok)); send({ type: 'setup', sessionId: 'VX-terminal', callSid: 'CA-terminal', from: '+15005550006', customParameters: { first: e.CALLER || 'meena' } });
console.log(`Follow it at ${url}/watch with ${[...s.shows.keys()][0] || (await sleep(100), [...s.shows.keys()][0])}\ncoach   ${COACH.greeting}`);
const you = (t) => { if (/^[\d#*]+$/.test(t)) for (const digit of t) send({ type: 'dtmf', digit }); else if (t) send({ type: 'prompt', voicePrompt: t, lang: 'en-IN', last: true }); };
if (script.length) { await sleep(Number(e.WAIT) || 100); for (const t of script) { console.log(`you     ${t}`); const from = Date.now(); you(t); while (heard < from && Date.now() - from < 8000) await sleep(20); await sleep(Number(e.PACE) || 60); } if (!e.STAY) { s.close(); process.exit(0); } }
else readline.createInterface({ input: process.stdin }).on('line', (t) => you(t.trim())).on('close', () => { s.close(); process.exit(0); });
