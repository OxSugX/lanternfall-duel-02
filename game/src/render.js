// render.js — DOM rendering: lanes, creatures, hand, HUD, screens.
// Rendering is a pure function of state plus UI selection; main.js owns input.

import { LANES, SUITS, cardById } from "./cards.js";
import { creaturePower, hasAffinity, score } from "./engine.js";

const ART = {
  "cinder-fox": "🦊", "paper-dragon": "🐉", "ember-guard": "🏮", "spark-dancer": "💃",
  "koi-keeper": "🎏", "tide-serpent": "🐍", "mist-warden": "🌫️", "rain-singer": "🌧️",
  "moss-turtle": "🐢", "grove-stag": "🦌", "seed-sprite": "🌱", "herb-mender": "🌿",
  "star-lantern": "⭐", "moon-rabbit": "🐰", "festival-bear": "🐻", "sky-whale": "🐋",
  "firework": "🎆", "paper-boat": "⛵", "warm-tea": "🍵", "drumbeat": "🥁",
};

const $ = (id) => document.getElementById(id);

export function showScreen(name) {
  for (const id of ["screen-title", "screen-battle", "screen-end"]) {
    $(id).classList.toggle("hidden", id !== `screen-${name}`);
  }
}

function cardFace(card, extra = "") {
  const suit = SUITS[card.suit];
  const stats = card.kind === "creature"
    ? `<div class="stats"><span class="power">⚔ ${card.power}</span><span class="health">♥ ${card.health}</span></div>`
    : `<div class="keyword">Spell</div>`;
  const keyword = card.kind === "creature" && card.keyword !== "none"
    ? `<div class="keyword">${card.keyword}</div>` : "";
  return `
    <span class="cost" title="Energy cost">${card.cost}</span>
    <span class="suit-icon" title="${suit.name}">${suit.icon}</span>
    <div class="art">${ART[card.id] || suit.icon}</div>
    <div class="name">${card.name}</div>
    <div class="text">${card.text}</div>
    ${keyword}${stats}${extra}`;
}

function creatureEl(state, who, creature) {
  const card = cardById(creature.cardId);
  const el = document.createElement("div");
  el.className = `card creature suit-${creature.suit}`
    + (hasAffinity(creature) ? " affinity" : "")
    + (creature.wardUp ? " warded" : "")
    + (creature.health < creature.maxHealth ? " hurt" : "");
  el.dataset.uid = creature.uid;
  const power = creaturePower(state, who, creature);
  el.innerHTML = cardFace({ ...card, power, health: creature.health });
  el.title = `${creature.name} — power ${power}${hasAffinity(creature) ? " (affinity +1)" : ""}, health ${creature.health}/${creature.maxHealth}`;
  return el;
}

