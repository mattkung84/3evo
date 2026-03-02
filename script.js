"use strict";

/* =========================================================
   Match-3 RPG Evolution (v8 Era+Extinction + Enemy Portraits)
   - Includes: Era progression, extinction events, more early branching
   - Includes: Enemy portraits + credits (Wikimedia Commons)
   - Keeps: Roguelike cards (Evolve/Perk/Mutation), perks UI, special
   - Keeps: Pointer Events + rAF timer + no-input-lock hotfix
   ========================================================= */

const ROWS = 5;
const COLS = 6;
const NUM_COLORS = 5;

const BASE_DRAG_LIMIT_MS = 5000;

const SAVE_KEY_V8 = "match3_rpg_save_v8";
const SAVE_KEYS_OLD = [
  "match3_rpg_save_v7",
  "match3_rpg_save_v6",
  "match3_rpg_save_v5",
  "match3_rpg_save_v4",
  "match3_rpg_save_v3",
  "match3_rpg_save_v2",
  "match3_rpg_save_v1",
];

/* ---------------- DOM ---------------- */
const boardEl = document.getElementById("board");
const timeLeftEl = document.getElementById("timeLeft");
const lastComboEl = document.getElementById("lastCombo");
const totalMovesEl = document.getElementById("totalMoves");

const eraNameEl = document.getElementById("eraName");
const eraRangeEl = document.getElementById("eraRange");
const eraEventEl = document.getElementById("eraEvent");

const playerNameEl = document.getElementById("playerName");
const playerHpTextEl = document.getElementById("playerHpText");
const playerHpFillEl = document.getElementById("playerHpFill");
const playerShieldTextEl = document.getElementById("playerShieldText");
const playerShieldFillEl = document.getElementById("playerShieldFill");
const playerLevelEl = document.getElementById("playerLevel");
const playerXpTextEl = document.getElementById("playerXpText");
const playerXpFillEl = document.getElementById("playerXpFill");
const playerAttackEl = document.getElementById("playerAttack");
const playerPathEl = document.getElementById("playerPath");
const playerStyleEl = document.getElementById("playerStyle");

const playerPortraitEl = document.getElementById("playerPortrait");
const playerPortraitFallbackEl = document.getElementById("playerPortraitFallback");
const playerCreditEl = document.getElementById("playerCredit");

const perkListEl = document.getElementById("perkList");

const specialBtnEl = document.getElementById("specialBtn");
const specialIconEl = document.getElementById("specialIcon");
const specialNameEl = document.getElementById("specialName");
const specialDescEl = document.getElementById("specialDesc");
const specialFillEl = document.getElementById("specialFill");
const specialMeterTextEl = document.getElementById("specialMeterText");
const specialAffinityTextEl = document.getElementById("specialAffinityText");

const enemyNameEl = document.getElementById("enemyName");
const enemyHpTextEl = document.getElementById("enemyHpText");
const enemyHpFillEl = document.getElementById("enemyHpFill");
const battleNumberEl = document.getElementById("battleNumber");

const enemyPortraitEl = document.getElementById("enemyPortrait");
const enemyPortraitFallbackEl = document.getElementById("enemyPortraitFallback");
const enemyCreditEl = document.getElementById("enemyCredit");

const battleLogEl = document.getElementById("battleLog");
const startBtnEl = document.getElementById("startBtn");

const evoOverlayEl = document.getElementById("evoOverlay");
const evoChoicesEl = document.getElementById("evoChoices");
const evoSubEl = document.getElementById("evoSub");

/* ---------------- Helpers ---------------- */
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
const keyOf = (r, c) => `${r},${c}`;
const randInt = (n) => Math.floor(Math.random() * n);

function updateTimeLeft(ms) {
  if (!timeLeftEl) return;
  timeLeftEl.textContent = (Math.max(0, ms) / 1000).toFixed(1);
}
function setBattleLog(text) {
  if (!battleLogEl) return;
  battleLogEl.textContent = text;
  battleLogEl.scrollTop = battleLogEl.scrollHeight;
}
function colorName(i) {
  return ["Red", "Blue", "Green", "Yellow", "Purple"][i] ?? "—";
}

/* ---------------- SVG icons (high-contrast) ---------------- */
function svgWrap(inner) {
  return `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${inner}</svg>`;
}
const ICON = {
  0: svgWrap(`
    <defs><linearGradient id="r0" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="#fff2f2"/><stop offset="1" stop-color="#ffd1d1"/>
    </linearGradient></defs>
    <path d="M16 28c0-8 7-14 16-14s16 6 16 14c0 10-8 18-16 18S16 38 16 28z" fill="url(#r0)" opacity="0.95"/>
    <path d="M22 22c2 2 2 6 0 9-2 3-2 7 0 10" fill="none" stroke="#200" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"/>
    <path d="M42 22c-2 2-2 6 0 9 2 3 2 7 0 10" fill="none" stroke="#200" stroke-opacity=".30" stroke-width="4" stroke-linecap="round"/>
    <path d="M26 40l6 10 6-10" fill="none" stroke="#200" stroke-opacity=".28" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  `),
  1: svgWrap(`
    <defs><linearGradient id="b1" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="#eef8ff"/><stop offset="1" stop-color="#d2ebff"/>
    </linearGradient></defs>
    <path d="M18 44c4 7 15 10 25 5 9-4 13-13 10-20-2-7-10-11-18-10 5 3 7 8 5 13-3 8-12 12-20 10-1 0-2-1-2-2z" fill="url(#b1)" opacity="0.95"/>
    <path d="M20 22c9 0 17 6 19 15" fill="none" stroke="#001a33" stroke-opacity=".32" stroke-width="4" stroke-linecap="round"/>
    <path d="M16 32c6 8 18 10 31 3" fill="none" stroke="#001a33" stroke-opacity=".24" stroke-width="4" stroke-linecap="round"/>
  `),
  2: svgWrap(`
    <defs><linearGradient id="g2" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#f1fff7"/><stop offset="1" stop-color="#d9ffe9"/>
    </linearGradient></defs>
    <path d="M34 14c10 0 18 8 18 18S44 50 34 50 16 42 16 32s8-18 18-18z" fill="url(#g2)" opacity=".94"/>
    <path d="M24 34c7-9 16-14 28-14" fill="none" stroke="#062" stroke-opacity=".30" stroke-width="4" stroke-linecap="round"/>
    <path d="M26 44c6-4 12-6 20-6" fill="none" stroke="#062" stroke-opacity=".22" stroke-width="4" stroke-linecap="round"/>
    <path d="M18 48c-2 2-5 2-7 0s-2-5 0-7 5-2 7 0 2 5 0 7z" fill="#ffffff" opacity=".85"/>
  `),
  3: svgWrap(`
    <defs><linearGradient id="y3" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="#fff8e3"/><stop offset="1" stop-color="#ffe3a3"/>
    </linearGradient></defs>
    <path d="M20 48c10-6 16-12 20-22 2-5 7-8 12-8 4 0 6 3 6 7 0 5-3 11-8 13-10 4-16 10-22 20z" fill="url(#y3)" opacity=".93"/>
    <path d="M22 44l10-10" stroke="#2a1900" stroke-opacity=".33" stroke-width="5" stroke-linecap="round"/>
    <path d="M28 48l12-12" stroke="#2a1900" stroke-opacity=".25" stroke-width="5" stroke-linecap="round"/>
    <path d="M18 40l10-10" stroke="#2a1900" stroke-opacity=".25" stroke-width="5" stroke-linecap="round"/>
  `),
  4: svgWrap(`
    <defs><linearGradient id="p4" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#f7efff"/><stop offset="1" stop-color="#e7d6ff"/>
    </linearGradient></defs>
    <path d="M32 10l18 8v14c0 12-8 22-18 26-10-4-18-14-18-26V18l18-8z" fill="url(#p4)" opacity=".93"/>
    <path d="M32 18v30" stroke="#120022" stroke-opacity=".22" stroke-width="4" stroke-linecap="round"/>
    <path d="M22 26h20" stroke="#120022" stroke-opacity=".22" stroke-width="4" stroke-linecap="round"/>
    <path d="M24 18l8-4 8 4" fill="none" stroke="#120022" stroke-opacity=".28" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  `),
};

/* ---------------- Wikimedia Commons media (player) ---------------- */
const SPECIES_MEDIA = {
  Trilobite: {
    img: "https://commons.wikimedia.org/wiki/Special:FilePath/Trilobite.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Trilobite.jpg",
    credit: "Trilobite – Wikimedia Commons",
  },
  Tiktaalik: {
    img: "https://commons.wikimedia.org/wiki/Special:FilePath/Tiktaalik_Chicago.JPG",
    page: "https://commons.wikimedia.org/wiki/File:Tiktaalik_Chicago.JPG",
    credit: "Tiktaalik – Wikimedia Commons",
  },
  Velociraptor: {
    img: "https://commons.wikimedia.org/wiki/Special:FilePath/Velociraptor_skeleton.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Velociraptor_skeleton.jpg",
    credit: "Velociraptor skeleton – Wikimedia Commons",
  },
  Dimetrodon: {
    img: "https://commons.wikimedia.org/wiki/Special:FilePath/Dimetrodon.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Dimetrodon.jpg",
    credit: "Dimetrodon – Wikimedia Commons",
  },
  Ankylosaurus: {
    img: "https://commons.wikimedia.org/wiki/Special:FilePath/Ankylosaurus.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Ankylosaurus.jpg",
    credit: "Ankylosaurus – Wikimedia Commons",
  },
};

function getSpeciesKeyForMedia(speciesName) {
  if (!speciesName) return null;
  if (speciesName.includes("Trilobite")) return "Trilobite";
  if (speciesName.includes("Tiktaalik")) return "Tiktaalik";
  if (speciesName.includes("Velociraptor")) return "Velociraptor";
  if (speciesName.includes("Dimetrodon")) return "Dimetrodon";
  if (speciesName.includes("Ankylosaurus")) return "Ankylosaurus";
  return null;
}

/* ---------------- Wikimedia Commons media (enemy) ----------------
   Picked from real Commons file pages found via web search.
*/
const ENEMY_MEDIA = {
  "Trilobite Swarm": {
    img: "https://commons.wikimedia.org/wiki/Special:FilePath/Trilobite.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Trilobite.jpg",
    credit: "Trilobite – Wikimedia Commons",
  },
  "Anomalocaris Shade": {
    img: "https://commons.wikimedia.org/wiki/Special:FilePath/Anomalocaris_model.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Anomalocaris_model.jpg",
    credit: "Anomalocaris model – Wikimedia Commons",
  },
  "Sea Scorpion": {
    img: "https://commons.wikimedia.org/wiki/Special:FilePath/Eurypterid.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Eurypterid.jpg",
    credit: "Eurypterid fossil – Wikimedia Commons",
  },
  "Cephalopod Raider": {
    img: "https://commons.wikimedia.org/wiki/Special:FilePath/Orthoceras_sp.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Orthoceras_sp.jpg",
    credit: "Orthoceras – Wikimedia Commons",
  },
  "Placoderm Tank": {
    img: "https://commons.wikimedia.org/wiki/Special:FilePath/Dunkleosteus_spp.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Dunkleosteus_spp.jpg",
    credit: "Dunkleosteus – Wikimedia Commons",
  },
  "Giant Insect": {
    img: "https://commons.wikimedia.org/wiki/Special:FilePath/Meganeura.png",
    page: "https://commons.wikimedia.org/wiki/File:Meganeura.png",
    credit: "Meganeura – Wikimedia Commons",
  },
  "Synapsid Marauder": {
    img: "https://commons.wikimedia.org/wiki/Special:FilePath/Dimetrodon.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Dimetrodon.jpg",
    credit: "Dimetrodon – Wikimedia Commons",
  },
  "Night Predator": {
    img: "https://commons.wikimedia.org/wiki/Special:FilePath/Smilodon_Skeleton.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Smilodon_Skeleton.jpg",
    credit: "Smilodon – Wikimedia Commons",
  },
};

