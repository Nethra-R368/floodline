// The small parts every Twilio endpoint here needs: is this request really from Twilio, and text that is safe inside TwiML.
import { createHmac, timingSafeEqual } from 'node:crypto';
/** Twilio signs the full address followed by the sorted form fields. A websocket has no fields, only its address. */
export const sign = (token, url, params = {}) => createHmac('sha1', token).update(url + Object.keys(params).sort().map((k) => k + params[k]).join('')).digest('base64');
export const same = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && timingSafeEqual(x, y); };
export const xml = (s) => String(s).replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const twiml = (inner) => `<?xml version="1.0" encoding="UTF-8"?><Response>${inner}</Response>`;
