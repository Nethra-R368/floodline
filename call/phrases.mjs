// Everything the line says. Questions are fixed text, so the line can never promise a rescue.
// TODO(Nethra): check the Tamil wording with a native speaker before any real call.
export const PHRASES = {
  en: {
    place: 'Where are you? Tell me the area, and the street or a landmark.',
    placeAgain: 'I could not recognise the area. Say the area name once more, slowly, or a big landmark near you.',
    water: 'How high is the water? Knee, waist, neck, or are you on an upper floor or terrace?',
    people: 'How many people are with you?',
    vulnerable: 'Is anyone pregnant, ill, very old, a baby, or unable to walk?',
    phone: 'Which mobile number should volunteers call? You can say it, or type the ten digits on your keypad.',
    phoneAgain: 'I did not get ten digits. Please type the number on your keypad.',
    confirm: (s) => `Let me read it back. ${s} Is that right?`,
    fix: 'Tell me what to correct.',
    done: 'Your request is on the volunteers’ list. I cannot promise when someone will come. If the water rises or someone’s life is in danger, call 112 now. Keep your phone charged.',
    bye: 'It is on the list. Call 112 if you are in danger. Goodbye.',
    silentSave: 'I have saved what you told me.',
  },
  ta: {
    place: 'நீங்கள் எங்கே இருக்கிறீர்கள்? பகுதியின் பெயரும், தெரு அல்லது அருகிலுள்ள அடையாளமும் சொல்லுங்கள்.',
    placeAgain: 'பகுதி புரியவில்லை. பகுதியின் பெயரை மெதுவாக மீண்டும் சொல்லுங்கள்.',
    water: 'தண்ணீர் எவ்வளவு உயரம்? முழங்கால், இடுப்பு, கழுத்து, அல்லது மாடியில் இருக்கிறீர்களா?',
    people: 'உங்களுடன் எத்தனை பேர் இருக்கிறார்கள்?',
    vulnerable: 'கர்ப்பிணி, நோயாளி, முதியவர், குழந்தை, அல்லது நடக்க முடியாதவர் யாராவது இருக்கிறார்களா?',
    phone: 'தன்னார்வலர்கள் எந்த எண்ணை அழைக்க வேண்டும்? எண்ணைச் சொல்லுங்கள் அல்லது பத்து இலக்கங்களை அழுத்துங்கள்.',
    phoneAgain: 'பத்து இலக்கங்கள் கிடைக்கவில்லை. எண்ணை அழுத்துங்கள்.',
    confirm: (s) => `நான் மீண்டும் சொல்கிறேன். ${s} சரியா?`,
    fix: 'எதை மாற்ற வேண்டும் என்று சொல்லுங்கள்.',
    done: 'உங்கள் கோரிக்கை தன்னார்வலர்களின் பட்டியலில் உள்ளது. எப்போது வருவார்கள் என்று என்னால் உறுதி சொல்ல முடியாது. உயிருக்கு ஆபத்து என்றால் உடனே 112 அழையுங்கள்.',
    bye: 'பட்டியலில் உள்ளது. ஆபத்து என்றால் 112 அழையுங்கள்.',
    silentSave: 'நீங்கள் சொன்னதை பதிவு செய்துவிட்டேன்.',
  },
};
export const GREETING = 'This is FloodLine, an automatic line run for flood volunteers. It is not an emergency service. If your life is in danger, hang up and call 112. தமிழுக்கு ஒன்றை அழுத்தவும். For Tamil, press 1. Where are you?';
const W = { en: { knee: 'Water at knee level.', waist: 'Water at waist level.', neck: 'Water at neck level.', roof: 'You are on an upper floor or terrace.' },
  ta: { knee: 'தண்ணீர் முழங்கால் வரை.', waist: 'தண்ணீர் இடுப்பு வரை.', neck: 'தண்ணீர் கழுத்து வரை.', roof: 'மாடியில் இருக்கிறீர்கள்.' } };
const V = { en: { pregnant: 'someone pregnant', medical: 'someone ill', infant: 'a baby', elderly: 'an elderly person', disabled: 'someone who cannot walk' },
  ta: { pregnant: 'கர்ப்பிணி', medical: 'நோயாளி', infant: 'குழந்தை', elderly: 'முதியவர்', disabled: 'நடக்க முடியாதவர்' } };
export function readBack(s, lang) {
  const digits = (s.phone || '').split('').join(' ');
  const who = s.vulnerable.map((v) => V[lang][v]).join(', ');
  return (lang === 'ta'
    ? [`இடம்: ${[s.address, s.areaName].filter(Boolean).join(', ')}.`, s.people && `${s.people} பேர்.`, who && `${who}.`, s.water && W.ta[s.water], digits && `எண்: ${digits}.`]
    : [`Place: ${[s.address, s.areaName].filter(Boolean).join(', ')}.`, s.people && `${s.people} ${s.people === 1 ? 'person' : 'people'}.`, who && `With ${who}.`, s.water && W.en[s.water], digits && `Number: ${digits}.`]
  ).filter(Boolean).join(' ');
}
