// Practice page: check, lessons on the learner's own mistakes, then a second check with new messages.
import { $, esc } from './util.js';
import { SKILLS, inSet, missed, resultCode } from './core/lessons.js';
import { extractRules } from './core/extract.js';
import { scoreCase } from './core/priority.js';

const box = $('step');
const count = (a) => a.filter((x) => x.ok).length;
let before = [], after = [];

function show(html) { box.innerHTML = html; const h = box.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } scrollTo(0, 0); }

const why = (q) => (!q.pick ? '' : `<div class="why">${q.options.map((op) => {
  const s = scoreCase({ ...extractRules(op.text), reportIds: [1] });
  return `<div><b>${esc(s.tier)} · ${s.score} points</b><ul>${s.reasons.map((r) => `<li>${esc(r.label)} <span>${r.points > 0 ? '+' : ''}${r.points}</span></li>`).join('') || '<li>No danger facts given</li>'}</ul></div>`;
}).join('')}</div>`);

function question(q, label, feedback, done) {
  show(`<p class="note">${esc(label)}</p><h2>${esc(q.ask)}</h2><div class="opts">${q.options.map((op, i) => `<button type="button" class="opt" data-i="${i}">${esc(op.text)}</button>`).join('')}</div><div id="fb" role="status"></div>`);
  box.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => {
    const ok = q.options[+b.dataset.i].ok;
    if (!feedback) return done(ok);
    box.querySelectorAll('.opt').forEach((x) => { x.disabled = true; x.classList.toggle('right', q.options[+x.dataset.i].ok); });
    if (!ok) b.classList.add('wrong');
    $('fb').innerHTML = `<p class="${ok ? 'good' : 'bad'}">${ok ? 'Yes.' : 'Not this time.'} ${esc(SKILLS[q.skill].lesson)}</p>${q.pick ? '<p class="note">How FloodLine scores the two messages, in the order shown:</p>' : ''}${why(q)}<button type="button" class="btn dark" id="go">Continue</button>`;
    $('go').addEventListener('click', () => done(ok)); $('go').focus();
  }));
}

function run(qs, label, feedback, end) {
  const got = [];
  const step = (i) => (i === qs.length ? end(got) : question(qs[i], `${label} · ${i + 1} of ${qs.length}`, feedback, (ok) => { got.push({ skill: qs[i].skill, ok }); step(i + 1); }));
  step(0);
}

function lessons() {
  const list = missed(before);
  if (!list.length) return second('You got all five. Here are five new messages, to make sure.');
  const step = (i) => {
    if (i === list.length) return second('Now five new messages, to see what changed.');
    const s = SKILLS[list[i]];
    show(`<p class="note">Lesson ${i + 1} of ${list.length} · chosen from your answers</p><h2>${esc(s.name)}</h2><p class="lesson">${esc(s.lesson)}</p><button type="button" class="btn dark" id="go">Try one</button>`);
    $('go').addEventListener('click', () => question(inSet('b').find((q) => q.skill === list[i]), 'Practice', true, () => step(i + 1)));
  };
  step(0);
}

function second(text) {
  show(`<h2>Second check</h2><p class="lesson">${esc(text)} Answers come at the end.</p><button type="button" class="btn dark" id="go">Start</button>`);
  $('go').addEventListener('click', () => run(inSet('c'), 'Second check', false, (g) => { after = g; result(); }));
}

function result() {
  const mark = (list, k) => (list.find((x) => x.skill === k).ok ? 'Right' : 'Missed');
  const still = missed(after);
  show(`<h2>First check ${count(before)} of 5, second check ${count(after)} of 5</h2><table class="res"><thead><tr><th scope="col">Skill</th><th scope="col">First</th><th scope="col">Second</th></tr></thead><tbody>${Object.entries(SKILLS).map(([k, s]) => `<tr><th scope="row">${esc(s.name)}</th><td>${mark(before, k)}</td><td>${mark(after, k)}</td></tr>`).join('')}</tbody></table>
  ${still.length ? `<h3>Read these again</h3>${still.map((k) => `<p class="lesson"><b>${esc(SKILLS[k].name)}.</b> ${esc(SKILLS[k].lesson)}</p>`).join('')}` : '<p class="lesson">You avoided all five mistakes in the second check.</p>'}
  <p class="lesson">In a training session? Give your trainer this code: <b class="code">${resultCode(before, after)}</b>. It holds only which skills you got right, not your name.</p>
  <p class="note">Five questions are a quick guide, not a certificate. Nothing you answered left this page.</p>
  <div class="row2"><button type="button" class="btn dark" id="again">Start again</button><a class="btn" href="index.html?board=demo">Try the practice board</a></div>`);
  $('again').addEventListener('click', start);
}

function start() {
  before = []; after = [];
  show(`<h2>Can you spot who needs help first?</h2><p class="lesson">On a flood night, messages arrive faster than anyone can read them. New volunteers make the same few mistakes. This takes about five minutes: five questions, short lessons on what you missed, then five new questions.</p><button type="button" class="btn dark" id="go">Start the first check</button><p class="note" style="margin-top:18px">Running a session for a group? <a href="trainer.html">Open the trainer view</a>.</p>`);
  $('go').addEventListener('click', () => run(inSet('a'), 'First check', false, (g) => { before = g; lessons(); }));
}
start();