/* =========================================================
   GEOLOGIC ERA SYSTEM
   ========================================================= */
const GEO_TIME = [
  {
    id: "cambrian",
    name: "Cambrian",
    bMa: 541,
    tMa: 485,
    battlesPer: 3,
    enemyPool: ["Trilobite Swarm", "Worm Hunter", "Anomalocaris Shade"],
    extinctionChance: 0.10,
    extinctionEvents: [
      { name: "Reef Crash", wipeTags: ["reef_builder", "filter_feeder"] },
      { name: "Oxygen Dip", wipeTags: ["giant_predator"] },
    ],
  },
  {
    id: "ordovician",
    name: "Ordovician",
    bMa: 485,
    tMa: 444,
    battlesPer: 3,
    enemyPool: ["Cephalopod Raider", "Armored Fish", "Sea Scorpion"],
    extinctionChance: 0.18,
    extinctionEvents: [{ name: "Glaciation", wipeTags: ["tropical", "reef_builder"] }],
  },
  {
    id: "silurian",
    name: "Silurian",
    bMa: 444,
    tMa: 419,
    battlesPer: 3,
    enemyPool: ["Jawed Hunter", "Sea Scorpion", "Mud Golem"],
    extinctionChance: 0.10,
    extinctionEvents: [{ name: "Sea Level Drop", wipeTags: ["deep_sea"] }],
  },
  {
    id: "devonian",
    name: "Devonian",
    bMa: 419,
    tMa: 359,
    battlesPer: 3,
    enemyPool: ["Placoderm Tank", "Reef Stalker", "Proto‑Shark"],
    extinctionChance: 0.16,
    extinctionEvents: [{ name: "Late Devonian Crisis", wipeTags: ["reef_builder", "armored_fish"] }],
  },
  {
    id: "carboniferous",
    name: "Carboniferous",
    bMa: 359,
    tMa: 299,
    battlesPer: 3,
    enemyPool: ["Giant Insect", "Swamp Horror", "Fern Warden"],
    extinctionChance: 0.10,
    extinctionEvents: [{ name: "Forest Collapse", wipeTags: ["giant_insect"] }],
  },
  {
    id: "permian",
    name: "Permian",
    bMa: 299,
    tMa: 252,
    battlesPer: 3,
    enemyPool: ["Synapsid Marauder", "Dryland Golem", "Night Predator"],
    extinctionChance: 0.22,
    extinctionEvents: [{ name: "Great Dying", wipeTags: ["reef_builder", "many_marine", "giant_insect"] }],
  },
  {
    id: "triassic",
    name: "Triassic",
    bMa: 252,
    tMa: 201,
    battlesPer: 3,
    enemyPool: ["Early Dino", "Armored Reptile", "Rift Wyvern"],
    extinctionChance: 0.14,
    extinctionEvents: [{ name: "Volcanic Winter", wipeTags: ["large_body"] }],
  },
  {
    id: "jurassic",
    name: "Jurassic",
    bMa: 201,
    tMa: 145,
    battlesPer: 3,
    enemyPool: ["Raptor Pack", "Sauropod Shadow", "Sky Hunter"],
    extinctionChance: 0.10,
    extinctionEvents: [{ name: "Ocean Anoxia", wipeTags: ["many_marine"] }],
  },
  {
    id: "cretaceous",
    name: "Cretaceous",
    bMa: 145,
    tMa: 66,
    battlesPer: 3,
    enemyPool: ["Apex Hunter", "Armored Titan", "Sea Leviathan"],
    extinctionChance: 0.18,
    extinctionEvents: [{ name: "K‑Pg Impact", wipeTags: ["non_avian_dino", "large_body"] }],
  },
];

function totalBattlesToEraIndex(battlesWon) {
  let idx = 0;
  let remaining = battlesWon;
  while (idx < GEO_TIME.length - 1) {
    const step = GEO_TIME[idx].battlesPer || 3;
    if (remaining < step) break;
    remaining -= step;
    idx++;
  }
  return idx;
}

function maybeTriggerExtinction(era) {
  if (!era.extinctionEvents || era.extinctionEvents.length === 0) return "—";
  if (Math.random() > (era.extinctionChance || 0)) return "—";
  const ev = era.extinctionEvents[Math.floor(Math.random() * era.extinctionEvents.length)];
  (ev.wipeTags || []).forEach((t) => state.extinctTags.add(t));
  return ev.name || "Extinction Event";
}

function updateEraUI() {
  const era = GEO_TIME[state.eraIndex] || GEO_TIME[0];
  if (eraNameEl) eraNameEl.textContent = era.name;
  if (eraRangeEl) eraRangeEl.textContent = `(${era.bMa}–${era.tMa} Ma)`;
  if (eraEventEl) eraEventEl.textContent = state.eraEvent || "—";
}

function syncEraFromBattles() {
  const newIdx = totalBattlesToEraIndex(state.totalBattlesWon);
  if (newIdx !== state.eraIndex) {
    state.eraIndex = newIdx;
    const era = GEO_TIME[state.eraIndex];
    state.eraEvent = maybeTriggerExtinction(era);

    // bottleneck if current lineage is wiped
    const cur = EVO_GRAPH[state.player?.evoId || "trilobite"] || EVO_GRAPH.trilobite;
    const curTags = cur.tags || [];
    const hit = curTags.some((t) => state.extinctTags.has(t));
    if (hit && state.player) {
      state.player.maxHp = Math.max(20, state.player.maxHp - 6);
      state.player.hp = Math.min(state.player.hp, state.player.maxHp);
      setBattleLog(`⚠ Era shift: ${era.name}. ${state.eraEvent}! Bottleneck (-6 Max HP).`);
    } else {
      setBattleLog(`🕒 Era shift: ${era.name}. Event: ${state.eraEvent}`);
    }
  }
  updateEraUI();
}

/* =========================================================
   EVOLUTION GRAPH (expanded early branching)
   ========================================================= */
