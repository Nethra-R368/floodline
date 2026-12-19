// One phone call. Rules and fixed questions run the call; the AI only helps understand what was said.
// Every detail the AI returns is checked against the caller's own words before it is used.
import { extractRules, findPeople, findPhones } from '../js/core/extract.js';
import { AREAS, findArea, resolveArea, areaById } from '../js/core/gazetteer.js';
import { PHRASES, readBack } from './phrases.mjs';

const WATER = ['knee', 'waist', 'neck', 'roof'];
const VULN = ['pregnant', 'medical', 'infant', 'elderly', 'disabled'];
const NUM = { zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, onnu: 1, rendu: 2, moonu: 3, naalu: 4, anju: 5, aaru: 6, ezhu: 7, ettu: 8, onbadhu: 9,
  'பூஜ்ஜியம்': 0, 'ஒன்று': 1, 'ஒருவர்': 1, 'இரண்டு': 2, 'மூன்று': 3, 'நான்கு': 4, 'நாலு': 4, 'ஐந்து': 5, 'அஞ்சு': 5, 'ஆறு': 6, 'ஏழு': 7, 'எட்டு': 8, 'ஒன்பது': 9 };
const NO = /^\W*(no|nope|nobody|no one|none|illa|illai|yaarum illa)\b|^\W*(இல்லை|யாரும் இல்லை|தவறு)/i;
const YES = /^\W*(yes|yeah|yep|correct|right|ok|okay|aama|aamaa|sari)\b|^\W*(ஆமாம்|ஆமா|ஆம்|சரி)/i;

/** "nine eight, double four ..." -> "9844...": spoken digits joined so the phone rule can see them. */
export function spokenDigits(text) {
  const out = []; let run = '', times = 1;
  const flush = () => { if (run) out.push(run); run = ''; times = 1; };
  for (const w of String(text || '').split(/[\s,.-]+/).filter(Boolean)) {
    const k = w.toLowerCase();
    if (k === 'double') { times = 2; continue; } if (k === 'triple') { times = 3; continue; }
    if (/^\d+$/.test(k)) { run += times > 1 && k.length === 1 ? k.repeat(times) : k; times = 1; }
    else if (NUM[k] !== undefined && NUM[k] < 10) { run += String(NUM[k]).repeat(times); times = 1; }
    else { flush(); out.push(w); }
  }
  flush(); return out.join(' ');
}
const FINE = /\b(every ?(one|body)|all of us|we all|we) (is|are|r)? ?(all )?(fine|ok|okay|healthy|alright)\b|நலமாக/i;
const KIN = /\b(husband|wife|mother|mom|amma|father|dad|appa|brother|sister|son|daughter|grand(?:mother|father|ma|pa)|paati|thatha|baby|uncle|aunt(?:y|ie)?)\b/gi;
/** "me, my husband and two kids" -> 4; "just me" -> 1. Only a guess: it is read back to the caller. */
function countFamily(text) {
  const t = text.toLowerCase(); if (/\b(just|only) (me|myself)\b|\balone\b/.test(t)) return 1;
  if (!/\b(me|myself|i)\b/.test(t)) return null;
  const kids = t.match(/\b(\w+) (?:small |little )?(?:kids|children|sons|daughters)\b/), n = kids ? (NUM[kids[1]] ?? (Number(kids[1]) || 0)) : 0, kin = (t.match(KIN) || []).length;
  const pair = /\bparents\b/.test(t) ? 2 : 0;
  return kin + n + pair ? 1 + kin + n + pair : null;
}
const OLD = /\b(?:seventy|eighty|ninety|sixty[ -](?:five|six|seven|eight|nine))\b/i;
/** A misheard area ("velacherry"): one clear near match to a known name, otherwise nothing. Read back before use. */
export function nearArea(text) {
  const d = (a, b) => { let r = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(r[j] + 1, q[j - 1] + 1, r[j - 1] + (a[i - 1] !== b[j - 1])); r = q; } return r[b.length]; };
  const ws = text.toLowerCase().match(/[a-z]+/g) || [], hit = new Set();
  for (let i = 0; i < ws.length; i++) for (const w of [ws[i], ws[i] + (ws[i + 1] || '')]) if (w.length >= 7) for (const a of AREAS) { const n = a.name.toLowerCase().replace(/[^a-z]/g, ''); if (n.length >= 7 && d(w, n) <= (n.length >= 10 ? 2 : 1)) hit.add(a); }
  return hit.size === 1 ? [...hit][0] : null;
}
const norm = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

