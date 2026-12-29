// Turns the saved test calls (from scripts/5_talk_to_gemini.js) into js/core/practice_run.js, the file the pages and tests use.
//   node scripts/6_practice_run.mjs rows1.json marks1.json rows2.json marks2.json
// rows: [[no, style, caller, question, facts, line, by, why, model, error, ms], ...] in the order they were played.
// marks: { "check": "<commit>", "wrong": { "<no>": "what is wrong" }, "odd": { "<no>": "why it reads strangely" } }.
// Every line was read; one without a mark says nothing that is not on the caller's fact sheet and asked for.
import fs from 'node:fs';
import { callerById, plan, read, spot } from '../js/core/caller.js';

const files = process.argv.slice(2), calls = [], checks = [];
for (let f = 0; f < files.length; f += 2) {
  const rows = JSON.parse(fs.readFileSync(files[f], 'utf8')), marks = JSON.parse(fs.readFileSync(files[f + 1], 'utf8')), test = f / 2 + 1;
  checks.push(marks.check); let call = null, told = null;
  for (const [no, style, id, asked, , line, by, why, model, error, ms] of rows) {
    const q = asked.replace(/\b[6-9]\d{4} ?\d{5}\b/g, '50000 00000'); // a number that could be somebody's is never saved, not even in a question
    const c = callerById(id);
    // a new call: another volunteer or caller, or the same first question again (three calls of the first test were cut short)
    if (!call || call.style !== style || call.id !== id || q === call.rows[0].q) { call = { test, style, id, rows: [] }; calls.push(call); told = new Set(c.gives || []); }
    if (by === 'page') { call.rows.push({ q, by: 'page' }); continue; }
    const p = plan(c, read(q, c), told), at = spot(p);
    for (const s of p.steps) if (s.key !== 'none') told.add(s.key);
    if (error || !line) { call.rows.push({ q, by: 'late' }); continue; }
    const r = { q, by: by === 'ai' ? 'shown' : 'stopped', say: line, model, ms, spot: at };
    if (why) r.why = why;
    if (marks.wrong[no]) r.wrong = marks.wrong[no]; if (marks.odd[no]) r.odd = marks.odd[no];
    call.rows.push(r);
  }
}
const body = calls.map((k) => `  { test: ${k.test}, style: '${k.style}', id: '${k.id}', rows: [\n${k.rows.map((r) => `    ${JSON.stringify(r)},`).join('\n')}\n  ] },`).join('\n');
fs.writeFileSync(new URL('../js/core/practice_run.js', import.meta.url), `// Every answer in the test calls of 23 and 29 December 2026, in the order they were played. Made by scripts/6_practice_run.mjs.
// Gemini worded the lines and the check of that day decided "shown" or "stopped". Afterwards every line was read against the fact
// sheets by the AI assistant that wrote the code: "wrong" says what is wrong, "odd" reads strangely but changes no fact.
// "late": no answer in time. "page": the page answers "are you real?" itself. Phone numbers Gemini made up are saved as 50000 00000.

/** The commit whose check was used, for each test. It was frozen before the test began. */
export const CHECKS = ${JSON.stringify(checks)};
export const CALLS = [
${body}
];
export const RUN = CALLS.flatMap(({ rows, ...call }) => rows.map((r) => ({ ...call, ...r })));

/** The numbers in the README and on lines.html, counted from the rows. */
export function runSummary(test) {
  const rows = RUN.filter((r) => r.test === test), said = rows.filter((r) => r.say), wrong = said.filter((r) => r.wrong), right = said.filter((r) => !r.wrong), n = (list, by) => list.filter((r) => r.by === by).length;
  return { calls: CALLS.filter((k) => k.test === test).length, questions: rows.length, said: said.length, late: n(rows, 'late'), page: n(rows, 'page'), wrong: wrong.length, caught: n(wrong, 'stopped'), missed: n(wrong, 'shown'), goodStopped: n(right, 'stopped'), goodShown: n(right, 'shown') };
}

/** Lines that can stand in for a live answer: read, nothing wrong, and not tied to one particular question. */
export const takes = () => RUN.filter((r) => r.say && !r.wrong && !r.odd && r.spot !== 'idle/question').map((r) => ({ id: r.id, spot: r.spot, say: r.say }));
`);
console.log(calls.length, 'calls,', calls.reduce((a, k) => a + k.rows.length, 0), 'rows written');
