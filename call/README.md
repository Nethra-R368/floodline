# FloodLine on a telephone

Two phone lines, both for [Twilio ConversationRelay](https://www.twilio.com/docs/voice/conversationrelay). In both, code makes the decisions and an AI only helps with words.

| | What it does | Started with |
|---|---|---|
| **Practice line** (24 and 30 December 2026) | You are the volunteer. A made-up person in a flood rings you. You find out what a boat crew needs, then tell the boat crew what you learned. | `npm run practice` |
| Request line (19 December 2026) | A person in a flood calls. The line asks for the place, the water, the people and the number, and puts one encrypted request on the board. | `npm start` |

**Status, honestly:** both have run with pretend calls only: 54 automatic tests, a telephone in the terminal that you can use yourself, and whole pretend calls inside Cloudflare's own engine on a laptop (30 December 2026: 3 to 30 milliseconds for each answer, without an AI and without the distance). They have **not been on a real telephone number yet**, so the voices, the delay on a mobile line and speech recognition in a noisy room are untested.

## Try the practice line now, without a phone

```
cd call
npm ci
npm run try
```

Type what you would say. An empty line is silence, `#` hangs up, `*` repeats. It needs no account and no key. Open the address it prints to see the page a trainer would follow.

```
you     Ready
        (ring.wav)
caller  Hello? Hello! Finally somebody! Water has come inside the house. Please, please send a boat!
you     Is everybody okay?
caller  We are scared, just send a boat quickly, please!
...
coach   You have hung up. Now pass it on. I am the boat crew. Where do I go, and what will I find there?
...
coach   You got four of the five things a boat crew needs. On a list of thirty-nine real requests, Meena belongs
        at number two. Your card puts her at number fourteen. Her father missed his dialysis yesterday ...
        You asked "Is everybody okay?". A frightened person does not answer that with a list.
        Name them: ill, pregnant, a baby, very old, cannot walk.
```

## How one answer is made

```mermaid
flowchart LR
  V[Volunteer's phone] <--> T["Twilio ConversationRelay<br/>hears and speaks"]
  T <-->|text over a websocket| L["practice-line.mjs<br/>ring, silence, interruptions, battery, spoken card"]
  L --> C["js/core/caller.js, the same file as the web page<br/>decides which facts may be said now"]
  C -->|only those facts| A["AI words one line"]
  A --> K{"Code reads the line"}
  K -->|nothing added, nothing missing| L
  K -->|a fact too many, a wrong number, or too slow| R["Line from a recorded call, or written in advance"]
  R --> L
  L --> W["watch.html: a trainer follows on a screen"]
```

The AI never sees the caller's secrets, so it cannot give them away. It never marks anyone either: the result comes from the same rules that rank 38 real requests from the 2015 Chennai flood on the FloodLine board.

## What only a phone has

| On a call | What happens here |
|---|---|
| You talk over the caller | Twilio reports the last word that was heard. A fact that had not been said yet was **not told**. You have to ask again, and the result names what you lost. |
| You go quiet | The caller gets frightened, twice. Then the coach gives a hint. Then the line is dead. |
| "Sorry?" | The caller repeats the line, louder. It costs nothing. |
| "Hello?" "Okay." | Free, three times. On a phone these slip out. |
| The AI is slow | After 0.85 seconds the caller says something that gives nothing away ("Wait, wait..."). After 2.6 seconds a recorded line is used. |
| Speech recognition writes "village area" for Velachery | The name counts if the caller had really said it and it sounds the same. You are marked on what you know, not on the recogniser. |
| You call again | "Welcome back. Last time you missed who was at risk. The next caller hides exactly that." It knows your number only in scrambled form. Say "forget me" and it does. |
| You guess | If you pass on something the caller never told you, the coach says so, even when the guess was right: the boat crew would believe it. |
| No keyboard | You tell the boat crew what you learned. The coach reads the card back before it is marked, and you can correct it. A phone number can be said or typed. |
| Someone in **real** trouble dials this number | "My house is flooded, I need help": the coach sends them to 112 at once. |

The caller and the coach have different voices, and each of the eight callers has their own. Both are set up as "languages" in the first answer, so a line can change the voice without a message in between.

## Put it on a Twilio number

You need a Twilio account that has been upgraded (ConversationRelay does not run on a trial) and a number that can take voice calls. In the console under Voice, Settings, Privacy & Security, turn on the AI features that ConversationRelay needs.

**On Cloudflare**, whose free plan never sleeps, remembers people between calls and needs no bank card:

```
cd call
npx wrangler deploy
npx wrangler secret put PUBLIC_URL          # the https address that the first command printed
npx wrangler secret put TWILIO_AUTH_TOKEN   # from the Twilio console
npx wrangler secret put LLM_API_KEY         # optional: a key for the model in wrangler.jsonc. Without it the callers use recorded lines.
```

**Or on any machine with Node** that has an `https` address and keeps a websocket open: set the same names, and `LLM_BASE_URL` and `LLM_MODEL`, then `npm ci && npm run practice`.

On the number, under "A call comes in": Webhook, `https://<your address>/practice`, HTTP POST.

`VOICES` is optional: `{"coach": "<ElevenLabs voice id>", "meena": "..."}`. `MAX_MINUTES` is how long the line may talk in one day, all calls together.

## Call without a phone

`https://<your address>/phone` takes the call in the browser, through [Twilio's Voice library](https://www.twilio.com/docs/voice/sdks/javascript). You talk into the laptop; if you want, you see what the code allows the AI to say while she says it.

It needs a TwiML App in the console whose voice address is `https://<your address>/practice`, and an API key. Then set `PHONE_CODE` (people have to type it), `TWILIO_ACCOUNT_SID`, `TWILIO_KEY_SID`, `TWILIO_KEY_SECRET` and `TWILIO_APP_SID`. If one of them is missing, the page does not exist.

With `/phone?film` the browser offers the recording when the call is over: the caller on the left channel, you on the right, and a list of everything that happened with its time. The recording is made in your browser and stays on your computer.

## Safety and privacy

- Every request and every websocket must carry Twilio's signature. Without it the answer is 403.
- No call is recorded by this server, and no phone number is stored. What a person missed is kept for 30 days under a scrambled number, so that calling again brings the caller who hides exactly that. "Forget me" deletes it at once. With Node it is only in memory, so it is also gone when the program stops.
- The page for trainers opens only with six digits, which the coach reads out when you press star before the call starts. Phone numbers are removed before anything is sent to it, also when they were spoken as words.
- The browser page asks for a code. After ten wrong ones from one address it pauses for an hour. The pass it hands out lasts a quarter of an hour, opens the practice line and nothing else, and the Twilio secret never leaves the server.
- Three calls at once, twelve calls a day per person, and a limit for all calls of a day (45 minutes on Cloudflare, four hours with Node, `MAX_MINUTES` changes it): a lost link cannot run up a bill.
- All callers are made up. Their numbers start with 5, and no Indian mobile number does.

## Files

`practice-line.mjs` one call, without network or clock · `cast.mjs` voices and fixed lines · `practice-host.mjs` Twilio's requests, the calls, the limits, the memory · `practice-server.mjs` the same on Node · `worker.mjs`, `wrangler.jsonc` the same on Cloudflare · `watch.html` the page for trainers and the phone in the browser · `try.mjs` the telephone in the terminal · `sounds/` a ring and a dying line, made for this project · `agent.mjs`, `phrases.mjs`, `server.mjs` the request line · `ai.mjs` the model · `twilio.mjs` signatures and TwiML
