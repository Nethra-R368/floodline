// Reads SOS messages out of a screenshot or photo: with Gemini Nano on this device (the picture is not uploaded),
// or, when the device has no model and the AI setting allows it, with Gemini in the cloud.
// The text goes into the paste box for a person to check; nothing reaches the board by itself.
import { findPhones } from './core/extract.js';

const OPTIONS = { expectedInputs: [{ type: 'text', languages: ['en'] }, { type: 'image' }], expectedOutputs: [{ type: 'text', languages: ['en'] }] };
export const PROMPT = `Copy the chat messages in this picture as plain text.
Copy every word and digit exactly as written. Do not translate, correct, explain or add anything.
Leave out the phone status bar, buttons, dates, message times and tick marks.
Put one blank line between messages. If there is no readable text, write only: NO TEXT`;

// Someone is waiting for this picture, so allow a slow first answer from Chrome (3.8 s was measured).
export async function imageStatus(cap = 12000) {
  if (!('LanguageModel' in self)) return 'unsupported';
  return Promise.race([self.LanguageModel.availability(OPTIONS).catch(() => 'unsupported'), new Promise((r) => setTimeout(() => r('unavailable'), cap))]);
}

/** Remove markdown fences and the model's "NO TEXT" answer; keep message breaks. */
export function cleanText(s) {
  const lines = String(s || '').replace(/^```\w*\s*|```\s*$/gm, '').split('\n').map((l) => l.replace(/\s+\d{1,2}[:.]\d{2}\s*(?:am|pm)?\s*$/i, '').trim())
    .map((l) => (/^\d{1,2}[:.]\d{2}\s*(?:am|pm)?$|^no text\.?$/i.test(l) ? '' : l));
  const out = [];
  for (const p of lines.join('\n').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean)) {
    // A phone number alone on its own line belongs to the message above it, not to a new message.
    if (out.length && /^[+\d\s-]{10,16}$/.test(p) && !findPhones(out[out.length - 1]).length) out[out.length - 1] += ` ${p}`; else out.push(p);
  }
  return out.join('\n\n').slice(0, 8000);
}

/** Numbers that two separate readings do not agree on: probably a misread digit. */
export function unsureNumbers(a, b) {
  const x = findPhones(a), y = findPhones(b);
  return [...x.filter((p) => !y.includes(p)), ...y.filter((p) => !x.includes(p))];
}

async function onDevice(bitmap) {
  const s = await self.LanguageModel.create(OPTIONS);
  try { return cleanText(await s.prompt([{ role: 'user', content: [{ type: 'text', value: PROMPT }, { type: 'image', value: bitmap }] }])); } finally { s.destroy?.(); }
}

/** File -> { text, phones, unsure }. Two readings, so a number read differently is flagged instead of trusted. */
export async function readPicture(file, onStep = () => {}, cloud = null) {
  if (!/^image\//.test(file.type)) throw new Error('That file is not a picture.');
  if (file.size > 15e6) throw new Error('That picture is larger than 15 MB.');
  const once = cloud ? async () => cleanText(await cloud(file, PROMPT)) : onDevice;
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('This picture could not be opened.'); });
  try {
    onStep(cloud ? 'Reading the picture with Gemini in the cloud…' : 'Reading the picture on this device. The first one can take over a minute…'); const text = await once(bitmap);
    if (!text) return { text: '', phones: [], unsure: [] };
    let unsure = [];
    if (/\d{5}/.test(text)) { onStep('Checking the phone numbers with a second reading…'); unsure = unsureNumbers(text, await once(bitmap)); }
    return { text, phones: findPhones(text), unsure };
  } finally { bitmap.close(); }
}
