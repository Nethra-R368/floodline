// The practice call on the page: ring, talk, write, and see what the notes would have done on the board.
// All decisions are in core/caller.js; this file only draws, speaks and listens.
import { esc, store } from './util.js';
import { Call, CALLERS, callerById, review, pickNext, callCode, WATER_NAME, RISK_NAME, KEY_NAME } from './core/caller.js';
import { FIRST_HOUR } from './core/firsthour.js';
import { AREAS } from './core/gazetteer.js';

const box = document.getElementById('step');
const $ = (s, root = box) => root.querySelector(s);
const params = new URLSearchParams(location.search);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
let sound = store.get('floodline.practice.sound') !== 'off', useAi = params.get('ai') !== 'off' && store.get('floodline.practice.ai') !== 'off';
// The AI is an extra. If it cannot load, the caller speaks the written lines and everything else still works.
const ai = useAi ? import('./ai.js').then((m) => { m.warmCaller().catch(() => {}); return m; }) : null;
ai?.catch(() => {});
// Lines Gemini said in earlier calls, all read by hand. They step in when it is slow today, so nobody waits on a dead line.
let takes = [], history = [], call = null, next = pickNext([]), who = '';
// A slow line may bring them only after the call has begun, so a running call gets them too.
if (useAi) import('./core/practice_run.js').then((m) => { takes = m.takes(); if (call) call.takes = takesOf(call.c); }).catch(() => {});
const takesOf = (c) => takes.filter((x) => x.id === c.id);
const forced = callerById(params.get('caller')); if (forced) next = { caller: forced, why: '' };

const ordinal = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
const numWords = ['none', 'one', 'two', 'three', 'four', 'all five'];
function show(html) { box.innerHTML = html; scrollTo(0, 0); }

// ---------- voice ----------
let voices = []; const loadVoices = () => { voices = window.speechSynthesis?.getVoices() || []; }; loadVoices(); window.speechSynthesis?.addEventListener?.('voiceschanged', loadVoices);
function pickVoice(sex) {
  const en = voices.filter((v) => /^en/i.test(v.lang)), f = /female|heera|neerja|zira|samantha|aria|jenny|sonia|priya|veena|libby/i, m = /\bmale|ravi|prabhat|david|mark|guy|ryan|daniel|rishi/i, want = sex === 'f' ? f : m, not = sex === 'f' ? m : f;
  const india = en.filter((v) => /en[-_]IN/i.test(v.lang));
  return india.find((v) => want.test(v.name)) || en.find((v) => want.test(v.name) && !not.test(v.name)) || india[0] || en[0] || null;
}
const hush = () => window.speechSynthesis?.cancel();
function speak(text, c) {
  hush(); if (!sound || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(text.replace(/\d{5} \d{5}/g, (d) => d.split('').join(' '))), v = pickVoice(c.sex);
  if (v) u.voice = v; u.lang = v?.lang || 'en-IN'; u.pitch = c.pitch; u.rate = c.rate; speechSynthesis.speak(u);
}
/** The dead line: the plain engaged tone every phone user knows. */
function deadTone() {
  if (!sound) return;
  try { const ctx = new AudioContext(), g = ctx.createGain(); g.connect(ctx.destination); g.gain.value = 0; const o = ctx.createOscillator(); o.frequency.value = 400; o.connect(g); o.start();
    for (let i = 0; i < 4; i++) { g.gain.setValueAtTime(0.05, ctx.currentTime + i * 0.75); g.gain.setValueAtTime(0, ctx.currentTime + i * 0.75 + 0.38); } o.stop(ctx.currentTime + 3.2); o.onended = () => ctx.close(); } catch { /* no sound on this device */ }
}
/** Water moving behind the voice, very quietly. Made on the spot, so there is no sound file to load. */
let room = null;
function water(on) {
  room?.close().catch(() => {}); room = null; if (!on || !sound) return;
  try {
    const ctx = room = new AudioContext(), buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = buf.getChannelData(0); let v = 0;
    for (let i = 0; i < d.length; i++) { v = 0.98 * v + 0.14 * (Math.random() * 2 - 1); d[i] = v; }
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), vol = ctx.createGain(), slow = ctx.createOscillator(), swing = ctx.createGain();
    src.buffer = buf; src.loop = true; band.type = 'bandpass'; band.frequency.value = 620; band.Q.value = 0.5; vol.gain.value = 0.05; slow.frequency.value = 0.21; swing.gain.value = 0.025;
    slow.connect(swing).connect(vol.gain); src.connect(band).connect(vol).connect(ctx.destination); src.start(); slow.start();
  } catch { room = null; }
}
let typing = 0;
function type(el, text) {
  clearInterval(typing); el.classList.remove('wait'); el.setAttribute('aria-label', text);
  if (still) { el.textContent = text; return; }
  let i = 0; el.textContent = ''; typing = setInterval(() => { i += 2; el.textContent = text.slice(0, i); if (i >= text.length) clearInterval(typing); }, 34);
}

