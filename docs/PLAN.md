# Nine Lives FM: plan

**In one line:** you are a stray cat running a pirate radio station from a boat in a car park. The lampposts are listening. Steal a part, get back, go on air.

## The world

Much Hushing banned noise after 9 p.m. Its lampposts carry noise sensors on a council network called HUSHNET. When one hears you, it messages Gravy, a dog in a hi-vis vest. The radio host is Tuna, the cat, who reports on the thefts as if someone else did them.

## The loop (about two minutes a night, five nights)

Pick a job → sneak out → grab the part → escape → go on air → hear what changes tomorrow.

| Night | Part | From |
|---|---|---|
| 1 | Aerial | Volta & Sons, TV repairs |
| 2 | Microphone | Karaoke night at the community hall |
| 3 | Valve | The one-room radio museum |
| 4 | Battery | The milk float |
| 5 | ON AIR sign | Town FM, the official station |

## What could sink it, so it comes first

Is sneaking fun, and can you always tell why you were caught? Stage 1 builds only that.

## Stages

| | Stage 1 | Stage 2 |
|---|---|---|
| Play | One street, one job, one dog, all cat moves, win and lose screens | Five nights, balance pass with test bots |
| AI | One written bulletin, passed through the real JSON validator | Live bulletins from a server function, spending cap, written fallbacks |
| Art and sound | Code-drawn first pass, placeholder sounds made in the browser | Final art, ElevenLabs voice, effects and music |

## Structure

- `src/sim`: the rules in plain TypeScript. No Phaser, no DOM. Fixed 60 steps a second, so tests and bots can play without a screen.
- `src/game`: Phaser draws what the rules say happened.
- `src/ui`: HTML for the dashboard, captions, menus and touch controls.
- `src/shared`: the bulletin schema. The game and the server use the same file.
- `tools/art`: scripts that draw every sprite.

## Event requirements (checked 29 December 2026)

Deadline: 31 January 2027, 23:59 CET, which is 1 February, 04:29 in India.

Required: title (80 characters), summary (280), cover image, technologies used, PDF deck (50 MB), **YouTube link** (up to 5 minutes), playable link free for judges, public GitHub repo with a README covering how to run it and how AI was used.

For the separate ElevenLabs prize: answer the ElevenLabs question in the form, and mention it in the README and the video.

Scored on gameplay, use of AI, technical execution, and architecture and code.

## Stage 1 art direction, 30 December

Open on Tuna above Lantern Street, listening for a signal. Draw the night skyline, transmitter, rooftop receiver, cat and lettering in the local pixel pipeline so the art is editable, original and works offline. Let the player start the job in one press. Keep controls available on demand and give the cat room to move on phones.

Bring the same palette and lighting down to street level. Keep the sensor traces, make alerts easier to see, and move help away from Tuna. Preserve the simulation and the validated bulletin. Check desktop, portrait and landscape layouts, keyboard play, a retry and the return to air. Run the existing tests and production build before sharing the local link. Pause here for Hitesh's feedback.

## Road to submission, planned 30 December

Each step ends with something playable. Later steps can be cut without breaking the entry.

1. **Put it online.** Local git history, then a Vercel link, then play it on a real phone.
2. **AI bulletins.** Server function, strict JSON, rate limit, daily spending cap, written fallbacks. "Use of AI" is one of the four criteria and the game has none inside it yet, so this comes before more nights.
3. **All four changes** (extra dog, closed street, broken sensor, helpful witness), on the existing street.
4. **Nights 2 to 5.** Reuse Lantern Street with new jobs, routes and hazards first. New streets only if there is time.
5. **Sound.** Script and credit estimate for approval, then ElevenLabs voice, effects and music.
6. **Balance and bug pass** with scripted players, real people and a second browser.
7. **Submission pack.** Video, deck, public repo and form text, in [SUBMISSION.md](SUBMISSION.md).

Target: a complete entry in the form by 24 January, then a week for fixes. If time runs short, three good nights beat five thin ones.