const EVO_GRAPH = {
  trilobite: {
    name: "Trilobite",
    branch: "Origin",
    style: "Starter",
    affinityColor: 2,
    children: ["anomalocaris", "eurypterid", "opabinia", "hallucigenia", "pikaia", "haikouichthys", "wiwaxia", "marella"],
    delta: { bite: 0, tail: 0, claw: 0, food: 0, shield: 0, baseAtk: 0, hp: 0 },
    special: { name: "Primeval Surge", desc: "Purge affinity colour tiles for bonus damage.", req: 18 },
    eraMin: 0, eraMax: 0,
    tags: ["many_marine", "arthropod"],
  },

  anomalocaris: {
    name: "Anomalocaris",
    branch: "Cambrian",
    style: "Hunter",
    affinityColor: 0,
    children: ["eurypterid", "pikaia", "tiktaalik"],
    delta: { bite: 0.4, tail: 0.1, claw: 0.1, food: 0.0, shield: 0.0, baseAtk: 1, hp: 4 },
    special: { name: "Rend Purge", desc: "Purge Red tiles for damage.", req: 18 },
    eraMin: 0, eraMax: 1,
    tags: ["many_marine", "giant_predator"],
  },

  eurypterid: {
    name: "Eurypterid",
    branch: "Cambrian",
    style: "Ambush",
    affinityColor: 1,
    children: ["opabinia", "anomalocaris", "haikouichthys"],
    delta: { bite: 0.1, tail: 0.4, claw: 0.1, food: 0.1, shield: 0.0, baseAtk: 1, hp: 4 },
    special: { name: "Tidal Purge", desc: "Purge Blue tiles. Bonus damage scales with purged count.", req: 18 },
    eraMin: 0, eraMax: 2,
    tags: ["many_marine", "arthropod"],
  },

  opabinia: {
    name: "Opabinia",
    branch: "Cambrian Oddities",
    style: "Trickster",
    affinityColor: 1,
    children: ["eurypterid", "anomalocaris", "pikaia", "marella"],
    delta: { bite: 0.2, tail: 0.5, claw: 0.1, food: 0.1, shield: 0.1, baseAtk: 1, hp: 5 },
    special: { name: "Tidal Purge", desc: "Purge Blue tiles. Bonus damage scales with purged count.", req: 18 },
    eraMin: 0, eraMax: 1,
    tags: ["many_marine", "weird_bodyplan"],
  },

  hallucigenia: {
    name: "Hallucigenia",
    branch: "Cambrian Oddities",
    style: "Spiky Survivor",
    affinityColor: 4,
    children: ["pikaia", "eurypterid", "trilobite", "wiwaxia"],
    delta: { bite: 0.1, tail: 0.1, claw: 0.2, food: 0.2, shield: 0.7, baseAtk: 1, hp: 7 },
    special: { name: "Fortify Purge", desc: "Purge Purple tiles. Large shield gain.", req: 18 },
    eraMin: 0, eraMax: 2,
    tags: ["many_marine", "survivor"],
  },

  wiwaxia: {
    name: "Wiwaxia",
    branch: "Cambrian Oddities",
    style: "Armor Scales",
    affinityColor: 4,
    children: ["hallucigenia", "pikaia", "trilobite"],
    delta: { bite: 0.0, tail: 0.1, claw: 0.1, food: 0.2, shield: 0.9, baseAtk: 0, hp: 8 },
    special: { name: "Fortify Purge", desc: "Purge Purple tiles. Large shield gain.", req: 18 },
    eraMin: 0, eraMax: 2,
    tags: ["many_marine", "survivor", "filter_feeder"],
  },

  marella: {
    name: "Marella",
    branch: "Cambrian Arthropods",
    style: "Swarm Tactics",
    affinityColor: 3,
    children: ["eurypterid", "pikaia", "opabinia"],
    delta: { bite: 0.1, tail: 0.1, claw: 0.5, food: 0.1, shield: 0.1, baseAtk: 1, hp: 4 },
    special: { name: "Pounce Purge", desc: "Purge Yellow tiles. Bonus damage + next turn buff.", req: 18 },
    eraMin: 0, eraMax: 1,
    tags: ["many_marine", "arthropod"],
  },

  pikaia: {
    name: "Pikaia",
    branch: "Early Chordate",
    style: "Agile",
    affinityColor: 3,
    children: ["haikouichthys", "tiktaalik", "ichthyostega"],
    delta: { bite: 0.1, tail: 0.2, claw: 0.4, food: 0.2, shield: 0.0, baseAtk: 1, hp: 5 },
    special: { name: "Pounce Purge", desc: "Purge Yellow tiles. Bonus damage + next turn buff.", req: 18 },
    eraMin: 0, eraMax: 3,
    tags: ["many_marine", "chordate"],
  },

  haikouichthys: {
    name: "Haikouichthys",
    branch: "Early Fish",
    style: "Primitive Spine",
    affinityColor: 1,
    children: ["tiktaalik", "ichthyostega", "dimetrodon"],
    delta: { bite: 0.1, tail: 0.4, claw: 0.1, food: 0.2, shield: 0.1, baseAtk: 1, hp: 6 },
    special: { name: "Tidal Purge", desc: "Purge Blue tiles. Bonus damage scales with purged count.", req: 18 },
    eraMin: 0, eraMax: 3,
    tags: ["many_marine", "fish", "chordate"],
  },

  tiktaalik: {
    name: "Tiktaalik",
    branch: "Tetrapod Line",
    style: "Adaptation",
    affinityColor: 1,
    children: ["ichthyostega", "dimetrodon", "coelophysis"],
    delta: { bite: 0.1, tail: 0.3, claw: 0.1, food: 0.2, shield: 0.1, baseAtk: 1, hp: 6 },
    special: { name: "Tidal Purge", desc: "Purge Blue tiles. Bonus damage scales with purged count.", req: 18 },
    eraMin: 1, eraMax: 4,
    tags: ["fish", "chordate"],
  },

  ichthyostega: {
    name: "Ichthyostega",
    branch: "Tetrapod Line",
    style: "On Land",
    affinityColor: 2,
    children: ["dimetrodon", "stegosaurus", "coelophysis"],
    delta: { bite: 0.2, tail: 0.1, claw: 0.2, food: 0.4, shield: 0.1, baseAtk: 1, hp: 7 },
    special: { name: "Forage Burst", desc: "Purge Green tiles. Heal + bonus damage.", req: 18 },
    eraMin: 2, eraMax: 5,
    tags: ["tetrapod", "chordate"],
  },

  dimetrodon: {
    name: "Dimetrodon",
    branch: "Synapsid Line",
    style: "Heat Sail",
    affinityColor: 0,
    children: ["smilodon", "mammoth", "megatherium"],
    delta: { bite: 0.6, tail: 0.0, claw: 0.2, food: 0.1, shield: 0.0, baseAtk: 2, hp: 5 },
    special: { name: "Rend Purge", desc: "Purge Red tiles. Big bonus damage.", req: 18 },
    eraMin: 4, eraMax: 7,
    tags: ["synapsid", "large_body"],
  },

  coelophysis: {
    name: "Coelophysis",
    branch: "Dinosaur Line",
    style: "Fast Predator",
    affinityColor: 3,
    children: ["velociraptor", "allosaurus", "stegosaurus"],
    delta: { bite: 0.2, tail: 0.0, claw: 0.6, food: 0.0, shield: 0.0, baseAtk: 2, hp: 4 },
    special: { name: "Pounce Purge", desc: "Purge Yellow tiles. Bonus damage + next turn buff.", req: 18 },
    eraMin: 6, eraMax: 8,
    tags: ["non_avian_dino", "large_body"],
  },

  velociraptor: {
    name: "Velociraptor",
    branch: "Dinosaur Line",
    style: "Claw Burst",
    affinityColor: 3,
    children: ["tyrannosaurus", "allosaurus", "ankylosaurus"],
    delta: { bite: 0.2, tail: 0.0, claw: 0.8, food: 0.0, shield: 0.0, baseAtk: 2, hp: 4 },
    special: { name: "Raptor Flurry", desc: "Purge Yellow tiles. Extra combo bonus (no enemy counter).", req: 18 },
    eraMin: 7, eraMax: 8,
    tags: ["non_avian_dino", "large_body"],
  },

  allosaurus: {
    name: "Allosaurus",
    branch: "Dinosaur Line",
    style: "Bite + Claw",
    affinityColor: 0,
    children: ["tyrannosaurus", "ankylosaurus", "triceratops"],
    delta: { bite: 0.7, tail: 0.0, claw: 0.4, food: 0.0, shield: 0.0, baseAtk: 2, hp: 6 },
    special: { name: "Apex Rend", desc: "Purge Red tiles. Massive bonus damage.", req: 18 },
    eraMin: 7, eraMax: 8,
    tags: ["non_avian_dino", "large_body"],
  },

  tyrannosaurus: {
    name: "Tyrannosaurus",
    branch: "Dinosaur Line",
    style: "Apex Predator",
    affinityColor: 0,
    children: ["tyrannosaurus_trait", "tyrannosaurus_trait2", "tyrannosaurus_trait3"],
    delta: { bite: 1.0, tail: 0.0, claw: 0.4, food: 0.0, shield: 0.0, baseAtk: 3, hp: 8 },
    special: { name: "Devour", desc: "Purge Red tiles. Bonus damage and small heal.", req: 18 },
    eraMin: 8, eraMax: 8,
    tags: ["non_avian_dino", "large_body"],
  },

  stegosaurus: {
    name: "Stegosaurus",
    branch: "Armored Line",
    style: "Defensive Plates",
    affinityColor: 4,
    children: ["ankylosaurus", "triceratops", "armored_trait"],
    delta: { bite: 0.0, tail: 0.2, claw: 0.0, food: 0.2, shield: 0.9, baseAtk: 1, hp: 10 },
    special: { name: "Fortify Purge", desc: "Purge Purple tiles. Large shield gain.", req: 18 },
    eraMin: 7, eraMax: 8,
    tags: ["non_avian_dino", "large_body"],
  },

  ankylosaurus: {
    name: "Ankylosaurus",
    branch: "Armored Line",
    style: "Tank",
    affinityColor: 4,
    children: ["triceratops", "armored_trait2", "armored_trait3"],
    delta: { bite: 0.0, tail: 0.2, claw: 0.0, food: 0.2, shield: 1.1, baseAtk: 1, hp: 12 },
    special: { name: "Shield Wall", desc: "Purge Purple tiles. Huge shield + bonus damage.", req: 18 },
    eraMin: 8, eraMax: 8,
    tags: ["non_avian_dino", "large_body"],
  },

  triceratops: {
    name: "Triceratops",
    branch: "Armored Line",
    style: "Guard",
    affinityColor: 4,
    children: ["armored_trait4", "armored_trait5", "armored_trait6"],
    delta: { bite: 0.2, tail: 0.1, claw: 0.1, food: 0.3, shield: 1.2, baseAtk: 1, hp: 12 },
    special: { name: "Bulwark", desc: "Purge Purple tiles. Damage blocked next enemy hit.", req: 18 },
    eraMin: 8, eraMax: 8,
    tags: ["non_avian_dino", "large_body"],
  },

  smilodon: {
    name: "Smilodon",
    branch: "Synapsid Line",
    style: "Sabre Bite",
    affinityColor: 0,
    children: ["smilodon_trait", "smilodon_trait2", "smilodon_trait3"],
    delta: { bite: 1.1, tail: 0.0, claw: 0.2, food: 0.0, shield: 0.0, baseAtk: 2, hp: 6 },
    special: { name: "Savage Rend", desc: "Purge Red tiles. Bonus damage + bleed.", req: 18 },
    eraMin: 8, eraMax: 8,
    tags: ["large_body"],
  },

  mammoth: {
    name: "Mammoth",
    branch: "Synapsid Line",
    style: "Sustain Tank",
    affinityColor: 2,
    children: ["mammoth_trait", "mammoth_trait2", "mammoth_trait3"],
    delta: { bite: 0.1, tail: 0.1, claw: 0.1, food: 0.7, shield: 0.4, baseAtk: 1, hp: 10 },
    special: { name: "Feast Purge", desc: "Purge Green tiles. Big heal + bonus damage.", req: 18 },
    eraMin: 8, eraMax: 8,
    tags: ["large_body"],
  },

  megatherium: {
    name: "Megatherium",
    branch: "Synapsid Line",
    style: "Forager Power",
    affinityColor: 2,
    children: ["megatherium_trait", "megatherium_trait2", "megatherium_trait3"],
    delta: { bite: 0.2, tail: 0.0, claw: 0.2, food: 0.8, shield: 0.2, baseAtk: 1, hp: 9 },
    special: { name: "Harvest Purge", desc: "Purge Green tiles. Heal + shield.", req: 18 },
    eraMin: 8, eraMax: 8,
    tags: ["large_body"],
  },

  armored_trait:   { name:"Armored Trait",   branch:"Armored Line",  style:"Trait", affinityColor:4, children:["armored_trait2","armored_trait3","armored_trait4"], delta:{ bite:0, tail:0, claw:0, food:0.2, shield:0.5, baseAtk:0, hp:6 }, special:{ name:"Fortify", desc:"Purge Purple tiles for shield.", req:18 }, eraMin:7, eraMax:8, tags:["non_avian_dino"] },
  armored_trait2:  { name:"Armored Trait+",  branch:"Armored Line",  style:"Trait", affinityColor:4, children:["armored_trait3","armored_trait4","armored_trait5"], delta:{ bite:0.1, tail:0, claw:0, food:0.2, shield:0.5, baseAtk:0, hp:6 }, special:{ name:"Fortify", desc:"Purge Purple tiles for shield.", req:18 }, eraMin:7, eraMax:8, tags:["non_avian_dino"] },
  armored_trait3:  { name:"Armored Trait++", branch:"Armored Line",  style:"Trait", affinityColor:4, children:["armored_trait4","armored_trait5","armored_trait6"], delta:{ bite:0.1, tail:0.1, claw:0, food:0.2, shield:0.5, baseAtk:0, hp:6 }, special:{ name:"Fortify", desc:"Purge Purple tiles for shield.", req:18 }, eraMin:7, eraMax:8, tags:["non_avian_dino"] },
  armored_trait4:  { name:"Bulwark Trait",   branch:"Armored Line",  style:"Trait", affinityColor:4, children:["armored_trait5","armored_trait6","armored_trait6"], delta:{ bite:0.2, tail:0.1, claw:0.1, food:0.2, shield:0.4, baseAtk:0, hp:6 }, special:{ name:"Fortify", desc:"Purge Purple tiles for shield.", req:18 }, eraMin:7, eraMax:8, tags:["non_avian_dino"] },
  armored_trait5:  { name:"Bulwark Trait+",  branch:"Armored Line",  style:"Trait", affinityColor:4, children:["armored_trait6","armored_trait6","armored_trait6"], delta:{ bite:0.2, tail:0.1, claw:0.1, food:0.2, shield:0.4, baseAtk:0, hp:6 }, special:{ name:"Fortify", desc:"Purge Purple tiles for shield.", req:18 }, eraMin:7, eraMax:8, tags:["non_avian_dino"] },
  armored_trait6:  { name:"Bulwark Trait++", branch:"Armored Line",  style:"Trait", affinityColor:4, children:["armored_trait6","armored_trait6","armored_trait6"], delta:{ bite:0.2, tail:0.1, claw:0.1, food:0.2, shield:0.4, baseAtk:0, hp:6 }, special:{ name:"Fortify", desc:"Purge Purple tiles for shield.", req:18 }, eraMin:7, eraMax:8, tags:["non_avian_dino"] },

  tyrannosaurus_trait:  { name:"Apex Trait",   branch:"Dinosaur Line", style:"Trait", affinityColor:0, children:["tyrannosaurus_trait2","tyrannosaurus_trait3","tyrannosaurus_trait3"], delta:{ bite:0.4, tail:0, claw:0.1, food:0, shield:0, baseAtk:0, hp:5 }, special:{ name:"Devour", desc:"Purge Red tiles for damage.", req:18 }, eraMin:8, eraMax:8, tags:["non_avian_dino","large_body"] },
  tyrannosaurus_trait2: { name:"Apex Trait+",  branch:"Dinosaur Line", style:"Trait", affinityColor:0, children:["tyrannosaurus_trait3","tyrannosaurus_trait3","tyrannosaurus_trait3"], delta:{ bite:0.4, tail:0, claw:0.1, food:0, shield:0, baseAtk:0, hp:5 }, special:{ name:"Devour", desc:"Purge Red tiles for damage.", req:18 }, eraMin:8, eraMax:8, tags:["non_avian_dino","large_body"] },
  tyrannosaurus_trait3: { name:"Apex Trait++", branch:"Dinosaur Line", style:"Trait", affinityColor:0, children:["tyrannosaurus_trait3","tyrannosaurus_trait3","tyrannosaurus_trait3"], delta:{ bite:0.4, tail:0, claw:0.1, food:0, shield:0, baseAtk:0, hp:5 }, special:{ name:"Devour", desc:"Purge Red tiles for damage.", req:18 }, eraMin:8, eraMax:8, tags:["non_avian_dino","large_body"] },

  smilodon_trait:  { name:"Sabre Trait",   branch:"Synapsid Line", style:"Trait", affinityColor:0, children:["smilodon_trait2","smilodon_trait3","smilodon_trait3"], delta:{ bite:0.4, tail:0, claw:0.1, food:0, shield:0, baseAtk:0, hp:5 }, special:{ name:"Savage Rend", desc:"Purge Red tiles for damage.", req:18 }, eraMin:8, eraMax:8, tags:["large_body"] },
  smilodon_trait2: { name:"Sabre Trait+",  branch:"Synapsid Line", style:"Trait", affinityColor:0, children:["smilodon_trait3","smilodon_trait3","smilodon_trait3"], delta:{ bite:0.4, tail:0, claw:0.1, food:0, shield:0, baseAtk:0, hp:5 }, special:{ name:"Savage Rend", desc:"Purge Red tiles for damage.", req:18 }, eraMin:8, eraMax:8, tags:["large_body"] },
  smilodon_trait3: { name:"Sabre Trait++", branch:"Synapsid Line", style:"Trait", affinityColor:0, children:["smilodon_trait3","smilodon_trait3","smilodon_trait3"], delta:{ bite:0.4, tail:0, claw:0.1, food:0, shield:0, baseAtk:0, hp:5 }, special:{ name:"Savage Rend", desc:"Purge Red tiles for damage.", req:18 }, eraMin:8, eraMax:8, tags:["large_body"] },

  mammoth_trait:  { name:"Herd Trait",   branch:"Synapsid Line", style:"Trait", affinityColor:2, children:["mammoth_trait2","mammoth_trait3","mammoth_trait3"], delta:{ bite:0.1, tail:0.1, claw:0.1, food:0.3, shield:0.2, baseAtk:0, hp:6 }, special:{ name:"Feast Purge", desc:"Purge Green tiles for heal.", req:18 }, eraMin:8, eraMax:8, tags:["large_body"] },
  mammoth_trait2: { name:"Herd Trait+",  branch:"Synapsid Line", style:"Trait", affinityColor:2, children:["mammoth_trait3","mammoth_trait3","mammoth_trait3"], delta:{ bite:0.1, tail:0.1, claw:0.1, food:0.3, shield:0.2, baseAtk:0, hp:6 }, special:{ name:"Feast Purge", desc:"Purge Green tiles for heal.", req:18 }, eraMin:8, eraMax:8, tags:["large_body"] },
  mammoth_trait3: { name:"Herd Trait++", branch:"Synapsid Line", style:"Trait", affinityColor:2, children:["mammoth_trait3","mammoth_trait3","mammoth_trait3"], delta:{ bite:0.1, tail:0.1, claw:0.1, food:0.3, shield:0.2, baseAtk:0, hp:6 }, special:{ name:"Feast Purge", desc:"Purge Green tiles for heal.", req:18 }, eraMin:8, eraMax:8, tags:["large_body"] },

  megatherium_trait:  { name:"Harvest Trait",   branch:"Synapsid Line", style:"Trait", affinityColor:2, children:["megatherium_trait2","megatherium_trait3","megatherium_trait3"], delta:{ bite:0.1, tail:0, claw:0.1, food:0.3, shield:0.1, baseAtk:0, hp:6 }, special:{ name:"Harvest Purge", desc:"Purge Green tiles for heal.", req:18 }, eraMin:8, eraMax:8, tags:["large_body"] },
  megatherium_trait2: { name:"Harvest Trait+",  branch:"Synapsid Line", style:"Trait", affinityColor:2, children:["megatherium_trait3","megatherium_trait3","megatherium_trait3"], delta:{ bite:0.1, tail:0, claw:0.1, food:0.3, shield:0.1, baseAtk:0, hp:6 }, special:{ name:"Harvest Purge", desc:"Purge Green tiles for heal.", req:18 }, eraMin:8, eraMax:8, tags:["large_body"] },
  megatherium_trait3: { name:"Harvest Trait++", branch:"Synapsid Line", style:"Trait", affinityColor:2, children:["megatherium_trait3","megatherium_trait3","megatherium_trait3"], delta:{ bite:0.1, tail:0, claw:0.1, food:0.3, shield:0.1, baseAtk:0, hp:6 }, special:{ name:"Harvest Purge", desc:"Purge Green tiles for heal.", req:18 }, eraMin:8, eraMax:8, tags:["large_body"] },
};

