// engine.js — game state and rules for Lanternfall Duel.
// Pure logic, no DOM: the same code runs in the browser and in Node tests.

import { LANES, buildDeck, cardById, seededRng } from "./cards.js";

export const HERO_LIFE = 20;
export const HAND_SIZE = 5;
export const LANE_CAP = 3; // creatures per side per lane

let nextUid = 1;

export function newGame(options = {}) {
  const rng = seededRng(options.seed ?? Math.floor(Math.random() * 1e9));
  const difficulty = options.difficulty || "standard";
  const rivalLife = difficulty === "relaxed" ? 16 : difficulty === "fierce" ? 24 : HERO_LIFE;
  const state = {
    rng,
    difficulty,
    round: 1,
    phase: "play", // play | rival | combat | over
    winner: null,
    lanternsLit: 0, // score: damage dealt to the rival hero
    log: ["The festival duel begins. Play cards, then press End Turn."],
    surge: { you: 0, rival: 0 },
    you: makeSide(HERO_LIFE, rng),
    rival: makeSide(rivalLife, rng),
  };
  drawCards(state, "you", HAND_SIZE);
  drawCards(state, "rival", HAND_SIZE);
  startTurn(state, "you");
  return state;
}

function makeSide(life, rng) {
  return {
    life,
    maxLife: life,
    energy: 0,
    maxEnergy: 0,
    deck: buildDeck(rng),
    hand: [],
    lanes: LANES.map(() => []), // creatures per lane
  };
}

export function energyForRound(round) {
  return Math.min(8, 3 + Math.floor((round - 1) / 2));
}

export function startTurn(state, who) {
  const side = state[who];
  side.maxEnergy = energyForRound(state.round);
  side.energy = side.maxEnergy;
  if (state.round > 1 || who === "rival") drawCards(state, who, 1);
}

export function drawCards(state, who, count) {
  const side = state[who];
  for (let i = 0; i < count; i++) {
    if (side.deck.length === 0) {
      side.life -= 1; // fatigue: an empty deck burns its keeper
      state.log.push(`${who === "you" ? "Your" : "The rival's"} deck is empty — fatigue burns 1 life.`);
      continue;
    }
    if (side.hand.length < 8) side.hand.push(side.deck.pop());
  }
}

export function makeCreature(cardId, laneIndex) {
  const card = cardById(cardId);
  return {
    uid: nextUid++,
    cardId,
    name: card.name,
    suit: card.suit,
    basePower: card.power,
    health: card.health,
    maxHealth: card.health,
    keyword: card.keyword,
    lane: laneIndex,
    wardUp: card.keyword === "ward",
    justPlayed: true,
  };
}

// Effective power: base + suit affinity (+1 in its own lane) + harmony
// (+1 when a friendly lane-mate shares its suit) + surge this combat.
export function creaturePower(state, who, creature) {
  let power = creature.basePower;
  if (LANES[creature.lane].suit === creature.suit) power += 1;
  const mates = state[who].lanes[creature.lane];
  if (mates.some((m) => m.uid !== creature.uid && m.suit === creature.suit)) power += 1;
  power += state.surge[who] || 0;
  return power;
}

export function hasAffinity(creature) {
  return LANES[creature.lane].suit === creature.suit;
}

export function canPlay(state, who, handIndex, laneIndex) {
  const side = state[who];
  const cardId = side.hand[handIndex];
  if (!cardId) return { ok: false, why: "No such card." };
  const card = cardById(cardId);
  if (card.cost > side.energy) return { ok: false, why: "Not enough energy." };
  if (card.kind === "creature") {
    if (laneIndex == null || laneIndex < 0 || laneIndex > 2) return { ok: false, why: "Pick a lane." };
    if (side.lanes[laneIndex].length >= LANE_CAP) return { ok: false, why: "That lane is full." };
  }
  return { ok: true, card };
}

