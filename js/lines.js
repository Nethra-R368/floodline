// Every line Gemini said in the test calls, with what the check did and what a careful reading found. Data: core/practice_run.js
import { esc } from './util.js';
import { CALLS, CHECKS, RUN, runSummary } from './core/practice_run.js';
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
box.innerHTML = `<h1>Every line Gemini said in our test calls</h1>
<p class="lead">On 23 December 2026 we played ${all('calls')} calls against the real Gemini: eight callers, ${Object.keys(STYLE).filter((k) => CALLS.some((c) => c.style === k)).length} kinds of volunteer. All ${all('said')} answers were then read against the callers' fact sheets.</p>
<table class="tally"><thead><tr><td></td>${tests.map((t, i) => `<th scope="col">${['First test', 'Second test'][i]}</th>`).join('')}</tr></thead><tbody>
${row('Answers read', (t) => t.said)}${row('Something in it was wrong', (t) => t.wrong, 'head')}${row('stopped before anybody saw it', (t) => t.caught, 'in')}${row('got through', (t) => t.missed, 'in bad')}${row('Good answers stopped for nothing', (t) => t.goodStopped)}${row('Check frozen before the test', (t) => `<a href="https://github.com/Nethra-R368/floodline/tree/${t.commit}">${t.commit}</a>`, 'small')}</tbody></table>
<p class="fine">${tests.length > 1 ? 'After the first test, every kind of mistake that got through was given a rule, and Gemini was told to avoid it. The second test asked new questions. ' : ''}In the first test ${tests[0].late} of ${tests[0].questions} questions got no answer in time, partly because Gemini was busy, partly because our laptop fell asleep. In such a moment the page now plays a line from this list. The reading was done by the AI assistant that wrote the code, so please read them yourself.</p>
<div class="pick" role="group" aria-label="Show">${FILTER.map(([k, name, f]) => `<button type="button" data-k="${k}">${name} <span>${RUN.filter(f).length}</span></button>`).join('')}</div><div id="list"></div>`;
box.querySelector('.pick').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { on = b.dataset.k; draw(); } });
draw();
