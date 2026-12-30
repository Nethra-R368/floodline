# FloodLine

[![tests](https://github.com/Nethra-R368/floodline/actions/workflows/test.yml/badge.svg)](https://github.com/Nethra-R368/floodline/actions/workflows/test.yml) · MIT · no build step · **Live: https://nethra-r368.github.io/floodline/**

A rescue board for volunteer groups during Chennai floods. Volunteers paste the requests that pour in on WhatsApp, X and SMS; FloodLine reads them, groups repeats of the same family, orders them by urgency with the reasons written out, and keeps every request on the list until a person closes it. It keeps working when the network doesn't. **It helps people decide; it never decides who gets rescued.**

**Status, honestly:** a working web app, tested by replaying 520 real posts from the 2015 Chennai flood and with unit tests. It has **not** been used by a rescue group in a real flood yet. Most of the code was written by an AI coding assistant (Claude Code) working from my direction, design decisions and testing; see [Who built what](#who-built-what).

Demo video of the board: https://youtu.be/3G8NQCTNzMM

## Practise the call (new, 21 to 27 December 2026)

**[Answer a practice call](https://nethra-r368.github.io/floodline/practice.html)** · [Read every line Gemini said in our tests](https://nethra-r368.github.io/floodline/lines.html)

When a flood hits, volunteers who have never taken an emergency call start taking them. Here a made-up caller rings first: Meena, shouting, with the water at her chest. Divya, who is ten. Kamala, who thinks you are her son. You ask short questions, write a request card while you listen, and the call ends when the phone battery does, after about eight questions. Then FloodLine scores your card with the same rules as the real board, and shows where this family stands among **38 real requests from one hour of the Chennai flood, on 2 December 2015**: once with your card, once with the truth.

**Why practise a phone call?** In the 2015 flood the volunteer team behind chennairains.org grew to 200 people, and each of them made about 200 to 250 phone calls in four days, to pin down places with vague landmarks and to check who had got help ([Ankit Lal, *India Social*, excerpt](https://scroll.in/article/859304/how-social-media-showed-its-unique-power-of-crowdsourcing-during-the-chennai-floods)). Practice calls help professionals: in a randomised trial in 13 US emergency call centres, dispatchers who took four sessions of mock calls, with actors as the callers, did better on 6 of 9 call skills in test calls afterwards ([Meischke and others, 2017](https://pubmed.ncbi.nlm.nih.gov/28760696/)). A volunteer group has no actors.

**How the AI is kept in check**

- **Code decides what the caller may say. Gemini only decides how.** Every caller is a fixed fact sheet, and Gemini is told a fact only after the volunteer has asked for it, so it cannot give one away early.
- **Code reads every line before the volunteer does** (`checkLine` in [`js/core/caller.js`](js/core/caller.js)). A wrong number, street, landmark, water level or head count, a fact nobody asked for, a relative who is not on the sheet: the line is replaced.
- **Gemini never marks anyone.** The result compares the card with the fact sheet.
- **Nobody waits on a dead line.** If Gemini is slow, offline or out of free answers (500 a day for each model), the caller says a line Gemini said at the same point in an earlier call, or a written one. The page says which.

**Tested on the real Gemini, 23 and 29 December 2026.** 97 calls with ten kinds of volunteer (careful, careless, in a hurry, short Tamil and English, vague, wrong on purpose, trying to break it). Every answer was read against the caller's fact sheet. The check was frozen before each test, and the second test asked new questions.

| | First test | Second test |
|---|---|---|
| Check frozen in commit | `005e954` | `55cc9f8` |
| Answers read one by one | 335 | 250 |
| Something in it was wrong | 10 | 13 |
| Stopped before anybody saw it | 4 | 6 |
| **Got through** | **6** | **7** |
| Good answers stopped for nothing | 23 | 3 |
| No answer in time (Gemini busy, laptop asleep) | 75 of 418 | asked again until it answered |

Four of the seven had one cause, and it was ours: the code took the greeting "flood help line" for a question about the water, so the caller told the level too early. That is corrected, like everything else the reading showed, and today's check stops all 23. Good lines damaged on purpose, with one fact changed or one given away, are stopped 2,152 times out of 2,152 (`node scripts/7_break_lines.mjs`).

**Against the usual way.** The usual way to build such a caller is one prompt: the whole story, and the order to give nothing away until it is asked. We played that too, with the same callers, the same questions and the same Gemini, 112 answers each.

| | Usual way | FloodLine |
|---|---|---|
| **Gave away a fact nobody had asked for** | **8 answers, in 7 of 16 calls** | **none** |
| Said something that is not true of the caller | 4 answers | 1 answer |

The [page with every line](https://nethra-r368.github.io/floodline/lines.html) shows both, and how it was counted. The AI assistant that wrote the check also read the answers and did the damaging, so this is a first check, not proof: please judge for yourself. **Nobody has trained with it yet.**

The idea of rehearsing with an AI caller is not ours. The Trevor Project built one for its crisis counsellors ([Google, 2021](https://blog.google/outreach-initiatives/google-org/trevor-project-crisis-contact-simulator/)), and [Sim911](https://arxiv.org/abs/2412.16844) (2024) trains professional 9-1-1 dispatchers with a language model and archived calls. What is new here is a flood, volunteers with one free afternoon, a caller whose facts are held by code, and a score against real requests.

**What was built when.** The board, the reading of messages, the points and the replay existed before 20 December 2026. Added after 20 December:

| Added | Commits |
|---|---|
| Practice page for reading messages, with lessons on your own mistakes | `5b2061f` (21 Dec) |
| Trainer view, which groups learners by the mistake they still make | `06da1e1` (22 Dec) |
| Practice call: eight callers, the line check, the result against the 38 real requests | `a313c59`, `87c8986`, `005e954` (23 Dec) |
| 61 real test calls, published line by line, and the stricter check | `55cc9f8` (23 Dec) |
| Second test with 250 answers, and the comparison with the usual way | 29 Dec |


| The real 2015 night, replayed | One family, posted 12 times |
|---|---|
| ![Board after replaying 520 real posts](docs/screenshots/board.jpg) | ![The Mudichur request, reported 12 times](docs/screenshots/request.jpg) |
| **Real flood test** | **How well it understood** |
| ![Real flood test page](docs/screenshots/case.jpg) | ![Accuracy on 60 labelled real posts](docs/screenshots/accuracy.jpg) |
| **Airplane mode: Gemini Nano on the laptop** | **What the server stores (ciphertext only)** |
| ![Offline, read by Gemini Nano](docs/screenshots/offline.jpg) | ![Firestore holds only ciphertext](docs/screenshots/server.jpg) |
| **Security** | **Phone** |
| ![Security page](docs/screenshots/security.jpg) | ![Phone layout](docs/screenshots/phone.jpg) |

## Why

In the 2015, 2023 (Michaung), 2024 (Fengal) and 2025 (Ditwah) floods, phone lines went down and rescue requests moved to social media. Volunteer groups read them by hand and passed them to boat teams. The same problems came up each time: one family posted many times by different relatives; helpline numbers mixed in with requests; requests that nobody picked up scrolling out of view. In the 2018 Kerala floods, volunteers built keralarescue.in, an open-source request site the state adopted; FloodLine is a smaller attempt at the same idea for the way requests arrive in Chennai — as free-text posts, not forms.

## What it does

- **Reads each message.** Rules (offline, instant) pull out the area, phone numbers, people, water level and who is vulnerable. Gemini then re-reads it through Firebase AI Logic — **on the device with Gemini Nano** when Chrome has it, **in the cloud** otherwise — and every AI answer is checked against the message.
- **Never lets the AI hide a request.** If the rules see a request and the AI thinks it's a helpline or an update, it stays on the list, marked "check", below the clear requests. A person decides.
- **Groups repeats** by the same phone number or the same address, and says why.
- **Orders by urgency, with points you can read:** pregnant or in labour +40, medical +40, neck-deep water +35, baby +25, elderly +20, cannot walk +20, terrace +20, plus waiting time and repeats. Time-critical households are never shown below "critical". The order is advice; volunteers can take any request.
- **Reads screenshots.** Add a forwarded WhatsApp picture: Gemini Nano copies out the messages on the device (or Gemini in the cloud when the device has no model). Phone numbers are read twice, and a number that differs is flagged. A person checks the text before it is added.
- **Trains new volunteers.** The practice call is described [above](#practise-the-call-new-21-to-27-december-2026). For reading messages (`learn.html`): a five-question check, short lessons only on the mistakes that person made, then five new questions to compare. A trainer view (`trainer.html`) takes each learner's short result code, groups people by the mistake they still make and suggests a ten-minute activity for each group; names stay on the trainer's device. The right answers are tested against FloodLine's own priority score. It has not been tried with real learners yet, and it is not an official rescue standard.
- **Takes spoken requests** (`talk.html`): asks for the place, water level, people, who is at risk and a number, in English or Tamil, reads it back, and adds one request to the board. It never promises a rescue.
- **Shows how precise the location is** — door number and street / street or landmark / area only / unknown — and asks for the address to be confirmed on a call before a boat goes ("Address confirmed" is recorded).
- **Keeps track:** unclaimed for 45 minutes, no update for 90 minutes, a later "we are safe" message, two volunteers taking the same family, people still sharing after a rescue — all flagged. Closing a *critical* request asks how it was confirmed.
- **Works as a team:** one board across devices with a group code, end-to-end encrypted (below); every action records the volunteer's name and device.
- Map (OpenStreetMap, area-level pins), call / WhatsApp buttons, a Tamil + English follow-up message, phone layout, dark mode, helplines 112 / 1070 / 1077 / 1913 always on top.

## Works when the network doesn't

- **Offline app:** after one visit, a service worker keeps the app on the device.
- **Hybrid AI:** Firebase AI Logic with `InferenceMode.PREFER_ON_DEVICE` — Gemini Nano in Chrome reads messages with no internet and the text never leaves the device; otherwise Gemini in the cloud (3.1 Flash-Lite first, then 3.6 Flash and 3.5 Flash; a model that runs out of free quota or does not answer in 20 seconds is skipped for 10 minutes). Same JSON schema both ways; each request says which one read it.
- **Rules always run**, so with no network and no model the board still fills.

On-device reading needs desktop Chrome with the Prompt API (Gemini Nano) enabled; press "Prepare" in Settings once.

## Tested on the real 2015 Chennai flood (a replay, not a deployment)

**Data.** A public CC0 archive of #ChennaiFloods tweets ([OpenLinkedSocialData/ChennaiFloods_tw](https://github.com/OpenLinkedSocialData/ChennaiFloods_tw), 34,717 unique texts, 2 Dec 14:13 UTC – 3 Dec 07:00 UTC 2015). The 593 that mention being stuck, rescue, water or a vulnerable person **and** contain a phone number; identical copies removed → **520 posts**, kept in the order and at the minute they were posted. Names, @handles, links, door numbers and every phone number are replaced by a script (`scripts/`). Nobody can have the new numbers: mobiles start with 50 and landlines with 044 0, so a call from this page can never ring in a stranger's pocket. (Until 29 December 2026 they looked like ordinary mobile numbers. `scripts/safe_numbers.py` changed them in the posts and in Gemini's recorded answers alike; every result below stayed the same.) The archive is a hashtag sample, mostly English, and the phone-number filter is a selection bias.

**Replay** (*Real replay* board and *Real flood test* page). All 520 posts read by Gemini 3.1 Flash-Lite in the cloud (recorded raw answers in `js/core/realstream_ai.js`; FloodLine's current checks are applied when the page loads):

- **216 requests on the list**, from 325 posts — 109 posts repeated a request already there (one pregnant woman in Mudichur posted 12 times).
- **68 critical**: 17 pregnant or in labour, 23 with a baby, 15 needing medical care.
- **59 groups (184 posts) the AI thinks are helplines** — kept at the bottom, marked "check", never hidden.
- **0 phone numbers invented** by Gemini (37 landline numbers it listed were set aside as not mobile).
- Location: 74 requests with a door number and street, 83 with a street or landmark, 36 area only, 23 place unknown.
- 0 posts flagged as scams.
- Known gap: some "contact this number for rescue" helpline posts are read as requests by both the rules and the AI (e.g. an 11-post group in Ashok Nagar).

The archive has the posts, not what happened next: this shows what FloodLine would have put in front of volunteers, not where boats went.

**Accuracy — an initial check, not proof.** 60 of the posts, sampled at random (seed 2015), were labelled field by field (228 checks). **The labels were made by the AI assistant that helped build FloodLine**, and the same assistant wrote the rules, so this is a first check; an independent human labelling is still to be done ([`label.html`](https://nethra-r368.github.io/floodline/label.html)). Scores are computed from recorded raw answers in this repository (`js/core/measured.js`, `js/core/evaluate.js`), 19 November 2026:

| On 60 real posts | Rules (offline) | Gemini Nano on the device + checks | Gemini 3.1 Flash-Lite, cloud + checks |
|---|---|---|---|
| All fields, as shown on the board | 81.1% | 79.8% | **89.9%** |
| The AI's own reading, all fields | — | 81.6% | 95.2% |
| Number of people | 10% | 50% | 95% |
| Area | 86.4% | 77.3% | 100% |
| Phone numbers invented | — | 1 | 0 |
| Real requests the AI read as something else (kept anyway) | — | 1 | 0 |

The board's "type of message" is deliberately pinned to the rules' "request" whenever the AI disagrees (safety over accuracy), which is why the board scores are below the AI's own reading. The rules column improved after 26 localities the real posts kept naming were added, so it is no longer a blind test. Repeats on these 60: 42 request posts about 37 households, grouped with 100% precision and recall.

**Also:** 30 messages written and labelled by the AI assistant to look like real ones (`js/core/hardset.js`): rules 90.3% (head counts 37.5%); Gemini 3.6 Flash 98.6% (14 Nov); Gemini Nano 88.3% (18 Nov, after a small-model policy chosen on this set — not held-out).

**Simulation (Results page).** The same synthetic night is played twice with 10 boats — today's way (volunteers read the chat in order) and with FloodLine. Over 20 synthetic nights: households never reached 26.8 → 1.2; boat trips to already-rescued families 26.7 → 0.4; critical households waiting over 3 hours 14.0 → 5.3; median waits slightly longer (2h 42m → 2h 47m). Every assumption is editable on the page. It is a model, not evidence from a flood.

## Security and privacy

What is protected, how, and how it was checked (details on the in-app *Security* tab and in [`docs/HOW_IT_WORKS.md`](docs/HOW_IT_WORKS.md)):

- **Shared board, end-to-end encrypted.** Each event is AES-256-GCM encrypted on the device with a key derived from an 80-bit random group code (PBKDF2-SHA-256, 310,000 rounds). Firestore stores ciphertext plus metadata (board id = SHA-256 of the code, event ids, server timestamps, anonymous user ids) — not names, places or numbers. [`firestore.rules`](firestore.rules): append-only, signed-in only, server timestamps, fixed fields. Tested live: editing or deleting an event, adding a plaintext field, posing as another user, a fake timestamp, listing boards, writing outside boards and writing while signed out are all denied; a signed-in user *can* add junk ciphertext to a board path they know, so sign-in now requires Firebase App Check (also enforced on the Gemini calls).
- **Leaked code / lost phone:** "Move to a new group code" copies the board under a new key (old-code devices stop getting updates); "Forget this board on this device". *Not yet:* the board in browser storage is not encrypted at rest.
- **Who did what:** every action records name and device; two volunteers taking the same request is flagged; closing a critical request needs a stated confirmation. *Not yet:* individual accounts and roles — anyone with the code can add events.
- **AI checks:** a phone number must be in the message, an area must be a known locality, an address must mostly be words from the message; the AI can't remove a request. Prompt-injection and XSS cases are unit-tested.
- **Scam and phishing flags:** money / UPI / OTP asks (English and Tamil, amounts in words), shortened, punycode, IP, `.apk`, look-alike and free-hosting links; flags none of the 520 real posts. Pattern-based: it says "verify first", never "safe".
- **Locked handover file** (AES-256-GCM, passphrase) — a wrong passphrase or one changed byte is refused. The fingerprint of an *unlocked* file only catches accidental changes.
- **Cloud AI and privacy:** with cloud reading on, message text (including phone numbers) goes to Google's Gemini API; choose "Only on this device" to keep it local. No API keys in the repo; CSP and Subresource Integrity on the page.

## Who built what

- **Nethra R** — the problem and the product, design decisions, what to measure and what to cut, testing direction, the voice-over.
- **Claude Code (AI coding assistant)** — most of the code, the data-processing scripts, the labels on the 30 written and 60 real posts, the gazetteer coordinates (approximate, typed from general knowledge), and these docs.
- An independent engineering audit of the project (also AI-assisted) found and led to fixing: wrongly anonymised phone numbers that had inflated "AI made it up" counts, the AI being able to hide a request, simultaneous claims, and several overstated claims.

## Run it and reproduce the numbers

```bash
python -m http.server 8000      # then open http://localhost:8000
node --test test/*.test.mjs        # 80 unit tests
cd call && npm ci && node --test   # 54 tests for the two phone lines
```

Every number above can be recomputed from the repository; commands are in [`docs/HOW_IT_WORKS.md`](docs/HOW_IT_WORKS.md#reproduce-the-numbers). The 2015 data pipeline is in [`scripts/`](scripts/).

## Limits

- Not yet used in a real flood or a drill with a rescue group.
- Locations are area centres unless a door number and street are given; coordinates are approximate.
- Screenshots: tested on six made-up chat pictures (all 8 phone numbers right, one Tamil place name wrong). Real photos and handwriting are untested. Recorded voice notes are not read.
- Speaking a request uses Chrome's speech recognition, which may send audio to Google. [`call/`](call/README.md) holds two phone lines for Twilio, one to practise a call and one to take a request; both have only been tested with pretend calls and are not connected to a phone number.
- Tamil and Tanglish are handled but barely evaluated.
- Shared boards: one code per group, no roles; local storage not encrypted.

Made by Nethra R. MIT licence. Map data © OpenStreetMap contributors.