export function renderBattle(state, ui) {
  $("rival-life").textContent = Math.max(0, state.rival.life);
  $("your-life").textContent = Math.max(0, state.you.life);
  $("rival-deck").textContent = `deck ${state.rival.deck.length} · hand ${state.rival.hand.length}`;
  $("your-deck").textContent = `deck ${state.you.deck.length}`;
  $("energy").textContent = `⚡ ${state.you.energy}/${state.you.maxEnergy}`;
  $("round-label").textContent = `Round ${state.round}`;
  $("intent").textContent = ui.intentText;
  $("score-label").textContent = `Lanterns lit: ${state.lanternsLit} · Score: ${score(state)}`;

  const rivalHand = $("rival-hand");
  rivalHand.innerHTML = "";
  for (let i = 0; i < state.rival.hand.length; i++) {
    const back = document.createElement("div");
    back.className = "card-back";
    back.textContent = "✦";
    rivalHand.appendChild(back);
  }

  const lanesEl = $("lanes");
  lanesEl.innerHTML = "";
  LANES.forEach((lane, i) => {
    const laneEl = document.createElement("div");
    laneEl.className = `lane lane-${lane.id}` + (ui.targetable ? " targetable" : "")
      + (ui.fightingLane === i ? " fighting" : "");
    laneEl.dataset.lane = i;
    laneEl.innerHTML = `<div class="lane-head">${SUITS[lane.suit].icon} ${lane.name} ${SUITS[lane.suit].icon}</div>
      <div class="lane-hint">${lane.hint} · key ${"QWE"[i]}</div>`;
    for (const who of ["rival", "you"]) {
      const sideEl = document.createElement("div");
      sideEl.className = `lane-side ${who}-side`;
      const creatures = state[who].lanes[i];
      if (creatures.length === 0) {
        sideEl.innerHTML = `<span class="lane-empty">${who === "rival" ? "rival side open" : "your side open"}</span>`;
      } else {
        for (const creature of creatures) sideEl.appendChild(creatureEl(state, who, creature));
      }
      laneEl.appendChild(sideEl);
      if (who === "rival") {
        const divider = document.createElement("div");
        divider.className = "lane-divider";
        divider.textContent = "✦ ✦ ✦";
        laneEl.appendChild(divider);
      }
    }
    laneEl.addEventListener("click", () => ui.onLane(i));
    lanesEl.appendChild(laneEl);
  });

  const handEl = $("hand");
  handEl.innerHTML = "";
  state.you.hand.forEach((cardId, i) => {
    const card = cardById(cardId);
    const el = document.createElement("div");
    el.className = `card hand-card suit-${card.suit}`
      + (ui.selected === i ? " selected" : "")
      + (card.cost > state.you.energy ? " unaffordable" : "");
    el.style.animationDelay = `${i * 60}ms`;
    el.innerHTML = cardFace(card, `<span class="key-hint">${i + 1}</span>`);
    el.title = `${card.name} — cost ${card.cost}. ${card.text}`;
    el.addEventListener("click", () => ui.onCard(i));
    handEl.appendChild(el);
  });
  if (state.you.hand.length === 0) {
    handEl.innerHTML = `<span class="lane-empty">Your hand is empty — End Turn to draw.</span>`;
  }

  const logEl = $("log");
  logEl.innerHTML = state.log.slice(-2).map((line) => `<div>${line}</div>`).join("");
  $("btn-end").disabled = ui.busy || state.phase !== "play";
}

export function renderEnd(state) {
  const won = state.winner === "you";
  $("end-title").textContent = won ? "🏮 Victory!" : "🌙 Defeat";
  $("end-text").textContent = won
    ? "Your lanterns outshine the rival's — the festival sky is yours."
    : "Your lanterns gutter and go out. The rival keeps the festival night.";
  $("end-stats").innerHTML = `
    <div><b>${state.lanternsLit}</b><span>lanterns lit</span></div>
    <div><b>${state.round}</b><span>rounds</span></div>
    <div><b>${Math.max(0, state.you.life)}</b><span>life left</span></div>
    <div><b>${score(state)}</b><span>final score</span></div>`;
  showScreen("end");
}

let toastTimer = null;
export function toast(text, ms = 1100) {
  const el = $("toast");
  el.textContent = text;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), ms);
}

// Rising lanterns on the background canvas; cheap and pretty.
export function startSky() {
  const canvas = $("sky");
  const ctx = canvas.getContext("2d");
  let lanterns = [];
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    lanterns = Array.from({ length: 42 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 2 + Math.random() * 5,
      speed: 0.12 + Math.random() * 0.35,
      sway: Math.random() * Math.PI * 2,
      hue: [28, 45, 200, 130][Math.floor(Math.random() * 4)],
    }));
  }
  resize();
  window.addEventListener("resize", resize);
  (function frame(t) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const l of lanterns) {
      l.y -= l.speed;
      if (l.y < -12) { l.y = canvas.height + 12; l.x = Math.random() * canvas.width; }
      const x = l.x + Math.sin(t / 1600 + l.sway) * 14;
      const grad = ctx.createRadialGradient(x, l.y, 0, x, l.y, l.r * 4);
      grad.addColorStop(0, `hsla(${l.hue}, 95%, 72%, .95)`);
      grad.addColorStop(1, `hsla(${l.hue}, 95%, 60%, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, l.y, l.r * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  })(0);
}