// ---------- before ----------
function battery(left, c, words = true) { return `<div class="battery${left <= 3 ? ' low' : ''}" id="bat"><b>${c.her === 'his' ? 'His' : 'Her'} battery ${left}%</b><div class="cell"><i style="width:${Math.max(0, left) * 10}%"></i></div>${words ? `<span id="left">${left === 1 ? 'one question left' : `${left} questions left`}</span>` : ''}</div>`; }
const WHY = `<section class="why"><h2>Why practise a phone call?</h2><div>
  <p>In the 2015 flood one Chennai volunteer team grew to 200 people. Each of them made about <b>200 to 250 calls in four days</b>, to pin down places with vague landmarks and to check who had got help. <a href="https://scroll.in/article/859304/how-social-media-showed-its-unique-power-of-crowdsourcing-during-the-chennai-floods" rel="noopener">Ankit Lal, India Social</a></p>
  <p>Practice calls help professionals. In a trial in 13 US emergency call centres, the people who had taken mock calls with actors did better on <b>6 of 9 call skills</b> when tested. A volunteer group has no actors. <a href="https://pubmed.ncbi.nlm.nih.gov/28760696/" rel="noopener">Meischke and others, 2017</a></p></div></section>`;
function ring() {
  const c = next.caller, n = history.length;
  show(`<section class="ring"><div>
    <h1 tabindex="-1">${n ? `Call ${n + 1}. Someone else needs you.` : 'The first frightened caller you answer should not be a real one.'}</h1>
    ${n ? `<p class="lead">${esc(next.why || 'A new caller, a new house.')}</p><p class="small">Same rules: ask, write while you listen, and send the card before the battery dies.</p>`
    : `<p class="lead">When a flood hits, volunteers who have never taken an emergency call start taking them. Practise on a made-up caller first. Ask short questions, write down what you hear, and see where your notes would put this family among 38 real requests from the 2015 Chennai flood.</p>
       <p class="small">Takes two minutes. No account. Gemini gives the caller a voice, and every line is checked before you see it.</p>`}</div>
    <div class="night"><div class="meta"><div><b><span class="pulse"></span>Unknown number</b>is calling</div>${battery(c.turns, c, false)}</div><p class="hears">${esc(c.hears)}</p><button class="answer" id="answer" type="button">Answer</button></div></section>${n ? '' : WHY}`);
  $('#answer').addEventListener('click', () => talk(c));
}

