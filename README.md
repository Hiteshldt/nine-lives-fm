# Nine Lives FM

![Tuna and a pocket radio above Lantern Street](docs/cover.png)

You are a stray cat running a pirate radio station from a boat in a car park. The lampposts are listening. Steal a part, get back, go on air.

A top-down stealth game for the browser, made for the [Ultimate AI Game Hackathon](https://starfieldlabs.ai/ai-hackathons/ultimate-ai-game-hackathon).

**[Play it in your browser](https://nine-lives-fm.vercel.app)**. Free, no login.

**Status: early version.** One night of five is playable. See [what isn't done](#what-isnt-done-yet).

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
| `npm run preview` | Serves the build |
| `npm run art` | Rebuilds the game art in `public/art` and the cover and sprite preview in `docs` |

No account, API key or network service is needed to play.

## How to play

| | Keyboard | Touch |
|---|---|---|
| Walk | WASD or arrows | Push the stick |
| Sprint (loud) | Shift | Push the stick into its outer ring |
| Pounce over fences | Space | Pounce |
| Hide, push, steal | E | Paw |
| Restart, pause, mute | R, P, M | Buttons |

Press **Start game** or Enter. Adding `?play` to the URL opens the dock directly and holds the clock until your first move.

Follow the gold chevrons to the right. Take the street or face a hedge or fence and look for a green landing ring before you jump. Boxes with paw prints are hiding spots. Keep clear of Gravy’s torch beam. At Volta & Sons, press E near the gold aerial on the red TV and stand still until the bar fills. The chevrons point back to the boat once you have the aerial.

![Tuna hiding and walking, Gravy on patrol, and the gold aerial on its TV](docs/cast.png)

When you sprint, a ring shows how far the noise carries. If it reaches a lamppost for long enough, the lamppost messages Gravy, the night dog. The HUSHNET display shows what each lamppost hears and what Gravy is doing about it. If he catches you, the game tells you which noise gave you away.

## How it's built

TypeScript, Phaser 4 and Vite. The rules know nothing about the screen.

```
 keys, touch ──> src/input ──> InputFrame
                                   │
                                   v
              src/sim   the rules: 60 steps a second, no Phaser, no DOM
                                   │
                                   v
                      a World, plus a list of events
                                   │
          ┌───────────────┬────────┴───────┬───────────────┐
          v               v                v               v
      src/game         src/ui          src/audio      sim/nightLog
   Phaser: street,  HTML: dashboard,   sounds       what happened, for
   light, effects   captions, menus                 the radio bulletin
```

`src/session.ts` connects these and runs the night from title to broadcast.

**Noise** ([src/sim/noise.ts](src/sim/noise.ts), [src/sim/ear.ts](src/sim/ear.ts)). Every surface has a loudness in decibels. Sound loses 6 dB each time the distance doubles, 10 dB for a building in the way and 3 dB for a fence. Lampposts and Gravy use the same listening code with different settings. The ring on screen is computed from the same maths, and a test checks that it agrees with the lampposts at over 3,000 points on the map.

**Movement** ([src/sim/grid.ts](src/sim/grid.ts), [src/sim/cat.ts](src/sim/cat.ts)). Walls, fences and the TV stacks use the tile map. Street furniture uses circles and rounded segments shared by the walking, pouncing and dog pathfinding code. Characters and scenery draw in order of their positions on the ground. The [obstacle tests](tests/obstacles.test.ts) cover the sign, the garden props, hiding, landing and the dock path.

**Gravy** ([src/sim/dog.ts](src/sim/dog.ts)). He patrols, stares, investigates, chases, searches and guards. His torch beam is drawn from the same ray casting he sees with, so the lit area is exactly what he can see. He remembers why he's after you, and the "How it happened" list reads that back.

**Bulletins** ([src/shared/bulletin.ts](src/shared/bulletin.ts)). After each night the host reads the news and announces a change for tomorrow. Bulletins are strict JSON checked against a schema and a list of allowed changes. Anything unexpected is refused. The hand-written bulletin goes through the same check that AI ones will.

**Light** ([src/game/lighting.ts](src/game/lighting.ts)). A small light map at game-pixel size is multiplied over the street.

**Art** ([tools/art](tools/art)). The TypeScript art generator draws the characters, handmade lettering, scenery and light textures. Phaser uses a packed sprite atlas, tiles and a transparent street layer. [Street lighting](src/game/streetLights.ts) adds reflected shop lights, hanging lanterns and drifting petals. Decorative lanterns have no sensors.

**Opening** ([src/ui/rooftop.ts](src/ui/rooftop.ts)). A low-resolution canvas layers the skyline, rooftop, receiver and animated character. It reframes the scene for portrait screens and respects reduced motion. The simulation starts when you press play. The opening stops animating when it leaves the screen.

**Balance** ([src/sim/tuning.ts](src/sim/tuning.ts), [tools/bot](tools/bot)). All the numbers are in one file. Scripted players try each route from 45 starting moments, and the tests fail if sprinting everywhere works as well as being quiet.

## How AI was used

| Tool | Model | What it did |
|---|---|---|
| Claude Code (VS Code extension) | Claude Opus 5.6 | Read the event rules, planned, wrote the code, the scripts that draw the art, the placeholder sounds, the text and the tests, and play-tested in Chrome |
| OpenAI Codex | GPT-6 | Reviewed the brief and event, drew the title and gameplay art in TypeScript, animated the characters, built the lighting, interface and jump guidance, fixed collisions and drawing order, added sprite and movement tests and played the game in the browser |

Hitesh Gupta wrote the brief and directed the visual redesign. The original brief covers the idea, the rules, the look and the limits. [AI_LOG.md](AI_LOG.md) has the prompts and what came of them, starting with the first.

No AI runs inside the game yet. That's the next stage.

## Credits

The game is new and made for this event. It uses no code or art from earlier projects or other games. All sprites and sounds come from the code in this repo.

Built with [Phaser](https://phaser.io) (MIT), [Zod](https://zod.dev) (MIT), [Vite](https://vite.dev) (MIT) and [Vitest](https://vitest.dev) (MIT). The font is [Departure Mono](https://departuremono.com) by Helena Zhang (SIL Open Font License 1.1).

## What isn't done yet

- Nights 2 to 5. Winning replays night 1 with the announced change.
- AI bulletins and the server function. There is one hand-written bulletin.
- Three of the four kinds of change. Only "broken sensor" affects the game.
- Final sound. There is no music or recorded voice, only placeholder effects.
- Hardware testing on phones and tablets. The responsive layouts have been checked in a desktop browser at phone, tablet and desktop viewport sizes.
