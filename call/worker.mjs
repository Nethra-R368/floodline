// The practice line on Cloudflare. Its free plan never sleeps, keeps a websocket open for a whole call, and needs no bank card.
// One object holds the line: the calls going on right now, and, under scrambled numbers, what people missed last time.
//   npx wrangler dev                    try it on this computer (settings in .dev.vars)
//   npx wrangler deploy                 put it online
//   npx wrangler secret put <NAME>      TWILIO_AUTH_TOKEN, and if wanted LLM_API_KEY, PHONE_CODE, TWILIO_ACCOUNT_SID, TWILIO_KEY_SID, TWILIO_KEY_SECRET, TWILIO_APP_SID
import { DurableObject } from 'cloudflare:workers';
import { Buffer } from 'node:buffer';
import { randomBytes } from 'node:crypto';
import { createPracticeHost } from './practice-host.mjs';
import { makeVoice } from './ai.mjs';
import page from './watch.html';
import ring from './sounds/ring.wav';
import dead from './sounds/dead.wav';

const phoneFrom = (e) => (e.PHONE_CODE && e.TWILIO_ACCOUNT_SID && e.TWILIO_KEY_SID && e.TWILIO_KEY_SECRET && e.TWILIO_APP_SID ? { code: e.PHONE_CODE, accountSid: e.TWILIO_ACCOUNT_SID, keySid: e.TWILIO_KEY_SID, keySecret: e.TWILIO_KEY_SECRET, appSid: e.TWILIO_APP_SID } : null);

export class Line extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); const db = ctx.storage;
    ctx.blockConcurrencyWhile(async () => {
      let salt = await db.get('salt'); if (!salt) { salt = randomBytes(32).toString('base64'); await db.put('salt', salt); } // made here, stays here
      this.host = createPracticeHost({
        publicUrl: env.PUBLIC_URL, authToken: env.TWILIO_AUTH_TOKEN, voices: JSON.parse(env.VOICES || '{}'), phone: phoneFrom(env), maxMinutes: Number(env.MAX_MINUTES) || 45,
        speak: makeVoice({ baseUrl: env.LLM_BASE_URL, apiKey: env.LLM_API_KEY, model: env.LLM_MODEL }), files: { page, ring, dead }, salt: Buffer.from(salt, 'base64'),
        store: {
          get: (id) => db.get(`p:${id}`), put: (id, p) => db.put(`p:${id}`, p), delete: (id) => db.delete(`p:${id}`),
          old: async (before) => { for (const [k, p] of await db.list({ prefix: 'p:' })) if (p.at < before) await db.delete(k); },
        },
      });
    });
  }
  async fetch(req) {
    if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket') return this.host.handle(req, req.headers.get('cf-connecting-ip') || '');
    if (!this.host.allowed(new URL(req.url).pathname, req.headers.get('x-twilio-signature'))) return new Response('Forbidden', { status: 403 });
    const [theirs, ours] = Object.values(new WebSocketPair()); ours.accept();
    const s = this.host.socket({ send: (t) => ours.send(t), get open() { return ours.readyState === 1; } });
    ours.addEventListener('message', (e) => { if (typeof e.data === 'string' && e.data.length <= 2e4) s.message(e.data); });
    ours.addEventListener('close', (e) => { this.ctx.waitUntil(Promise.resolve(s.closed(e.code))); try { ours.close(1000); } catch { /* already closed */ } });
    ours.addEventListener('error', () => s.closed(1006));
    return new Response(null, { status: 101, webSocket: theirs });
  }
}
/** Twilio's voices run in the eastern United States, so the line lives next to them. */
export default { fetch: (req, env) => env.LINE.get(env.LINE.idFromName('practice'), { locationHint: 'enam' }).fetch(req) };
