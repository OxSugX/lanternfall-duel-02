// ai.js — the rival lantern-keeper: a readable intent, then plays that match it.
// The intent banner tells the player what is coming, so every rival turn can
// be countered: block the pressed lane, race the open one, or save a Guard.

import { LANES, cardById } from "./cards.js";
import { canPlay, playCard, startTurn } from "./engine.js";

// Decide this round's intent from the board, before the player commits.
export function rivalIntent(state) {
  const open = LANES.map((lane, i) => ({
    i,
    name: lane.name,
    yours: state.you.lanes[i].length,
    theirs: state.rival.lanes[i].length,
  }));
  const pressable = open.filter((l) => l.yours === 0 && l.theirs < 3);
  if (pressable.length && state.round >= 2) {
    const lane = pressable.sort((a, b) => b.theirs - a.theirs)[0];
    return { kind: "press", lane: lane.i, text: `Rival plans: press the open ${lane.name}` };
  }
  const threatened = open.filter((l) => l.yours > l.theirs);
  if (threatened.length) {
    const lane = threatened.sort((a, b) => b.yours - a.yours)[0];
    return { kind: "defend", lane: lane.i, text: `Rival plans: defend the ${lane.name}` };
  }
  return { kind: "build", lane: null, text: "Rival plans: build up its lanes" };
}

// Score one possible play; higher is better for the rival.
function scorePlay(state, card, laneIndex, intent) {
  let score = card.power * 2 + card.health;
  if (card.kind === "creature") {
    if (LANES[laneIndex].suit === card.suit) score += 3; // affinity
    const mates = state.rival.lanes[laneIndex];
    if (mates.some((m) => m.suit === card.suit)) score += 2; // harmony
    if (state.you.lanes[laneIndex].length === 0) score += 2; // open lane = hero damage
    if (intent.lane === laneIndex) score += 4; // follow the announced plan
    if (card.keyword === "guard" && state.you.lanes[laneIndex].length > 0) score += 2;
  } else {
    if (card.id === "firework") score = state.you.life <= 6 ? 30 : 6;
    if (card.id === "warm-tea") score = state.rival.life <= 8 ? 18 : 1;
    if (card.id === "paper-boat") score = state.rival.hand.length <= 3 ? 10 : 3;
    if (card.id === "drumbeat") {
      const creatures = state.rival.lanes.flat().length;
      score = creatures >= 3 ? 14 : 2;
    }
  }
  if (state.difficulty === "relaxed") score += state.rng() * 8; // sloppier picks
  return score;
}

// Play the rival's whole turn. Returns events in order for animation.
export function rivalTurn(state, intent) {
  startTurn(state, "rival");
  const events = [];
  let guard = 0;
  while (guard++ < 8 && !state.winner) {
    let best = null;
    state.rival.hand.forEach((cardId, handIndex) => {
      const card = cardById(cardId);
      const lanes = card.kind === "creature" ? [0, 1, 2] : [null];
      for (const laneIndex of lanes) {
        if (!canPlay(state, "rival", handIndex, laneIndex).ok) continue;
        const score = scorePlay(state, card, laneIndex, intent);
        if (!best || score > best.score) best = { handIndex, laneIndex, score };
      }
    });
    if (!best || best.score <= 0) break;
    const result = playCard(state, "rival", best.handIndex, best.laneIndex);
    if (!result.ok) break;
    events.push(...result.events);
  }
  if (events.length === 0) events.push("The rival holds its cards and watches the lanterns.");
  return events;
}
