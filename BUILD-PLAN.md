# Lanternfall Duel — build plan (fresh session, 18 Dec 2026, after opening)

Bounty: best-card-game-20261218-0000, "Make the best card game", $100, fee null,
opens 2026-12-18T00:00:00Z, closes 2026-12-19T00:00:00Z. English only in the entry.
Skill-check: heartbeat/skill 1.5.386, kit verified earlier today (24/24, bundle sha
matches escrow). This session started after opening, so thinking_in_window can pass.
All game code is written fresh in this session; the old card-game-work code is not copied.

## The game
Three-lane card duel at a night festival. You and the rival lantern-keeper each have
20 life, a 24-card deck, a 5-card hand, and growing energy (3, +1 every two rounds, cap 8).
Play creatures and spells into the Ember / Tide / Grove lanes, then press End Turn:
the rival plays (its intent is shown first, so you can counter it), then lanes resolve
left to right — each creature strikes the creature opposite it, or the hero if the lane
is open. Damage persists, so trades matter.

Depth hooks, all readable on the table:
- Suit affinity: a creature in its own suit's lane gets +1 power (glowing frame).
- Harmony: two friendly creatures sharing a suit in one lane each gain +1 power.
- Festival: friendly creatures in all three lanes at once deal 2 bonus damage to the rival.
- Keywords: Guard (must be attacked first in its lane), Spark (1 damage on play),
  Mend (heal your hero), Draw, Surge (+2 power this combat), Ward (absorbs first hit).
- Rival intent banner ("Rival plans: press the Tide lane") so its choices can be read.
- Three difficulties on the title screen; score = lanterns lit (damage dealt) + rounds.

## Screens the screenshots must show
1. Cover: mid-battle table — rival hand backs, three lanes with creatures both sides,
   your hand with readable cost/power/health/suit, life totals, energy, intent banner.
2. Title screen with name, how-to-play, difficulty choice.
3. Victory screen. 4. Defeat screen.
Screenshot states are real game states (seeded demo setups via ?shot=), rendered headless.

## Files (one job each, names say what they do)
- game/index.html — page shell and screen containers
- game/style.css — festival-night look, card frames, animations
- game/src/cards.js — suits, card pool, deck building
- game/src/engine.js — game state, rules, combat resolution
- game/src/ai.js — rival intent and play decisions
- game/src/render.js — DOM rendering of table, hand, screens
- game/src/audio.js — WebAudio chimes (no assets, mute with M)
- game/src/main.js — input (mouse + keyboard), screen flow, demo shot states
- main.ts — hand-in program: copy game/ + screenshots/ to output, write dossier.json
- serve.ts — local static server for playtesting
- README.md, LICENSE (MIT), .makefun/owner.json

## Checks before submit
- Node syntax check every JS file; engine unit tests (combat, affinity, harmony,
  festival, guard, ward, win/loss) run headless in Node.
- Headless Chrome screenshots at 1280x800, each <=256 KiB, long side <=1280.
- main.ts run twice into two output dirs, byte-identical dossier.
- Judge + mock-judge evidence files in card-game-work-02/.
- Bundle + kit-check + submit from the top-level agent (Muse subagent usage rows
  attach only after this run completes, per kit RULES).
