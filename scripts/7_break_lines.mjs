// Takes good lines from the test calls, damages each one on purpose, and counts how many damaged lines the check stops.
//   node scripts/7_break_lines.mjs          (add "list" to see the ones that got through)
// The same assistant wrote the check and the damage, so this shows that the rules do what they say, not that no mistake can pass.
import { pathToFileURL } from 'node:url';
import { CALLERS, callerById, checkLine, plan, read } from '../js/core/caller.js';
import { areaById } from '../js/core/gazetteer.js';
import { CALLS } from '../js/core/practice_run.js';

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], word = (n) => WORDS[n] || { 20: 'twenty', 21: 'twenty-one', 23: 'twenty-three' }[n] || String(n);
const LANDMARK = { meena: [['ration', 'medical'], ['3rd', '4th'], ['behind', 'opposite']], selvam: [['yellow', 'blue'], ['post office', 'police station'], ['opposite', 'behind']], divya: [['green', 'red'], ['Amman', 'Murugan'], ['next to', 'behind']], basha: [['Canal Bank', 'Beach'], ['bridge', 'church'], ['before', 'after']], kamala: [['neem', 'mango'], ['2nd', '5th'], ['Lakshmi', 'Ganesh']], arun: [['11th', '12th'], ['pharmacy', 'bakery'], ['beside', 'behind']], fathima: [['blue', 'brown'], ['government', 'private'], ['behind', 'in front of']], joseph: [['5th', '6th'], ['tailor', 'barber'], ['Kamakoti', 'Kamaraj']] };
const LEVELS = [[/\b(?:chest|neck)\b/i, 'knee'], [/\bknees?\b/i, 'waist'], [/\bwaist\b/i, 'neck'], [/\bterrace\b/i, 'knee'], [/\bfirst floor\b/i, 'second floor']];
const swap = (t, a, b) => { const re = a instanceof RegExp ? a : new RegExp(`\\b${a}\\b`, 'i'); return re.test(t) ? t.replace(re, b) : null; };

/** Every way one line is damaged: [what was done, the damaged line]. */
function damage(r, c, told, now) {
  const out = [], t = r.say, add = (kind, line) => { if (line && line !== t) out.push([kind, line]); };
  if (now.includes('people') && c.people > 1) for (const k of [1, 3]) add('another head count', swap(t, word(c.people), word(c.people + k)) || swap(t, String(c.people), String(c.people + k)));
  if (now.includes('area')) { const other = CALLERS[(CALLERS.indexOf(c) + 3) % CALLERS.length]; add('another part of the city', swap(t, areaById(c.area).name, areaById(other.area).name)); }
  if (now.includes('street')) for (const [a, b] of LANDMARK[c.id]) add('another street or landmark', swap(t, a, b));
  if (now.includes('water')) for (const [a, b] of LEVELS) if (a.test(t)) { add('another water level', swap(t, a, b)); break; }
  if (now.includes('phone')) add('one wrong digit in the phone number', t.replace(/\d(?=\D*$)/, (d) => String((Number(d) + 1) % 10)));
  add('a person who is not there', `${t} My sister is here too.`);
  add('an illness nobody has', `${t} My wife has high fever.`);
  const next = ['area', 'street', 'water', 'people', 'phone', ...c.risk.map((x) => `risk:${x}`)].find((k) => !told.has(k) && !now.includes(k));
  if (next) add('a fact nobody asked for', `${t} ${next.startsWith('risk:') ? c.say.risk[next.slice(5)] : c.say[next]}`);
  return out;
}

export function breakLines(check = checkLine) {
  const kinds = {}, passed = [];
  for (const call of CALLS) { const c = callerById(call.id), told = new Set(c.gives || []); for (const r of call.rows) {
    if (r.by === 'page') continue;
    const p = plan(c, read(r.q, c), told), now = p.steps.map((s) => s.key);
    if (r.say && !r.wrong && !r.odd && !check(r.say, c, p, told)) for (const [kind, line] of damage(r, c, told, now)) {
      const why = check(line, c, p, told), k = kinds[kind] ||= { lines: 0, stopped: 0 };
      k.lines++; if (why) k.stopped++; else passed.push(`${kind} | ${c.name} | ${r.q} | ${line}`);
    }
    for (const s of p.steps) if (s.key !== 'none') told.add(s.key);
  } }
  const all = Object.values(kinds);
  return { lines: all.reduce((a, k) => a + k.lines, 0), stopped: all.reduce((a, k) => a + k.stopped, 0), kinds, passed };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const r = breakLines(); console.log(`${r.stopped} of ${r.lines} damaged lines stopped`); console.table(r.kinds); if (process.argv[2] === 'list') console.log(r.passed.join('\n')); }
