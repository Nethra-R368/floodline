// Hybrid AI with Firebase AI Logic: messages are read by Gemini Nano on this device when Chrome has it
// (works with no internet, nothing leaves the phone/laptop), and by Gemini in the cloud otherwise.
// Every answer still goes through FloodLine's checks (guardAi) before it reaches the board.
import { FIREBASE_CONFIG } from './firebase-config.js';
import { firebaseApp, appCheckReady, FB } from './firebase.js';
import { hurry } from './core/hurry.js';
import { buildExtractPrompt, parseExtractReply, EXTRACT_SCHEMA, LINE_SCHEMA, READER_SCHEMA } from './core/prompt.js';

const MODE_NAME = { auto: 'PREFER_ON_DEVICE', device: 'ONLY_ON_DEVICE', cloud: 'ONLY_IN_CLOUD' };
// Tried in order. Flash-Lite goes first: it is the model the published accuracy was measured on, and it answers in
// about 2 s. (On 19 Dec 2026 the two larger models did not answer within 22 s.) A model that is busy or silent hands over.
const CLOUD_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.6-flash', 'gemini-3.5-flash'];
const CLOUD_TIMEOUT = 20000;
const BATCH ={ device: 5, cloud: 10 };
const LM_OPTIONS = { expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] };

let sdk = null;
let ai = null;
let loading = null;
const models = {};

export const isConfigured = () => !!(FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey && !/^YOUR/.test(FIREBASE_CONFIG.apiKey));

async function load() {
  if (sdk) return sdk;
  loading ||= (async () => {
    const [app, aiMod] = await Promise.all([firebaseApp(), import(`${FB}firebase-ai.js`)]);
    ai = aiMod.getAI(app, { backend: new aiMod.GoogleAIBackend() });
    sdk = aiMod;
    return sdk;
  })();
  return loading;
}

// What each job needs: reading messages must be exact; the practice caller must sound alive and answer before the silence gets odd.
const JOBS = {
  read: { schema: EXTRACT_SCHEMA, temperature: 0.1, cloud: CLOUD_TIMEOUT, device: 45000 },
  caller: { schema: LINE_SCHEMA, temperature: 0.9, cloud: 7000, device: 12000 },
  question: { schema: READER_SCHEMA, temperature: 0, cloud: 7000, device: 8000 },
};
function getModel(mode, cloudModel = CLOUD_MODELS[0], job = 'read') {
  const key = `${job}|${mode}|${cloudModel}`;
  if (!models[key]) {
    const { schema, temperature, cloud, device } = JOBS[job];
    models[key] = sdk.getGenerativeModel(ai, {
      mode: sdk.InferenceMode[MODE_NAME[mode]],
      inCloudParams: {
        model: cloudModel,
        generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature },
      },
      onDeviceParams: {
        createOptions: LM_OPTIONS,
        promptOptions: { responseConstraint: schema },
      },
    }, { timeout: mode === 'cloud' ? cloud : device });
  }
  return models[key];
}

// Busy, timed out or out of free quota: each model has its own quota, so try the next one.
const BUSY = /\b(429|500|503)\b|quota|resource.?exhausted|high demand|overloaded|unavailable|internal|time.?out|expired|abort/i;

// A model that ran out of free quota, or did not answer in time, is skipped for 10 minutes instead of being retried on every message.
const RESTS = /\b429\b|quota|exhausted|time.?out/i;
const cooldown = new Map();
async function generate(mode, prompt) {
  let last;
  const live = CLOUD_MODELS.filter((m) => !(cooldown.get(m) > Date.now()));
  for (const name of live.length ? live : CLOUD_MODELS.slice(-1)) {
    try {
      const result = await getModel(mode, name).generateContent(prompt);
      result.cloudModel = name;
      return result;
    } catch (err) {
      last = err;
      const msg = String(err && err.message || err);
      if (mode === 'device' || !BUSY.test(msg)) throw err;
      if (RESTS.test(msg)) cooldown.set(name, Date.now() + 10 * 60000);
    }
  }
  throw last;
}

