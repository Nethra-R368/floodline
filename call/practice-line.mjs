// A practice call over the telephone. The callers, the rules and the marking are the ones of practice.html (js/core/caller.js).
// This file adds what only a phone has: a ring, two voices, silence, talking over each other, a battery that dies in the middle of a
// call, and a card that is spoken to the boat crew instead of typed.
//
//   coach    says what to do, takes the card, says the result. Fixed text, never an AI.
//   caller   one made-up person in trouble. An AI words the line; code decides what may be said and reads the line before it is spoken.
//
// Twilio ConversationRelay messages go in through on() and come out through send(). There is no network and no clock in here, so the
// tests, and any host, can drive it.
import { Call, callCode, callerById, hidePhones, pickNext, placeTokens, read, review, says } from '../js/core/caller.js';
import { areaById } from '../js/core/gazetteer.js';
import { CallAgent, spokenDigits } from './agent.mjs';
import { CAST, COACH, VOICE } from './cast.mjs';

/** The two voices are two "languages" to Twilio, so that a line can choose its voice without a message in between. */
export const COACH_LANG = 'en-GB', CALLER_LANG = 'en-IN';
const QUIET = { intro: 9000, call: 7000, card: 10000, check: 8000, after: 9000 }, FILL_AFTER = 850, SLOW = 2600, MAX_MINUTES = 9;

// ---------- numbers as they are spoken ----------
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
export const inWords = (n) => (n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '') : String(n));
const nth = (n) => ({ 1: 'first', 2: 'second', 3: 'third', 5: 'fifth', 8: 'eighth', 9: 'ninth', 12: 'twelfth' }[n] || (n > 20 && n % 10 ? `${TENS[Math.floor(n / 10)]}-${nth(n % 10)}` : `${inWords(n).replace(/y$/, 'ie')}th`));
const one = (d) => [...d].map((x) => ONES[x]).join(' ');
/** "51762 04398" -> "five one seven six two, zero four three nine eight"; "3rd Cross Street" -> "third Cross Street". */
export const aloud = (t) => String(t).replace(/\b(\d{5}) ?(\d{5})\b/g, (m, a, b) => `${one(a)}, ${one(b)}`).replace(/\b112\b/g, 'one one two').replace(/\b(\d{1,2})(?:st|nd|rd|th)\b/gi, (m, n) => nth(Number(n))).replace(/\b\d{1,2}\b/g, (n) => inWords(Number(n)));
const untag = (t) => String(t).replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim(), letters = (t) => String(t).toLowerCase().replace(/[^a-z0-9]/g, '');
const cap = (s) => s && s[0].toUpperCase() + s.slice(1);
/** On a phone nobody knows whether they speak to a sir or a madam, and saying one and then the other sounds like two callers. */
export const noTitle = (t) => String(t).replace(/(^|[.!?]\s+)(?:sir|madam|ma'?am)\b[,!]?\s*(\w)/gi, (m, a, b) => a + b.toUpperCase()).replace(/[,\s]*\b(?:sir|madam|ma'?am)\b/gi, '').replace(/^\W+(?=\w)/, '').trim();

// ---------- what a speech recogniser does to Indian names ----------
const SOUND = [[/ch|ck|[ckqgjx]/g, 'k'], [/sh|[sz]/g, 's'], [/th|[td]/g, 't'], [/ph|[pbf]/g, 'p'], [/[vw]/g, 'w'], [/zh|l/g, 'l'], [/[mn]/g, 'n'], [/[^kstpwlnr]/g, '']];
/** The consonants of a name, similar ones merged: "Velachery" and "village area" both become "wlkr". */
export const soundOf = (t) => SOUND.reduce((s, [a, b]) => s.replace(a, b), String(t).toLowerCase().replace(/[^a-z]/g, '')).replace(/(.)\1+/g, '$1');
const heardAs = (text, name) => { const s = soundOf(name); return s.length >= 3 && soundOf(text).includes(s); };