/* =========================================================
   Perks + Mutations
   ========================================================= */
const RARITY = {
  common:   { label: "Common",   css: "r-common",   weight: 58 },
  uncommon: { label: "Uncommon", css: "r-uncommon", weight: 28 },
  rare:     { label: "Rare",     css: "r-rare",     weight: 11 },
  epic:     { label: "Epic",     css: "r-epic",     weight: 3 },
};
function pickRarityBias() {
  const pool = Object.values(RARITY);
  const total = pool.reduce((s, r) => s + r.weight, 0);
  let t = Math.random() * total;
  for (const r of pool) { t -= r.weight; if (t <= 0) return r; }
  return RARITY.common;
}

const PERK_POOL = [
  { id:"bleed_fangs", name:"Bleed Fangs", rarity:RARITY.uncommon, desc:"Red clears add Bleed. Bleed deals damage after enemy attacks.", apply(p){ p.perkState.bleedOnRed = true; } },
  { id:"shield_bash", name:"Shield Bash", rarity:RARITY.uncommon, desc:"Gain shield → also deal 30% of shield gained as damage.", apply(p){ p.perkState.shieldBash = true; } },
  { id:"combo_battery", name:"Combo Battery", rarity:RARITY.rare, desc:"If combo ≥ 2, Special charge gain is doubled this move.", apply(p){ p.perkState.comboBattery = true; } },
  { id:"tailwind", name:"Tailwind", rarity:RARITY.common, desc:"Blue clears: +60ms drag time next move (stack).", apply(p){ p.perkState.tailwind = true; } },
  { id:"lucky_leaf", name:"Lucky Leaf", rarity:RARITY.common, desc:"Green clears heal +25% more.", apply(p){ p.perkState.luckyLeaf = true; } },
  { id:"predator_rush", name:"Predator Rush", rarity:RARITY.rare, desc:"On enemy defeat: next move has no enemy counter-attack.", apply(p){ p.perkState.freeCounterOnKill = true; } },
  { id:"crit_hunter", name:"Critical Hunter", rarity:RARITY.epic, desc:"Each combo adds +10% damage (max +40%) this move.", apply(p){ p.perkState.critHunter = true; } },
];

const MUTATION_POOL = [
  { id:"glass_cannon", name:"Glass Cannon", rarity:RARITY.rare, desc:"+3 ATK now, but Max HP -10.", apply(p){ p.attack += 3; p.maxHp = Math.max(20, p.maxHp - 10); p.hp = Math.min(p.hp, p.maxHp);} },
  { id:"iron_skin", name:"Iron Skin", rarity:RARITY.uncommon, desc:"+14 Max HP, but enemy attack +2 forever.", apply(p){ p.maxHp += 14; p.hp = p.maxHp; p.runMods.enemyAtkFlat += 2; } },
  { id:"greedy_mind", name:"Greedy Mind", rarity:RARITY.common, desc:"XP to next level -12%, but heals are -15%.", apply(p){ p.xpToNext = Math.max(10, Math.round(p.xpToNext * 0.88)); p.runMods.healMult *= 0.85; } },
];

/* =========================================================
   State
   ========================================================= */
let board = [];
let cellEls = [];
let tileEls = [];

const state = {
  isDragging: false,
  isResolving: false,
  evoOpen: false,

  dragStartTime: 0,
  dragLimitMs: BASE_DRAG_LIMIT_MS,
  dragRaf: 0,

  pointerId: null,
  selectedRow: null,
  selectedCol: null,
  lastRow: null,
  lastCol: null,
  dragSnapshot: null,
  dragPath: new Set(),

  totalMoves: 0,
  lastCombo: 0,

  player: null,
  enemy: null,
  totalBattlesWon: 0,
  pendingEvos: 0,
  noCounterNextMove: false,

  eraIndex: 0,
  eraEvent: "—",
  extinctTags: new Set(),
};

/* =========================================================
   Board creation
   ========================================================= */
function randomColor() { return randInt(NUM_COLORS); }
function deepCopyBoard(b) { return b.map((row) => row.slice()); }

function createEmptyBoard() {
  board = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null));
}

function generateInitialBoard() {
  createEmptyBoard();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      let color;
      do {
        color = randomColor();
      } while (
        (c >= 2 && board[r][c - 1] === color && board[r][c - 2] === color) ||
        (r >= 2 && board[r - 1][c] === color && board[r - 2][c] === color)
      );
      board[r][c] = color;
    }
  }
}

/* =========================================================
   Era + extinction helpers
   ========================================================= */
