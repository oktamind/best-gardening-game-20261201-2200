// Sunpatch Garden — garden rules.
// One file, one job: planting, watering, weeding, compost, harvest and the night's growth.

import {
  BED_COLS, BED_COUNT, COMPANION_GROWTH_MULTIPLIER, CROPS, ENERGY_COMPOST, ENERGY_HARVEST, ENERGY_HOE, ENERGY_PLANT,
  ENERGY_WATER, MOISTURE_DECAY, MOISTURE_GROW_MIN, MOISTURE_MAX, MOISTURE_RAIN_ADD,
  MOISTURE_WATER_ADD, SEASON_LENGTH, START_COINS, STAGE_COUNT, WEED_CHANCE,
  WEED_GROWTH_PENALTY, ENERGY_PER_DAY,
} from './config.js';
import { addFlash, orderReward, rollForecast, rollOrder, seasonOf, setMessage } from './state.js';

export function cropDef(id) {
  return CROPS.find((c) => c.id === id);
}

export function isReady(bed) {
  return bed.crop !== null && Math.floor(bed.stage) >= STAGE_COUNT - 1;
}

// Companion planting: true when an orthogonal neighbour bed holds a
// DIFFERENT crop — mixed neighbours grow faster than a monoculture row.
export function hasCompanion(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bed.crop) return false;
  const col = bedIndex % BED_COLS;
  const row = Math.floor(bedIndex / BED_COLS);
  const neighbours = [];
  if (col > 0) neighbours.push(bedIndex - 1);
  if (col < BED_COLS - 1) neighbours.push(bedIndex + 1);
  if (row > 0) neighbours.push(bedIndex - BED_COLS);
  if (row < 2) neighbours.push(bedIndex + BED_COLS);
  return neighbours.some((n) => {
    const other = state.beds[n];
    return other && other.crop && other.crop !== bed.crop;
  });
}

// How many nights a crop still needs (roughly) before it is ready.
export function nightsLeft(bed) {
  if (!bed.crop) return 0;
  const def = cropDef(bed.crop);
  const stagesLeft = (STAGE_COUNT - 1) - Math.floor(bed.stage);
  const nightsPerStage = def.daysToGrow / (STAGE_COUNT - 1);
  return Math.max(0, Math.ceil(stagesLeft * nightsPerStage - bed.progress));
}

function spendEnergy(state, cost) {
  if (state.energy < cost) {
    setMessage(state, 'Out of energy for today — press End Day to rest and start a fresh day.');
    return false;
  }
  state.energy -= cost;
  return true;
}

export function plantSeed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed) return false;
  if (bed.crop) { setMessage(state, 'That bed is already planted — water it or wait for harvest.'); return false; }
  if (bed.weed) { setMessage(state, 'Pull the weeds first — use the Hoe on this bed.'); return false; }
  const cropId = state.selectedCrop;
  if ((state.seeds[cropId] ?? 0) <= 0) {
    setMessage(state, `No ${cropDef(cropId).name} seeds left — buy more in the Seed Shop.`);
    return false;
  }
  if (!spendEnergy(state, ENERGY_PLANT)) return false;
  state.seeds[cropId] -= 1;
  bed.crop = cropId;
  bed.stage = 0;
  bed.progress = 0;
  bed.compost = false;
  bed.justPlanted = true;
  state.totalPlanted += 1;
  setMessage(state, `Planted ${cropDef(cropId).name} — keep its soil moist and it will be ready in ${cropDef(cropId).daysToGrow} watered nights.`);
  return true;
}

export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed) return false;
  if (!bed.crop) { setMessage(state, 'Nothing planted here yet — plant a seed first, then water it.'); return false; }
  if (bed.moisture >= MOISTURE_MAX) { setMessage(state, 'This bed is already soaked — no more water needed today.'); return false; }
  if (!spendEnergy(state, ENERGY_WATER)) return false;
  bed.moisture = Math.min(MOISTURE_MAX, bed.moisture + MOISTURE_WATER_ADD);
  bed.justWatered = true;
  setMessage(state, `Watered the ${cropDef(bed.crop).name} — soil moisture ${Math.round(bed.moisture)}%.`);
  return true;
}

