// main.js — input, screen flow, turn sequencing, and demo states for screenshots.
// Mouse: click card, click lane. Keyboard: 1-5 card, Q/W/E lane, Space end turn.

import { cardById } from "./cards.js";
import {
  endRound, festivalBonus, makeCreature, newGame, playCard, resolveLane,
} from "./engine.js";
import { rivalIntent, rivalTurn } from "./ai.js";
import { renderBattle, renderEnd, showScreen, startSky, toast } from "./render.js";
import { isMuted, sfx, toggleMute } from "./audio.js";

const ui = {
  selected: null,
  busy: false,
  targetable: false,
  fightingLane: null,
  intentText: "",
  onCard: (i) => selectCard(i),
  onLane: (i) => playIntoLane(i),
};

let state = null;
let intent = null;
let difficulty = "standard";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const $ = (id) => document.getElementById(id);

function refresh() {
  ui.targetable = ui.selected !== null && !ui.busy;
  renderBattle(state, ui);
}

function startDuel(seed) {
  state = newGame({ seed, difficulty });
  intent = rivalIntent(state);
  ui.intentText = intent.text;
  ui.selected = null;
  ui.busy = false;
  showScreen("battle");
  refresh();
  toast("Round 1 — light your lanterns!", 900);
}

function selectCard(index) {
  if (!state || ui.busy || state.phase !== "play") return;
  const card = cardById(state.you.hand[index]);
  if (!card) return;
  if (card.cost > state.you.energy) {
    toast(`Need ${card.cost} energy — you have ${state.you.energy}.`, 900);
    return;
  }
  sfx.select();
  if (card.kind === "spell") {
    ui.selected = index;
    playIntoLane(null);
    return;
  }
  ui.selected = ui.selected === index ? null : index;
  if (ui.selected !== null) toast(`${card.name}: choose a lane (Q / W / E)`, 800);
  refresh();
}

function playIntoLane(laneIndex) {
  if (!state || ui.busy || state.phase !== "play" || ui.selected === null) return;
  const result = playCard(state, "you", ui.selected, laneIndex);
  if (!result.ok) {
    toast(result.why, 900);
    return;
  }
  ui.selected = null;
  if (result.card.keyword === "mend") sfx.heal(); else sfx.play();
  refresh();
  if (state.winner) finishDuel();
}

async function endTurn() {
  if (!state || ui.busy || state.phase !== "play") return;
  ui.busy = true;
  ui.selected = null;
  state.phase = "rival";
  refresh();

  // Rival plays by the plan it announced at the start of the round.
  toast("The rival plays…", 750);
  await sleep(650);
  const events = rivalTurn(state, intent);
  if (events.length) sfx.play();
  refresh();
  if (state.winner) return finishDuel();
  await sleep(850);

  // Festival bonus, then lanes fight left to right with a beat per lane.
  state.phase = "combat";
  const festYou = festivalBonus(state, "you");
  const festRival = festivalBonus(state, "rival");
  if (festYou.length || festRival.length) {
    toast("✦ Festival! All three lanes lit ✦", 1000);
    sfx.heal();
    refresh();
    await sleep(900);
    if (state.winner) return finishDuel();
  }
  for (let lane = 0; lane < 3; lane++) {
    ui.fightingLane = lane;
    document.querySelectorAll(`.lane[data-lane="${lane}"] .creature`)
      .forEach((el) => el.classList.add("striking"));
    refresh();
    document.querySelectorAll(`.lane[data-lane="${lane}"] .creature`)
      .forEach((el) => el.classList.add("striking"));
    const laneEvents = resolveLane(state, lane);
    if (laneEvents.length) sfx.strike();
    await sleep(620);
    refresh();
    if (state.winner) return finishDuel();
  }
  ui.fightingLane = null;
  endRound(state);
  intent = rivalIntent(state);
  ui.intentText = intent.text;
  ui.busy = false;
  refresh();
  toast(`Round ${state.round} — ${intent.text.replace("Rival plans: ", "rival will ")}`, 1000);
}

