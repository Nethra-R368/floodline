// Practice for new volunteers: five common mistakes when reading flood messages, three questions each.
// a = first check, b = practice after the lesson, c = second check. Every message is made up.
// Pick-the-first questions are tested against FloodLine's own priority score, so the lesson and the board agree.
export const SKILLS = {
  loud: { name: 'Loud is not the same as urgent', lesson: 'Capital letters and "URGENT!!!" tell you how the writer feels, not how much danger they are in. Look for facts: water level, someone ill, pregnant, a baby, or unable to walk.', reteach: 'Read three made-up messages aloud: one shouting about food, one calm about neck-deep water, one shouting about a baby. Each person ranks them alone, then the group compares and names the fact that decided it.' },
  crowd: { name: 'The biggest group is not always first', lesson: 'Twenty people who are dry on a terrace can wait longer than one person who needs dialysis or has water at the neck. Ask who will be harmed soonest, then count people.', reteach: 'Put a terrace of 20 dry people next to one person on dialysis. Ask: what happens to each in the next three hours? Then rank. Repeat with a pregnant woman and a hostel of 15.' },
  repeat: { name: 'Repeats are often one family', lesson: 'One message can be forwarded by dozens of people. If the phone number, or the place and the details, match, it is probably one family. Sending one boat per message wastes boats.', reteach: 'Give out six forwards that are really two families. Pairs group them using only the phone number, the place and the details, then explain which clue they trusted.' },
  stale: { name: 'Read to the end: is it already over?', lesson: 'Old messages keep moving after a rescue. "Rescued", "safe now" and "stop forwarding" matter more than the frightening first line. Close the request only once someone has confirmed it.', reteach: 'Hand out messages where the rescue news is in the last line. Everyone must underline the newest fact before deciding. Then practise the one-line call to confirm someone is safe.' },
  gap: { name: 'A missing detail means ask, not delete', lesson: 'People in danger write short, incomplete messages. If there is no street, keep the request on the list and call to ask. Never throw it away and never guess the address.', reteach: 'Each person gets a message with the street missing and writes the two questions they would ask on a 30-second call. Swap and act it out, one as caller, one as volunteer.' },
};
export const CHECK = ['a', 'b', 'c'];
const first = 'One boat is free. Who should it reach first?';
const next = 'What should the volunteer do?';
const o = (text, ok = false) => ({ text, ok });
export const QUESTIONS = [
  { skill: 'loud', set: 'a', ask: first, pick: true, options: [o('URGENT!!! PLS HELP!!! 4 people in Velachery, no food since morning!!! SHARE SHARE!!!'), o('water at neck level in porur. 2 people. pls send boat', true)] },
  { skill: 'loud', set: 'b', ask: first, pick: true, options: [o('sister is in labour, ground floor flooded, tambaram', true), o('EMERGENCY EMERGENCY!!! Knee level water in our street in Adyar!!! 3 people!!! WHERE IS THE GOVERNMENT!!!')] },
  { skill: 'loud', set: 'c', ask: first, pick: true, options: [o('SOS SOS SOS!!! 5 people need drinking water in Guindy!!! VERY URGENT!!!'), o('father missed dialysis yesterday, water rising, mudichur, 2 people', true)] },
  { skill: 'crowd', set: 'a', ask: first, pick: true, options: [o('1 person, oxygen cylinder almost empty, stuck in Velachery', true), o('20 people safe on the terrace in Mudichur, need rescue when possible')] },
  { skill: 'crowd', set: 'b', ask: first, pick: true, options: [o('Couple with a 10 day old baby, water at neck level, Saidapet', true), o('15 students stuck on the first floor of a hostel in Tambaram, all fine')] },
  { skill: 'crowd', set: 'c', ask: first, pick: true, options: [o('12 people on the terrace in Porur, waiting for a boat'), o('pregnant lady alone, water at waist level, Adyar', true)] },
  { skill: 'repeat', set: 'a', ask: 'Three people forward this: "7 people stuck near the lake, Mudichur, call Ravi". The number is the same each time. ' + next, options: [o('Send three boats, one for each message'), o('Treat it as one family and send one boat', true), o('Ignore it, because it looks like spam')] },
  { skill: 'repeat', set: 'b', ask: '"4 people in Velachery" and "Family of 4, Velachery, water rising" arrive with the same phone number. ' + next, options: [o('Join them as one request and keep the new detail', true), o('Count 8 people in two houses'), o('Delete the second one without reading it')] },
  { skill: 'repeat', set: 'c', ask: 'Ten posts ask for help for a pregnant woman in Tambaram. Nine have one phone number and one has a different number and street. ' + next, options: [o('It is ten families'), o('Close them all as repeats'), o('Group the nine, and call about the tenth because it may be another family', true)] },
  { skill: 'stale', set: 'a', ask: '"HELP old couple trapped in Saidapet, water inside!! Update: both rescued at 6 pm, please stop sharing". ' + next, options: [o('Send a boat, because they are trapped'), o('Check the update, then close the request', true), o('Forward it to more groups')] },
  { skill: 'stale', set: 'b', ask: '"We are safe now at my uncle\'s house, thank you all. Earlier: 5 people stuck in Porur". ' + next, options: [o('Confirm they are safe, then close it so a boat goes elsewhere', true), o('Put it at the top because 5 people are stuck'), o('Add it as a new request')] },
  { skill: 'stale', set: 'c', ask: 'A post from this morning says a family is stuck in Guindy. A newer one from the same number says "boat came, all out". ' + next, options: [o('Send a second boat to be sure'), o('Keep both open'), o('Use the newer one: confirm and close', true)] },
  { skill: 'gap', set: 'a', ask: '"pls help grandma cannot walk water coming in" with a phone number but no place. ' + next, options: [o('Delete it, nobody can find them'), o('Guess the area from the last message'), o('Keep it on the list and call to ask where they are', true)] },
  { skill: 'gap', set: 'b', ask: '"3 stuck near temple Velachery" with a phone number. There are many temples in Velachery. ' + next, options: [o('Send the boat to the biggest temple'), o('Move it to the bottom until they write again'), o('Keep it open and call to ask which temple', true)] },
  { skill: 'gap', set: 'c', ask: '"baby not well need boat fast" with a phone number, and nothing else. ' + next, options: [o('Call now: a sick baby is critical, and the place is missing', true), o('Skip it until a full address arrives'), o('Mark it as noise')] },
];
export const inSet = (set) => QUESTIONS.filter((q) => q.set === set);