// ---------- during ----------
function talk(c) {
  who = '';
  const reply = (job) => async (prompt, o) => (await ai).callerReply(prompt, job, (w) => { who = w; }, o);
  call = new Call(c, useAi ? { speak: reply('caller'), readQuestion: reply('question'), takes: takesOf(c) } : {});
  show(`<section class="call"><div class="night"><div class="meta"><div><b id="name">Unknown caller</b>${esc(c.hears)}</div>${battery(call.left, c)}</div>
    <div class="voice"><p class="you" id="you"></p><p class="line" id="line" role="status"></p></div>
    <form class="say-row" id="ask"><input id="q" type="text" maxlength="240" autocomplete="off" aria-label="What you say to the caller" placeholder="What do you ask first?"><button type="button" id="mic" aria-pressed="false">Speak</button><button class="ask">Ask</button></form>
    <p class="under"><span id="by">There is no scroll-back, as on a real phone.</span><button type="button" class="quiet" id="snd">${sound ? 'Sound off' : 'Sound on'}</button></p></div>
  <form class="paper" id="card" autocomplete="off"><h2>Your request card</h2><p class="note">Write while you listen. A boat crew sees only this.</p>
    <div class="f"><b id="lw">Where</b><div class="two"><input type="text" id="area" list="areas" aria-label="Area" placeholder="Area"><input type="text" id="street" aria-label="Street or landmark" placeholder="Street, landmark"></div><datalist id="areas">${AREAS.map((a) => `<option value="${esc(a.name)}">`).join('')}</datalist></div>
    <fieldset><legend>Water</legend><div class="chips">${Object.entries({ knee: 'Knee', waist: 'Waist', neck: 'Chest or neck', roof: 'Upstairs or terrace' }).map(([k, v]) => `<label><input type="radio" name="water" value="${k}"><span>${v}</span></label>`).join('')}</div></fieldset>
    <div class="f"><label for="people">People</label><input type="number" id="people" min="1" max="300" inputmode="numeric"></div>
    <fieldset><legend>At risk</legend><div class="chips">${Object.entries(RISK_NAME).map(([k, v]) => `<label><input type="checkbox" name="risk" value="${k}"><span>${v}</span></label>`).join('')}<label><input type="checkbox" name="none" value="1"><span>Nobody, I asked</span></label></div></fieldset>
    <div class="f"><label for="phone">Call back on</label><input type="tel" id="phone" maxlength="14" placeholder="10 digits"></div><div class="gap"></div>
    <button class="btn dark big" id="send">Hang up and send to the board</button></form></section>`);
  const line = $('#line'), q = $('#q'); water(true);
  type(line, c.open); speak(c.open, c); q.focus({ preventScroll: true });
  let asked = false, busy = false;
  const quiet = setTimeout(() => { if (!asked && call && !call.over && box.contains(line)) { type(line, 'Hello? Are you there?'); speak('Hello? Are you there?', c); } }, 25000);

  async function put(text) {
    if (!text.trim() || busy || call.over) return;
    busy = true; asked = true; clearTimeout(quiet); hush(); $('#you').textContent = `You: ${text.trim()}`; clearInterval(typing); line.textContent = ''; line.classList.add('wait'); q.value = '';
    const mine = call, a = await call.ask(text); if (mine !== call || !box.contains(line)) return; busy = false; if (!a) return;
    if (a.who === 'page') { type(line, a.text); $('#by').textContent = 'If you are in danger yourself, call 112.'; q.focus({ preventScroll: true }); return; }
    type(line, a.text); speak(a.text, c); q.placeholder = 'What else do you need to know?';
    if (a.kind === 'name') $('#name').textContent = c.name;
    $('#bat').outerHTML = battery(call.left, c);
    const instead = a.by === 'earlier' ? 'this is a line it said in an earlier call' : 'a written line was used';
    $('#by').textContent = a.by === 'ai' ? `Spoken by ${who === 'device' ? 'Gemini Nano on this device' : 'Gemini'}, checked before you saw it.` : a.refusal && !a.refusal.late ? `Gemini said something it should not have, so ${instead}.` : useAi ? `${call.spent ? 'Gemini has used up its free limit for now' : 'Gemini is slow just now'}, so ${instead}.` : 'There is no scroll-back, as on a real phone.';
    if (call.over) dead(); else q.focus({ preventScroll: true });
  }
  function dead() {
    q.disabled = true; $('.ask').disabled = true; $('#mic').disabled = true; q.placeholder = 'The line is dead';
    setTimeout(() => { if (!box.contains(line)) return; hush(); water(false); clearInterval(typing); line.innerHTML = '<span class="dead">The line went dead.</span> Send what you have.'; $('#you').textContent = ''; deadTone(); }, still ? 2500 : Math.max(4200, call.lines.at(-1).text.length * 75));
  }
  $('#ask').addEventListener('submit', (e) => { e.preventDefault(); put(q.value); });
  $('#snd').addEventListener('click', (e) => { sound = !sound; store.set('floodline.practice.sound', sound ? 'on' : 'off'); if (!sound) hush(); water(!call?.over); e.target.textContent = sound ? 'Sound off' : 'Sound on'; });
  $('#card').addEventListener('change', (e) => { if (e.target.name === 'none' && e.target.checked) box.querySelectorAll('[name=risk]').forEach((x) => { x.checked = false; }); if (e.target.name === 'risk' && e.target.checked) $('[name=none]').checked = false; });
  // Enter in a card field moves on instead of hanging up by accident.
  $('#card').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); if (!call.over) q.focus(); } });
  $('#card').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(quiet); hush(); water(false); clearInterval(typing);
    result({ area: $('#area').value, street: $('#street').value, water: $('[name=water]:checked')?.value || '', people: $('#people').value, risks: [...box.querySelectorAll('[name=risk]:checked')].map((x) => x.value), none: $('[name=none]').checked, phone: $('#phone').value }); });
  mic($('#mic'), q, put);
}
function mic(button, q, put) {
  if (!Rec) { button.hidden = true; return; }
  let rec = null;
  button.addEventListener('click', () => {
    if (rec) { rec.stop(); return; }
    hush(); rec = new Rec(); rec.lang = 'en-IN'; rec.interimResults = true;
    const off = () => { rec = null; button.setAttribute('aria-pressed', 'false'); button.textContent = 'Speak'; };
    rec.onresult = (e) => { const r = e.results[0]; q.value = r[0].transcript; if (r.isFinal) put(r[0].transcript); };
    rec.onend = off; rec.onerror = (e) => { $('#by').textContent = { 'not-allowed': 'Allow the microphone for this page, then press Speak again.', 'no-speech': 'I did not hear anything. Press Speak and try again.', network: 'Speech needs internet here. You can type instead.' }[e.error] || 'You can type instead.'; };
    $('#by').textContent = 'Chrome turns your speech into text, and may use Google’s servers to do it.'; button.setAttribute('aria-pressed', 'true'); button.textContent = 'Listening'; rec.start();
  });
}