function finishDuel() {
  ui.busy = false;
  ui.fightingLane = null;
  refresh();
  if (state.winner === "you") sfx.win(); else sfx.lose();
  setTimeout(() => renderEnd(state), 900);
}

// ---- demo states: real game states, seeded, for screenshots (?shot=...) ----
function demoBattle() {
  startDuel(20261218);
  state.round = 4;
  state.you.life = 14;
  state.rival.life = 11;
  state.lanternsLit = 9;
  state.you.energy = 4;
  state.you.maxEnergy = 5;
  state.you.hand = ["paper-dragon", "rain-singer", "firework", "grove-stag", "warm-tea"];
  state.rival.hand = ["cinder-fox", "mist-warden", "moon-rabbit", "drumbeat"];
  const place = (who, cardId, lane, health) => {
    const c = makeCreature(cardId, lane);
    if (health) c.health = health;
    c.justPlayed = false;
    state[who].lanes[lane].push(c);
  };
  place("you", "spark-dancer", 0); place("you", "ember-guard", 0, 3);
  place("rival", "cinder-fox", 0);
  place("you", "mist-warden", 1, 4);
  place("rival", "tide-serpent", 1); place("rival", "koi-keeper", 1, 2);
  place("you", "grove-stag", 2);
  place("rival", "seed-sprite", 2);
  intent = { kind: "press", lane: 2, text: "Rival plans: press the Grove Lane" };
  ui.intentText = intent.text;
  state.log = [
    "You play Grove Stag in the Grove Lane.",
    "Rival plays Tide Serpent in the Tide Lane. Your move — block, race, or burn.",
  ];
  ui.selected = 0;
  refresh();
}

function demoEnd(won) {
  startDuel(7);
  state.round = won ? 7 : 8;
  state.lanternsLit = won ? 21 : 13;
  state.you.life = won ? 9 : 0;
  state.rival.life = won ? 0 : 6;
  state.winner = won ? "you" : "rival";
  state.phase = "over";
  renderEnd(state);
}

// ---- wiring ----
document.querySelectorAll("[data-difficulty]").forEach((btn) => {
  btn.addEventListener("click", () => {
    difficulty = btn.dataset.difficulty;
    document.querySelectorAll("[data-difficulty]")
      .forEach((b) => b.classList.toggle("chosen", b === btn));
    sfx.select();
  });
});
$("btn-start").addEventListener("click", () => { sfx.play(); startDuel(); });
$("btn-end").addEventListener("click", endTurn);
$("btn-again").addEventListener("click", () => startDuel());
$("btn-title").addEventListener("click", () => showScreen("title"));
$("btn-help").addEventListener("click", () => $("help").classList.remove("hidden"));
$("btn-help-close").addEventListener("click", () => $("help").classList.add("hidden"));
$("btn-mute").addEventListener("click", () => {
  $("btn-mute").textContent = toggleMute() ? "Sound: off (M)" : "Sound: on (M)";
});

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "m") { $("btn-mute").click(); return; }
  if (key === "h") { $("help").classList.toggle("hidden"); return; }
  if (!state || $("screen-battle").classList.contains("hidden")) {
    if (key === "enter" || key === " ") { event.preventDefault(); startDuel(); }
    return;
  }
  if (key >= "1" && key <= "8") selectCard(Number(key) - 1);
  else if (key === "q") playIntoLane(0);
  else if (key === "w") playIntoLane(1);
  else if (key === "e") playIntoLane(2);
  else if (key === " " || key === "enter") { event.preventDefault(); endTurn(); }
  else if (key === "escape") { ui.selected = null; refresh(); }
});

startSky();
const shot = new URLSearchParams(location.search).get("shot");
if (shot === "battle") demoBattle();
else if (shot === "win") demoEnd(true);
else if (shot === "loss") demoEnd(false);
else showScreen("title");
