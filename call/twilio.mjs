// The small parts every Twilio endpoint here needs: is this request really from Twilio, and text that is safe inside TwiML.
import { Buffer } from 'node:buffer';
import { createHmac, timingSafeEqual } from 'node:crypto';
/** Twilio signs the full address followed by the sorted form fields. A websocket has no fields, only its address. */
export const sign = (token, url, params = {}) => createHmac('sha1', token).update(url + Object.keys(params).sort().map((k) => k + params[k]).join('')).digest('base64');
export const same = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && timingSafeEqual(x, y); };
export const xml = (s) => String(s).replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const twiml = (inner) => `<?xml version="1.0" encoding="UTF-8"?><Response>${inner}</Response>`;
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
/** A pass for one browser. It opens one thing, the practice line, and only for a quarter of an hour. https://www.twilio.com/docs/iam/access-tokens */
export function accessToken({ accountSid, keySid, keySecret, appSid, identity, now = Date.now(), ttl = 900 }) {
  const iat = Math.floor(now / 1000), said = `${b64({ typ: 'JWT', alg: 'HS256', cty: 'twilio-fpa;v=1' })}.${b64({ jti: `${keySid}-${iat}-${identity}`, iss: keySid, sub: accountSid, iat, exp: iat + ttl, grants: { identity, voice: { outgoing: { application_sid: appSid } } } })}`;
  return `${said}.${createHmac('sha256', keySecret).update(said).digest('base64url')}`;
}
