// Trainer view: learners' result codes in, groups by the mistake they still make out, with an activity for each.
import { $, esc } from './util.js';
import { SKILLS, summarise, resultCode } from './core/lessons.js';

function render() {
  const s = summarise($('codes').value);
  if (!s.rows.length) { $('out').innerHTML = `<p class="bad">No codes found yet. A code looks like FL-3KQ.</p>`; return; }
  const n = s.rows.length;
  $('out').innerHTML = `<h2>${n} ${n === 1 ? 'learner' : 'learners'}</h2>
  ${s.bad.length ? `<p class="bad">Could not read: ${s.bad.map(esc).join(', ')}. Check for a typo.</p>` : ''}
  <table class="res"><thead><tr><th scope="col">Skill</th><th scope="col">Right in first check</th><th scope="col">Right in second check</th></tr></thead><tbody>
  ${s.skills.map((k) => `<tr><th scope="row">${esc(SKILLS[k.skill].name)}</th><td>${k.firstRight} of ${n}</td><td>${k.secondRight} of ${n}</td></tr>`).join('')}</tbody></table>
  <h2>Groups for the next ten minutes</h2>
  ${s.groups.length ? s.groups.map((g) => `<section class="group"><h3>${esc(SKILLS[g.skill].name)} · ${g.stillMissing.length}</h3><p class="who">${g.stillMissing.map(esc).join(', ')}</p><p>${esc(SKILLS[g.skill].reteach)}</p></section>`).join('')
    : '<p>Everyone avoided all five mistakes in the second check. Move on to the <a href="index.html?board=demo">practice board</a>.</p>'}
  <p class="note">Someone missing more than one skill appears in more than one group; start them with the first group listed.</p>`;
}
$('go').addEventListener('click', render);
$('print').addEventListener('click', () => { render(); print(); });
$('demo').addEventListener('click', () => {
  const k = Object.keys(SKILLS); let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const names = ['Priya', 'Arun', 'Seat 3', 'Kavya', 'Rahul', 'Seat 6', 'Divya', 'Sam'];
  $('codes').value = names.map((nm) => { const b = k.map((s) => ({ skill: s, ok: rnd() > 0.45 })); const a = b.map((x) => ({ ...x, ok: x.ok || rnd() > 0.35 })); return `${nm} ${resultCode(b, a)}`; }).join('\n');
  render();
});