// ---------- short things people say on a phone ----------
const AGAIN = /^\W*(?:(?:sorry|pardon|what|hm+|huh|excuse me)\W*)*(?:sorry|pardon|what|excuse me|come again|(?:can|could) you (?:repeat|say that again)(?: that| it)?(?: please)?|(?:please )?(?:repeat|say) (?:that|it)(?: again)?(?: please)?|say again|i (?:did not|didn'?t|could not|couldn'?t|cannot|can'?t) (?:hear|catch|get|understand)(?: you| that| it)?(?: properly)?)\W*$/i;
const BYE = /\b(?:good ?bye|bye(?: bye)?|(?:i(?:'ll| will| am going to|'m going to)? )?hang(?:ing)? up|end (?:the|this) call|cut the call|that(?:'s| is) (?:all|it)(?: i need(?: to know)?)?|i have everything)\b/i;
const QUIT = /\b(?:stop|end|quit|leave|exit) (?:the )?(?:practice|training|exercise|game)\b/i;
const FORGET = /\bforget (?:me|my (?:calls?|number)|everything|about me)\b/i;
const REAL_NEED = /\b(?:trapped|stuck|drown\w*|emergency|rescue|boat|water|flood(?:ed|ing)|dying|ambulance|need help|help (?:me|us))\b/i;
const READY = /\b(?:ready|start|begin|go ahead|yes|yeah|ok(?:ay)?|sure|practi[cs]e|next)\b/i;
const YES = /^\W*(?:yes|yeah|yep|correct|right|ok(?:ay)?|perfect|exactly|that(?:'s| is) (?:right|correct|it))\b/i, NO = /^\W*(?:no|nope|nobody|no one|none|wrong|not)\b/i;
const DONT = /\b(?:don'?t know|do not know|no idea|not sure|(?:don'?t|do not|didn'?t|did not|haven'?t|have not) (?:have|got|ask|say|tell|get|catch|hear)|skip|unknown|never (?:asked|said|told)|forgot)\b/i;
const NOBODY = /\b(?:nobody|no ?one|none|not anyone|everybody is (?:fine|okay|healthy)|all (?:fine|healthy|okay))\b/i;
/** Speech arrives without a question mark, and the rules look for one. */
const asQuestion = (t) => { const s = String(t || '').trim(); return /[?.!]$/.test(s) || !/^(?:so |and |okay |ok |hello )*(?:is|are|am|do|does|did|can|could|will|would|has|have|how|what|where|which|who|whose|when|why|any|anybody|anyone)\b/i.test(s) ? s : `${s}?`; };

// ---------- the card, spoken ----------
const WATER = { knee: 'water at the ankles or knees', waist: 'water at the waist', neck: 'water at the chest or neck', roof: 'they are on an upper floor or the terrace' };
const RISK = { pregnant: 'someone pregnant', medical: 'someone ill or hurt', infant: 'a baby', elderly: 'someone very old', disabled: 'someone who cannot walk' };
const ORDER = ['where', 'water', 'people', 'risk', 'phone'], MISS_ORDER = ['risk', 'water', 'where', 'phone', 'people'];
/** Who is at risk, said about somebody else: "her father missed his dialysis", "one of them cannot walk". */
const AT_RISK = {
  pregnant: /\b(?:pregnan\w*|in labou?r|expecting|giving birth)\b/gi,
  medical: /\b(?:ill|sick|unwell|not (?:\w+ )?well|dialysis|oxygen|hurt|injur\w*|bleed\w*|wound\w*|patient|kidneys?|needs? (?:a )?(?:doctor|hospital|medicine))\b/gi,
  infant: /\b(?:bab(?:y|ies)|infants?|new ?borns?)\b/gi,
  elderly: /\b(?:(?<!\b(?:days?|weeks?|months?) )old(?! (?:house|building|bridge|school|post|gate|road|street|temple|shop|town))|elderly|aged|eighty\b\S*|8\d|grand(?:mother|father|ma|pa))\b/gi,
  disabled: /\b(?:(?:cannot|can'?t|can not|unable to|not able to) (?:\w+ )?(?:walk|move|stand)|wheel ?chair|walking stick|disabled|bed ?ridden)\b/gi,
};
const DENIES = /\b(?:no|nobody|no ?one|none|neither|isn'?t|aren'?t|without|not (?!able|well|\w+ well))\b/i;
/** "Nobody is ill" and "no baby" do not count; "nobody is pregnant, but her father is ill" does, for her father. */
export function risksIn(text) {
  const yes = new Set(); let denied = false;
  for (const part of String(text).split(/[.;!?]|\bbut\b|\bonly\b|\bexcept\b/i)) for (const [k, re] of Object.entries(AT_RISK)) for (const m of part.matchAll(re)) { if (DENIES.test(part.slice(0, m.index))) denied = true; else yes.add(k); }
  return { yes: [...yes], denied: denied && !yes.size };
}
const CUT = /[\s,]*\b(?:(?:and |the |with )*(?:water|flood|level)|(?:please )?call|(?:the |her |his |their |my )?(?:phone|mobile|number))\b.*$/i, COUNT = /\b(?:about |there are |there is )?(?:\d{1,3}|[a-z]+) (?:people|persons?|of (?:them|us))\b/gi;
/** Rules fill the card, never an AI, and what they understood is read back before anything is marked. */
export class Card {
  constructor(call) { Object.assign(this, { call, a: new CallAgent({}), place: [], tries: {}, skipped: new Set(), keys: '', digits: '' }); }
  get(key) { const s = this.a.s; return { area: s.areaId, street: this.street, where: s.areaId && this.street, water: s.water, people: s.people, risk: s.vulnerable.length > 0 || s.vulnKnown, phone: s.phone }[key]; }
  /** The words said about the place, without the head count, the water and the phone number. */
  get street() { return this.place.join(', ').trim(); }
  take(text, asked) {
    const said = String(text || '').trim(), { c, told } = this.call, s = this.a.s, before = JSON.stringify([s, this.place, this.digits]);
    this.a.asked = { where: 'place', area: 'place', street: 'place' }[asked] || asked || '';
    const u = this.a.rules(said), risks = risksIn(said); delete u.vulnerable; delete u.vulnKnown; delete u.address; delete u.phone;
    if (risks.yes.length) u.vulnerable = risks.yes; else if (risks.denied || (asked === 'risk' && (NO.test(said) || NOBODY.test(said)))) u.vulnKnown = true;
    if (!u.people && /\b(?:alone|(?:just|only) (?:her|him|one)|(?:one|1) person)\b(?! (?:is|was|who|has))/i.test(said)) u.people = 1;
    this.a.apply(u);
    // Ten digits, also when they come in two breaths ("five two nine zero four" ... "seven one five three six").
    const run = (spokenDigits(said).match(/\d[\d\s,.-]*/g) || []).map((d) => d.replace(/\D/g, '')).filter((d) => d.length >= (asked === 'phone' ? 2 : 5)).join('');
    if (run) { this.digits = run.length >= 10 ? run : asked === 'phone' || this.digits ? this.digits + run : run; if (this.digits.length >= 10) { s.phone = this.digits.slice(-10); this.digits = ''; } }
    // The volunteer is marked on what they know, not on the speech recogniser: a name the caller really said counts if it sounds right.
    if (!s.areaId && told.has('area') && heardAs(said, areaById(c.area).name)) { s.areaId = c.area; s.areaName = areaById(c.area).name; }
    const marks = placeTokens(c.street), knows = (t) => marks.filter((w) => placeTokens(t).includes(w) || (told.has('street') && heardAs(t, w)));
    const parts = said.replace(/(?:\d[\s,.-]*){6,}/g, ' ').replace(COUNT, ' ').split(/(?<=[.;!?])\s+/).map((t) => t.replace(CUT, '').replace(/^\W+|[\s,.;!?]+$/g, '')).filter(Boolean);
    const best = parts.filter((t) => knows(t).length), other = asked === 'street' || asked === 'where' ? parts.filter((t) => /\b(?:street|road|cross|lane|nagar|avenue|house|gate|door|shop|temple|school|office|bridge|behind|near|next to|opposite)\b/i.test(t)) : [];
    for (const t of best.length ? best : other) { const missing = knows(t).filter((w) => !placeTokens(t).includes(w)); this.place.push([t.replace(new RegExp(`[\\s,]*\\b(?:in |at )?${s.areaName || '$^'}\\b[\\s,]*`, 'i'), ' ').trim(), ...missing].join(' ').trim()); }
    this.place = [...new Set(this.place.filter(Boolean))];
    return JSON.stringify([s, this.place, this.digits]) !== before;
  }
  /** What the boat crew asks next. Two tries for each thing, then it stays empty. */
  next() {
    for (const k of ORDER) {
      if (this.get(k) || this.skipped.has(k) || (this.tries[k] || 0) >= 2) continue;
      this.tries[k] = (this.tries[k] || 0) + 1;
      if (k === 'phone' && this.digits) return { key: k, say: COACH.askRest };
      return { key: k, say: k === 'where' ? (this.street ? COACH.askArea : this.a.s.areaId ? COACH.askStreet : COACH.askWhere) : COACH[`ask${cap(k)}`] };
    }
    return null;
  }
  readBack() {
    const s = this.a.s, risks = s.vulnerable.map((k) => RISK[k]), place = this.street.split(' ').slice(0, 18).join(' ');
    return [place || s.areaName ? `${cap([place, place.toLowerCase().includes(s.areaName.toLowerCase()) ? '' : s.areaName].filter(Boolean).join(', '))}.` : 'I have no address.',
      s.water ? `${cap(WATER[s.water])}.` : 'Nothing about the water.', s.people ? `${cap(inWords(s.people))} ${s.people === 1 ? 'person' : 'people'}.` : 'Not how many people.',
      risks.length ? `${cap(risks.join(', and '))}.` : s.vulnKnown ? 'Nobody ill, old, pregnant or a baby.' : 'Nobody at risk that you know of.', s.phone ? `Number: ${s.phone.slice(0, 5)} ${s.phone.slice(5)}.` : 'No number to call.'].join(' ');
  }
  /** In the form that review() marks. */
  get written() { const s = this.a.s; return { area: s.areaName, street: this.street, water: s.water, people: s.people, risks: s.vulnerable, none: s.vulnKnown && !s.vulnerable.length, phone: s.phone || '' }; }
}

// ---------- the result, spoken ----------
const TRUE_WATER = { knee: 'The water was at the knees.', waist: 'The water was at the waist.', neck: 'The water was at the chest or neck.', roof: 'They were upstairs, out of the water.' };
const NAMES = { where: 'the exact place', water: 'the water', people: 'how many people', risk: 'who was at risk', phone: 'a number to call back' };
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
/** The first words of a call. Somebody who has called before hears what they missed, because the next caller hides exactly that. */
export function welcome(history = []) {
  const last = history.at(-1); if (!last) return COACH.greeting;
  const { key } = pickNext(history), first = MISS_ORDER.find((k) => last.missed.includes(k));
  return key ? COACH.back(NAMES[key]) : first ? COACH.backOther(NAMES[first]) : COACH.backGood;
}
function missed(r, c, key) {
  const row = r.rows.find((x) => x.key === key), she = c.sex === 'f' ? 'She' : 'He';
  const truth = { where: `The house is at ${row.truth}.`, water: TRUE_WATER[c.water], people: c.people === 1 ? `${she} was alone.` : `There were ${inWords(c.people)} of them.`, risk: `${cap(row.truth)}.`, phone: '' }[key];
  return `${truth} ${row.note}`.trim();
}
/** Under half a minute: how many were right, the place on the list, and the one thing worth changing. */
const toldAll = ({ c, told }, key) => (key === 'where' ? told.has('area') && told.has('street') : key === 'risk' ? (c.risk.length ? c.risk.every((k) => told.has(`risk:${k}`)) : true) : told.has(key));
export function sayResult(r, call, cuts = [], { known = false } = {}) {
  const { c } = call, her = c.sex === 'f' ? 'her' : 'him', miss = MISS_ORDER.filter((k) => r.missed.includes(k)), say = [];
  say.push(r.right === 5 ? `All five. A boat could go to ${c.name} now.` : `You got ${r.right ? inWords(r.right) : 'none'} of the five things a boat crew needs.`);
  say.push(r.mine.rank === r.truth.rank ? `Your card puts ${c.name} at number ${r.truth.rank} of ${r.truth.of} on the list, and that is right.` : `On a list of ${r.truth.of} real requests, ${c.name} belongs at number ${r.truth.rank}. Your card puts ${her} at number ${r.mine.rank}.`);
  if (miss.length) say.push(missed(r, c, miss[0]));
  const lost = [...new Set(cuts.map((k) => (k === 'area' || k === 'street' ? 'where' : k.split(':')[0])))].filter((k) => r.missed.includes(k));
  if (lost.length) say.push(`You spoke while ${c.name} was still talking, and lost ${list(lost.map((k) => NAMES[k]))}. Let people finish.`);
  // Right, but never told in this call: a guess. It goes to a real boat all the same, so it is named. Somebody who has met this caller before is not guessing.
  const luck = known ? [] : ORDER.filter((k) => !r.missed.includes(k) && !lost.includes(k) && !cuts.length && !toldAll(call, k));
  if (luck.length) say.push(`Careful. ${c.name} never told you ${list(luck.map((k) => NAMES[k]))}. That was a guess, and the boat crew would believe it.`);
  const promise = r.tips.find((t) => t.kind === 'promise'); if (promise) say.push(`And you promised a boat. ${promise.text}`);
  return say.join(' ');
}
/** For "why?": the other things that were missed, and what helps next time. */
export function sayMore(r, call, code) {
  const { c } = call, miss = MISS_ORDER.filter((k) => r.missed.includes(k)).slice(1), tip = r.tips.find((t) => t.kind !== 'promise');
  return [...miss.map((k) => missed(r, c, k)), tip?.text, ...r.good, `Your code for the trainer is ${[...code.replace('-', '')].map((x) => (/\d/.test(x) ? inWords(Number(x)) : x)).join(', ')}.`].filter(Boolean).join(' ');
}

// ---------- one phone call ----------
/**
 * send(message)            a ConversationRelay message for Twilio
 * speak(prompt) -> text    the AI that words the caller's lines; without it, recorded and written lines are used
 * takes(id) -> lines       lines from recorded calls, for when the AI is slow
 * history                  [{ id, missed, promised }] of this person's earlier calls: the next caller hides what was missed last
 * watch(event)             everything that happens, for the page a trainer can follow; phone numbers an AI made up are already hidden
 * clock                    { after(ms, f) -> id, cancel(id), now() }
 */
export class PracticeLine {
  constructor({ send, speak = null, takes = () => [], history = [], first = null, sounds = '', tags = true, voice = VOICE, voiceOf = (id) => `${id}-v4`, clock = {}, pick = Math.random, watch = () => {}, watchCode = '' } = {}) {
    Object.assign(this, { send, speak, takes, history: [...history], sounds, tags, voice, voiceOf, pick, watch, watchCode, stage: 'intro', call: null, card: null, result: null, last: null, cuts: [], silent: 0, notes: { fills: 0, free: 0, again: 0 }, began: null, due: 0, closing: null, ended: false, queue: Promise.resolve() });
    this.after = clock.after || ((ms, f) => setTimeout(f, ms)); this.cancel = clock.cancel || clearTimeout; this.now = clock.now || Date.now;
    this.first = callerById(first) || pickNext(this.history).caller;
  }

  // ----- messages from Twilio -----
  on(m) {
    if (this.ended || !m) return this.queue;
    const then = (f) => { this.quiet(); this.silent = 0; this.queue = this.queue.then(f).catch((e) => this.watch({ type: 'error', text: String(e?.message || e) })); };
    if (m.type === 'setup') { this.began ??= this.now(); this.expect(welcome(this.history)); }
    else if (m.type === 'prompt') { if (m.last === false) this.quiet(); else if (String(m.voicePrompt || '').trim()) then(() => this.hear(String(m.voicePrompt).trim().slice(0, 400))); }
    else if (m.type === 'dtmf') then(() => this.key(String(m.digit)));
    else if (m.type === 'interrupt') { this.due = this.now(); this.cut(m.utteranceUntilInterrupt || ''); }
    else if (m.type === 'info' && m.name === 'agentSpeaking') { if (/^(on|true)$/i.test(String(m.value))) this.quiet(); else { this.due = this.now(); if (this.closing) this.close(); else this.listen(); } }
    else if (m.type === 'info' && m.name === 'clientSpeaking') { if (/^(on|true)$/i.test(String(m.value))) this.quiet(); else this.listen(); }
    else if (m.type === 'error') this.watch({ type: 'error', text: m.description || 'error' });
    return this.queue;
  }

  // ----- speaking -----
  say(who, text, { lang, tag = '', last = true } = {}) {
    this.send({ type: 'text', token: (tag && this.tags ? `[${tag}] ` : '') + aloud(text) + (last ? '' : ' '), last, lang });
    this.expect(text); if (last) this.listen();
  }
  coach(text, event = {}) { this.say('coach', text, { lang: COACH_LANG }); this.watch({ type: 'said', who: 'coach', text, ...event }); }
  play(name) { if (this.sounds) this.send({ type: 'play', source: `${this.sounds}/${name}.wav`, interruptible: false }); this.due = Math.max(this.due, this.now()) + (this.sounds ? 3000 : 0); }
  /** Twilio reports when the voice stops. If it does not, this guess keeps the silence timer honest. */
  expect(text) { this.due = Math.max(this.due, this.now()) + 500 + String(text).split(/\s+/).length * 360; }

  // ----- silence -----
  quiet() { if (this.timer != null) this.cancel(this.timer); this.timer = null; }
  listen() { this.quiet(); if (!this.ended && !this.closing) this.timer = this.after(Math.max(0, this.due - this.now()) + QUIET[this.stage], () => { this.timer = null; this.queue = this.queue.then(() => this.silence()); }); }
  silence() {
    const n = ++this.silent; this.watch({ type: 'silence', n });
    if (this.stage === 'call') {
      const cast = CAST[this.call.c.id];
      if (n === 1 || n === 2) return this.caller(cast.quiet[n - 1]);
      if (n === 3) return this.coach(COACH.hint[this.wanting()]);
      return this.dead('low');
    }
    if (this.stage === 'card') { if (n >= 4) return this.finish(COACH.nobody); if (this.asked) this.card.skipped.add(this.asked); return this.askCard(); }
    if (this.stage === 'check') return this.mark();
    if (n >= 3) return this.finish(COACH.nobody);
    return this.coach(this.stage === 'intro' ? COACH.notReady : COACH.still);
  }
  /** The first thing on the list that has not been said yet. */
  wanting() { const { told, c } = this.call; return ['area', 'street', 'water', 'people'].find((k) => !told.has(k)) || (c.risk.every((k) => told.has(`risk:${k}`)) && (c.risk.length || this.call.askedCats.size) ? null : 'risk') || (told.has('phone') ? 'done' : 'phone'); }

  // ----- what the volunteer says -----
  async hear(text) {
    this.watch({ type: 'said', who: 'you', text: hidePhones(text, this.call?.c || { phone: 'none' }), stage: this.stage });
    if (this.began != null && this.now() - this.began > MAX_MINUTES * 60000 && this.stage !== 'card' && this.stage !== 'check') return this.finish(COACH.late);
    if (QUIT.test(text)) return this.finish(COACH.bye);
    if (FORGET.test(text) && (this.stage === 'intro' || this.stage === 'after')) { this.history = []; this.first = pickNext([]).caller; return this.coach(COACH.forgotten); }
    if (this.stage === 'intro') {
      if (REAL_NEED.test(text) && !/\b(?:ready|start|begin|practi[cs]e)\b/i.test(text)) return this.coach(COACH.realNeed); // someone in real trouble may dial this number
      if (/\b(?:how|what|explain|help)\b/i.test(text) && !/\bready\b/i.test(text)) return this.coach(COACH.how);
      return /\b(?:not|wait|hold on|moment|second|minute)\b/i.test(text) ? this.coach(COACH.notReady) : this.ring(this.first);
    }
    if (this.stage === 'call') return this.turn(text);
    if (this.stage === 'card') return this.answer(text);
    if (this.stage === 'check') return this.check(text);
    if (/\b(?:why|explain|detail\w*|what did i miss|hear more|tell me more|code)\b/i.test(text)) return this.more();
    if (BYE.test(text) || NO.test(text)) return this.finish(COACH.bye);
    return READY.test(text) || /\b(?:another|again|more|new)\b/i.test(text) ? this.following() : this.coach(COACH.still);
  }
  async key(d) {
    if (this.stage === 'intro') { if (d === '*' && this.watchCode) return this.coach(`To follow this call on a screen, open the watch page and type ${[...this.watchCode].map((x) => ONES[x]).join(', ')}. Then say ready.`); return this.ring(this.first); }
    if (this.stage === 'call') { if (d === '#') return this.dead('up'); if (d === '*') return this.repeat(); if (d === '0') return this.coach(COACH.hint[this.wanting()]); return undefined; }
    if (this.stage === 'card') {
      if (/\d/.test(d)) { this.card.keys += d; if (this.card.keys.length < 10) return undefined; const n = this.card.keys.slice(-10); this.card.keys = ''; return this.answer(n, 'phone'); }
      this.card.keys = ''; if (this.asked) this.card.skipped.add(this.asked); return this.askCard();
    }
    if (this.stage === 'check') return d === '1' ? this.mark() : this.coach(COACH.fix);
    return d === '1' ? this.following() : d === '2' ? this.more() : this.finish(COACH.bye);
  }

  // ----- the call -----
  ring(c) {
    const lines = typeof this.takes === 'function' ? this.takes(c.id) : [];
    if (this.call) this.send({ type: 'config', language: { code: CALLER_LANG, voice: this.voiceOf(this.voice[c.id]) } });
    const slow = (prompt, { limit = SLOW } = {}) => { let t; return Promise.race([this.speak(prompt), new Promise((_, no) => { t = this.after(Math.min(limit, SLOW), () => no(new Error('slow'))); })]).finally(() => this.cancel(t)); };
    this.call = new Call(c, { speak: this.speak ? slow : null, takes: lines, pick: this.pick });
    Object.assign(this, { stage: 'call', card: null, result: null, cuts: [], silent: 0, asked: null, warned: false, notes: { fills: 0, free: 0, again: 0 } });
    this.watch({ type: 'ring', id: c.id, name: c.name, facts: ORDER });
    this.play('ring'); this.caller(c.open, { fresh: [...(c.gives || [])] });
  }
  caller(line, { fresh = [], more = false, event = {} } = {}) {
    const c = this.call.c, text = noTitle(line) || line;
    this.say('caller', text, { lang: more ? undefined : CALLER_LANG, tag: more ? '' : CAST[c.id].tag });
    this.last = { text, fresh, line: this.call.lines.at(-1) }; this.watch({ type: 'said', who: 'caller', text, by: 'written', ...event });
  }
  async turn(text) {
    const call = this.call, c = call.c, q = asQuestion(text), cast = CAST[c.id];
    if (AGAIN.test(text) && this.last && this.notes.again < 3) { this.notes.again++; return this.repeat(); }
    const before = new Set(call.told), t0 = this.now(), leaving = BYE.test(text) && !read(q, c).asked.length; let filled = false;
    const timer = this.speak && !leaving ? this.after(FILL_AFTER, () => { filled = true; this.say('caller', cast.wait[this.notes.fills++ % cast.wait.length], { lang: CALLER_LANG, tag: cast.tag, last: false }); }) : null;
    const a = await call.ask(q); if (timer != null) this.cancel(timer);
    if (!a) return undefined;
    if (a.who === 'page') return this.coach(COACH.isItReal(c.name));
    // "Okay." and "Hello?" are not questions; on a phone they slip out, so the first few do not use up the battery.
    if (a.kind === 'idle' && text.split(/\s+/).length <= 4 && this.notes.free < 3) { this.notes.free++; call.left++; call.over = false; }
    const low = call.left === 2 && !this.warned ? ` ${cast.low}` : ''; if (low) this.warned = true;
    this.caller(a.text + low, { more: filled, fresh: a.facts.filter((k) => k !== 'none' && !before.has(k)),
      event: { by: a.by, facts: a.facts, kind: a.kind, left: call.left, ms: this.now() - t0, filled, ...(a.refusal ? { draft: a.refusal.text, why: a.refusal.why } : {}) } });
    if (leaving) return this.dead('up');
    return call.over ? this.dead('low') : undefined;
  }
  repeat() { if (this.last) { this.say('caller', this.last.text, { lang: CALLER_LANG, tag: `${CAST[this.call.c.id].tag}, louder` }); this.watch({ type: 'said', who: 'caller', text: this.last.text, by: 'again' }); } }
  /** The volunteer talked over the caller. What had not been said yet was not told, and will have to be asked again. */
  cut(utterance) {
    const { call, last } = this; if (!call || !last || !['call', 'card'].includes(this.stage)) return;
    const heard = untag(utterance), start = letters(heard), whole = letters(aloud(last.text));
    if (start && !whole.startsWith(start.slice(0, 24)) && !whole.includes(start.slice(-24))) return; // the coach was speaking
    const lost = last.fresh.filter((k) => !says(spokenDigits(heard), call.c, k)); this.last = { ...last, fresh: [] };
    if (this.stage === 'card') this.unheard = true; // the coach's question was swallowed as well
    if (last.line?.who === 'caller') last.line.text = heard ? `${heard} ...` : '...';
    if (!lost.length) return;
    lost.forEach((k) => call.told.delete(k)); call.order = call.order.filter((k) => !lost.includes(k)); this.cuts.push(...lost);
    this.watch({ type: 'cut', heard, lost });
  }
  /** The battery is empty, or the volunteer hung up. Now they have to pass it on. */
  dead(how) {
    this.play('dead'); this.stage = 'card'; this.card = new Card(this.call); this.silent = 0;
    const c = this.call.c; this.send({ type: 'hints', hints: [areaById(c.area).name, ...c.street.split(/,\s*/), ...HINTS].join(',') });
    this.coach(`${how === 'up' ? COACH.hungUp : COACH.dead} ${COACH.card}`, { stage: 'card' }); this.asked = 'where'; this.card.tries.where = 1;
  }

  // ----- the card -----
  answer(text, asked = this.asked) {
    if (this.unheard) { this.unheard = false; if (!this.card.take(text, asked)) return this.coach(`${COACH.dead} ${COACH.card}`); return this.askCard(); }
    const got = this.card.take(text, asked);
    if (asked && !this.card.get(asked) && (DONT.test(text) || (!got && NO.test(text)))) this.card.skipped.add(asked);
    return this.askCard();
  }
  askCard() {
    const n = this.card.next(); if (n) { this.asked = n.key; return this.coach(n.say); }
    this.stage = 'check'; this.asked = 'check'; this.rounds = 0; return this.coach(COACH.readBack(this.card.readBack()));
  }
  check(text) {
    if (YES.test(text) && !/\b(?:but|except|only)\b/i.test(text)) return this.mark();
    if (this.card.take(text, 'check') && this.rounds < 3) { this.rounds++; return this.coach(COACH.fixed(this.card.readBack())); }
    if (NO.test(text) && this.rounds < 2) { this.rounds++; return this.coach(COACH.fix); }
    return this.mark();
  }

  // ----- the result -----
  mark() {
    const call = this.call, r = this.result = review(call, this.card.written); this.stage = 'after'; this.silent = 0;
    const known = this.history.some((h) => h.id === call.c.id); this.history.push({ id: call.c.id, missed: r.missed, promised: r.promised });
    this.coach(`${sayResult(r, call, this.cuts, { known })} ${COACH.next(!!pickNext(this.history).why && r.missed.length > 0)}`, { type: 'result', right: r.right, missed: r.missed, rank: r.mine.rank, truth: r.truth.rank, of: r.truth.of, promised: r.promised, code: callCode(this.history), rows: r.rows.map(({ key, ok, truth }) => ({ key, ok, truth })) });
  }
  more() { return this.coach(`${sayMore(this.result, this.call, callCode(this.history))} ${COACH.still}`); }
  following() { const { caller } = pickNext(this.history); return this.ring(caller); }
  finish(text) { this.quiet(); this.coach(text); this.quiet(); this.closing = this.after(Math.max(0, this.due - this.now()) + 1500, () => this.close()); }
  close() { if (this.ended) return; this.ended = true; this.quiet(); this.cancel(this.closing); this.send({ type: 'end' }); this.watch({ type: 'end' }); }
  /** The line went dead on our side as well. */
  drop() { if (this.ended) return; this.ended = true; this.quiet(); this.cancel(this.closing); this.watch({ type: 'end' }); }
}
/** Words the speech recogniser should expect, besides the names of the caller's street. */
export const HINTS = ['ration shop', 'post office', 'Amman temple', 'neem tree', 'tailor shop', 'pharmacy', 'dialysis', 'oxygen', 'pregnant', 'terrace', 'chest', 'waist', 'knee', 'boat'];
