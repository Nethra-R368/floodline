import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS, QUESTIONS, CHECK, inSet, missed } from '../js/core/lessons.js';
import { extractRules, findPhones } from '../js/core/extract.js';
import { scoreCase } from '../js/core/priority.js';

test('each check covers every skill once, with one right answer', () => {
  for (const s of CHECK) assert.deepEqual(inSet(s).map((q) => q.skill).sort(), Object.keys(SKILLS).sort());
  for (const q of QUESTIONS) assert.equal(q.options.filter((o) => o.ok).length, 1, q.ask);
});
test('the right answer is the one FloodLine itself scores higher', () => {
  for (const q of QUESTIONS.filter((x) => x.pick)) {
    const s = (o) => scoreCase({ ...extractRules(o.text), reportIds: [1] }).score;
    const right = s(q.options.find((o) => o.ok));
    for (const o of q.options.filter((x) => !x.ok)) assert.ok(right > s(o) + 9, `${right} vs ${s(o)}: ${o.text}`);
  }
});
test('the right answer is not always in the same place, and no phone number is shown', () => {
  for (const s of CHECK) assert.ok(new Set(inSet(s).map((q) => q.options.findIndex((o) => o.ok))).size > 1);
  for (const q of QUESTIONS) for (const t of [q.ask, ...q.options.map((o) => o.text)]) assert.equal(findPhones(t).length, 0);
});
test('lessons are chosen from the mistakes made', () => {
  assert.deepEqual(missed([{ skill: 'loud', ok: true }, { skill: 'gap', ok: false }, { skill: 'stale', ok: false }]), ['gap', 'stale']);
});
import { resultCode, readCode, summarise } from '../js/core/lessons.js';
test('a result code round-trips, rejects typos and holds no name', () => {
  const keys = Object.keys(SKILLS);
  for (let n = 0; n < 1024; n++) {
    const before = keys.map((k, i) => ({ skill: k, ok: !!(n & (1 << i)) }));
    const after = keys.map((k, i) => ({ skill: k, ok: !!(n & (1 << (i + 5))) }));
    const code = resultCode(before, after);
    assert.match(code, /^FL-[0-9A-Z]{3}$/);
    const r = readCode(code);
    keys.forEach((k, i) => { assert.equal(r.first[k], before[i].ok); assert.equal(r.second[k], after[i].ok); });
  }
  const c = resultCode([], []); const typo = c.slice(0, 5) + (c[5] === 'A' ? 'B' : 'A');
  assert.equal(readCode(typo), null);
});
test('the trainer summary groups learners by the mistake they still make', () => {
  const k = Object.keys(SKILLS); const all = k.map((s) => ({ skill: s, ok: true }));
  const missGap = all.map((a) => ({ ...a, ok: a.skill !== 'gap' }));
  const s = summarise(`Priya ${resultCode(all, all)}\nArun, ${resultCode(all, missGap)}\nnonsense line`);
  assert.equal(s.rows.length, 2); assert.deepEqual(s.bad, ['nonsense line']);
  assert.deepEqual(s.groups.map((g) => [g.skill, g.stillMissing]), [['gap', ['Arun']]]);
  for (const key of k) assert.ok(SKILLS[key].reteach.length > 40);
});
