// The practice line on any machine with Node: Twilio rings us, ConversationRelay turns speech into text and back, practice-line.mjs runs the
// call. The rules are in practice-host.mjs; this file only connects them to Node's web server.
//   PUBLIC_URL, TWILIO_AUTH_TOKEN           needed
//   LLM_BASE_URL, LLM_API_KEY, LLM_MODEL    any OpenAI-compatible model; without one, recorded and written lines are used
//   VOICES                                  optional, {"coach":"<voice id>", "meena":"<voice id>"}
//   PHONE_CODE, TWILIO_ACCOUNT_SID, TWILIO_KEY_SID, TWILIO_KEY_SECRET, TWILIO_APP_SID   optional: calling from a browser, at /phone
// Nothing is written to a disk: what a person missed is gone when this program stops.
import http from 'node:http';
import { Readable } from 'node:stream';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';
import { createPracticeHost } from './practice-host.mjs';
import { makeVoice } from './ai.mjs';
export { noNumbers } from './practice-host.mjs';

const file = (n) => readFileSync(new URL(n, import.meta.url)), PASSED = ['x-twilio-signature', 'content-type'];
/** The settings for calling from a browser, or null when one of them is missing. */
export const phoneFrom = (e) => (e.PHONE_CODE && e.TWILIO_ACCOUNT_SID && e.TWILIO_KEY_SID && e.TWILIO_KEY_SECRET && e.TWILIO_APP_SID ? { code: e.PHONE_CODE, accountSid: e.TWILIO_ACCOUNT_SID, keySid: e.TWILIO_KEY_SID, keySecret: e.TWILIO_KEY_SECRET, appSid: e.TWILIO_APP_SID } : null);

export function createPracticeServer(options) {
  const host = createPracticeHost({ files: { page: file('./watch.html'), ring: file('./sounds/ring.wav'), dead: file('./sounds/dead.wav') }, ...options });
  const server = http.createServer((req, res) => {
    let body = ''; req.on('data', (d) => { body += d; if (body.length > 2e4) req.destroy(); });
    req.on('end', async () => {
      let r; try {
        const headers = Object.fromEntries(PASSED.filter((k) => req.headers[k]).map((k) => [k, String(req.headers[k])]));
        r = await host.handle(new Request(new URL(req.url, host.base), { method: req.method, headers, ...(req.method === 'POST' ? { body } : {}) }), req.socket.remoteAddress);
      } catch { r = new Response('bad request', { status: 400 }); }
      res.writeHead(r.status, Object.fromEntries(r.headers)); if (!r.body) return res.end();
      const out = Readable.fromWeb(r.body); out.on('error', () => res.destroy()); res.on('close', () => out.destroy()); return out.pipe(res);
    });
  });
  const relay = new WebSocketServer({ noServer: true, maxPayload: 2e4 });
  server.on('upgrade', (req, sock, head) => {
    if (!host.allowed(req.url, req.headers['x-twilio-signature'])) { sock.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n', () => sock.destroy()); return; }
    relay.handleUpgrade(req, sock, head, (ws) => {
      const s = host.socket({ send: (t) => ws.send(t), get open() { return ws.readyState === 1; } });
      ws.on('message', (raw) => s.message(String(raw))); ws.on('close', (code) => s.closed(code)); ws.on('error', () => {});
    });
  });
  const close = () => { host.close(); for (const ws of relay.clients) ws.terminate(); server.closeAllConnections(); server.close(); };
  return { ...host, server, close };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const e = process.env, speak = makeVoice({ baseUrl: e.LLM_BASE_URL, apiKey: e.LLM_API_KEY, model: e.LLM_MODEL });
  const { server } = createPracticeServer({ publicUrl: e.PUBLIC_URL, authToken: e.TWILIO_AUTH_TOKEN, speak, voices: JSON.parse(e.VOICES || '{}'), phone: phoneFrom(e), ...(Number(e.MAX_MINUTES) ? { maxMinutes: Number(e.MAX_MINUTES) } : {}) });
  server.listen(e.PORT || 8080, () => console.log(`Practice line ready; the caller's lines come from ${speak ? e.LLM_MODEL : 'recorded calls'}`));
}