function nodeAllowedInEra(node) {
  const min = node.eraMin ?? 0;
  const max = node.eraMax ?? (GEO_TIME.length - 1);
  return state.eraIndex >= min && state.eraIndex <= max;
}
function nodeWiped(node) {
  const tags = node.tags || [];
  return tags.some((t) => state.extinctTags.has(t));
}
function getEraFilteredChildren(nodeId) {
  const node = EVO_GRAPH[nodeId] || EVO_GRAPH.trilobite;
  const raw = (node.children || []).slice();
  return raw.filter((id) => {
    const child = EVO_GRAPH[id];
    if (!child) return false;
    if (!nodeAllowedInEra(child)) return false;
    if (nodeWiped(child)) return false;
    return true;
  });
}

/* =========================================================
   RPG init / enemy spawn
   ========================================================= */
function initDefaultRpg() {
  state.player = {
    level: 1,
    xp: 0,
    xpToNext: 40,
    maxHp: 50,
    hp: 50,
    shield: 0,
    attack: 5,

    evoId: "trilobite",
    build: { bite: 3.0, tail: 2.0, claw: 2.0, food: 2.0, shield: 3.0 },

    perks: [],
    perkState: {
      bleedOnRed: false,
      shieldBash: false,
      comboBattery: false,
      tailwind: false,
      luckyLeaf: false,
      freeCounterOnKill: false,
      critHunter: false,
    },
    runMods: {
      enemyAtkFlat: 0,
      healMult: 1.0,
    },

    special: { name: "Primeval Surge", desc: "Purge affinity colour tiles for bonus damage.", req: 18, charge: 0 },
  };

  state.pendingEvos = 0;
  state.totalBattlesWon = 0;
  state.noCounterNextMove = false;

  state.eraIndex = 0;
  state.eraEvent = "—";
  state.extinctTags = new Set();

  spawnEnemyForBattleNumber();
  updateEraUI();
}

function spawnEnemyForBattleNumber() {
  syncEraFromBattles();

  const n = state.totalBattlesWon + 1;
  const baseHp = 30 + n * 10;

  const era = GEO_TIME[state.eraIndex] || GEO_TIME[0];
  const pool = era.enemyPool || ["Slime"];
  const baseName = pool[(n - 1) % pool.length];

  state.enemy = {
    name: `${baseName} (Era ${era.name})`,
    kind: baseName,
    level: n,
    maxHp: baseHp,
    hp: baseHp,
    bleed: 0,
    eraId: era.id,
  };
}

function updatePortraitAndCredit() {
  const node = EVO_GRAPH[state.player.evoId] || EVO_GRAPH.trilobite;
  const key = getSpeciesKeyForMedia(node.name);

  if (!key || !SPECIES_MEDIA[key]) {
    if (playerPortraitEl) playerPortraitEl.style.display = "none";
    if (playerPortraitFallbackEl) {
      playerPortraitFallbackEl.style.display = "flex";
      playerPortraitFallbackEl.textContent = (node.name?.[0] ?? "?");
    }
    if (playerCreditEl) playerCreditEl.innerHTML = "";
    return;
  }

  const { img, page, credit } = SPECIES_MEDIA[key];
  if (playerPortraitEl) {
    playerPortraitEl.onload = () => {
      playerPortraitEl.style.display = "block";
      if (playerPortraitFallbackEl) playerPortraitFallbackEl.style.display = "none";
    };
    playerPortraitEl.onerror = () => {
      playerPortraitEl.style.display = "none";
      if (playerPortraitFallbackEl) {
        playerPortraitFallbackEl.style.display = "flex";
        playerPortraitFallbackEl.textContent = (node.name?.[0] ?? "?");
      }
    };
    playerPortraitEl.src = img;
  }
  if (playerCreditEl) playerCreditEl.innerHTML = `<a href="${page}" target="_blank" rel="noopener noreferrer">${credit}</a>`;
}

function updateEnemyPortraitAndCredit() {
  const e = state.enemy;
  if (!e) return;

  const media = ENEMY_MEDIA[e.kind];

  if (!media || !media.img) {
    if (enemyPortraitEl) enemyPortraitEl.style.display = "none";
    if (enemyPortraitFallbackEl) {
      enemyPortraitFallbackEl.style.display = "flex";
      enemyPortraitFallbackEl.textContent = (e.kind?.[0] ?? "?");
    }
    if (enemyCreditEl) enemyCreditEl.innerHTML = "";
    return;
  }

  if (enemyPortraitEl) {
    enemyPortraitEl.onload = () => {
      enemyPortraitEl.style.display = "block";
      if (enemyPortraitFallbackEl) enemyPortraitFallbackEl.style.display = "none";
    };
    enemyPortraitEl.onerror = () => {
      enemyPortraitEl.style.display = "none";
      if (enemyPortraitFallbackEl) {
        enemyPortraitFallbackEl.style.display = "flex";
        enemyPortraitFallbackEl.textContent = (e.kind?.[0] ?? "?");
      }
    };
    enemyPortraitEl.src = media.img;
  }
  if (enemyCreditEl) enemyCreditEl.innerHTML = `<a href="${media.page}" target="_blank" rel="noopener noreferrer">${media.credit}</a>`;
}

function updatePerkUI() {
  if (!perkListEl) return;
  const p = state.player;
  if (!p.perks || p.perks.length === 0) {
    perkListEl.textContent = "—";
    return;
  }
  perkListEl.innerHTML = p.perks
    .map((id) => {
      const perk = PERK_POOL.find((x) => x.id === id) || MUTATION_POOL.find((x) => x.id === id);
      const name = perk ? perk.name : id;
      return `<span class="perk-pill">${name}</span>`;
    })
    .join("");
}

function updateSpecialFromNode(node) {
  const p = state.player;
  if (!p.special) p.special = { name: "Special", desc: "", req: 18, charge: 0 };
  p.special.name = node.special?.name ?? "Special";
  p.special.desc = node.special?.desc ?? "Purge affinity colour tiles for bonus damage.";
  p.special.req = node.special?.req ?? 18;
  if (typeof p.special.charge !== "number") p.special.charge = 0;
}

function updateSpecialUI() {
  const p = state.player;
  if (!p) return;

  const node = EVO_GRAPH[p.evoId] || EVO_GRAPH.trilobite;
  const affinity = node.affinityColor ?? 0;

  const req = p.special.req;
  const charge = p.special.charge;

  if (specialFillEl) specialFillEl.style.width = clamp((charge / req) * 100, 0, 100) + "%";
  if (specialMeterTextEl) specialMeterTextEl.textContent = `${Math.min(charge, req)} / ${req}`;
  if (specialAffinityTextEl) specialAffinityTextEl.textContent = `Affinity: ${colorName(affinity)}`;
  if (specialNameEl) specialNameEl.textContent = p.special.name;
  if (specialDescEl) specialDescEl.textContent = p.special.desc;
  if (specialIconEl) specialIconEl.innerHTML = ICON[affinity] || ICON[0];

  if (specialBtnEl) specialBtnEl.disabled = !(charge >= req) || state.isResolving || state.evoOpen;
}

function updateRpgUI() {
  const p = state.player;
  const e = state.enemy;
  if (!p || !e) return;

  const node = EVO_GRAPH[p.evoId] || EVO_GRAPH.trilobite;

  if (playerNameEl) playerNameEl.textContent = `${node.name} (Lv.${p.level})`;
  if (playerLevelEl) playerLevelEl.textContent = p.level;
  if (playerAttackEl) playerAttackEl.textContent = p.attack;
  if (playerPathEl) playerPathEl.textContent = node.branch;
  if (playerStyleEl) playerStyleEl.textContent = node.style;

  const safeHp = Math.max(0, Math.round(p.hp));
  if (playerHpTextEl) playerHpTextEl.textContent = `${safeHp} / ${p.maxHp}`;
  if (playerHpFillEl) playerHpFillEl.style.width = clamp((p.hp / p.maxHp) * 100, 0, 100) + "%";

  const safeShield = Math.max(0, Math.round(p.shield));
  if (playerShieldTextEl) playerShieldTextEl.textContent = `${safeShield}`;
  if (playerShieldFillEl) playerShieldFillEl.style.width = clamp((p.shield / 60) * 100, 0, 100) + "%";

  if (playerXpTextEl) playerXpTextEl.textContent = `${Math.round(p.xp)} / ${p.xpToNext}`;
  if (playerXpFillEl) playerXpFillEl.style.width = clamp((p.xp / p.xpToNext) * 100, 0, 100) + "%";

  const safeEnemyHp = Math.max(0, Math.round(e.hp));
  if (enemyNameEl) enemyNameEl.textContent = e.name;
  if (enemyHpTextEl) enemyHpTextEl.textContent = `${safeEnemyHp} / ${e.maxHp}`;
  if (enemyHpFillEl) enemyHpFillEl.style.width = clamp((e.hp / e.maxHp) * 100, 0, 100) + "%";

  if (battleNumberEl) battleNumberEl.textContent = state.totalBattlesWon + 1;

  updatePortraitAndCredit();
  updateEnemyPortraitAndCredit();
  updatePerkUI();

  updateSpecialFromNode(node);
  updateSpecialUI();
  updateEraUI();
}

/* =========================================================
   Save / Load
   ========================================================= */
function saveGame() {
  try {
    const data = {
      board,
      totalMoves: state.totalMoves,
      totalBattlesWon: state.totalBattlesWon,
      pendingEvos: state.pendingEvos,
      noCounterNextMove: state.noCounterNextMove,
      dragLimitMs: state.dragLimitMs,
      eraIndex: state.eraIndex,
      eraEvent: state.eraEvent,
      extinctTags: Array.from(state.extinctTags),
      player: state.player,
      enemy: state.enemy,
    };
    localStorage.setItem(SAVE_KEY_V8, JSON.stringify(data));
  } catch {}
}

function loadGame() {
  let raw = localStorage.getItem(SAVE_KEY_V8);
  if (!raw) {
    for (const k of SAVE_KEYS_OLD) {
      raw = localStorage.getItem(k);
      if (raw) break;
    }
  }

  if (!raw) {
    generateInitialBoard();
    initDefaultRpg();
    state.totalMoves = 0;
    state.dragLimitMs = BASE_DRAG_LIMIT_MS;
    return;
  }

  try {
    const data = JSON.parse(raw);

    if (data.board && data.board.length === ROWS && data.board[0]?.length === COLS) board = data.board;
    else generateInitialBoard();

    if (data.player && data.enemy) {
      state.player = data.player;
      state.enemy = data.enemy;
    } else {
      initDefaultRpg();
    }

    const p = state.player;
    if (!p.evoId) p.evoId = "trilobite";
    if (!p.build) p.build = { bite: 3, tail: 2, claw: 2, food: 2, shield: 3 };
    if (!p.special) p.special = { name: "Special", desc: "", req: 18, charge: 0 };
    if (typeof p.special.charge !== "number") p.special.charge = 0;
    if (!p.perks) p.perks = [];
    if (!p.perkState) {
      p.perkState = {
        bleedOnRed: false, shieldBash: false, comboBattery: false,
        tailwind: false, luckyLeaf: false, freeCounterOnKill: false, critHunter: false,
      };
    }
    if (!p.runMods) p.runMods = { enemyAtkFlat: 0, healMult: 1.0 };
    if (typeof p.runMods.healMult !== "number") p.runMods.healMult = 1.0;

    if (typeof state.enemy.bleed !== "number") state.enemy.bleed = 0;
    if (!state.enemy.kind) {
      // attempt to parse kind from "X (Era ...)"
      state.enemy.kind = (state.enemy.name || "").split(" (Era")[0] || "Enemy";
    }

    state.totalBattlesWon = typeof data.totalBattlesWon === "number" ? data.totalBattlesWon : 0;
    state.totalMoves = typeof data.totalMoves === "number" ? data.totalMoves : 0;
    state.pendingEvos = typeof data.pendingEvos === "number" ? data.pendingEvos : 0;
    state.noCounterNextMove = !!data.noCounterNextMove;
    state.dragLimitMs = typeof data.dragLimitMs === "number" ? data.dragLimitMs : BASE_DRAG_LIMIT_MS;

    state.eraIndex = typeof data.eraIndex === "number" ? data.eraIndex : totalBattlesToEraIndex(state.totalBattlesWon);
    state.eraEvent = typeof data.eraEvent === "string" ? data.eraEvent : "—";
    state.extinctTags = new Set(Array.isArray(data.extinctTags) ? data.extinctTags : []);

    syncEraFromBattles();

  } catch {
    generateInitialBoard();
    initDefaultRpg();
    state.totalMoves = 0;
    state.dragLimitMs = BASE_DRAG_LIMIT_MS;
  }
}