export function hoeBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed) return false;
  if (!bed.weed && !bed.crop) { setMessage(state, 'This bed is already clean and empty.'); return false; }
  if (!spendEnergy(state, ENERGY_HOE)) return false;
  if (bed.weed) {
    bed.weed = false;
    setMessage(state, 'Weeds pulled — the crop can breathe and grow again.');
  } else {
    setMessage(state, 'Tilled the soil — ready for planting.');
  }
  return true;
}

export function compostBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed) return false;
  if (!bed.crop) { setMessage(state, 'Compost feeds a growing crop — plant a seed first.'); return false; }
  if (bed.compost) { setMessage(state, 'This bed is already fertilised.'); return false; }
  if (!spendEnergy(state, ENERGY_COMPOST)) return false;
  bed.compost = true;
  setMessage(state, `Compost spread on the ${cropDef(bed.crop).name} — it will grow twice as fast tonight.`);
  return true;
}

export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed) return false;
  if (!bed.crop) { setMessage(state, 'Nothing to harvest here.'); return false; }
  if (!isReady(bed)) {
    setMessage(state, `${cropDef(bed.crop).name} is ${['a sprout', 'young', 'still growing'][Math.floor(bed.stage)]} — ${nightsLeft(bed)} night(s) to go.`);
    return false;
  }
  if (!spendEnergy(state, ENERGY_HARVEST)) return false;
  const def = cropDef(bed.crop);
  const season = seasonOf(state).def.id;
  const bonus = def.bestSeason === season ? 1.5 : 1;
  const amount = Math.ceil(def.yield * bonus);
  state.harvest[bed.crop] += amount;
  state.totalHarvested += amount;
  bed.justHarvested = true;
  const cropId = bed.crop;
  bed.crop = null;
  bed.stage = 0;
  bed.progress = 0;
  bed.compost = false;
  bed.moisture = Math.max(0, bed.moisture - 20);
  if (state.order && !state.order.done && state.order.crop === cropId) {
    state.order.delivered += amount;
    if (state.order.delivered >= state.order.count) {
      state.order.done = true;
      state.coins += state.order.reward;
      state.totalEarned += state.order.reward;
      state.ordersDone += 1;
      setMessage(state, `Market order complete! Delivered ${state.order.count} ${def.name} — earned ${state.order.reward} coins bonus.`);
      return true;
    }
  }
  setMessage(state, `Harvested ${amount} ${def.name}${bonus > 1 ? ' — in-season bonus!' : ''} — sell them at the Market Stall.`);
  return true;
}

// Apply one tool to one bed. Returns true when something happened.
export function applyTool(state, bedIndex) {
  switch (state.tool) {
    case 'seeds': return plantSeed(state, bedIndex);
    case 'water': return waterBed(state, bedIndex);
    case 'hoe': return hoeBed(state, bedIndex);
    case 'compost': return compostBed(state, bedIndex);
    case 'harvest': return harvestBed(state, bedIndex);
    case 'inspect': {
      const bed = state.beds[bedIndex];
      if (!bed.crop) { setMessage(state, bed.weed ? 'An empty bed, overgrown with weeds — hoe it clean.' : 'An empty bed — pick a seed and plant it.'); return true; }
      const def = cropDef(bed.crop);
      setMessage(state, `${def.name}: ${['sprout', 'young plant', 'growing well', 'READY to harvest'][Math.floor(bed.stage)]} · moisture ${Math.round(bed.moisture)}%${bed.weed ? ' · choked by weeds!' : ''}${bed.compost ? ' · fertilised' : ''}${hasCompanion(state, bedIndex) ? ' · companion bonus +25% growth' : ''} · ${nightsLeft(bed)} night(s) left.`);
      return true;
    }
    default: return false;
  }
}

