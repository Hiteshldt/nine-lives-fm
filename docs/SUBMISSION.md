# Submission pack

Deadline: **31 January 2027, 23:59 CET** (1 February, 04:29 in India). The entry can be edited until then.

Nothing has been submitted. Lines marked **[build]** are only true once that part exists, so check them before pasting.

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

Wrath of Tuna: an epic about a nap

### Summary

The gods stole a cat's sunbeam. He wants it back. A funny action RPG in your browser: fight sulking pots, a lost Minotaur and a god who is up past his bedtime, armed with a letter opener and the Herring of Truth, while a Greek chorus narrates every mistake.

### Long description

The event form doesn't list this field, but the general rules ask for 100 words or more.

Epics are usually about honour. This one is about a nap. Tuna is a temple cat who has slept in the same sunbeam for nine years. One morning the gods take it to use as a reading light, and he goes to get it back.

Wrath of Tuna is a top-down action RPG that runs in a browser tab. You fight through three hand-designed realms with combos, dodges and four very different weapons, choose gifts as you level up, and meet three bosses who each defeat themselves a little. There are three difficulties, and every attack gives a fair warning.

A Greek chorus narrates throughout. After each realm it sings about what you actually did, from how you died to how many vases you broke, and names omens that change the next realm. **[build]** An AI model writes those verses from a short log of your run. Its reply is strict JSON, checked before the game uses it, with hand-written verses if anything goes wrong.

Every picture, sound and tune is made by code in the repo. A scripted player finishes the whole story in the tests, so we know it can be won.

### Technologies

TypeScript, Phaser 4, Vite, Vitest, Zod, Vercel, Claude Code (Claude Opus 5.6), OpenAI Codex (GPT-6). **[build]** ElevenLabs, and the model that writes the verses.

## Video: under 3 minutes

| Time | On screen | Voice |
|---|---|---|
| 0:00 | Tuna asleep in the sunbeam, then a boss fight at full tilt | "This is a cat who has been woken up." |
| 0:12 | Title and the Chorus's first lines | The story in one sentence |
| 0:30 | Combos, dodging through a slam, the Herring, a Catnado | How fighting feels |
| 1:00 | Terry finds the wall. The three heads argue | Bosses that beat themselves |
| 1:30 | The Chorus's verse, then the next realm changed by its omen | "It noticed what I did. The next chapter is different because of it." |
| 1:55 | The art script, then the world it painted | Every picture is code |
| 2:15 | The scripted player finishing the game at high speed | How it was tested, and which AI tool did what |
| 2:40 | Title and link | "Play it free. Mind the vases." |

## Deck: six slides

1. Title and one line
2. The joke, and why it works as a game
3. Fighting: warnings, dodges, weapons
4. The Chorus: what you did, checked JSON, omens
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