/* =========================================================
   Board DOM
   ========================================================= */
function buildBoardDom() {
  if (!boardEl) return;

  boardEl.innerHTML = "";
  cellEls = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null));
  tileEls = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null));

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.row = r;
      cell.dataset.col = c;

      const tile = document.createElement("div");
      tile.className = "tile color-0";
      tile.setAttribute("role", "img");
      tile.setAttribute("aria-label", "Tile");
      cell.appendChild(tile);

      boardEl.appendChild(cell);
      cellEls[r][c] = cell;
      tileEls[r][c] = tile;
    }
  }
}

function setTileVisual(r, c, color) {
  const tile = tileEls[r][c];
  tile.className = `tile color-${color}`;
  tile.innerHTML = ICON[color] || "";
  tile.setAttribute("aria-label", `${colorName(color)} tile`);
  if (state.isDragging && state.selectedRow === r && state.selectedCol === c) tile.classList.add("selected");
}

function renderAllTiles() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      setTileVisual(r, c, board[r][c]);
      cellEls[r][c].classList.toggle("path", state.dragPath.has(keyOf(r, c)));
    }
  }
}

function injectLegendSvgs() {
  document.querySelectorAll(".legend-icon").forEach((el) => {
    const color = parseInt(el.dataset.color, 10);
    el.innerHTML = ICON[color] || "";
  });
}

/* =========================================================
   Pointer -> cell
   ========================================================= */
function getCellFromPointer(clientX, clientY) {
  const rect = boardEl.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  if (x < 0 || y < 0 || x > rect.width || y > rect.height) return null;
  const cw = rect.width / COLS;
  const ch = rect.height / ROWS;
  return { row: Math.floor(y / ch), col: Math.floor(x / cw) };
}

/* =========================================================
   Swap + visuals
   ========================================================= */
function swapBoard(r1, c1, r2, c2) {
  const tmp = board[r1][c1];
  board[r1][c1] = board[r2][c2];
  board[r2][c2] = tmp;
}

function clearDragVisuals() {
  state.dragPath.forEach((k) => {
    const [r, c] = k.split(",").map(Number);
    cellEls[r][c].classList.remove("path");
  });
  state.dragPath.clear();
}

/* =========================================================
   Drag timer (rAF)
   ========================================================= */
function stopDragTimer() {
  if (state.dragRaf) cancelAnimationFrame(state.dragRaf);
  state.dragRaf = 0;
  updateTimeLeft(0);
}
function startDragTimer() {
  const tick = () => {
    const elapsed = performance.now() - state.dragStartTime;
    const remaining = state.dragLimitMs - elapsed;
    updateTimeLeft(remaining);
    if (remaining <= 0) {
      endDrag(true);
      return;
    }
    state.dragRaf = requestAnimationFrame(tick);
  };
  state.dragRaf = requestAnimationFrame(tick);
}

/* =========================================================
   Drag flow
   ========================================================= */
function startDrag(row, col, pointerId) {
  if (state.isResolving || state.evoOpen) return;

  state.isDragging = true;
  state.pointerId = pointerId;
  state.dragStartTime = performance.now();

  state.selectedRow = row;
  state.selectedCol = col;
  state.lastRow = row;
  state.lastCol = col;

  state.dragSnapshot = deepCopyBoard(board);
  clearDragVisuals();
  state.dragPath.add(keyOf(row, col));
  cellEls[row][col].classList.add("path");
  tileEls[row][col].classList.add("selected");

  startDragTimer();
}

function handleDragMove(clientX, clientY) {
  if (!state.isDragging || state.isResolving || state.evoOpen) return;

  const cell = getCellFromPointer(clientX, clientY);
  if (!cell) return;

  const { row, col } = cell;
  if (row === state.lastRow && col === state.lastCol) return;

  const dr = Math.abs(row - state.lastRow);
  const dc = Math.abs(col - state.lastCol);
  if (dr + dc !== 1) return;

  swapBoard(state.lastRow, state.lastCol, row, col);

  setTileVisual(state.lastRow, state.lastCol, board[state.lastRow][state.lastCol]);
  setTileVisual(row, col, board[row][col]);

  tileEls[state.lastRow][state.lastCol].animate([{ transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 110, easing: "cubic-bezier(.2,.9,.2,1)" });
  tileEls[row][col].animate([{ transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 110, easing: "cubic-bezier(.2,.9,.2,1)" });

  tileEls[state.lastRow][state.lastCol].classList.remove("selected");
  state.selectedRow = row;
  state.selectedCol = col;
  tileEls[row][col].classList.add("selected");

  state.dragPath.add(keyOf(row, col));
  cellEls[row][col].classList.add("path", "trail");
  setTimeout(() => cellEls[row][col].classList.remove("trail"), 220);

  state.lastRow = row;
  state.lastCol = col;
}

function cancelDrag(reason = "Reverted") {
  if (!state.isDragging) return;

  state.isDragging = false;

  try { if (state.pointerId != null && boardEl.hasPointerCapture(state.pointerId)) boardEl.releasePointerCapture(state.pointerId); } catch {}

  stopDragTimer();

  if (state.dragSnapshot) board = deepCopyBoard(state.dragSnapshot);
  if (state.selectedRow !== null && state.selectedCol !== null) tileEls[state.selectedRow][state.selectedCol].classList.remove("selected");

  state.selectedRow = null;
  state.selectedCol = null;
  state.lastRow = null;
  state.lastCol = null;
  state.pointerId = null;

  clearDragVisuals();
  renderAllTiles();
  setBattleLog(`${reason}. (Drag reverted)`);
}

function endDrag(timeUp = false) {
  if (!state.isDragging) return;

  state.isDragging = false;
  stopDragTimer();

  if (state.selectedRow !== null && state.selectedCol !== null) tileEls[state.selectedRow][state.selectedCol].classList.remove("selected");

  state.selectedRow = null;
  state.selectedCol = null;
  state.lastRow = null;
  state.lastCol = null;

  clearDragVisuals();

  state.totalMoves++;
  if (totalMovesEl) totalMovesEl.textContent = state.totalMoves;

  const counter = state.noCounterNextMove ? false : true;
  state.noCounterNextMove = false;

  resolveBoardCombosAnimated({ enemyCounter: counter, allowEvo: true });
}

/* =========================================================
   Matching / gravity / animations
   ========================================================= */
function findMatches() {
  const toClear = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => false));
  let foundAny = false;

  for (let r = 0; r < ROWS; r++) {
    let len = 1;
    for (let c = 1; c <= COLS; c++) {
      const cur = c < COLS ? board[r][c] : null;
      const prev = board[r][c - 1];
      if (cur !== null && cur === prev) len++;
      else {
        if (prev !== null && len >= 3) {
          for (let k = 0; k < len; k++) { toClear[r][c - 1 - k] = true; foundAny = true; }
        }
        len = 1;
      }
    }
  }

  for (let c = 0; c < COLS; c++) {
    let len = 1;
    for (let r = 1; r <= ROWS; r++) {
      const cur = r < ROWS ? board[r][c] : null;
      const prev = board[r - 1][c];
      if (cur !== null && cur === prev) len++;
      else {
        if (prev !== null && len >= 3) {
          for (let k = 0; k < len; k++) { toClear[r - 1 - k][c] = true; foundAny = true; }
        }
        len = 1;
      }
    }
  }

  return { toClear, foundAny };
}

function applyClears(toClear) {
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (toClear[r][c]) board[r][c] = null;
}

function applyGravityWithMap() {
  const dropMap = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => 0));

  for (let c = 0; c < COLS; c++) {
    const items = [];
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r][c] !== null) items.push({ color: board[r][c], fromRow: r });
    }

    let writeRow = ROWS - 1;
    for (const it of items) {
      const newRow = writeRow;
      board[newRow][c] = it.color;
      dropMap[newRow][c] = newRow - it.fromRow;
      if (newRow !== it.fromRow) board[it.fromRow][c] = null;
      writeRow--;
    }

    let spawnIndex = 0;
    for (let r = writeRow; r >= 0; r--) {
      board[r][c] = randomColor();
      dropMap[r][c] = r + 1 + spawnIndex;
      spawnIndex++;
    }
  }
  return dropMap;
}

function cellSizePx() {
  const rect = cellEls[0][0].getBoundingClientRect();
  return Math.max(1, rect.height);
}

async function animateClears(toClear) {
  const anims = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!toClear[r][c]) continue;
      const tile = tileEls[r][c];
      tile.classList.add("clearing");
      const a = tile.animate(
        [
          { transform: "scale(1)", opacity: 1, filter: "brightness(1.0)" },
          { transform: "scale(1.15)", opacity: 1, filter: "brightness(1.25)" },
          { transform: "scale(0.15)", opacity: 0, filter: "brightness(1.4) blur(1px)" },
        ],
        { duration: 220, easing: "cubic-bezier(.2,.9,.2,1)" }
      );
      anims.push(a.finished.catch(() => {}));
    }
  }
  await Promise.all(anims);
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      tileEls[r][c].classList.remove("clearing");
}

async function animateDrops(dropMap) {
  const px = cellSizePx();
  const anims = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const d = dropMap[r][c];
      if (d <= 0) continue;
      const tile = tileEls[r][c];
      const offset = -d * px;
      const delay = Math.min(140, d * 10);
      const a = tile.animate(
        [
          { transform: `translateY(${offset}px) scale(0.98)`, opacity: 0.85 },
          { transform: "translateY(8px) scale(1.02)", opacity: 1 },
          { transform: "translateY(0px) scale(1)", opacity: 1 },
        ],
        { duration: 260, delay, easing: "cubic-bezier(.15,.85,.2,1)" }
      );
      anims.push(a.finished.catch(() => {}));
    }
  }
  await Promise.all(anims);
}