// ---- overnight: the night's growth, weather and weeds ----

export function endDay(state) {
  const season = seasonOf(state);
  const lines = [];
  let grown = 0;
  let harvestedReady = 0;
  const rain = state.weather === 'rain';

  for (let bedIndex = 0; bedIndex < state.beds.length; bedIndex += 1) {
    const bed = state.beds[bedIndex];
    bed.justPlanted = false;
    bed.justWatered = false;
    bed.justHarvested = false;
    if (rain) bed.moisture = Math.min(MOISTURE_MAX, bed.moisture + MOISTURE_RAIN_ADD);
    if (!bed.crop) {
      bed.moisture = Math.max(0, bed.moisture - MOISTURE_DECAY);
      continue;
    }
    const def = cropDef(bed.crop);
    const watered = bed.moisture >= MOISTURE_GROW_MIN;
    if (watered) {
      let gain = 1;
      if (bed.compost) gain = 2;
      if (bed.weed) gain *= WEED_GROWTH_PENALTY;
      if (def.bestSeason === season.def.id) gain += 0.5;
      if (hasCompanion(state, bedIndex)) gain *= COMPANION_GROWTH_MULTIPLIER;
      bed.progress += gain;
      const nightsPerStage = def.daysToGrow / (STAGE_COUNT - 1);
      while (bed.progress >= nightsPerStage && Math.floor(bed.stage) < STAGE_COUNT - 1) {
        bed.progress -= nightsPerStage;
        bed.stage = Math.min(STAGE_COUNT - 1, bed.stage + 1);
        grown += 1;
      }
      bed.stage = Math.min(STAGE_COUNT - 1, bed.stage);
    }
    bed.moisture = Math.max(0, bed.moisture - MOISTURE_DECAY);
    if (bed.crop && state.rng() < WEED_CHANCE) bed.weed = true;
    if (isReady(bed)) harvestedReady += 1;
  }

  // Auto-sell the harvest basket overnight at the market stall.
  let soldValue = 0;
  let soldCount = 0;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id];
    if (n > 0) {
      soldValue += n * crop.sell;
      soldCount += n;
      state.sold[crop.id] += n;
      state.harvest[crop.id] = 0;
    }
  }
  if (soldValue > 0) {
    state.coins += soldValue;
    state.totalEarned += soldValue;
  }

  state.day += 1;
  state.energy = ENERGY_PER_DAY;
  const nextSeason = seasonOf(state);
  state.forecast = rollForecast(state);
  state.weather = state.forecast[0];
  state.order = rollOrder(state);
  state.order.reward = orderReward(cropDef(state.order.crop), state.order.count);

  if (rain) lines.push('Rain fell overnight — every bed drank deep.');
  if (grown > 0) lines.push(`${grown} crop${grown > 1 ? 's' : ''} grew a stage overnight.`);
  if (harvestedReady > 0) lines.push(`${harvestedReady} crop${harvestedReady > 1 ? 's are' : ' is'} ready to harvest.`);
  if (soldCount > 0) lines.push(`Sold ${soldCount} harvested crop${soldCount > 1 ? 's' : ''} at the market for ${soldValue} coins.`);
  if (nextSeason.index !== season.index) lines.push(`A new season begins: ${nextSeason.def.name}! Crops that love ${nextSeason.def.name.toLowerCase()} grow faster and yield more.`);
  if (lines.length === 0) lines.push('A quiet night — water your beds so they grow.');
  state.daySummary = { day: state.day, season: nextSeason.def.name, weather: state.weather, lines };
  state.screen = 'dayend';
  setMessage(state, `Day ${state.day} — ${nextSeason.def.name}, ${state.weather}. Fresh energy, a new market order.`);
  return state.daySummary;
}

export function dismissDaySummary(state) {
  state.screen = 'play';
  state.daySummary = null;
}

export { BED_COUNT, START_COINS };
