// Turns the saved lines of the usual way (scripts/8_usual_way.js) into js/core/usual_run.js.
//   node scripts/9_usual_run.mjs usual.json            lists every line with the facts it states before anybody asked, for reading
//   node scripts/9_usual_run.mjs usual.json marks.json writes the file
// usual.json: [[style, caller, question, line, model, ms], ...] in the order they were played.
// marks.json: { "gave": { "<no>": ["water", "her father"] }, "wrong": { "<no>": "what is not true of this caller" } }, made by reading every line.
import fs from 'node:fs';
import { callerById, plan, read, says } from '../js/core/caller.js';
import { factKeys } from './8_usual_way.js';

const [rowsFile, marksFile] = process.argv.slice(2), rows = JSON.parse(fs.readFileSync(rowsFile, 'utf8')), marks = marksFile ? JSON.parse(fs.readFileSync(marksFile, 'utf8')) : null;
const calls = []; let call = null, known = null;
rows.forEach(([style, id, q, line, model, ms], no) => {
  const c = callerById(id);
  if (!call || call.style !== style || call.id !== id) { call = { style, id, rows: [] }; calls.push(call); known = new Set(c.gives || []); }
  const asked = read(q, c), may = new Set([...known, ...asked.asked, ...asked.cats.map((k) => `risk:${k}`), ...plan(c, asked, known).steps.map((s) => s.key)]);
  const said = factKeys(c).filter((k) => says(line, c, k)), early = said.filter((k) => !may.has(k));
  [...may, ...said].forEach((k) => known.add(k));
  if (!marks) { console.log(`${no}\t${style} ${id}\t${q}\n\t${line}${early.length ? `\n\t>>> ${early.join(', ')}` : ''}`); return; }
  const r = { q, say: line, model, ms }; if (marks.gave[no]) r.gave = marks.gave[no]; if (marks.wrong[no]) r.wrong = marks.wrong[no]; call.rows.push(r);
});
if (marks) {
  fs.writeFileSync(new URL('../js/core/usual_run.js', import.meta.url), `// The comparison: the same callers, questions and model as the second test, but the usual way: Gemini was given the whole story in one
// prompt and told to give nothing away until it was asked. Made by scripts/8_usual_way.js and scripts/9_usual_run.mjs.
// Every line was read by the AI assistant that wrote the code. "gave": facts it gave away before anybody had asked for them, each
// counted once in a call. "wrong": something that is not true of this caller. Phone numbers Gemini made up are saved as 50000 00000.
export const USUAL = [
${calls.map((k) => `  { style: '${k.style}', id: '${k.id}', rows: [\n${k.rows.map((r) => `    ${JSON.stringify(r)},`).join('\n')}\n  ] },`).join('\n')}
];
/** The numbers on lines.html and in the README, counted from the rows. */
export function usualSummary() {
  const rows = USUAL.flatMap((k) => k.rows);
  return { calls: USUAL.length, said: rows.length, gave: rows.filter((r) => r.gave).length, wrong: rows.filter((r) => r.wrong).length, spoilt: USUAL.filter((k) => k.rows.some((r) => r.gave)).length };
}
`);
  console.log(calls.length, 'calls,', rows.length, 'lines written');
}