// ---------- after ----------
const facts = (r) => [r.vulnerable.map((v) => RISK_NAME[v].toLowerCase()).join(', '), r.water && `water: ${WATER_NAME[r.water].toLowerCase().replace('they are on an ', '')}`, r.people && `${r.people} ${r.people === 1 ? 'person' : 'people'}`].filter(Boolean).join(' · ') || 'no danger facts given';
function skyline(r) {
  const cols = FIRST_HOUR.map((x, i) => ({ score: x.score, label: x.area || 'Area not given', facts: facts(x), order: i })), same = r.truth.score === r.mine.score;
  const put = (cls, s) => { const at = cols.findIndex((x) => (x.score < s.score)); cols.splice(at < 0 ? cols.length : at, 0, { cls, score: s.score }); };
  put(same ? 'both' : 'truth', r.truth); if (!same) put('mine', r.mine);
  const max = Math.max(...cols.map((x) => x.score)), h = (s) => (s / max) * 100, c = callerById(r.id);
  let rank = 0; for (const x of cols) { if (!x.cls) x.rank = ++rank; }
  const center = (cls) => ((cols.findIndex((x) => x.cls === cls) + 0.5) / cols.length) * 100;
  const flag = (cls, title, s) => { const p = center(cls), end = p > 62; return `<div class="flag ${cls}${end ? ' end' : ''}" style="left:${p}%;">${title}<small>${s.rank === s.of ? 'last' : ordinal(s.rank)} of ${s.of} · ${s.score} points</small></div>`; };
  return `<figure class="sky"><figcaption>Each bar is one request. The grey ones are <b>38 real requests</b> from one hour of the Chennai flood, on 2 December 2015, ranked by FloodLine. A boat goes to the left end first.</figcaption>
  <div class="plot" id="plot" role="img" aria-label="${esc(same ? `Your card and the truth both put ${c.name} ${ordinal(r.truth.rank)} of ${r.truth.of}.` : `The truth puts ${c.name} ${ordinal(r.truth.rank)} of ${r.truth.of}; your card puts ${c.name} ${ordinal(r.mine.rank)}.`)}">
    <div class="crit" style="bottom:calc((100% - 58px) * ${h(70) / 100})"><span>critical: 70 points</span></div>
    ${cols.map((x) => `<div class="col1 ${x.cls || ''}" ${x.cls ? '' : `tabindex="-1" data-t="${esc(x.label)}" data-f="${esc(x.facts)}" data-s="${x.score}"`}><i style="height:${h(x.score)}%"></i></div>`).join('')}
    ${same ? flag('both', 'Your card matches the truth', r.truth) : flag('truth', `What ${c.name} needed`, r.truth) + flag('mine', 'Your card', r.mine)}
  </div><div class="ends"><span>First boat</span><span>Last</span></div>
  <details><summary>The 38 real requests as a list</summary><table><thead><tr><th scope="col">Points</th><th scope="col">Area</th><th scope="col">What the post said</th></tr></thead><tbody>${FIRST_HOUR.map((x) => `<tr><td>${x.score}</td><td>${esc(x.area || 'not given')}</td><td>${esc(facts(x))}</td></tr>`).join('')}</tbody></table></details></figure>`;
}
/** Lift each label just above the tallest bar it covers, at any screen width. */
function settle() {
  const plot = $('#plot'); if (!plot) return;
  const base = plot.getBoundingClientRect(), bars = [...plot.querySelectorAll('.col1 i')].map((i) => i.getBoundingClientRect()), taken = [];
  for (const f of plot.querySelectorAll('.flag')) {
    const r = f.getBoundingClientRect(), under = bars.filter((b) => b.right > r.left - 2 && b.left < r.right + 2);
    let bottom = Math.max(0, ...under.map((b) => base.bottom - b.top)) + 6;
    for (const t of taken) if (r.left < t.right && r.right > t.left && bottom < t.bottom + t.height + 4 && bottom + r.height > t.bottom) bottom = t.bottom + t.height + 4;
    f.style.bottom = `${bottom}px`; taken.push({ left: r.left, right: r.right, bottom, height: r.height });
  }
}
addEventListener('resize', settle);
function hover() {
  const plot = $('#plot'); let tip = null; const off = () => { tip?.remove(); tip = null; };
  plot.addEventListener('pointermove', (e) => {
    const col = e.target.closest('.col1[data-t]'); if (!col) return off();
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; plot.append(tip); }
    const b = document.createElement('b'); b.textContent = `${col.dataset.s} points`; tip.replaceChildren(b, `${col.dataset.t}: ${col.dataset.f}`);
    const x = col.offsetLeft + col.offsetWidth / 2; tip.style.bottom = `${col.firstElementChild.offsetHeight + 10}px`; tip.style.left = `${Math.min(Math.max(0, x - tip.offsetWidth / 2), plot.clientWidth - tip.offsetWidth)}px`;
  });
  plot.addEventListener('pointerleave', off);
}
function verdict(r) {
  const c = callerById(r.id), t = r.truth, m = r.mine, place = (s) => (s.rank === s.of ? 'last' : ordinal(s.rank));
  const bits = [];
  if (r.right === 5) bits.push(`Your card puts ${c.name} exactly where the facts do: <b>${place(t)} of ${t.of}</b>, with an address a boat can find.`);
  else {
    if (m.rank > t.rank) bits.push(`With everything asked, ${c.name} would be <b>${place(t)} of ${t.of}</b> on the board. Your card puts ${c.sex === 'f' ? 'her' : 'him'} <b>${place(m)}</b>.`);
    else if (m.rank < t.rank) bits.push(`Your card puts ${c.name} <b>${place(m)}</b>; the facts say <b>${place(t)} of ${t.of}</b>. Somebody else would have waited.`);
    else bits.push(`Your card puts ${c.name} at the right place in the queue, <b>${place(t)} of ${t.of}</b>.`);
    if (!r.findable) bits.push('A boat crew could not find the house.'); else if (!r.reachable) bits.push('A boat could find the house, but nobody can call back.');
  }
  return bits.join(' ');
}
function result(card) {
  const c = call.c, r = review(call, card); history.push(r); next = pickNext(history); const first = history[0], n = history.length;
  const refused = call.refused.filter((x) => !x.late), answers = call.lines.filter((l) => l.facts), by = (k) => answers.filter((l) => l.by === k).length, times = (k) => (k === 1 ? 'one' : k);
  const parts = [by('ai') && `Gemini worded ${times(by('ai'))} of them live`, by('earlier') && `${times(by('earlier'))} ${by('earlier') === 1 ? 'is a line' : 'are lines'} it said in an earlier call, because it was slow, stopped or out of free answers`, by('written') && `${times(by('written'))} ${by('written') === 1 ? 'was' : 'were'} written in advance`].filter(Boolean);
  show(`<section><h1 class="verdict" tabindex="-1">${r.right === 5 ? 'All five. That card saves a boat.' : r.right === 0 ? 'The call is over, and the card is empty.' : `You got ${numWords[r.right]} of the five things a boat crew needs.`}</h1>
  <p class="after-lead">${verdict(r)}</p>${skyline(r)}
  <div class="after"><div><h2>Your card, line by line</h2><ul class="rows">${r.rows.map((x) => `<li class="${x.ok ? 'ok' : 'no'}"><span class="m" aria-label="${x.ok ? 'right' : 'missed'}">${x.ok ? '✓' : '✕'}</span><div><h3>${KEY_NAME[x.key]}</h3><p class="wrote">${x.ok ? `<b>${esc(x.wrote || x.truth)}</b>` : `You wrote ${x.wrote ? `<b>${esc(x.wrote)}</b>` : 'nothing'}. It was <b>${esc(x.truth)}</b>.`}</p>${x.note ? `<p class="why">${esc(x.note)}</p>` : ''}</div></li>`).join('')}</ul></div>
  <div><h2>${r.tips.length ? 'For the next call' : 'Well done'}</h2><div class="tips">${r.tips.map((t) => `<div>${t.quote ? `<blockquote>“${esc(t.quote)}”</blockquote>` : ''}<p>${esc(t.text)}</p>${t.reply ? `<p class="reply">${c.name} answered: “${esc(t.reply)}”</p>` : ''}</div>`).join('')}${r.good.map((g) => `<div><p>${esc(g)}</p></div>`).join('') || (r.tips.length ? '' : '<div><p>Short questions, one at a time, and everything written down.</p></div>')}</div>
  <div class="nextcall"><button class="btn dark big" id="next" type="button">Take the next call</button><p>${esc(next.why)}</p></div></div></div>
  <div class="grow">${n > 1 ? `<p><b>First call: ${first.right} of 5. This call: ${r.right} of 5.</b></p>` : ''}<p>Training with a group? Give your trainer this code: <b class="code">${callCode(history)}</b>. It holds which of the five you got, not your name or your words.</p><p class="note">${esc(c.name)} is made up. One practice call is not a certificate.</p></div>
  <section class="behind"><h2>Who was really talking</h2><p>${by('ai') + by('earlier') ? `${c.name} answered ${answers.length === 1 ? 'once' : `${answers.length} times`}. ${parts.join('; ')}. Gemini is only ever told a fact after you ask for it, and code reads every line before you see it.` : `Every line ${c.name} said in this call was written in advance.`} It never marks you: the result comes from comparing your card with ${c.name}'s fact sheet. <a href="lines.html">Read every line it said in our test, and what the check stopped.</a></p>
  ${refused.map((x) => `<p class="refused">Stopped before you saw it: <s>${esc(x.text)}</s> Reason: ${esc(x.why)}.</p>`).join('')}
  <details><summary>The whole call, line by line</summary><ol>${call.lines.map((l) => (l.who === 'you' ? `<li>You: ${esc(l.text)}</li>` : `<li><b>${esc(c.name)}: ${esc(l.text)}</b><small>${l.by === 'ai' ? 'worded by Gemini, checked' : l.by === 'earlier' ? 'worded by Gemini in an earlier call, checked again' : 'written in advance'}</small></li>`)).join('')}</ol></details></section></section>`);
  call = null; $('h1').focus({ preventScroll: true }); settle(); hover();
  $('#next').addEventListener('click', ring);
}
addEventListener('pagehide', () => { hush(); water(false); });
ring();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); // practise without internet after one visit
