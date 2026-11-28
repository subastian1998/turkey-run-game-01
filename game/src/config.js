// Turkey Run — a Thanksgiving escape. All tuning numbers live here so the
// game can be balanced without touching the world, farmer or art code.
export const STEP = 1 / 60;
export const LANES = [-2.4, 0, 2.4];
export const LANE_COUNT = 3;

// The run: 1200 m from the farmyard gate to the forest edge. Three stages
// grow harder as the turkey gets closer to the kitchen.
export const ESCAPE_DISTANCE = 1200;
export const STAGES = [
  { name: 'FARMYARD', start: 0, end: 400, speed: 9, spawnGap: 20, label: 'The Farmyard' },
  { name: 'BARN', start: 400, end: 800, speed: 12, spawnGap: 17, label: 'The Barn' },
  { name: 'KITCHEN', start: 800, end: 1200, speed: 15, spawnGap: 14, label: 'The Kitchen' },
];
export const MAX_SPEED = 20;

export const LIVES = 3;
export const CORN_SCORE = 50;
export const GOLD_CORN_SCORE = 150;
export const STAGE_BONUS = 200;

// The farmer runs behind the turkey (in metres). He is always on screen:
// the chase camera sits just behind him, so a close farmer looms large.
export const FARMER_START_GAP = 8;
export const FARMER_MAX_GAP = 10;
export const FARMER_HIT_COST = 2.5; // metres lost per hit (3 in the kitchen)
export const FARMER_KITCHEN_HIT_COST = 3;
export const FARMER_RECOVER_RATE = 0.12; // metres per second while clean
export const FARMER_KITCHEN_CLOSE_RATE = 0.06; // metres per second he gains in the kitchen
export const FARMER_SEARCH_BONUS = 3; // metres he loses when the turkey hides well
export const FARMER_SPOTTED_GAP = 5; // "SPOTTED!" warning below this gap

// Jump / stumble tuning.
export const JUMP_VELOCITY = 9.5;
export const GRAVITY = -26;
export const STUMBLE_SECONDS = 1.0;
export const INVULNERABLE_SECONDS = 1.5;
export const HIDE_SECONDS = 3.0;

// Autumn palette: warm amber sky, green fields, red barn, brown earth.
export const PALETTE = {
  sky: 0xffd9a0,
  skyKitchen: 0xffe8c8,
  fog: 0xf2c184,
  sun: 0xfff2d0,
  groundGrass: 0x6da34a,
  groundDirt: 0x9a6b3f,
  groundTile: 0xb98d5f,
  turkeyBody: 0x96682e,
  turkeyWing: 0x5d3717,
  turkeyHead: 0x8a5a2b,
  turkeyBeak: 0xff9f1c,
  turkeyWattle: 0xd90429,
  featherRed: 0xc0392b,
  featherGold: 0xf39c12,
  featherOrange: 0xe67e22,
  farmerShirt: 0xc0392b,
  farmerOveralls: 0x2e5fa3,
  farmerSkin: 0xe8b98a,
  farmerHat: 0xe9c46a,
  hay: 0xe9c46a,
  pumpkin: 0xe67e22,
  corn: 0xffd60a,
  cornLeaf: 0x2d6a4f,
  fence: 0x8a5a2b,
  crate: 0xb08954,
  barrel: 0x7a4a21,
  oven: 0x3a3a3a,
  ovenGlow: 0xff6b00,
  knifeBlade: 0xd9d9d9,
  knifeHandle: 0x5d3717,
  leafOrange: 0xe76f51,
  leafGold: 0xf4a261,
  leafRed: 0xbc4749,
  treeTrunk: 0x6b4423,
  treeGreen: 0x588157,
  barnRed: 0xa4243b,
  barnRoof: 0x6b2d2d,
};

export const BEST_KEY = 'turkey-run-best';
