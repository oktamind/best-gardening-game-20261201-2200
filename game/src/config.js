// Sunpatch Garden — crop, season and tuning constants.
// One file, one job: every number the garden rules use lives here.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

// The garden: 4 columns x 3 rows of beds.
export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_COUNT = BED_COLS * BED_ROWS;

// A day costs energy; every garden action spends some of it.
export const ENERGY_PER_DAY = 24;
export const ENERGY_PLANT = 1;
export const ENERGY_WATER = 1;
export const ENERGY_HOE = 1;
export const ENERGY_COMPOST = 1;
export const ENERGY_HARVEST = 0;

// Moisture: a bed needs at least this much water to grow overnight.
export const MOISTURE_GROW_MIN = 25;
export const MOISTURE_WATER_ADD = 55;
export const MOISTURE_RAIN_ADD = 45;
export const MOISTURE_DECAY = 22;
export const MOISTURE_MAX = 100;

// A season lasts this many days; the calendar strip shows one season.
export const SEASON_LENGTH = 10;

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', sky: '#bfe8a8', soil: '#8a5a33' },
  { id: 'summer', name: 'Summer', color: '#f2b705', sky: '#ffe9a8', soil: '#7d4f2c' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', sky: '#f7c98f', soil: '#6e4526' },
  { id: 'winter', name: 'Winter', color: '#7fb8d8', sky: '#d8ecf5', soil: '#5d3d24' },
];

// Crops: daysToGrow is the number of watered nights to maturity.
// yield is the harvest count per bed; sell is the coin price per unit.
// bestSeason pays +50% yield (rounded up) and grows one night faster.
export const CROPS = [
  { id: 'lettuce',    name: 'Lettuce',    daysToGrow: 2, yield: 3, sell: 4,  seedCost: 3,  bestSeason: 'spring', color: '#5da83c', fruit: '#8fd45e' },
  { id: 'carrot',     name: 'Carrot',     daysToGrow: 3, yield: 4, sell: 5,  seedCost: 5,  bestSeason: 'spring', color: '#e07b2e', fruit: '#f08c3a' },
  { id: 'sunflower',  name: 'Sunflower',  daysToGrow: 3, yield: 2, sell: 12, seedCost: 8,  bestSeason: 'summer', color: '#f2b705', fruit: '#ffd94d' },
  { id: 'tomato',     name: 'Tomato',     daysToGrow: 4, yield: 5, sell: 7,  seedCost: 9,  bestSeason: 'summer', color: '#d63a2f', fruit: '#e84a3a' },
  { id: 'strawberry', name: 'Strawberry', daysToGrow: 5, yield: 6, sell: 8,  seedCost: 12, bestSeason: 'autumn', color: '#e0305e', fruit: '#ff5c7a' },
  { id: 'pumpkin',    name: 'Pumpkin',    daysToGrow: 6, yield: 2, sell: 30, seedCost: 15, bestSeason: 'autumn', color: '#e07b1f', fruit: '#f08c2e' },
];

// Growth stages: 0 sprout, 1 young, 2 growing, 3 mature (ready to harvest).
export const STAGE_NAMES = ['Sprout', 'Young', 'Growing', 'Ready'];
export const STAGE_COUNT = 4;

export const WEATHERS = [
  { id: 'sunny',  name: 'Sunny',  icon: '☀', rain: false },
  { id: 'cloudy', name: 'Cloudy', icon: '☁', rain: false },
  { id: 'rain',   name: 'Rain',   icon: '☂', rain: true },
];

// Tools: the belt the player picks from (keys 1-6, or click).
export const TOOLS = [
  { id: 'seeds',   name: 'Seeds',      key: '1', hint: 'Click a bed to plant the selected seed' },
  { id: 'water',   name: 'Watering Can', key: '2', hint: 'Click a bed to water it (+55 moisture)' },
  { id: 'hoe',     name: 'Hoe',        key: '3', hint: 'Click a bed to pull weeds and till' },
  { id: 'compost', name: 'Compost',    key: '4', hint: 'Click a bed to fertilise it (grows twice as fast)' },
  { id: 'harvest', name: 'Harvest Basket', key: '5', hint: 'Click a ready crop to harvest it' },
  { id: 'inspect', name: 'Inspect',    key: '6', hint: 'Click a bed to see what it needs' },
];

// A new garden starts with these coins and seeds.
export const START_COINS = 40;
export const START_SEEDS = { lettuce: 4, carrot: 3, sunflower: 2, tomato: 2, strawberry: 1, pumpkin: 1 };

// Weeds: chance per bed per night a weed sprouts on a planted bed.
export const WEED_CHANCE = 0.22;
// A weeded bed still grows, but only half a stage per night.
export const WEED_GROWTH_PENALTY = 0.5;
// Companion planting: a bed with a DIFFERENT crop in an orthogonal neighbour
// bed grows 25% faster — mixing crops beats a monoculture row.
export const COMPANION_GROWTH_MULTIPLIER = 1.25;

// Market orders: the daily request that pays a bonus when delivered.
export const ORDER_REWARD_MULTIPLIER = 2.5;
