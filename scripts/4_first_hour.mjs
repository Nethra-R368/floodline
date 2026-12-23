// The requests that were open after the first hour of the replay (2 Dec 2015), for the practice call's result screen.
// Only facts and points are kept: no message text, names, numbers or streets.
// Run from the repository root: node scripts/4_first_hour.mjs > js/core/firsthour.js
import { fileURLToPath } from 'node:url';
import { REAL_STREAM } from '../js/core/realstream.js';
import { STREAM_AI } from '../js/core/realstream_ai.js';
import { extractRules } from '../js/core/extract.js';
import { guardAi } from '../js/core/prompt.js';
import { buildState } from '../js/core/store.js';

export function firstHour() {
  const start = REAL_STREAM[0].at, end = start + 60;
  const events = REAL_STREAM.flatMap((m, i) => (m.at > end ? [] : [{ t: 'report', id: `R${i}`, at: m.at, text: m.text, x: guardAi(STREAM_AI[i], m.text, extractRules(m.text), 'cloud') }]));
  return buildState(events, Math.ceil(end)).cases
    .filter((c) => !c.flags.includes('ai-doubt') && !c.flags.includes('says-safe'))
    .map((c) => ({ score: c.score, tier: c.tier, area: c.areaName && c.areaId ? c.areaName : '', people: c.people || 0, water: c.water || '', vulnerable: c.vulnerable, posts: c.reportIds.length }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(`// Made by scripts/4_first_hour.mjs from the replay of real posts (js/core/realstream.js). Do not edit by hand.
// Requests open after the first hour, 2 December 2015, with FloodLine's points. Facts only: no text, names, numbers or streets.
export const FIRST_HOUR = [
${firstHour().map((r) => `  ${JSON.stringify(r)},`).join('\n')}
];`);
}