export class CallAgent {
  constructor({ from = '', ai = null, onSave = () => {}, aiTimeout = 1500, label = 'Phone call' } = {}) {
    const caller = findPhones(from.replace(/^\+?91/, ''));
    Object.assign(this, { ai, onSave, aiTimeout, label, lang: 'en', asked: 'place', tries: {}, said: [], keys: '', done: false, confirmed: false, log: [],
      s: { areaId: null, areaName: '', address: '', people: null, vulnerable: [], vulnKnown: false, water: null, phone: caller[0] || null } });
  }

  /** Details in one sentence, from rules; `asked` gives meaning to short answers such as "four". */
  rules(text) {
    // "not neck level, only knee": drop what was ruled out before reading the level.
    const t = spokenDigits(text).replace(/\b(?:not|below|isn'?t|never)\s+(?:\w+\s+){0,2}?(?:knee|waist|hip|chest|neck)(?:\s+(?:level|deep|high))?/gi, ' '), x = extractRules(t), u = {};
    const area = findArea(t) || nearArea(t); if (area) { u.areaId = area.id; }
    // "stuck in Velachery, Vijayanagar 3rd main road" -> "Vijayanagar 3rd main road": the area is said separately.
    const first = /^(?:(?:i|we|am|are|is|stuck|trapped|stranded|here|in|at|on|near|the|my|our|house|home|address)\b[\s,]*)+/i;
    let addr = x.address.replace(first, ''); if (area && norm(addr).startsWith(norm(area.name))) addr = addr.slice(area.name.length).replace(/^[\s,]+/, '').replace(first, '');
    if (norm(addr)) u.address = addr;
    if (x.phones.length) u.phone = x.phones.at(-1);
    if (x.water) u.water = x.water; if (x.vulnerable.length) u.vulnerable = x.vulnerable;
    if (OLD.test(text)) u.vulnerable = [...new Set([...(u.vulnerable || []), 'elderly'])];
    if (/கர்ப்ப/.test(text)) u.vulnerable = [...new Set([...(u.vulnerable || []), 'pregnant'])];
    u.people = findPeople(t) || (this.asked === 'people' ? countFamily(text) : null);
    if (!u.people && this.asked === 'people') { const w = norm(text).split(' ').find((k) => NUM[k] > 0 || /^\d{1,3}$/.test(k)); if (w) u.people = NUM[w] ?? Number(w); }
    if (this.asked === 'vulnerable' && (u.vulnerable || NO.test(text) || FINE.test(text))) u.vulnKnown = true;
    return u;
  }

  /** The AI's reading, with anything the caller did not say removed. */
  check(a, text) {
    const u = {}, heard = norm(text); if (!a || typeof a !== 'object') return u;
    const area = a.area && resolveArea(String(a.area)); if (area && findArea(text)?.id === area.id) u.areaId = area.id;
    const addr = norm(a.address).split(' ').filter(Boolean);
    if (addr.length && addr.length <= 14 && addr.every((w) => heard.split(' ').includes(w))) u.address = String(a.address).slice(0, 90);
    const p = String(a.phone || '').replace(/\D/g, '').slice(-10); if (p && findPhones(spokenDigits(text)).includes(p)) u.phone = p;
    const n = Number(a.people); if (Number.isInteger(n) && n > 0 && n <= 300 && heard.split(' ').some((w) => Number(w) === n || NUM[w] === n)) u.people = n;
    if (WATER.includes(a.water)) u.water = a.water;
    if (Array.isArray(a.vulnerable)) { const v = a.vulnerable.filter((k) => VULN.includes(k)); if (v.length) u.vulnerable = v; }
    return u;
  }

  apply(u) {
    const s = this.s, before = JSON.stringify(s);
    for (const k of ['areaId', 'address', 'people', 'water', 'phone']) if (u[k]) s[k] = u[k];
    if (u.areaId) s.areaName = areaById(u.areaId).name;
    if (u.vulnerable) { s.vulnerable = VULN.filter((v) => s.vulnerable.includes(v) || u.vulnerable.includes(v)); s.vulnKnown = true; }
    if (u.vulnKnown) s.vulnKnown = true;
    return JSON.stringify(s) !== before;
  }

  next() {
    const s = this.s, tried = (k) => this.tries[k] || 0;
    if (!s.areaId && tried('place') < 3) return 'place';
    if (!s.water && tried('water') < 2) return 'water';
    if (!s.people && tried('people') < 2) return 'people';
    if (!s.vulnKnown && tried('vulnerable') < 2) return 'vulnerable';
    if (!s.phone && tried('phone') < 3) return 'phone';
    return 'confirm';
  }
  ask(k) {
    const P = PHRASES[this.lang]; this.asked = k; const n = this.tries[k] = (this.tries[k] || 0) + 1;
    if (k === 'confirm') return P.confirm(readBack(this.s, this.lang));
    return n > 1 && P[`${k}Again`] ? P[`${k}Again`] : P[k];
  }

  /** A finished sentence from the caller -> what to say back. */
  async hear(text) {
    const said = String(text || '').trim().slice(0, 600); if (!said || this.done) return null;
    if (/[஀-௿]/.test(said) || /\b(tamil|thamizh)\b/i.test(said)) this.lang = 'ta';
    this.said.push(said);
    const r = this.rules(said); let a = {};
    if (this.ai) {
      const t0 = Date.now(); let timer;
      try { a = this.check(await Promise.race([this.ai(said, this.asked, this.s), new Promise((_, no) => { timer = setTimeout(() => no(new Error('slow')), this.aiTimeout); })]), said); this.log.push({ ai: 'ok', ms: Date.now() - t0 }); }
      catch (e) { this.log.push({ ai: e.message, ms: Date.now() - t0 }); } finally { clearTimeout(timer); }
    }
    const merged = { ...a, ...Object.fromEntries(Object.entries(r).filter(([, v]) => v)) };
    if (a.vulnerable && r.vulnerable) merged.vulnerable = [...new Set([...a.vulnerable, ...r.vulnerable])];
    // "No, nobody is pregnant" must not mark someone pregnant.
    if (this.asked === 'vulnerable' && NO.test(said) && !/\b(but|only|aana)\b|ஆனால்/i.test(said)) { delete merged.vulnerable; merged.vulnKnown = true; }
    const wasConfirm = this.asked === 'confirm', changed = this.apply(merged);
    if (changed) this.save();
    const P = PHRASES[this.lang];
    if (wasConfirm && !changed) {
      if (YES.test(said)) return this.finish(true);
      if (this.tries.confirm >= 3) return this.finish(false);
      if (NO.test(said)) { this.tries.confirm++; return { say: P.fix }; }
    }
    return { say: this.ask(this.next()) };
  }

  key(d) {
    if (this.done) return null;
    if (this.asked !== 'phone') { if (d === '1' && this.lang !== 'ta') { this.lang = 'ta'; this.tries = {}; return { say: this.ask('place'), language: 'ta-IN' }; } return null; }
    if (!/\d/.test(d)) { this.keys = ''; return null; }
    this.keys += d; if (this.keys.length < 10) return null;
    const p = findPhones(this.keys)[0]; this.keys = '';
    if (!p) return { say: this.ask('phone') };
    this.s.phone = p; this.save(); return { say: this.ask(this.next()) };
  }

  finish(ok) { this.confirmed = ok; this.done = true; this.save(); return { say: PHRASES[this.lang][ok ? 'done' : 'bye'], end: true }; }
  /** The caller hung up or the network dropped: keep whatever was said, marked as not confirmed. */
  drop() { if (!this.done) { this.done = true; if (this.said.length) this.save(); } }

  /** The request as FloodLine reads any other message. */
  report() {
    const s = this.s, text = [`${this.label}: ${this.said.join(' / ')}`, s.phone && `Call back ${s.phone}`].filter(Boolean).join('. ');
    const x = { ...extractRules(text), kind: 'request', phone: s.phone, phones: s.phone ? [s.phone] : [], areaId: s.areaId, address: s.address, people: s.people, vulnerable: s.vulnerable, water: s.water };
    x.needs = x.needs.includes('rescue') ? x.needs : ['rescue', ...x.needs];
    return { text, x, confirmed: this.confirmed };
  }
  save() { if (this.s.areaId || this.said.length) this.onSave(this.report()); }
}
