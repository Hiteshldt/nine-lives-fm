# Wrath of Tuna

**An epic about a nap.** The gods stole a cat's sunbeam. He would like it back.

**[Play it in your browser](https://nine-lives-fm.vercel.app)**. Free, no login.

A funny top-down action RPG, made for the [Ultimate AI Game Hackathon](https://starfieldlabs.ai/ai-hackathons/ultimate-ai-game-hackathon). Tuna, a temple cat, fights through the ruins of his home, the underworld and the mountain of the gods. He is narrated the whole way by a Greek chorus that has opinions.

- Three realms, seven kinds of monster and three bosses, each with a way of making a fool of itself
- Four weapons, from a letter opener to the Herring of Truth, four relics and nine gifts to learn
- Three difficulties: House cat, Alley cat, and Lion, technically
- Nine lives. If you stop moving he falls asleep, and that heals him

## Run it

You need Node 22.18 or newer.

```sh
npm install
npm run dev        # then open the address it prints
```

| Command | What it does |
|---|---|
| `npm run dev -- --host` | Also prints an address you can open on a phone on the same Wi-Fi |
| `npm test` | Runs the tests |
| `npm run build` | Type-checks and builds into `dist` |
| `npm run art` | Redraws every picture into `public/art` |

No account, API key or network service is needed to play.

## How to play

| | Keyboard and mouse | Touch |
|---|---|---|
| Walk | WASD or arrows | Left thumb |
| Attack | J, or click towards something | Claw |
| Dodge | Space | Dodge |
| Rage (when the bar is half full) | K, or right-click | Rage |
| Eat a sardine | F | Eat |
| Change weapon | Q | Swap |
| Talk, open, scratch | E | Tap the label |
| Pause, mute | P, M | Buttons |

Everything warns you before it hits. A dodge goes straight through an attack. Scratching posts heal you, fill your tin and save your place.

## How it's built

TypeScript, Phaser 4 and Vite. The rules know nothing about the screen.

```
 keys, mouse, touch ──> src/input ──> InputFrame
                                          │
                                          v
                 src/sim   the rules: 60 steps a second, no Phaser, no DOM
                                          │
                                          v
                             a World, plus a list of events
                                          │
             ┌──────────────┬─────────────┴──┬────────────────┐
             v              v                v                v
         src/game        src/ui          src/audio        sim/deeds
      Phaser: worlds,  HTML: speech,   sound and       what you did, for
      light, effects   bars, menus     music            the Chorus
```

`src/session.ts` connects these and runs the story from title to ending.

**Fights** ([src/sim](src/sim)). Combos, dodges, seven monster behaviours and three bosses are plain functions over plain data. Every number is in [tuning.ts](src/sim/tuning.ts). The same seed and the same buttons always give the same fight.

**The Chorus** ([src/shared/verse.ts](src/shared/verse.ts)). After each realm the Chorus sings about what you really did and names omens that change the next one: more enemies, fog, harder hits, extra fish or faster learning. A verse is strict JSON checked against a schema and a fixed list of omens. Anything unexpected is refused. Today a hand-written version goes through that check, so an AI writer can be added without the game having to trust it.

**Worlds** ([src/content/realms.ts](src/content/realms.ts), [tools/art/ground.ts](tools/art/ground.ts)). Each realm is a short script of ovals and roads. The rules use it as a map, and the art script paints one large picture from the same data.

**Art** ([tools/art](tools/art)). Every picture is drawn by code. There are no image files that didn't come from a script in this repo.

**Balance** ([tools/bot](tools/bot)). A scripted player with adjustable reflexes explores, fights and dodges through the whole story. The tests fail if the easy setting can't be finished with slow reactions, or if any monster strikes without a warning.

## How AI was used

| Tool | Model | What it did |
|---|---|---|
| Claude Code (VS Code extension) | Claude Opus 5.6 | Wrote this version: design, story, code, the scripts that draw the art, sound and music code, tests, and play-testing in Chrome |
| OpenAI Codex | GPT-6 | Redrew the earlier radio game. Tuna's portrait, body, tail and scarf, and the small cat he's based on, come from that work |

Hitesh Gupta wrote the original brief and chose the direction: an ancient, funny, story-based RPG about this cat, with gear, difficulty levels and strong visuals. [AI_LOG.md](AI_LOG.md) has the prompts and what came of them, starting with the first.

No AI runs inside the game yet.

## Credits

The game is new and made for this event. Greek myth is the inspiration. The characters, story, art, maps, sound and music are our own, and nothing is taken from any other game.

It began as *Nine Lives FM*, a stealth game about the same cat, which is kept under the tag `stealth-v1`.

Built with [Phaser](https://phaser.io) (MIT), [Zod](https://zod.dev) (MIT), [Vite](https://vite.dev) (MIT) and [Vitest](https://vitest.dev) (MIT). The font is [Departure Mono](https://departuremono.com) by Helena Zhang (SIL Open Font License 1.1).

## What isn't done yet

- An AI writer for the Chorus. The verses are hand-written templates filled with facts about your run.
- Recorded voices and music. All sound is made in the browser with simple waves.
- Testing on real phones, and in browsers other than Chrome.
- Difficulty tuned by people. So far only scripted players have finished it.