/** Text from one picture, read by Gemini in the cloud (used only when this device has no model). */
export async function readPictureCloud(file, prompt) {
  if (!isConfigured()) throw new Error('Cloud reading is not set up on this copy.');
  if (!navigator.onLine) throw new Error('There is no internet, and this browser has no on-device AI, so the picture cannot be read. Type the message instead.');
  await load();
  const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => no(new Error('This picture could not be opened.')); r.readAsDataURL(file); });
  let last;
  for (const name of new Set([...CLOUD_MODELS.filter((m) => !(cooldown.get(m) > Date.now())), ...CLOUD_MODELS.slice(-1)])) {
    try {
      const model = sdk.getGenerativeModel(ai, { model: name, generationConfig: { temperature: 0 } }, { timeout: CLOUD_TIMEOUT });
      return (await model.generateContent([prompt, { inlineData: { mimeType: file.type, data } }])).response.text();
    } catch (err) { last = err; const msg = String(err?.message || err); if (!BUSY.test(msg)) break; if (RESTS.test(msg)) cooldown.set(name, Date.now() + 10 * 60000); }
  }
  const msg = String(last?.message || last);
  throw new Error(/quota|429/i.test(msg) ? 'The free AI quota is used up for now. Type the message from the picture instead.' : 'The picture could not be read just now. Type the message instead.');
}

/**
 * The practice caller's voice (js/core/caller.js): one prompt in, the model's JSON text out. Whatever comes back is checked there
 * before anybody sees it. A caller who takes ten seconds to answer is no caller, so only the two fast cloud models are asked, the
 * second one when the first is stuck or out of free quota (each has its own), and after `limit` ms this gives up: the call then
 * goes on with a line from an earlier call. A model whose free limit is used up is left alone for ten minutes. With no internet,
 * the model on this device answers, if Chrome has one.
 * onWho gets the cloud model's name or 'device'.
 */
const CALLER_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
export async function callerReply(prompt, job = 'caller', onWho = () => {}, { limit = 5000 } = {}) {
  if (!isConfigured()) throw new Error('AI is not set up on this copy');
  // Loading the SDK on a slow line counts too: nobody should sit in silence for it.
  const t0 = performance.now(), left = () => Math.max(500, limit - (performance.now() - t0));
  await Promise.race([load(), new Promise((_, no) => setTimeout(() => no(new Error('no answer in time')), limit))]);
  if (navigator.onLine) {
    const rests = (m) => cooldown.get(m) > Date.now(), ready = CALLER_MODELS.filter((m) => !rests(m)), used = () => new Error('429: the free limit is used up for now');
    if (!ready.length) throw used();
    const ask = async (n) => {
      const name = ready[n] || ready[0]; if (rests(name)) throw used();
      try { return [(await getModel('cloud', name, job).generateContent(prompt)).response.text(), name]; } catch (err) { if (/\b429\b|quota/i.test(String(err?.message || err))) cooldown.set(name, Date.now() + 10 * 60000); throw err; }
    };
    const [text, who] = await hurry(ask, Math.min(2300, left() * 0.45), left());
    onWho(who); return text;
  }
  if ((await deviceStatus()) !== 'available') throw new Error('no internet, and no AI model on this device');
  const text = (await getModel('device', CALLER_MODELS[0], job).generateContent(prompt)).response.text();
  onWho('device'); return text;
}
/** Load the SDK and the App Check pass while the phone is still ringing, so the first answer does not wait for them. */
export async function warmCaller() { if (isConfigured() && navigator.onLine) { await load(); await appCheckReady(); } }

