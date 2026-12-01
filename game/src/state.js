// Sunpatch Garden — game state.
// One file, one job: create a fresh garden and hold everything the rules read.

import { CROPS } from './config.js';
// A mulberry32 seeded RNG so screenshots and replays are deterministic.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newBed() {
  return {
    crop: null,        // crop id or null when empty
    stage: 0,          // 0..3 growth stage (float during the night, floored for display)
    progress: 0,       // nights of growth banked toward the next stage
    moisture: 0,       // 0..100
    weed: false,
    compost: false,
    justPlanted: false,
    justWatered: false,
    justHarvested: false,
  };
}

export function newGame(seed = 20261201) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    day: 1,                 // absolute day counter (day 1 = Spring day 1)
    seasonIndex: 0,
    coins: 40,
    energy: 24,
    tool: 'seeds',
    selectedCrop: 'tomato',
    beds: [],
    seeds: { lettuce: 4, carrot: 3, sunflower: 2, tomato: 2, strawberry: 1, pumpkin: 1 },
    harvest: { lettuce: 0, carrot: 0, sunflower: 0, tomato: 0, strawberry: 0, pumpkin: 0 },
    sold: { lettuce: 0, carrot: 0, sunflower: 0, tomato: 0, strawberry: 0, pumpkin: 0 },
    totalHarvested: 0,
    totalEarned: 0,
    totalPlanted: 0,
    weather: 'sunny',
    forecast: [],           // weather ids for the next 4 days
    order: null,            // today's market order {crop, count, reward, done}
    ordersDone: 0,
    message: 'Welcome to Sunpatch Garden! Plant seeds, water them, harvest at dawn. Tip: mix different crops side by side — companions grow 25% faster.',
    messageAge: 0,
    daySummary: null,       // overnight report shown after End Day
    hoverBed: -1,
    mouse: { x: 0, y: 0, inside: false },
    flash: [],              // floating +coins / +harvest popups {x, y, text, color, age}
    screen: 'play',         // play | dayend
    startedAt: Date.now(),
  };
  for (let i = 0; i < 12; i += 1) state.beds.push(newBed());
  state.forecast = rollForecast(state);
  state.weather = state.forecast[0];
  state.order = rollOrder(state);
  state.order.reward = orderReward(CROPS.find((c) => c.id === state.order.crop), state.order.count);
  return state;
}

export function seasonOf(state) {
  const index = Math.floor((state.day - 1) / 10) % 4;
  return { index, dayInSeason: ((state.day - 1) % 10) + 1, def: [
    { id: 'spring', name: 'Spring' },
    { id: 'summer', name: 'Summer' },
    { id: 'autumn', name: 'Autumn' },
    { id: 'winter', name: 'Winter' },
  ][index] };
}

export function rollForecast(state) {
  const out = [];
  for (let i = 0; i < 5; i += 1) {
    const r = state.rng();
    out.push(r < 0.45 ? 'sunny' : r < 0.75 ? 'cloudy' : 'rain');
  }
  return out;
}

const ORDER_CROPS = ['lettuce', 'carrot', 'sunflower', 'tomato', 'strawberry', 'pumpkin'];

export function rollOrder(state) {
  const crop = ORDER_CROPS[Math.floor(state.rng() * ORDER_CROPS.length)];
  const count = 2 + Math.floor(state.rng() * 3);
  return { crop, count, delivered: 0, reward: 0, done: false };
}

// The order reward is priced from the crop's sell value once the crop is known.
export function orderReward(cropDef, count) {
  return Math.round(cropDef.sell * count * 2.5);
}

export function setMessage(state, text) {
  state.message = text;
  state.messageAge = 0;
}

export function addFlash(state, x, y, text, color) {
  state.flash.push({ x, y, text, color, age: 0 });
  if (state.flash.length > 12) state.flash.shift();
}
