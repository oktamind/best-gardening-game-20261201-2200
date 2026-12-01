// Sunpatch Garden — seed shop and market stall.
// One file, one job: buying seeds, selling the harvest, and the market order.

import { CROPS } from './config.js';
import { cropDef } from './garden.js';
import { setMessage } from './state.js';

export function buySeed(state, cropId, count = 1) {
  const def = cropDef(cropId);
  if (!def) return false;
  const cost = def.seedCost * count;
  if (state.coins < cost) {
    setMessage(state, `Not enough coins — ${count} ${def.name} seed${count > 1 ? 's' : ''} cost ${cost} coins.`);
    return false;
  }
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + count;
  setMessage(state, `Bought ${count} ${def.name} seed${count > 1 ? 's' : ''} for ${cost} coins.`);
  return true;
}

// Sell everything in the harvest basket right now (the market also buys
// overnight at End Day). Returns the coins earned.
export function sellHarvest(state) {
  let value = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id] ?? 0;
    if (n > 0) {
      value += n * crop.sell;
      count += n;
      state.sold[crop.id] += n;
      state.harvest[crop.id] = 0;
    }
  }
  if (count === 0) {
    setMessage(state, 'The harvest basket is empty — harvest a ready crop first.');
    return 0;
  }
  state.coins += value;
  state.totalEarned += value;
  setMessage(state, `Sold ${count} crops at the market stall for ${value} coins.`);
  return value;
}

export function basketValue(state) {
  let value = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id] ?? 0;
    value += n * crop.sell;
    count += n;
  }
  return { value, count };
}

export function orderProgress(state) {
  if (!state.order) return null;
  const def = cropDef(state.order.crop);
  return {
    cropName: def.name,
    color: def.color,
    delivered: Math.min(state.order.delivered, state.order.count),
    count: state.order.count,
    reward: state.order.reward,
    done: state.order.done,
  };
}
