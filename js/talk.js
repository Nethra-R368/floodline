// The phone agent, spoken in the browser: same questions, checks and read back, no phone needed.
import { CallAgent } from '../call/agent.mjs';
import { PHRASES } from '../call/phrases.mjs';
import { eventId, mergeEvents } from './core/store.js';

const $ = (id) => document.getElementById(id), Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
const code = (l) => (l === 'ta' ? 'ta-IN' : 'en-IN');
let agent, id, rec = null, turn = 0;

function add(who, text) { const d = document.createElement('div'); d.className = `say ${who}`; d.textContent = text; $('log').append(d); $('log').scrollTop = 1e6; }
function speak(text) {
  add('line', text); if (!window.speechSynthesis) return; speechSynthesis.cancel();
  const voice = speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-').startsWith(agent.lang)); 
  if (agent.lang === 'ta' && !voice) { $('note').textContent = 'This device has no Tamil voice, so the questions are shown as text.'; return; }
  const u = new SpeechSynthesisUtterance(text); u.lang = code(agent.lang); if (voice) u.voice = voice; speechSynthesis.speak(u);
}
function save({ text, x, confirmed }) {
  const at = Date.now() / 60000, ev = id ? { t: 'extract', id: eventId('x'), at, reportId: id, x: { ...x, call: { confirmed, text } } } : { t: 'report', id: (id = eventId('r')), at, text, source: 'Voice request', x };
  try { const L = JSON.parse(localStorage.getItem('floodline.ws.live') || 'null') || { events: [], clock: 0, cursor: 0, boats: null }; L.events = mergeEvents(L.events, [ev]); localStorage.setItem('floodline.ws.live', JSON.stringify(L)); } catch { $('note').textContent = 'This browser could not save the request.'; }
  const c = new BroadcastChannel('floodline-live'); c.postMessage({ type: 'events', events: [ev] }); c.close();
}
function show() {
  const s = agent.s, none = 'not given yet', rows = [['Place', [s.address, s.areaName].filter(Boolean).join(', ')], ['Water', { knee: 'Knee level', waist: 'Waist level', neck: 'Neck level', roof: 'Upper floor or terrace' }[s.water]], ['People', s.people], ['At risk', s.vulnerable.join(', ') || (s.vulnKnown ? 'No one' : '')], ['Call back', s.phone]];
  $('got').replaceChildren(...rows.flatMap(([k, v]) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v || none; if (!v) b.className = 'none'; return [a, b]; }));
  $('see').hidden = !id;
  $('state').textContent = agent.done ? (agent.confirmed ? 'Read back and confirmed. It is on the Live board.' : 'On the Live board, not confirmed.') : id ? 'Saved on the Live board as you speak.' : '';
}
async function hear(text) {
  if (!text.trim() || agent.done) return; const mine = turn; add('you', text); window.speechSynthesis?.cancel(); const r = await agent.hear(text);
  if (mine !== turn) return; $('lang').value = agent.lang; show(); if (r) speak(r.say);
}
function start(lang = $('lang').value) { turn++; rec?.abort(); agent = new CallAgent({ onSave: save, label: 'Voice request' }); agent.lang = lang; id = null; $('log').replaceChildren(); $('note').textContent = ''; show(); speak(agent.ask('place')); }

$('f').addEventListener('submit', (e) => { e.preventDefault(); const v = $('type').value; $('type').value = ''; hear(v); });
$('again').addEventListener('click', () => { agent.drop(); start(); });
$('lang').addEventListener('change', () => { agent.lang = $('lang').value; if (!agent.done) speak(agent.asked === 'confirm' ? agent.ask('confirm') : PHRASES[agent.lang][agent.asked]); });
if (!Rec) { $('mic').disabled = true; $('note').textContent = 'This browser cannot listen. Type your answers, or use desktop Chrome.'; }
else $('mic').addEventListener('click', () => {
  if (rec) { rec.stop(); return; } window.speechSynthesis?.cancel(); rec = new Rec(); rec.lang = code(agent.lang); rec.interimResults = false;
  const off = () => { rec = null; $('mic').setAttribute('aria-pressed', 'false'); $('mic').textContent = 'Speak'; };
  rec.onresult = (e) => hear(e.results[0][0].transcript); rec.onend = off;
  rec.onerror = (e) => { $('note').textContent = { 'not-allowed': 'Allow the microphone for this page, then press Speak again.', 'no-speech': 'I did not hear anything. Press Speak and try again.', network: 'Speech needs internet here. You can type instead.' }[e.error] || ''; };
  $('note').textContent = 'Chrome turns your speech into text, and may use Google’s servers to do it.'; $('mic').setAttribute('aria-pressed', 'true'); $('mic').textContent = 'Listening… press to stop'; rec.start();
});
addEventListener('pagehide', () => agent.drop()); start();