/* =========================================================
   Evolution card logic
   ========================================================= */
function badgeForNodeId(nodeId) {
  const node = EVO_GRAPH[nodeId];
  const key = getSpeciesKeyForMedia(node?.name || "");
  if (!key || !SPECIES_MEDIA[key]) return null;
  return SPECIES_MEDIA[key].img;
}

function addDeltas(build, delta) {
  return {
    bite: +(build.bite + (delta.bite || 0)).toFixed(2),
    tail: +(build.tail + (delta.tail || 0)).toFixed(2),
    claw: +(build.claw + (delta.claw || 0)).toFixed(2),
    food: +(build.food + (delta.food || 0)).toFixed(2),
    shield: +(build.shield + (delta.shield || 0)).toFixed(2),
  };
}

function formatStatLine(label, oldV, newV) {
  const delta = +(newV - oldV).toFixed(2);
  const sign = delta >= 0 ? "+" : "";
  return `${label}: x${oldV.toFixed(1)} → x${newV.toFixed(1)} (${sign}${delta.toFixed(1)})`;
}

function drawPerkCandidate() {
  const rar = pickRarityBias();
  const candidates = PERK_POOL.filter((p) => p.rarity.css === rar.css);
  const list = candidates.length ? candidates : PERK_POOL;
  return list[randInt(list.length)];
}
function drawMutationCandidate() {
  const rar = pickRarityBias();
  const candidates = MUTATION_POOL.filter((m) => m.rarity.css === rar.css);
  const list = candidates.length ? candidates : MUTATION_POOL;
  return list[randInt(list.length)];
}

function buildCardSetForLevelUp() {
  const p = state.player;
  const children = getEraFilteredChildren(p.evoId);

  for (let i = children.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [children[i], children[j]] = [children[j], children[i]];
  }

  const cards = [];
  const wantMoreEvolve = (state.eraIndex <= 1);
  const evolveCount = wantMoreEvolve ? 2 : 1;

  for (let i = 0; i < Math.min(evolveCount, children.length); i++) {
    cards.push({ type: "evo", id: children[i] });
  }

  let perk = drawPerkCandidate();
  let guard = 0;
  while (p.perks.includes(perk.id) && guard++ < 10) perk = drawPerkCandidate();
  cards.push({ type: "perk", perkId: perk.id });

  if (cards.length < 3) {
    if (children.length > evolveCount && Math.random() < 0.55) cards.push({ type: "evo", id: children[evolveCount] });
    else cards.push({ type: "mutation", mutId: drawMutationCandidate().id });
  }

  while (cards.length < 3) cards.push({ type: "trait" });

  const uniq = [];
  const seen = new Set();
  for (const c of cards) {
    const k = c.type + ":" + (c.id || c.perkId || c.mutId || "trait");
    if (seen.has(k)) continue;
    seen.add(k);
    uniq.push(c);
    if (uniq.length === 3) break;
  }
  while (uniq.length < 3) uniq.push({ type: "trait" });

  const hasEvo = uniq.some(x => x.type === "evo");
  if (!hasEvo) uniq[0] = { type: "mutation", mutId: drawMutationCandidate().id };

  return uniq;
}

function openEvolutionModal() {
  state.evoOpen = true;
  evoOverlayEl.classList.remove("hidden");
  evoChoicesEl.innerHTML = "";

  const p = state.player;
  const currentNode = EVO_GRAPH[p.evoId] || EVO_GRAPH.trilobite;
  const affinity = currentNode.affinityColor ?? 0;

  evoSubEl.textContent = `From "${currentNode.name}" · Era ${GEO_TIME[state.eraIndex]?.name || "—"} · Affinity: ${colorName(affinity)} · Pick 1 card`;

  const picks = buildCardSetForLevelUp();
  picks.forEach((pick) => {
    const div = document.createElement("div");
    div.className = "choice";

    let title = "";
    let sub = "";
    let desc = "";
    let badgeHtml = "";
    let rarity = RARITY.common;
    let delta = null;

    if (pick.type === "evo") {
      const node = EVO_GRAPH[pick.id] || currentNode;
      delta = node.delta;
      rarity = pickRarityBias();
      title = `Evolve: ${node.name}`;
      sub = `${node.branch} • ${node.style}`;
      desc = `Advance into next form (linked evolution).`;
      const badgeImg = badgeForNodeId(pick.id);
      badgeHtml = badgeImg ? `<img src="${badgeImg}" alt="${node.name}">` : `<div class="badge-fallback">${(node.name || "?")[0]}</div>`;
    } else if (pick.type === "perk") {
      const perk = PERK_POOL.find((x) => x.id === pick.perkId);
      rarity = perk?.rarity || pickRarityBias();
      title = `Perk: ${perk?.name || "Unknown"}`;
      sub = `Passive ability`;
      desc = perk?.desc || "";
      badgeHtml = `<div class="badge-fallback">★</div>`;
    } else if (pick.type === "mutation") {
      const mut = MUTATION_POOL.find((x) => x.id === pick.mutId);
      rarity = mut?.rarity || pickRarityBias();
      title = `Mutation: ${mut?.name || "Unknown"}`;
      sub = `Trade‑off`;
      desc = mut?.desc || "";
      badgeHtml = `<div class="badge-fallback">⚗</div>`;
    } else {
      rarity = RARITY.common;
      title = `Trait: Minor Growth`;
      sub = `Safe pick`;
      desc = `Stay as ${currentNode.name}. Gain small stacked bonuses + HP.`;
      badgeHtml = `<div class="badge-fallback">${(currentNode.name || "?")[0]}</div>`;
      delta = { bite: 0.2, tail: 0.2, claw: 0.2, food: 0.2, shield: 0.2, baseAtk: 0, hp: 6 };
    }

    let statHtml = "";
    if (delta) {
      const newBuild = addDeltas(p.build, delta);
      statHtml = `
        <div class="c-stats">
          <div class="statline"><span>${formatStatLine("Bite", p.build.bite, newBuild.bite)}</span><span></span></div>
          <div class="statline"><span>${formatStatLine("Tail", p.build.tail, newBuild.tail)}</span><span></span></div>
          <div class="statline"><span>${formatStatLine("Claw", p.build.claw, newBuild.claw)}</span><span></span></div>
          <div class="statline"><span>${formatStatLine("Food", p.build.food, newBuild.food)}</span><span></span></div>
          <div class="statline"><span>${formatStatLine("Defend", p.build.shield, newBuild.shield)}</span><span></span></div>
          <div class="statline"><span>HP +${delta.hp || 0} • ATK +${delta.baseAtk || 0}</span><span></span></div>
        </div>`;
    }

    div.innerHTML = `
      <div class="rarity ${rarity.css}">${rarity.label}</div>
      <div class="c-top">
        <div class="c-badge">${badgeHtml}</div>
        <div>
          <div class="c-name">${title}</div>
          <div class="c-creature">${sub}</div>
        </div>
      </div>
      <div class="c-desc">${desc}</div>
      ${statHtml}
    `;

    div.addEventListener("click", () => {
      evoOverlayEl.classList.add("hidden");
      state.evoOpen = false;

      applyCardPick(pick, delta);

      state.pendingEvos = Math.max(0, state.pendingEvos - 1);
      saveGame();

      if (state.pendingEvos > 0) setTimeout(openEvolutionModal, 120);
      else state.isResolving = false;
    });

    evoChoicesEl.appendChild(div);
  });
}

function applyCardPick(pick, delta) {
  const p = state.player;
  const currentNode = EVO_GRAPH[p.evoId] || EVO_GRAPH.trilobite;

  if (pick.type === "evo") {
    const node = EVO_GRAPH[pick.id] || currentNode;

    p.build = addDeltas(p.build, delta || {});
    p.maxHp += (delta?.hp || 0);
    p.hp = p.maxHp;
    p.attack += (delta?.baseAtk || 0);
    p.evoId = pick.id;

    updateSpecialFromNode(node);
    p.special.charge = Math.min(p.special.req - 1, p.special.charge);

    updateRpgUI();
    setBattleLog(`Evolved into ${node.name}. Stats stacked.`);
    return;
  }

  if (pick.type === "perk") {
    const perk = PERK_POOL.find((x) => x.id === pick.perkId);
    if (perk && !p.perks.includes(perk.id)) {
      p.perks.push(perk.id);
      perk.apply(p);
      updateRpgUI();
      setBattleLog(`Gained perk: ${perk.name}.`);
    } else {
      setBattleLog(`Perk already owned. No change.`);
    }
    return;
  }

  if (pick.type === "mutation") {
    const mut = MUTATION_POOL.find((x) => x.id === pick.mutId);
    if (mut) {
      p.perks.push(mut.id);
      mut.apply(p);
      updateRpgUI();
      setBattleLog(`Mutation applied: ${mut.name}.`);
    }
    return;
  }

  if (delta) {
    p.build = addDeltas(p.build, delta);
    p.maxHp += (delta.hp || 0);
    p.hp = p.maxHp;
    p.attack += (delta.baseAtk || 0);
    updateRpgUI();
    setBattleLog(`Trait growth applied. Multipliers stacked.`);
  }
}

/* =========================================================
   Special attack
   ========================================================= */
async function castSpecial() {
  const p = state.player;
  if (state.isResolving || state.evoOpen) return;
  if (p.special.charge < p.special.req) return;

  const node = EVO_GRAPH[p.evoId] || EVO_GRAPH.trilobite;
  const affinity = node.affinityColor ?? 0;

  state.isResolving = true;
  if (specialBtnEl) specialBtnEl.disabled = true;

  p.special.charge = 0;
  updateSpecialUI();

  const toClear = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => false));
  let purged = 0;

  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (board[r][c] === affinity) { toClear[r][c] = true; purged++; }

  if (purged === 0) {
    p.special.charge = Math.floor(p.special.req * 0.5);
    state.isResolving = false;
    updateRpgUI();
    setBattleLog(`Special used, but no ${colorName(affinity)} tiles. Partial refund.`);
    saveGame();
    return;
  }

  await animateClears(toClear);
  applyClears(toClear);
  const dropMap = applyGravityWithMap();
  renderAllTiles();
  await animateDrops(dropMap);

  const bonusDamage = purged * 2 + Math.round(p.attack * 0.8);
  state.enemy.hp -= bonusDamage;

  let log = `Special: ${p.special.name}! Purged ${purged} ${colorName(affinity)} tiles → +${bonusDamage} dmg.`;

  if (state.enemy.hp <= 0) {
    state.enemy.hp = 0;
    const killXp = 10 + state.enemy.level * 5;
    p.xp += killXp;
    log += ` Enemy defeated! +${killXp} XP.`;
    state.totalBattlesWon++;
    spawnEnemyForBattleNumber();
    log += " New enemy appears.";
  }

  await resolveBoardCombosAnimated({ enemyCounter: false, allowEvo: true, skipLock: true });

  updateRpgUI();
  setBattleLog(log);
  saveGame();

  if (!state.evoOpen) state.isResolving = false;
}