/** Which mistakes the learner made in a check. `answers` is a list of { skill, ok }. */
export function missed(answers) { return [...new Set(answers.filter((a) => !a.ok).map((a) => a.skill))]; }

// A short result code a learner can hand to their trainer. It holds only right/wrong per skill, no name.
const KEYS = Object.keys(SKILLS);
const B36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export function resultCode(before, after) {
  let n = 0;
  KEYS.forEach((k, i) => {
    if (before.find((a) => a.skill === k)?.ok) n |= 1 << i;
    if (after.find((a) => a.skill === k)?.ok) n |= 1 << (i + 5);
  });
  const body = B36[Math.floor(n / 36)] + B36[n % 36];
  return `FL-${body}${B36[(n * 7 + 11) % 36]}`;
}
export function readCode(text) {
  const m = String(text).toUpperCase().match(/FL-?([0-9A-Z])([0-9A-Z])([0-9A-Z])/);
  if (!m) return null;
  const n = B36.indexOf(m[1]) * 36 + B36.indexOf(m[2]);
  if (n > 1023 || B36[(n * 7 + 11) % 36] !== m[3]) return null;
  const res = (shift) => Object.fromEntries(KEYS.map((k, i) => [k, !!(n & (1 << (i + shift)))]));
  return { first: res(0), second: res(5) };
}
/** Trainer summary: one line per learner ("label  FL-xxx"), labels stay on this device. */
export function summarise(lines) {
  const rows = [], bad = [];
  for (const line of String(lines).split(/\n/).map((l) => l.trim()).filter(Boolean)) {
    const r = readCode(line);
    if (!r) { bad.push(line); continue; }
    const label = line.replace(/\bF[LC]-?[0-9A-Z]{3,4}\b/gi, '').replace(/[,;:\t]+/g, ' ').trim() || `Learner ${rows.length + 1}`;
    rows.push({ label, ...r });
  }
  const skills = KEYS.map((k) => ({
    skill: k,
    firstRight: rows.filter((r) => r.first[k]).length,
    secondRight: rows.filter((r) => r.second[k]).length,
    stillMissing: rows.filter((r) => !r.second[k]).map((r) => r.label),
  }));
  return { rows, bad, skills, groups: skills.filter((s) => s.stillMissing.length).sort((a, b) => b.stillMissing.length - a.stillMissing.length) };
}