/** 'available' | 'downloadable' | 'downloading' | 'unavailable' | 'unsupported' (no built-in AI in this browser) */
// Chrome can take a long time to answer availability() on machines without the model, so never wait on it
// for more than 2.5 s (and remember the answer for a minute): a slow answer means "use the cloud".
let statusCache = null;
export async function deviceStatus() {
  if (!('LanguageModel' in self)) return 'unsupported';
  if (statusCache && Date.now() - statusCache.at < 60000) return statusCache.value;
  // Remember only a real answer. If Chrome is slow, move on now, but use its late answer for the next message.
  const real = self.LanguageModel.availability(LM_OPTIONS).catch(() => 'unsupported').then((value) => { statusCache = { value, at: Date.now() }; return value; });
  const value = await Promise.race([real, new Promise((r) => setTimeout(() => r('unavailable'), 2500))]);
  return value;
}

// The first start of Gemini Nano loads a few GB into memory and can take a minute on a laptop.
// Start it in the background as soon as the page opens, and keep one session open so it stays loaded:
// by the time a volunteer pastes the first message, on-device reading takes seconds, with or without internet.
let warm = null;
export const deviceWarmth = { state: 'cold', ms: 0 };
export function warmDevice(onChange = () => {}) {
  if (warm || !('LanguageModel' in self)) return warm;
  const t0 = performance.now();
  deviceWarmth.state = 'warming'; onChange(deviceWarmth);
  warm = self.LanguageModel.create(LM_OPTIONS)
    .then((s) => s.prompt('Reply with OK.').then(() => s))
    .then((s) => { deviceWarmth.state = 'warm'; deviceWarmth.ms = Math.round(performance.now() - t0); onChange(deviceWarmth); return s; })
    .catch(() => { deviceWarmth.state = 'cold'; warm = null; onChange(deviceWarmth); return null; });
  return warm;
}

/** Download Gemini Nano (needs a click first; can take a few minutes). */
export async function prepareDevice(onProgress = () => {}) {
  if (!isConfigured()) throw new Error('Firebase is not set up yet.');
  await load();
  await getModel('auto').initializeDeviceModel((v) => onProgress(Math.round(v * 100)));
}

/**
 * Read messages with Gemini. mode: 'auto' (device first, cloud if not available), 'device' or 'cloud'.
 * Returns { xs: guarded extractions (each with .where = 'device' | 'cloud'), where: { device, cloud } }.
 */
export async function readMessages(texts, mode = 'auto', onProgress = () => {}) {
  if (!isConfigured()) throw new Error('AI is not set up yet; messages were read by rules.');
  await load();
  const onDevice = mode === 'device' || (mode === 'auto' && (await deviceStatus()) === 'available');
  // "On this device first" with no model on this device: go straight to the cloud instead of letting the SDK probe again.
  if (mode === 'auto' && !onDevice) mode = 'cloud';
  const size = onDevice ? BATCH.device : BATCH.cloud;
  const xs = [];
  const where = { device: 0, cloud: 0 };
  const models = {};
  for (let i = 0; i < texts.length; i += size) {
    const chunk = texts.slice(i, i + size);
    let result;
    try {
      result = await generate(mode, buildExtractPrompt(chunk));
    } catch (err) {
      const msg = String(err && err.message || err);
      if (!navigator.onLine) throw new Error('No internet and no on-device model, so messages were read by rules. They will still be on the board.');
      if (/quota|429/i.test(msg)) throw new Error('The free AI quota is used up for now; rules keep working.');
      if (/app.?check|attestation|403/i.test(msg)) throw new Error('The cloud AI refused this site (App Check). On-device reading still works.');
      throw new Error(`AI could not read these messages: ${msg.slice(0, 140)}`);
    }
    const src = /on_device/i.test(result.response.inferenceSource || '') ? 'device' : 'cloud';
    const part = parseExtractReply(result.response.text(), chunk, src).map((x) => ({ ...x, where: src }));
    where[src] += part.length;
    const label = src === 'device' ? 'gemini-nano (on device)' : result.cloudModel;
    models[label] = (models[label] || 0) + part.length;
    xs.push(...part);
    onProgress(Math.min(texts.length, i + size), texts.length, src);
  }
  return { xs, where, models };
}
