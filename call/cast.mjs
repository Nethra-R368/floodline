// Who is on the line, how they sound, and everything the coach says.
// The coach's words are fixed text and never come from an AI. The callers' small sounds below give nothing away: test/practice-line checks each
// one with the same rule that reads the AI's lines.

/** Voice ids from the ElevenLabs list in Twilio's docs. To try another, put {"coach":"<id>","meena":"<id>"} in VOICES; no code changes. */
export const VOICE = {
  coach: '6ZZR4JY6rOriLSDtV54M', meena: 'Z0ocGS7BSRxFSMhV00nB', selvam: '0FLxgjNYHJnHnNQ3nwk8', divya: 'OUBMjq0LvBjb07bhwD3H', basha: 'ZofX6WAg9ztroizmikb1',
  kamala: 'upqptL1FRsrohjTgQOHf', arun: 'txk8uOzZ0iCh0B9mFSRG', fathima: 'Nda4CxqYPMJ65wadFnhJ', joseph: 'ZhJ5LanYnCmLKQUXvsV7',
};
/** tag: how a line is spoken. wait: a short sound while the answer is on its way. quiet: when you say nothing. low: the battery is almost empty. */
export const CAST = {
  meena: { tag: 'panicked, out of breath', wait: ['Yes, yes...', 'Wait, wait...'], quiet: ['Hello? Hello! Are you there?', 'Please, say something!'], low: 'My battery is going! Quick!' },
  selvam: { tag: 'very calm, polite, elderly', wait: ['Ah, yes...', 'One moment, please...'], quiet: ['Hello? Are you still there?', 'I can wait. It is no problem.'], low: 'I am sorry, my battery is nearly empty.' },
  divya: { tag: 'small girl, unsure', wait: ['Umm...', 'Wait...'], quiet: ['Hello? Is anybody there?', 'Are you still there?'], low: 'The phone is making a beep. It says low battery.' },
  basha: { tag: 'angry, shouting over noise', wait: ['What? What?', 'Listen, listen...'], quiet: ['Hello? Hello! Now they put me on hold!', 'Say something!'], low: 'And now the battery is dying. Wonderful!' },
  kamala: { tag: 'very old, slow, frail', wait: ['Mm? What, kanna?', 'Wait, kanna...'], quiet: ['Suresh? Have you gone, kanna?', 'Hello? It has become so quiet.'], low: 'The phone is beeping, kanna. What does it want?' },
  arun: { tag: 'worried, speaking fast', wait: ['Yes, so...', 'Okay, okay...'], quiet: ['Hello? Can you hear me?', 'Please, are you still there?'], low: 'Sorry, my phone is nearly dead. Quick.' },
  fathima: { tag: 'whispering, tired', wait: ['Shh... yes...', 'One second...'], quiet: ['Hello? Are you there?', 'Please, say something. Softly.'], low: 'My battery is almost gone.' },
  joseph: { tag: 'cheerful, rambling', wait: ['Ah, that, that...', 'Yes, yes, listen...'], quiet: ['Hello? Am I talking to myself now?', 'You have become very quiet, my friend.'], low: 'Ah, now the battery wants to go also!' },
};

export const COACH = {
  greeting: 'FloodLine practice. Somebody in a flood is about to ring you. They are made up, and an A.I. speaks for them, so nobody is in danger. Find out what a boat crew needs, before their battery dies. In a real emergency, hang up and call 112. Say ready when you have a pen.',
  back: (what) => `FloodLine practice. Welcome back. Last time you missed ${what}. The next caller hides exactly that. They are made up, and an A.I. speaks for them. In a real emergency, hang up and call 112. Say ready when you have a pen.`,
  backOther: (what) => `FloodLine practice. Welcome back. Last time you missed ${what}. Listen for it this time. The callers are made up, and an A.I. speaks for them. In a real emergency, hang up and call 112. Say ready when you have a pen.`,
  backGood: 'FloodLine practice. Welcome back. Last time you got all five, so here is somebody new. They are made up, and an A.I. speaks for them. In a real emergency, hang up and call 112. Say ready when you have a pen.',
  forgotten: 'Done. I have forgotten your earlier calls. Say ready for a new caller, or just hang up.',
  notReady: 'Take your time. Say ready, or press any key.',
  how: 'A made-up person rings you. Ask short questions, one at a time. After about eight questions their battery dies. Then you tell me what the boat crew needs to know, and I tell you what you missed. Say ready to begin.',
  realNeed: 'This number is only for practice. Nobody here can send help. If you are in danger, hang up now and call 112. If you want to practise, say ready.',
  isItReal: (name) => `This is practice. ${name} is made up, and an A.I. speaks for them. That question was free. Go on.`,
  dead: 'The line is dead.', hungUp: 'You have hung up.',
  card: 'Now pass it on. I am the boat crew. Where do I go, and what will I find there?',
  askWhere: 'Where do I go?', askArea: 'Which part of the city is that?', askStreet: 'How do I find the house?', askWater: 'How high is the water?',
  askPeople: 'How many people do I bring out?', askRisk: 'Who needs the most care?', askPhone: 'Which number do I call when I am close? You can say it, or type it.',
  askRest: 'I have half of it. What is the rest of the number?',
  readBack: (s) => `Let me read it back. ${s} Is that right?`, fix: 'Tell me what to change.', fixed: (s) => `${s} Is it right now?`,
  next: (more) => `${more ? 'The next caller hides exactly that. ' : ''}Say next for another caller, say why to hear more, or just hang up.`,
  still: 'Say next, or hang up.', bye: 'Good work. Goodbye.', nobody: 'I cannot hear anybody, so I will hang up. Call again any time.', late: 'We have to stop here, so that others can practise too. Call again any time.',
  hint: { area: 'Ask where they are.', street: 'Ask for the street, and something a boat crew can see.', water: 'Ask how high the water is.', people: 'Ask how many people there are.', risk: 'Ask who is ill, pregnant, very old, a baby, or unable to walk.', phone: 'Ask for a number to call back.', done: 'You can hang up. Say goodbye, or press the hash key.' },
};
