import test from 'node:test'; import assert from 'node:assert/strict'; import { cleanText, unsureNumbers } from '../js/image.js';
test('picture text is cleaned, and an empty picture gives nothing', () => { assert.equal(cleanText('```\nHelp\n\n\n\nStuck\n```'), 'Help\n\nStuck'); assert.equal(cleanText('NO TEXT'), ''); });
test('a number read differently the second time is flagged', () => { assert.deepEqual(unsureNumbers('call 5040011223', 'call 5040011228'), ['5040011223', '5040011228']); assert.deepEqual(unsureNumbers('call 50400 11223', 'call 5040011223'), []); });
test('times and stray answers are dropped, and a lone number stays with its message', () => {
  assert.equal(cleanText('Old couple stuck in 1st floor.\n\n5040098400\n\n21:14\n\nNO TEXT'), 'Old couple stuck in 1st floor. 5040098400');
  assert.equal(cleanText('Help 5040098400 21:14\n\nBoat needed 5091055667 21:15'), 'Help 5040098400\n\nBoat needed 5091055667');
});