/* =========================================================
   RPG effects
   ========================================================= */
function applyRpgEffects(combo, colorCounts, opts = { enemyCounter: true, allowEvo: true }) {
  const p = state.player;
  const e = state.enemy;
  const b = p.build;

  const reds = colorCounts[0];
  const blues = colorCounts[1];
  const greens = colorCounts[2];
  const yellows = colorCounts[3];
  const purples = colorCounts[4];

  const log = [];

  const bite = Math.round(reds * b.bite);
  const tail = Math.round(blues * b.tail);
  const claw = Math.round(yellows * b.claw);

  const baseAttack = bite + tail + claw;
  const comboMul = 1 + (combo - 1) * 0.25;

  let perkMul = 1.0;
  if (p.perkState.critHunter) perkMul += Math.min(0.4, (combo - 1) * 0.10);

  let damage = Math.round(((baseAttack * comboMul) * perkMul) + p.attack);
  if (baseAttack === 0) damage = 0;

  if (damage > 0) {
    e.hp -= damage;
    log.push(`Attack: Bite ${bite}, Tail ${tail}, Claw ${claw} · Combo x${combo} → ${damage} dmg`);
  }

  let heal = Math.round(greens * b.food);
  if (p.perkState.luckyLeaf) heal = Math.round(heal * 1.25);
  heal = Math.round(heal * (p.runMods.healMult || 1));

  if (heal > 0) {
    const oldHp = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + heal);
    const actual = Math.round(p.hp - oldHp);
    if (actual > 0) log.push(`Food healed +${actual} HP`);
  }

  const shieldGain = Math.round(purples * b.shield + Math.max(0, combo - 1));
  if (shieldGain > 0) {
    p.shield = Math.min(60, p.shield + shieldGain);
    log.push(`Defend gained +${shieldGain} shield`);

    if (p.perkState.shieldBash) {
      const bash = Math.max(1, Math.round(shieldGain * 0.30));
      e.hp -= bash;
      log.push(`Shield Bash → ${bash} bonus dmg`);
    }
  }

  if (p.perkState.bleedOnRed && reds > 0) {
    const add = Math.max(1, Math.round(reds * 0.8));
    e.bleed = (e.bleed || 0) + add;
    log.push(`Bleed +${add} (from Red clears)`);
  }

  const node = EVO_GRAPH[p.evoId] || EVO_GRAPH.trilobite;
  const affinity = node.affinityColor ?? 0;

  let affinityClears = colorCounts[affinity] || 0;
  if (p.perkState.comboBattery && combo >= 2) affinityClears *= 2;

  p.special.charge = Math.min(p.special.req, p.special.charge + affinityClears);
  if (affinityClears > 0) log.push(`Special charge +${affinityClears} (from ${colorName(affinity)} clears)`);

  if (p.perkState.tailwind && blues > 0) {
    state.dragLimitMs = clamp(state.dragLimitMs + blues * 60, 3600, 7800);
    log.push(`Tailwind: next move +${blues * 60}ms (limit now ${state.dragLimitMs}ms)`);
  }

  if (e.hp <= 0) {
    e.hp = 0;
    const killXp = 10 + e.level * 5;
    p.xp += killXp;
    log.push(`Enemy defeated! +${killXp} XP`);

    state.totalBattlesWon++;
    spawnEnemyForBattleNumber();
    p.shield = Math.min(60, p.shield + 6);
    log.push(`New enemy appears... (shield +6)`);

    if (p.perkState.freeCounterOnKill) {
      state.noCounterNextMove = true;
      log.push(`Predator Rush: next move has no counter-attack`);
    }
  } else if (opts.enemyCounter) {
    const enemyAttack = Math.round(4 + e.level * 2 + (p.runMods.enemyAtkFlat || 0));
    let incoming = enemyAttack;
    const blocked = Math.min(p.shield, incoming);
    incoming -= blocked;
    p.shield -= blocked;

    if (incoming > 0) {
      p.hp -= incoming;
      log.push(`Enemy strikes back! -${incoming} HP (blocked ${blocked})`);
    } else {
      log.push(`Enemy strikes back! All blocked (${blocked})`);
    }

    if ((e.bleed || 0) > 0) {
      const tick = Math.max(1, Math.round(e.bleed * 0.65));
      e.hp -= tick;
      e.bleed = Math.max(0, e.bleed - 1);
      log.push(`Bleed tick → ${tick} dmg`);

      if (e.hp <= 0) {
        e.hp = 0;
        const killXp = 10 + e.level * 5;
        p.xp += killXp;
        log.push(`Enemy defeated by Bleed! +${killXp} XP`);

        state.totalBattlesWon++;
        spawnEnemyForBattleNumber();
        log.push(`New enemy appears.`);
      }
    }

    if (p.hp <= 0) {
      p.hp = p.maxHp;
      p.shield = 0;
      e.hp = e.maxHp;
      e.bleed = 0;
      log.push(`You fainted... HP restored, shield cleared, battle reset!`);
    }
  }

  while (p.xp >= p.xpToNext) {
    p.xp -= p.xpToNext;
    p.level++;
    p.xpToNext = Math.round(p.xpToNext * 1.5);

    p.maxHp += 8;
    p.attack += 1;
    p.hp = p.maxHp;

    state.pendingEvos += 1;
    log.push(`Level up! Now Lv.${p.level}. Card choice available.`);
  }

  updateRpgUI();
  setBattleLog(log.join("\n"));
  saveGame();

  if (opts.allowEvo && state.pendingEvos > 0 && !state.evoOpen) {
    state.evoOpen = true;
    state.isResolving = true;
    openEvolutionModal();
  }
}

/* =========================================================
   Resolve combos (unlock hotfix)
   ========================================================= */
async function resolveBoardCombosAnimated(opts = { enemyCounter: true, allowEvo: true, skipLock: false }) {
  if (state.evoOpen) return;
  if (state.isResolving && !opts.skipLock) return;

  if (!opts.skipLock) state.isResolving = true;

  let combo = 0;
  const colorCounts = Array(NUM_COLORS).fill(0);

  while (true) {
    const { toClear, foundAny } = findMatches();
    if (!foundAny) break;

    combo++;
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        if (toClear[r][c] && board[r][c] !== null) colorCounts[board[r][c]]++;

    await animateClears(toClear);
    applyClears(toClear);

    const dropMap = applyGravityWithMap();
    renderAllTiles();
    await animateDrops(dropMap);
    await sleep(25);
  }

  state.lastCombo = combo;
  if (lastComboEl) lastComboEl.textContent = combo;

  renderAllTiles();

  if (combo > 0) {
    applyRpgEffects(combo, colorCounts, { enemyCounter: opts.enemyCounter, allowEvo: opts.allowEvo });
    if (!state.evoOpen && !opts.skipLock) state.isResolving = false;
  } else {
    setBattleLog("No matches this move. Try a different path!");
    saveGame();
    if (!state.evoOpen && !opts.skipLock) state.isResolving = false;
  }

  updateSpecialUI();
}

/* =========================================================
   Pointer Events
   ========================================================= */
function onPointerDown(e) {
  const cell = e.target.closest(".cell");
  if (!cell) return;
  if (state.isResolving || state.evoOpen) return;

  try { boardEl.setPointerCapture(e.pointerId); } catch {}
  const r = parseInt(cell.dataset.row, 10);
  const c = parseInt(cell.dataset.col, 10);
  startDrag(r, c, e.pointerId);
}

function onPointerMove(e) {
  if (!state.isDragging) return;
  if (state.pointerId !== e.pointerId) return;
  handleDragMove(e.clientX, e.clientY);
}

function onPointerUp(e) {
  if (!state.isDragging) return;
  if (state.pointerId !== e.pointerId) return;

  try { if (boardEl.hasPointerCapture(e.pointerId)) boardEl.releasePointerCapture(e.pointerId); } catch {}
  endDrag(false);
  state.pointerId = null;
}

function onKeyDown(e) {
  if (e.key === "Escape" && state.isDragging) cancelDrag("Reverted");
}

/* =========================================================
   Restart
   ========================================================= */
function restartRun() {
  state.evoOpen = false;
  if (evoOverlayEl) evoOverlayEl.classList.add("hidden");
  state.pendingEvos = 0;

  stopDragTimer();
  state.isDragging = false;
  state.isResolving = false;

  clearDragVisuals();
  updateTimeLeft(0);

  state.totalMoves = 0;
  if (totalMovesEl) totalMovesEl.textContent = "0";

  state.dragLimitMs = BASE_DRAG_LIMIT_MS;

  generateInitialBoard();
  initDefaultRpg();

  renderAllTiles();
  updateRpgUI();
  setBattleLog("New run started. Drag tiles to fight!");
  saveGame();
}

/* =========================================================
   Era sync
   ========================================================= */
function maybeTriggerExtinction(era) {
  if (!era.extinctionEvents || era.extinctionEvents.length === 0) return "—";
  if (Math.random() > (era.extinctionChance || 0)) return "—";
  const ev = era.extinctionEvents[Math.floor(Math.random() * era.extinctionEvents.length)];
  (ev.wipeTags || []).forEach((t) => state.extinctTags.add(t));
  return ev.name || "Extinction Event";
}
function syncEraFromBattles() {
  const newIdx = totalBattlesToEraIndex(state.totalBattlesWon);
  if (newIdx !== state.eraIndex) {
    state.eraIndex = newIdx;
    const era = GEO_TIME[state.eraIndex];
    state.eraEvent = maybeTriggerExtinction(era);

    const cur = EVO_GRAPH[state.player?.evoId || "trilobite"] || EVO_GRAPH.trilobite;
    const curTags = cur.tags || [];
    const hit = curTags.some((t) => state.extinctTags.has(t));
    if (hit && state.player) {
      state.player.maxHp = Math.max(20, state.player.maxHp - 6);
      state.player.hp = Math.min(state.player.hp, state.player.maxHp);
      setBattleLog(`⚠ Era shift: ${era.name}. ${state.eraEvent}! Bottleneck (-6 Max HP).`);
    } else {
      setBattleLog(`🕒 Era shift: ${era.name}. Event: ${state.eraEvent}`);
    }
  }
  updateEraUI();
}

/* =========================================================
   Init
   ========================================================= */
function init() {
  loadGame();
  buildBoardDom();
  injectLegendSvgs();
  renderAllTiles();

  updateTimeLeft(0);
  if (totalMovesEl) totalMovesEl.textContent = state.totalMoves;
  if (lastComboEl) lastComboEl.textContent = state.lastCombo || 0;

  updateRpgUI();
  updateSpecialUI();
  updateEraUI();

  if (!battleLogEl.textContent.trim()) setBattleLog("Drag tiles to attack enemies and evolve your creature!");

  boardEl.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  window.addEventListener("keydown", onKeyDown);

  if (startBtnEl) startBtnEl.addEventListener("click", restartRun);
  if (specialBtnEl) specialBtnEl.addEventListener("click", castSpecial);
}

document.addEventListener("DOMContentLoaded", init);
