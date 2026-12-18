# Lanternfall Duel — a three-lane card duel under the festival lights

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/OxSugX/lanternfall-duel-02/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/OxSugX/lanternfall-duel-02/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A complete, original card game for the browser. You and the rival lantern-keeper
duel across three lanes — Ember ▲, Tide ●, Grove ◆ — at a night festival.
Bring the rival from 20 life to 0 before your own lanterns go out.

## How to play

- Click a card in your hand (or press **1–5**), then click a lane (or press **Q / W / E**).
  Spells resolve at once. Energy grows from 3 to 8 as rounds pass; you draw each round.
- Press **End Turn** (Space). The rival plays by the plan it announced at the start of
  the round, then every lane fights left to right: creatures strike the creature
  opposite them — Guards first — or the hero if their lane is open. Damage persists.
- **Affinity:** a creature in its suit's lane gains +1 power (golden frame).
- **Harmony:** two same-suit allies in one lane each gain +1 power.
- **Festival:** creatures in all three lanes deal 2 bonus damage.
- Keywords: **Guard**, **Spark**, **Mend**, **Draw**, **Surge**, **Ward**.
  An empty deck burns 1 life per draw. Three difficulties on the title screen.
- **H** help, **M** mute. Sound is synthesized with WebAudio — no audio files.

The rival's intent banner ("Rival plans: press the Grove Lane") makes its choices
readable, so every round is a decision: block the pressed lane, race the open one,
save a Guard, or burn the rival down with a Firework.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server. The game makes no network requests;
every file it loads lives under `game/`.

## Hand-in program

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22+, standard library only) copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the kit's `buildDossier`.

## Layout

- `game/index.html` — page shell: title, battle, and end screens
- `game/style.css` — festival-night table, card frames, slide/flip/snap motion
- `game/src/cards.js` — suits, the 20-card pool, deck building
- `game/src/engine.js` — state, rules, affinity/harmony/festival, combat
- `game/src/ai.js` — rival intent and play decisions
- `game/src/render.js` — DOM rendering of lanes, hand, HUD, screens, sky
- `game/src/audio.js` — synthesized WebAudio chimes
- `game/src/main.js` — input (mouse + keyboard), turn sequencing, demo states
- `screenshots/` — four real renders: battle cover, title, victory, defeat
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