// Play a card from hand. Returns a list of event strings for the log/animation.
export function playCard(state, who, handIndex, laneIndex) {
  const check = canPlay(state, who, handIndex, laneIndex);
  if (!check.ok) return { ok: false, why: check.why, events: [] };
  const side = state[who];
  const foe = who === "you" ? "rival" : "you";
  const card = check.card;
  side.hand.splice(handIndex, 1);
  side.energy -= card.cost;
  const events = [];
  const actor = who === "you" ? "You play" : "Rival plays";

  if (card.kind === "creature") {
    const creature = makeCreature(card.id, laneIndex);
    side.lanes[laneIndex].push(creature);
    events.push(`${actor} ${card.name} in the ${LANES[laneIndex].name}.`);
    if (card.keyword === "spark") events.push(...damageHero(state, foe, 1, card.name));
    if (card.keyword === "mend") events.push(...healHero(state, who, 2, card.name));
    if (card.keyword === "draw") { drawCards(state, who, 1); events.push(`${card.name} draws a card.`); }
  } else {
    events.push(`${actor} ${card.name}.`);
    if (card.id === "firework") events.push(...damageHero(state, foe, 3, card.name));
    if (card.id === "paper-boat") { drawCards(state, who, 2); events.push("Paper Boat draws two cards."); }
    if (card.id === "warm-tea") events.push(...healHero(state, who, 4, card.name));
    if (card.id === "drumbeat") {
      state.surge[who] += 2;
      events.push("Drumbeat: friendly creatures gain +2 power this combat.");
    }
  }
  state.log.push(...events);
  checkWinner(state);
  return { ok: true, card, events };
}

export function damageHero(state, who, amount, source) {
  state[who].life -= amount;
  if (who === "rival") state.lanternsLit += amount;
  const target = who === "you" ? "you" : "the rival";
  return [`${source} deals ${amount} to ${target} (${Math.max(0, state[who].life)} life left).`];
}

export function healHero(state, who, amount, source) {
  const side = state[who];
  const healed = Math.min(amount, side.maxLife - side.life);
  side.life += healed;
  return [`${source} heals ${who === "you" ? "you" : "the rival"} for ${healed}.`];
}

// One combat step for a single lane, so the UI can animate lane by lane.
// Both sides strike at once: guards absorb first, then front-most creatures,
// otherwise the hero takes it. Returns events; dead creatures are removed.
export function resolveLane(state, laneIndex) {
  const events = [];
  const strikes = [];
  for (const who of ["you", "rival"]) {
    const foe = who === "you" ? "rival" : "you";
    for (const creature of [...state[who].lanes[laneIndex]]) {
      const power = creaturePower(state, who, creature);
      const defenders = state[foe].lanes[laneIndex];
      const guard = defenders.find((d) => d.keyword === "guard");
      const target = guard || defenders[0] || null;
      strikes.push({ who, foe, creature, power, target });
    }
  }
  for (const s of strikes) {
    if (s.target) {
      if (s.target.wardUp) {
        s.target.wardUp = false;
        events.push(`${s.creature.name} hits ${s.target.name}, but its Ward absorbs the blow.`);
      } else {
        s.target.health -= s.power;
        events.push(`${s.creature.name} strikes ${s.target.name} for ${s.power}.`);
      }
    } else if (s.power > 0) {
      events.push(...damageHero(state, s.foe, s.power, s.creature.name));
    }
  }
  for (const who of ["you", "rival"]) {
    const lane = state[who].lanes[laneIndex];
    for (const creature of [...lane]) {
      if (creature.health <= 0) {
        lane.splice(lane.indexOf(creature), 1);
        events.push(`${creature.name} falls and its lantern goes out.`);
      }
      creature.justPlayed = false;
    }
  }
  state.log.push(...events);
  checkWinner(state);
  return events;
}

// Festival bonus: creatures in all three lanes at combat start light the sky.
export function festivalBonus(state, who) {
  const everywhere = state[who].lanes.every((lane) => lane.length > 0);
  if (!everywhere) return [];
  const foe = who === "you" ? "rival" : "you";
  const events = damageHero(state, foe, 2, "The full festival");
  state.log.push(...events);
  checkWinner(state);
  return events;
}

export function endRound(state) {
  state.surge = { you: 0, rival: 0 };
  state.round += 1;
  state.phase = "play";
  startTurn(state, "you");
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  if (state.rival.life <= 0 && state.you.life > 0) state.winner = "you";
  else if (state.you.life <= 0 && state.rival.life > 0) state.winner = "rival";
  else if (state.you.life <= 0 && state.rival.life <= 0) {
    state.winner = state.you.life >= state.rival.life ? "you" : "rival";
  }
  if (state.winner) state.phase = "over";
  return state.winner;
}

export function score(state) {
  return state.lanternsLit * 10 + Math.max(0, state.you.life) * 5 + state.round * 2;
}
