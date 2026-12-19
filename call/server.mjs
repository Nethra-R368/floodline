// Twilio voice webhook + ConversationRelay websocket. Requests leave this server only as encrypted board events.
import http from 'node:http';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';
import { CallAgent } from './agent.mjs';
import { GREETING } from './phrases.mjs';
import { makeAi } from './ai.mjs';
import { boardKeys, sealEvent } from '../js/core/security.js';
import { eventId } from '../js/core/store.js';

export const sign = (token, url, params = {}) => createHmac('sha1', token).update(url + Object.keys(params).sort().map((k) => k + params[k]).join('')).digest('base64');
const same = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const xml = (s) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function createServer({ publicUrl, authToken, groupCode, ai = null, now = () => Date.now() / 60000, maxCalls = 20 }) {
  if (!authToken || !groupCode || !publicUrl) throw new Error('Set PUBLIC_URL, TWILIO_AUTH_TOKEN and GROUP_CODE.');
  const base = publicUrl.replace(/\/$/, ''), wss = base.replace(/^http/, 'ws'), keys = await boardKeys(groupCode), sealed = [];
  const emit = async (ev) => { sealed.push({ id: ev.id, ...(await sealEvent(keys.key, ev)) }); };
  const server = http.createServer((req, res) => {
    const send = (c, t, b) => { res.writeHead(c, { 'content-type': t, 'cache-control': 'no-store' }); res.end(b); };
    if (req.method === 'GET' && req.url === '/health') return send(200, 'text/plain', 'ok');
    if (req.method === 'GET' && req.url === `/boards/${keys.boardId}`) return send(200, 'application/json', JSON.stringify(sealed));
    if (req.method !== 'POST' || req.url !== '/voice') return send(404, 'text/plain', 'not found');
    let body = ''; req.on('data', (d) => { body += d; if (body.length > 2e4) req.destroy(); });
    req.on('end', () => {
      if (!same(req.headers['x-twilio-signature'], sign(authToken, `${base}/voice`, Object.fromEntries(new URLSearchParams(body))))) return send(403, 'text/plain', 'bad signature');
      send(200, 'text/xml', `<?xml version="1.0" encoding="UTF-8"?><Response><Connect><ConversationRelay url="${xml(`${wss}/relay`)}" welcomeGreeting="${xml(GREETING)}" welcomeGreetingInterruptible="any" interruptible="any" dtmfDetection="true" language="en-IN"><Language code="en-IN"/><Language code="ta-IN"/></ConversationRelay></Connect></Response>`);
    });
  });
  const relay = new WebSocketServer({ noServer: true, maxPayload: 2e4 });
  server.on('upgrade', (req, sock, head) => {
    const ok = ['wss', 'https'].some((p) => same(req.headers['x-twilio-signature'], sign(authToken, `${p}://${base.split('://')[1]}/relay`)));
    if (req.url !== '/relay' || !ok || relay.clients.size >= maxCalls) { sock.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
    relay.handleUpgrade(req, sock, head, (ws) => {
      let agent = null, shown = 'en-IN', queue = Promise.resolve(), id = null, saves = Promise.resolve();
      // First save adds the request; later saves update the same request, so a dropped call is still on the list.
      const onSave = ({ text, x, confirmed }) => { const at = now(); saves = saves.then(() => {
        if (!id) { id = eventId('r'); return emit({ t: 'report', id, at, text, source: 'Phone call', x }); }
        return emit({ t: 'extract', id: eventId('x'), at, reportId: id, x: { ...x, call: { confirmed, text } } }); }).catch((e) => console.error('save failed', e.message)); };
      const speak = (r) => { if (!r || ws.readyState !== 1) return; const lang = agent.lang === 'ta' ? 'ta-IN' : 'en-IN';
        if (lang !== shown) { shown = lang; ws.send(JSON.stringify({ type: 'language', ttsLanguage: lang, transcriptionLanguage: lang })); }
        ws.send(JSON.stringify({ type: 'text', token: r.say, last: true })); if (r.end) setTimeout(() => ws.readyState === 1 && ws.send(JSON.stringify({ type: 'end' })), 14000).unref(); };
      ws.on('message', (raw) => { let m; try { m = JSON.parse(raw); } catch { return; }
        if (m.type === 'setup' && !agent) agent = new CallAgent({ from: m.from || '', ai, onSave });
        else if (agent && m.type === 'prompt' && m.last !== false) queue = queue.then(() => agent.hear(m.voicePrompt)).then(speak).catch((e) => console.error('turn failed', e.message));
        else if (agent && m.type === 'dtmf') queue = queue.then(() => speak(agent.key(String(m.digit)))); });
      ws.on('close', () => { queue.then(() => agent?.drop()); }); ws.on('error', () => {});
    });
  });
  return { server, keys, sealed };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const e = process.env, ai = makeAi({ baseUrl: e.LLM_BASE_URL, apiKey: e.LLM_API_KEY, model: e.LLM_MODEL });
  const { server } = await createServer({ publicUrl: e.PUBLIC_URL, authToken: e.TWILIO_AUTH_TOKEN, groupCode: e.GROUP_CODE, ai });
  server.listen(e.PORT || 8080, () => console.log(`FloodLine call line ready; AI ${ai ? e.LLM_MODEL : 'off (rules only)'}`));
}
