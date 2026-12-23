// Trainer view: learners' codes in, groups by the mistake they still make out, with an activity for each.
// FL codes come from reading messages (learn.html), FC codes from the practice call (practice.html). One line may hold both.
import { $, esc } from './util.js';
import { SKILLS, summarise, resultCode } from './core/lessons.js';
import { KEYS, KEY_NAME, RETEACH, summariseCalls, readCallCode, callCode } from './core/caller.js';

const table = (head, rows) => `<table class="res"><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r[0])}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table>`;
const group = (title, who, what) => `<section class="group"><h3>${esc(title)} · ${who.length}</h3><p class="who">${who.map(esc).join(', ')}</p><p>${esc(what)}</p></section>`;
const people = (n) => `${n} ${n === 1 ? 'learner' : 'learners'}`;

function render() {
  const lines = $('codes').value.split('\n').map((l) => l.trim()).filter(Boolean), c = summariseCalls(lines.join('\n'));
  const s = summarise(lines.filter((l) => /\bFL-?[0-9A-Z]{3}\b/i.test(l)).join('\n'));
  const bad = [...new Set([...s.bad, ...lines.filter((l) => !/\bFL-?[0-9A-Z]{3}\b/i.test(l) && !readCallCode(l)), ...lines.filter((l) => /\bFC/i.test(l) && !readCallCode(l))])];
  if (!s.rows.length && !c.rows.length) { $('out').innerHTML = '<p class="bad">No codes found yet. A code looks like FC-770T or FL-3KQ.</p>'; return; }
  let html = bad.length ? `<p class="bad">Could not read: ${bad.map(esc).join(', ')}. Check for a typo.</p>` : '';
  if (c.rows.length) html += `<h2>On the phone: ${people(c.rows.length)}</h2>
    ${table(['A boat crew needs', 'Right in the first call', 'Right in the latest call'], c.skills.map((k) => [KEY_NAME[k.key], `${k.firstRight} of ${c.rows.length}`, `${k.lastRight} of ${c.rows.length}`]))}
    ${c.groups.length ? c.groups.map((g) => group(KEY_NAME[g.key] || 'Promised a rescue', g.missing, RETEACH[g.key])).join('') : '<p>Everyone got all five in their latest call, and nobody promised a boat.</p>'}`;
  if (s.rows.length) html += `<h2>Reading messages: ${people(s.rows.length)}</h2>
    ${table(['Skill', 'Right in first check', 'Right in second check'], s.skills.map((k) => [SKILLS[k.skill].name, `${k.firstRight} of ${s.rows.length}`, `${k.secondRight} of ${s.rows.length}`]))}
    ${s.groups.length ? s.groups.map((g) => group(SKILLS[g.skill].name, g.stillMissing, SKILLS[g.skill].reteach)).join('') : '<p>Everyone avoided all five mistakes in the second check.</p>'}`;
  $('out').innerHTML = `${html}<p class="note">Someone missing more than one thing appears in more than one group; start them with the first group listed.</p>`;
}
$('go').addEventListener('click', render);
$('print').addEventListener('click', () => { render(); print(); });
$('demo').addEventListener('click', () => {
  const k = Object.keys(SKILLS); let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  $('codes').value = ['Priya', 'Arun', 'Seat 3', 'Kavya', 'Rahul', 'Seat 6', 'Divya', 'Sam'].map((nm) => {
    const b = k.map((s) => ({ skill: s, ok: rnd() > 0.45 })), a = b.map((x) => ({ ...x, ok: x.ok || rnd() > 0.35 }));
    const m1 = KEYS.filter(() => rnd() > 0.4), m2 = m1.filter(() => rnd() > 0.6);
    return `${nm} ${callCode([{ missed: m1 }, { missed: m2, promised: rnd() > 0.7 }])} ${resultCode(b, a)}`;
  }).join('\n');
  render();
});
