import test from 'node:test'; import assert from 'node:assert/strict'; import { cleanText, unsureNumbers } from '../js/image.js';
test('picture text is cleaned, and an empty picture gives nothing', () => { assert.equal(cleanText('```\nHelp\n\n\n\nStuck\n```'), 'Help\n\nStuck'); assert.equal(cleanText('NO TEXT'), ''); });
test('a number read differently the second time is flagged', () => { assert.deepEqual(unsureNumbers('call 9840011223', 'call 9840011228'), ['9840011223', '9840011228']); assert.deepEqual(unsureNumbers('call 98400 11223', 'call 9840011223'), []); });
test('times and stray answers are dropped, and a lone number stays with its message', () => {
  assert.equal(cleanText('Old couple stuck in 1st floor.\n\n9840098400\n\n21:14\n\nNO TEXT'), 'Old couple stuck in 1st floor. 9840098400');
  assert.equal(cleanText('Help 9840098400 21:14\n\nBoat needed 9791055667 21:15'), 'Help 9840098400\n\nBoat needed 9791055667');
});
