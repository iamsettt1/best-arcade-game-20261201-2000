// Ember Harvest — staged screenshots.
// Builds a deterministic scene of the game's own code for each shot, so
// the screenshots are real renders of the game, not composites: a title
// screen, a mid-wave action frame, and a game-over frame. A fixed seed
// makes the layout identical on every run.

import { COMBO, PULSE, SKIFF, VIEW, WAVES } from './config.js';
import {
  makeAsteroid, makeMine, makePulse, makeShard, makeSkiff, makeSpark,
  mulberry32, randomIn,
} from './entities.js';
import { createWorld } from './world.js';

function placeShard(world, x, y) {
  const shard = makeShard(world.rng, x, y);
  shard.vx = 0;
  shard.vy = 0;
  world.shards.push(shard);
  return shard;
}

function stageTitle(world) {
  world.mode = 'title';
  world.time = 6.4; // a settled starfield, title text at full blink
  world.shards = [];
  world.asteroids = [];
  world.mines = [];
  // A loose ring of shards and rocks around the star for depth.
  const ring = [
    [250, 180], [700, 150], [820, 300], [180, 420], [760, 470], [330, 500], [600, 540],
  ];
  for (const [x, y] of ring) placeShard(world, x, y);
  for (let i = 0; i < 3; i += 1) world.asteroids.push(makeAsteroid(world.rng, 1));
}

function stagePlay(world) {
  world.mode = 'playing';
  world.time = 42.5;
  world.score = 1240;
  world.lives = 3;
  world.wave = 2;
  world.bestWave = 2;
  world.combo = 4;
  world.comboEndsAt = world.time + 2.5;
  world.pulseCharges = 3;
  world.collected = 5;
  world.quota = WAVES.quotaFor(2);
  world.skiff = makeSkiff();
  world.skiff.x = 480;
  world.skiff.y = 430;
  world.skiff.vx = 120;
  world.skiff.vy = -60;
  world.skiff.angle = -0.5;
  world.skiff.thrusting = true;
  world.shards = [];
  world.asteroids = [];
  world.mines = [];
  world.pulses = [];
  world.sparks = [];
  // A busy mid-wave-2 field: shards to chase, rocks to dodge, mines to cash in.
  const shardSpots = [
    [300, 220], [380, 180], [620, 210], [700, 300], [240, 350],
    [560, 330], [640, 470], [350, 480], [800, 420], [180, 250],
  ];
  for (const [x, y] of shardSpots) placeShard(world, x, y);
  const rockSpots = [
    [200, 160, 26], [780, 180, 30], [850, 380, 22], [140, 520, 28],
  ];
  for (const [x, y, r] of rockSpots) {
    const rock = makeAsteroid(world.rng, 1);
    rock.x = x;
    rock.y = y;
    rock.radius = r;
    rock.vx = -30;
    rock.vy = 12;
    world.asteroids.push(rock);
  }
  const mineSpots = [[520, 180], [680, 430], [300, 300]];
  for (const [x, y] of mineSpots) {
    const mine = makeMine(world.rng);
    mine.x = x;
    mine.y = y;
    mine.vx = 0;
    mine.vy = 0;
    world.mines.push(mine);
  }
  // A pulse mid-blast, catching a mine and a shard at double value. Its age
  // starts negative so the ring is still expanding when the shot is taken.
  const pulse = makePulse(480, 430);
  pulse.age = -0.2;
  pulse.radius = 12;
  world.pulses.push(pulse);
  const caught = world.shards[5];
  if (caught) caught.pulseCaught = true;
  world.sparks.push(...makeSpark(520, 180, '#ff4d6d', 10, world.rng));
  world.sparks.push(...makeSpark(560, 330, '#ffd23f', 6, world.rng));
}

function stageGameOver(world) {
  world.mode = 'over';
  world.time = 96.0;
  world.score = 1840;
  world.finalScore = 1840;
  world.bestWave = 4;
  world.wave = 4;
  world.lives = 0;
  world.collected = 7;
  world.quota = WAVES.quotaFor(4);
  world.deathReason = 'HULL BREACH — ASTEROID';
  world.deathReasonUntil = world.time + 10;
  world.skiff = makeSkiff();
  world.skiff.x = 480;
  world.skiff.y = 430;
  world.shards = [];
  world.asteroids = [];
  world.mines = [];
  world.pulses = [];
  world.sparks = [];
  const shardSpots = [[260, 200], [700, 170], [820, 330], [200, 460], [620, 520]];
  for (const [x, y] of shardSpots) placeShard(world, x, y);
  for (let i = 0; i < 3; i += 1) world.asteroids.push(makeAsteroid(world.rng, 1));
  world.sparks.push(...makeSpark(480, 430, '#4de8ff', 14, world.rng));
}

export function stageScene(mode, seed) {
  const world = createWorld(seed ?? 1);
  if (mode === 'start') stageTitle(world);
  else if (mode === 'play') stagePlay(world);
  else if (mode === 'over') stageGameOver(world);
  else throw new Error(`unknown shot mode: ${mode}`);
  return world;
}

export function shotSeed(params) {
  const raw = Number.parseInt(params.get('seed') ?? '1', 10);
  return Number.isFinite(raw) ? raw : 1;
}

// Kept for the dossier's outline: how far the deterministic RNG reaches.
export { mulberry32, randomIn, VIEW, SKIFF, COMBO, PULSE };
