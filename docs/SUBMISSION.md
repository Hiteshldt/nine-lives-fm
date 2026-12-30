# Submission pack

Deadline: **31 January 2027, 23:59 CET** (1 February, 04:29 in India). The entry can be edited until then.

Nothing has been submitted. The text below describes the finished game. Lines marked **[build]** are only true once that part exists, so check them before pasting.

## Form fields

| Field | Limit | Status |
|---|---|---|
| Title | 80 characters | Draft below |
| Summary | 280 characters | Draft below |
| Cover image | | Ready: [cover.png](cover.png), 16:9 |
| Technologies used | | Draft below |
| PDF deck | 50 MB | To make |
| YouTube link | 5 minutes | To record and upload |
| Playable link | Free, no login | Live: https://nine-lives-fm.vercel.app |
| Public GitHub repo | README covers running it and AI use | Repo created, still private |
| ElevenLabs question | Optional, for its prize | After the audio is made |

### Title

Nine Lives FM: a cat, a pirate radio station and lampposts that listen

### Summary

You're a stray cat running a pirate radio station. Each night you steal one part, dodge a dog in uniform and keep the noise down, because the lampposts are listening. Then you go on air, and an AI news bulletin about what you did changes the next night.

**[build]** the last sentence.

### Long description

The event form doesn't list this field, but the general rules ask for 100 words or more.

Stealth games often leave you guessing why you were caught. Nine Lives FM shows you. Every surface has a loudness, every sprint sends out a ring, and a live dashboard shows which lamppost heard you and who it told. When you're caught, the game lists the noise, the lamppost and the look that gave you away.

You play Tuna, a stray cat with a pirate radio station on a boat in a car park. Over five short nights you steal the parts the station needs, get home and go on air. **[build: nights 2 to 5]**

After each night the game sends a short log of what you did to a server function. A language model writes a radio bulletin about it and picks changes for tomorrow from a fixed list: another dog, a closed street, a broken sensor or a helpful witness. The reply is strict JSON, checked before the game uses it. If the AI is slow, wrong or switched off, hand-written bulletins take over, so the game always works. **[build]**

The rules are plain TypeScript, separate from the graphics, so scripted players can test the balance.

### Technologies

TypeScript, Phaser 4, Vite, Vitest, Zod, Claude Code (Claude Opus 5.6), OpenAI Codex (GPT-6). **[build]** Vercel, ElevenLabs, and the model that writes the bulletins.

## Video: under 3 minutes

| Time | On screen | Voice |
|---|---|---|
| 0:00 | Sprint past a lamppost, red light, message flies to Gravy, chase | "This cat runs a pirate radio station. This lamppost just told on it." |
| 0:15 | Title, then the boat | What the game is, in one sentence |
| 0:30 | A quiet garden run, a pounce, the box with Gravy sniffing beside it | How noise works, with the dashboard in view |
| 1:05 | Knock something over, Gravy leaves, steal the part, run | Using noise on purpose |
| 1:30 | Going on air, the bulletin, then the same street changed | "The AI read what I did. Tomorrow is different because of it." |
| 2:00 | The JSON reply beside the game, then a refused one | Strict JSON, checks, written fallback |
| 2:20 | Scripted players running the street | How it was tested, and which AI tool did what |
| 2:40 | Title and link | "Play it free. Try not to be heard." |

## Deck: six slides

1. Title and one line
2. The problem: stealth games don't say why you failed
3. How noise works, in one picture
4. How the AI changes the next night
5. How it's built and tested
6. AI tools used, link and credits

## Before pressing submit

- [ ] Registered for the event, and in a team (a team of one is fine)
- [ ] Every **[build]** line is true
- [ ] Playable link opens in a private window with no login
- [ ] Played on a real phone and in Safari or Firefox
- [ ] Repo is public and has no keys in it
- [ ] README lists every AI tool, model and asset source
- [ ] Video is on YouTube, not private, under 5 minutes
- [ ] Hitesh has read everything and says yes
