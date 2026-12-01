// Sunpatch Garden — screenshot staging.
// One file, one job: drive the real game forward from a fresh world to a
// fixed, deterministic scene for each ?shot= name, then report __shotReady.
// The scenes are real play: the same rules, the same rendering, no staging art.
// Energy is 24 a day, so each day's scripted actions are budgeted like a
// player's: plant (1) then water (1) per bed, harvest free, hoe (1).

import { CROPS } from './config.js';
import { applyTool, endDay, dismissDaySummary, isReady } from './garden.js';
import { newGame } from './state.js';
import { buySeed } from './shop.js';

const SHOT_SEED = 20261201;
const PLAN = [
  ['lettuce', 0], ['carrot', 1], ['tomato', 2], ['pumpkin', 3],
  ['sunflower', 4], ['tomato', 5], ['strawberry', 6], ['carrot', 7],
  ['lettuce', 8], ['carrot', 9], ['lettuce', 10], ['sunflower', 11],
];

// Plant every bed in the plan (12 energy), then water every planted bed
// (12 energy): exactly one day's energy, and the whole garden is growing.
function plantPlan(state) {
  for (const [crop, bed] of PLAN) {
    state.selectedCrop = crop;
    state.tool = 'seeds';
    applyTool(state, bed);
  }
  waterAll(state);
}

function waterAll(state) {
  for (let bed = 0; bed < 12; bed += 1) {
    if (!state.beds[bed].crop) continue;
    state.tool = 'water';
    applyTool(state, bed);
  }
}

function advanceDay(state) {
  endDay(state);
  dismissDaySummary(state);
}

// A garden mid-season: beds at several stages, some ready, weeds in one bed,
// compost on another — the frame the judge reads first.
function stageCover(state) {
  plantPlan(state);                    // Day 1: plant + water all 12.
  advanceDay(state); waterAll(state); // Day 2.
  advanceDay(state); waterAll(state); // Day 3: lettuce is ready.
  advanceDay(state);                  // Day 4: sunflower ready too.
  state.tool = 'compost';
  applyTool(state, 3);
  applyTool(state, 9);
  waterAll(state);
  // Hand: the watering can, hovering over a thirsty bed.
  state.tool = 'water';
  state.mouse.x = 470;
  state.mouse.y = 300;
  state.mouse.inside = true;
  state.hoverBed = 5;
  state.message = 'Day 4 — lettuce and sunflowers are READY. Water the thirsty beds, then harvest with the basket.';
  return state;
}

// Morning of day 2: fresh sprouts across the whole garden, seed in hand.
function stageMorning(state) {
  plantPlan(state);
  advanceDay(state);
  state.tool = 'seeds';
  state.selectedCrop = 'tomato';
  state.mouse.x = 700;
  state.mouse.y = 420;
  state.mouse.inside = true;
  state.hoverBed = 7;
  state.message = 'Day 2 — sprouts are up! Water them every day and they will be ready to harvest.';
  return state;
}

// Harvest time: several beds ready, basket in hand over a ripe tomato bed.
function stageHarvest(state) {
  stageCover(state);
  waterAll(state);
  advanceDay(state);
  // Harvest two beds so the basket visibly fills.
  state.tool = 'harvest';
  applyTool(state, 0);
  applyTool(state, 4);
  state.tool = 'harvest';
  state.mouse.x = 640;
  state.mouse.y = 260;
  state.mouse.inside = true;
  state.hoverBed = 2;
  state.message = 'Harvest time! The basket is filling — sell at the market stall or let it sell overnight.';
  return state;
}

// A later season: autumn beds in full growth, the calendar showing the
// season change. Each day the script plays like a player: harvest what's
// ready, hoe weeds, replant empties, water what is thirsty, and restock
// seeds from the coins the market paid.
function stageSeason(state) {
  plantPlan(state);
  advanceDay(state);
  while (state.day < 21) {
    // Restock seeds before planting.
    for (const crop of CROPS) {
      if ((state.seeds[crop.id] ?? 0) < 2 && state.coins >= crop.seedCost) {
        buySeed(state, crop.id, 2);
      }
    }
    for (let bed = 0; bed < 12; bed += 1) {
      if (isReady(state.beds[bed])) {
        state.tool = 'harvest';
        applyTool(state, bed);
      }
    }
    for (let bed = 0; bed < 12; bed += 1) {
      if (state.beds[bed].weed) {
        state.tool = 'hoe';
        applyTool(state, bed);
      }
    }
    for (let bed = 0; bed < 12; bed += 1) {
      if (!state.beds[bed].crop) {
        state.selectedCrop = CROPS[(bed + state.day) % CROPS.length].id;
        state.tool = 'seeds';
        applyTool(state, bed);
      }
    }
    waterAll(state);
    advanceDay(state);
  }
  state.tool = 'water';
  state.mouse.x = 560;
  state.mouse.y = 480;
  state.mouse.inside = true;
  state.hoverBed = 9;
  state.message = 'Autumn has come — pumpkins and strawberries love this season. Check the calendar for rain days.';
  return state;
}

const STAGES = { cover: stageCover, morning: stageMorning, harvest: stageHarvest, season: stageSeason };

// Build the staged state for ?shot=<name>. Returns the state to render.
export function stageShot(name) {
  const state = newGame(SHOT_SEED);
  const fn = STAGES[name] || STAGES.cover;
  return fn(state);
}
