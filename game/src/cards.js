// cards.js — suits, the card pool, and deck building for Lanternfall Duel.
// Every card is original: a festival creature or trick with a cost, a suit,
// power/health for creatures, and at most one keyword so the table stays readable.

export const SUITS = {
  ember: { name: "Ember", icon: "▲", color: "#ff7a45", glow: "rgba(255,122,69,.55)" },
  tide:  { name: "Tide",  icon: "●", color: "#4db8ff", glow: "rgba(77,184,255,.55)" },
  grove: { name: "Grove", icon: "◆", color: "#7ee08a", glow: "rgba(126,224,138,.55)" },
  star:  { name: "Star",  icon: "✦", color: "#ffd166", glow: "rgba(255,209,102,.55)" },
};

export const LANES = [
  { id: "ember", name: "Ember Lane", suit: "ember", hint: "Ember cards hit harder here" },
  { id: "tide",  name: "Tide Lane",  suit: "tide",  hint: "Tide cards hit harder here" },
  { id: "grove", name: "Grove Lane", suit: "grove", hint: "Grove cards hit harder here" },
];

// keyword: guard | spark | mend | draw | surge | ward | none
// kind: creature (stays in a lane) | spell (resolves, then leaves)
export const CARD_POOL = [
  { id: "cinder-fox",    name: "Cinder Fox",    suit: "ember", kind: "creature", cost: 1, power: 2, health: 1, keyword: "none",  text: "Quick paws, quicker sparks." },
  { id: "paper-dragon",  name: "Paper Dragon",  suit: "ember", kind: "creature", cost: 3, power: 4, health: 3, keyword: "none",  text: "It breathes only applause." },
  { id: "ember-guard",   name: "Ember Guard",   suit: "ember", kind: "creature", cost: 2, power: 1, health: 4, keyword: "guard", text: "Guard — foes must strike it first." },
  { id: "spark-dancer",  name: "Spark Dancer",  suit: "ember", kind: "creature", cost: 2, power: 2, health: 2, keyword: "spark", text: "Spark — deal 1 to the rival hero." },
  { id: "koi-keeper",    name: "Koi Keeper",    suit: "tide",  kind: "creature", cost: 1, power: 1, health: 3, keyword: "none",  text: "The pond remembers wishes." },
  { id: "tide-serpent",  name: "Tide Serpent",  suit: "tide",  kind: "creature", cost: 4, power: 5, health: 4, keyword: "none",  text: "Surfaces where lanterns sink." },
  { id: "mist-warden",   name: "Mist Warden",   suit: "tide",  kind: "creature", cost: 3, power: 2, health: 5, keyword: "guard", text: "Guard — foes must strike it first." },
  { id: "rain-singer",   name: "Rain Singer",   suit: "tide",  kind: "creature", cost: 2, power: 1, health: 2, keyword: "draw",  text: "Draw — take a card when played." },
  { id: "moss-turtle",   name: "Moss Turtle",   suit: "grove", kind: "creature", cost: 2, power: 1, health: 5, keyword: "ward",  text: "Ward — absorbs the first hit." },
  { id: "grove-stag",    name: "Grove Stag",    suit: "grove", kind: "creature", cost: 4, power: 4, health: 5, keyword: "none",  text: "Antlers of fireflies." },
  { id: "seed-sprite",   name: "Seed Sprite",   suit: "grove", kind: "creature", cost: 1, power: 2, health: 2, keyword: "none",  text: "Plants jokes, harvests laughs." },
  { id: "herb-mender",   name: "Herb Mender",   suit: "grove", kind: "creature", cost: 2, power: 1, health: 3, keyword: "mend",  text: "Mend — heal your hero for 2." },
  { id: "star-lantern",  name: "Star Lantern",  suit: "star",  kind: "creature", cost: 3, power: 3, health: 3, keyword: "ward",  text: "Ward — absorbs the first hit." },
  { id: "moon-rabbit",   name: "Moon Rabbit",   suit: "star",  kind: "creature", cost: 2, power: 3, health: 2, keyword: "none",  text: "It pounds mochi and bad plans." },
  { id: "festival-bear", name: "Festival Bear", suit: "star",  kind: "creature", cost: 5, power: 6, health: 6, keyword: "guard", text: "Guard — foes must strike it first." },
  { id: "sky-whale",     name: "Sky Whale",     suit: "star",  kind: "creature", cost: 6, power: 7, health: 7, keyword: "spark", text: "Spark — deal 1 to the rival hero." },
  { id: "firework",      name: "Firework",      suit: "ember", kind: "spell",    cost: 2, power: 0, health: 0, keyword: "spark", text: "Deal 3 to the rival hero." },
  { id: "paper-boat",    name: "Paper Boat",    suit: "tide",  kind: "spell",    cost: 1, power: 0, health: 0, keyword: "draw",  text: "Draw two cards." },
  { id: "warm-tea",      name: "Warm Tea",      suit: "grove", kind: "spell",    cost: 1, power: 0, health: 0, keyword: "mend",  text: "Heal your hero for 4." },
  { id: "drumbeat",      name: "Drumbeat",      suit: "star",  kind: "spell",    cost: 2, power: 0, health: 0, keyword: "surge", text: "Your creatures gain +2 power this combat." },
];

export function cardById(id) {
  return CARD_POOL.find((c) => c.id === id) || null;
}

// A 24-card deck: two copies of twelve picks, so draws feel varied but fair.
export function buildDeck(rng) {
  const picks = [
    "cinder-fox", "ember-guard", "spark-dancer", "paper-dragon",
    "koi-keeper", "rain-singer", "mist-warden", "tide-serpent",
    "seed-sprite", "herb-mender", "moss-turtle", "grove-stag",
    "moon-rabbit", "star-lantern", "festival-bear", "sky-whale",
    "firework", "paper-boat", "warm-tea", "drumbeat",
  ];
  const deck = [];
  for (const id of picks) deck.push(id);
  deck.push("cinder-fox", "koi-keeper", "seed-sprite", "moon-rabbit");
  shuffle(deck, rng);
  return deck;
}

export function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Small deterministic RNG so demo/screenshot states and tests are reproducible.
export function seededRng(seed) {
  let s = seed >>> 0 || 1;
  return function next() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
