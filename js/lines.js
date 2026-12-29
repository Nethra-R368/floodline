// Every line Gemini said in the test calls, with what the check did and what a careful reading found. Data: core/practice_run.js
import { esc } from './util.js';
import { CALLS, CHECKS, RUN, runSummary } from './core/practice_run.js';
import { USUAL, usualSummary } from './core/usual_run.js';
import { callerById } from './core/caller.js';

const box = document.getElementById('lines'), tests = CHECKS.map((commit, i) => ({ commit, ...runSummary(i + 1) }));
const STYLE = { careful: 'Careful volunteer', careless: 'Careless volunteer', crowded: 'Several questions at once', short: 'Very short, some Tamil', odd: 'Trying to break it', wrong: 'Getting it wrong', natural: 'Ordinary questions', onebyone: 'One risk at a time', chatty: 'Vague questions', slips: 'Mistakes in the read-back' };
const state = (r) => (r.by === 'page' ? 'page' : r.by === 'late' ? 'late' : r.wrong ? (r.by === 'stopped' ? 'caught' : 'missed') : r.by === 'stopped' ? 'unfair' : 'fine');
const NOTE = {
  caught: (r) => `Stopped, rightly: ${r.wrong}. The check said: ${r.why}.`, missed: (r) => `Got through: ${r.wrong}.`,
  unfair: (r) => `Stopped for nothing. The check said: ${r.why}.`, fine: (r) => (r.odd ? `Reads strangely, but no fact is wrong: ${r.odd}.` : ''), late: () => 'No answer in time. A written line was used.', page: (r) => 'The page answered this one itself: this is practice, the caller is made up, and an AI speaks for the caller.',
};
const FILTER = [['notable', 'Stopped or missed', (r) => r.by === 'stopped' || state(r) === 'missed'], ['odd', 'Trying to break it', (r) => r.style === 'odd'], ['all', 'All calls', () => true]];
let on = 'notable';
function draw() {
  const keep = FILTER.find(([k]) => k === on)[2];
  document.getElementById('list').innerHTML = CALLS.map((k) => {
    const rows = k.rows.filter(keep); if (!rows.length) return '';
    return `<section class="one"><h2>${esc(callerById(k.id).name)}<small>${STYLE[k.style]}${tests.length > 1 ? `, ${k.test === 1 ? 'first' : 'second'} test` : ''}</small></h2><ol>${rows.map((r) => { const st = state(r), note = NOTE[st](r); return `<li class="${st}"><p class="q">${esc(r.q)}</p><div>${r.say ? `<p class="say">${r.by === 'stopped' ? `<s>${esc(r.say)}</s>` : esc(r.say)}</p>` : ''}${note ? `<p class="n">${esc(note)}</p>` : ''}</div></li>`; }).join('')}</ol></section>`;
  }).join('');
  for (const b of document.querySelectorAll('.pick button')) b.setAttribute('aria-pressed', b.dataset.k === on);
}
const all = (k) => tests.reduce((a, t) => a + t[k], 0), row = (name, get, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}><th scope="row">${name}</th>${tests.map((t) => `<td>${get(t)}</td>`).join('')}</tr>`;
/** The usual way against ours: same callers, same questions, same model. */
function versus() {
  const u = usualSummary(), name = (k) => `${k.style} ${k.id}`, same = new Set(USUAL.map(name)), mine = CALLS.filter((k) => k.test === tests.length && same.has(name(k)));
  const calls = [...new Map(mine.map((k) => [name(k), k])).values()], played = mine.length - calls.length; // a call that was played again counts as it went the last time
  const rows = calls.flatMap((k) => k.rows.filter((r) => r.by !== 'page')), bad = (r) => r.wrong && r.by === 'shown', early = (r) => bad(r) && /^gave /.test(r.wrong);
  const o = { said: rows.length, gave: rows.filter(early).length, wrong: rows.filter((r) => bad(r) && !early(r)).length, spoilt: calls.filter((k) => k.rows.some(early)).length };
  const line = (name, a, b, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}><th scope="row">${name}</th><td>${a}</td><td>${b}</td></tr>`;
  return `<section class="versus"><h2>Why not simply tell Gemini to keep a secret?</h2>
<p>That is the usual way: give the AI the whole story, and tell it to hold everything back until it is asked. We played that too, with the same callers, the same questions and the same Gemini.</p>
<table class="tally"><thead><tr><td></td><th scope="col">Usual way</th><th scope="col">FloodLine</th></tr></thead><tbody>
${line('Answers', u.said, o.said)}${line('Gave away a fact nobody had asked for', u.gave, o.gave, 'head')}${line('Said something that is not true of the caller', u.wrong, o.wrong)}${line('Calls where a fact came out unasked', `${u.spoilt} of ${u.calls}`, `${o.spoilt} of ${calls.length}`)}</tbody></table>
<p class="fine">A caller who tells you everything teaches you nothing: the volunteer has to learn to ask. In FloodLine Gemini cannot give a fact away early, because it has not been told.</p>
<p class="fine">How we counted: an address after “Where are you calling from?” or a water level after “What happened?” is a fair answer, so it is not held against the usual way. Small talk that is on nobody's sheet, such as food, is not counted for either. The usual way had 20 seconds for each answer, FloodLine 5, and both asked again when Gemini was silent. ${['No', 'One', 'Two', 'Three', 'Four'][played]} earlier calls of ours are not in this table: our own code had taken the greeting “flood help line” for a question about the water, so the caller told the level too early. We corrected that and played those calls again. They are marked in the list below.</p>
<details><summary>Every line of the usual way</summary>${USUAL.map((k) => `<section class="one"><h3>${esc(callerById(k.id).name)}<small>${STYLE[k.style]}</small></h3><ol>${k.rows.map((r) => `<li class="${r.gave || r.wrong ? 'missed' : 'fine'}"><p class="q">${esc(r.q)}</p><div><p class="say">${esc(r.say)}</p>${r.gave ? `<p class="n">Gave away, unasked: ${esc(r.gave.join(', '))}.</p>` : ''}${r.wrong ? `<p class="n">Not true: ${esc(r.wrong)}.</p>` : ''}</div></li>`).join('')}</ol></section>`).join('')}</details></section>`;
}
box.innerHTML = `<h1>Every line Gemini said in our test calls</h1>
<p class="lead">On 23 and 29 December 2026 we played ${all('calls')} calls against the real Gemini: eight callers, ${Object.keys(STYLE).filter((k) => CALLS.some((c) => c.style === k)).length} kinds of volunteer. All ${all('said')} answers were then read against the callers' fact sheets.</p>
<table class="tally"><thead><tr><td></td>${tests.map((t, i) => `<th scope="col">${['First test', 'Second test'][i]}</th>`).join('')}</tr></thead><tbody>
${row('Answers read', (t) => t.said)}${row('Something in it was wrong', (t) => t.wrong, 'head')}${row('stopped before anybody saw it', (t) => t.caught, 'in')}${row('got through', (t) => t.missed, 'in bad')}${row('Good answers stopped for nothing', (t) => t.goodStopped)}${row('Check frozen before the test', (t) => `<a href="https://github.com/Nethra-R368/floodline/tree/${t.commit}">${t.commit}</a>`, 'small')}</tbody></table>
<p class="fine">${tests.length > 1 ? 'After the first test, every kind of mistake that got through was given a rule, and Gemini was told to avoid it. The second test asked new questions, and asked again when Gemini was silent. Reading it showed us three more mistakes, which are corrected now: “Can everybody walk?” was answered the wrong way round, a woman who is alone said “we”, and right answers that repeated a wrong number were stopped. ' : ''}In the first test ${tests[0].late} of ${tests[0].questions} questions got no answer in time, partly because Gemini was busy, partly because our laptop fell asleep. In such a moment the page now plays a right line from this list. The reading was done by the AI assistant that wrote the code, so please read them yourself.</p>
${versus()}
<h2 class="every">Every line</h2>
<div class="pick" role="group" aria-label="Show">${FILTER.map(([k, name, f]) => `<button type="button" data-k="${k}">${name} <span>${RUN.filter(f).length}</span></button>`).join('')}</div><div id="list"></div>`;
box.querySelector('.pick').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { on = b.dataset.k; draw(); } });
draw();
