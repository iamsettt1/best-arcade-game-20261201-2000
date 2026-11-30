// Ember Harvest — world.
// The game state machine: title, playing, wave-clear banner, game over.
// It owns the score, lives, wave, combo and pulse charges, spawns each
// wave's hazards, and decides every collision — including the reason for
// every death, which the screen always names.

import {
  ASTEROID, COMBO, MINE, PULSE, SHARD, SKIFF, STAR, TIMING, VIEW, WAVES,
} from './config.js';
import {
  makeAsteroid, makeMine, makePulse, makeShard, makeSkiff, makeSpark,
  mulberry32, randomIn, updateAsteroid, updateMine, updatePulse, updateShard,
  updateSkiff, updateSpark,
} from './entities.js';

export function createWorld(seed) {
  const rng = mulberry32(seed ?? (Date.now() % 2147483647));
  const world = {
    mode: 'title', // title | playing | clear | over
    rng,
    time: 0,
    score: 0,
    finalScore: 0,
    bestWave: 0,
    lives: SKIFF.startLives,
    wave: 1,
    combo: 0,
    comboEndsAt: 0,
    pulseCharges: PULSE.startCharges,
    pulseReadyAt: 0,
    collected: 0,
    quota: WAVES.quotaFor(1),
    skiff: makeSkiff(),
    shards: [],
    asteroids: [],
    mines: [],
    pulses: [],
    sparks: [],
    deathReason: '',
    deathReasonUntil: 0,
    banner: '',
    bannerUntil: 0,
    clearUntil: 0,
    muted: false,
    // A fixed backdrop of stars so the field never looks empty.
    backdrop: Array.from({ length: 110 }, () => ({
      x: rng() * VIEW.width,
      y: rng() * VIEW.height,
      size: 0.6 + rng() * 1.8,
      twinkle: rng() * Math.PI * 2,
    })),
    events: [], // sound cues the loop drains: 'pickup' | 'pulse' | 'detonate' | 'hit' | 'clear' | 'over'
  };
  seedField(world);
  return world;
}

function seedField(world) {
  // Title-screen dressing: a few shards and rocks drifting past the star.
  for (let i = 0; i < 7; i += 1) world.shards.push(makeShard(world.rng));
  for (let i = 0; i < 3; i += 1) world.asteroids.push(makeAsteroid(world.rng, 1));
}

function refillShards(world) {
  const target = WAVES.shardTargetFor(world.wave);
  while (world.shards.length < target) world.shards.push(makeShard(world.rng));
}

export function startGame(world) {
  world.mode = 'playing';
  world.score = 0;
  world.finalScore = 0;
  world.bestWave = 1;
  world.lives = SKIFF.startLives;
  world.wave = 1;
  world.combo = 0;
  world.comboEndsAt = 0;
  world.pulseCharges = PULSE.startCharges;
  world.pulseReadyAt = 0;
  world.collected = 0;
  world.quota = WAVES.quotaFor(1);
  world.skiff = makeSkiff();
  world.shards = [];
  world.asteroids = [];
  world.mines = [];
  world.pulses = [];
  world.sparks = [];
  world.deathReason = '';
  world.deathReasonUntil = 0;
  world.banner = '';
  world.bannerUntil = 0;
  spawnWaveHazards(world);
  refillShards(world);
}

export function restart(world) {
  startGame(world);
}

function spawnWaveHazards(world) {
  const scale = WAVES.speedScaleFor(world.wave);
  const asteroids = WAVES.asteroidCountFor(world.wave);
  const mines = WAVES.mineCountFor(world.wave);
  while (world.asteroids.length < asteroids) world.asteroids.push(makeAsteroid(world.rng, scale));
  while (world.mines.length < mines) world.mines.push(makeMine(world.rng));
}

function clearWave(world) {
  world.score += WAVES.clearBonus;
  world.pulseCharges = Math.min(PULSE.maxCharges, world.pulseCharges + WAVES.pulseChargeOnClear);
  world.banner = `WAVE ${world.wave} CLEAR  +${WAVES.clearBonus}`;
  world.bannerUntil = world.time + TIMING.waveClearBannerSeconds;
  world.clearUntil = world.time + TIMING.waveClearBannerSeconds;
  world.mode = 'clear';
  world.events.push('clear');
  world.sparks.push(...makeSpark(STAR.x, STAR.y, '#ffd23f', 26, world.rng));
}

function advanceWave(world) {
  world.wave += 1;
  world.bestWave = Math.max(world.bestWave, world.wave);
  world.collected = 0;
  world.quota = WAVES.quotaFor(world.wave);
  world.combo = 0;
  spawnWaveHazards(world);
  refillShards(world);
  world.mode = 'playing';
}

function gameOver(world, reason) {
  world.mode = 'over';
  world.finalScore = world.score;
  world.deathReason = reason;
  world.deathReasonUntil = world.time + TIMING.deathReasonSeconds;
  world.events.push('over');
  world.sparks.push(...makeSpark(world.skiff.x, world.skiff.y, '#4de8ff', 40, world.rng));
}

function loseLife(world, reason) {
  world.lives -= 1;
  world.combo = 0;
  world.comboEndsAt = 0;
  world.deathReason = reason;
  world.deathReasonUntil = world.time + TIMING.deathReasonSeconds;
  world.events.push('hit');
  world.sparks.push(...makeSpark(world.skiff.x, world.skiff.y, '#ff5a5a', 30, world.rng));
  if (world.lives <= 0) {
    gameOver(world, reason);
    return;
  }
  // Brief invulnerability and a shove back to open space after a hit.
  world.skiff.invulnUntil = world.time + SKIFF.invulnSeconds;
  world.skiff.x = VIEW.width / 2;
  world.skiff.y = VIEW.height - 110;
  world.skiff.vx = 0;
  world.skiff.vy = 0;
}

function collectShard(world, shard, doubled) {
  const now = world.time;
  world.combo = now <= world.comboEndsAt ? Math.min(world.combo + 1, COMBO.max) : 1;
  world.comboEndsAt = now + COMBO.windowSeconds;
  const points = SHARD.value * world.combo * (doubled ? 2 : 1);
  world.score += points;
  world.collected += 1;
  world.events.push('pickup');
  world.sparks.push(...makeSpark(shard.x, shard.y, '#ffd23f', 8, world.rng));
  if (world.collected >= world.quota) clearWave(world);
}

function triggerPulse(world) {
  if (world.mode !== 'playing') return;
  if (world.pulseCharges <= 0) return;
  if (world.time < world.pulseReadyAt) return;
  world.pulseCharges -= 1;
  world.pulseReadyAt = world.time + PULSE.cooldownSeconds;
  world.pulses.push(makePulse(world.skiff.x, world.skiff.y));
  world.events.push('pulse');
}

function resolvePulseHits(world, pulse) {
  // Mines caught by the ring detonate for a bonus; asteroids shatter;
  // shards caught by it pay double when they are collected.
  const radius = pulse.radius;
  world.mines = world.mines.filter((mine) => {
    const hit = Math.hypot(mine.x - pulse.x, mine.y - pulse.y) <= radius + mine.radius;
    if (hit) {
      world.score += MINE.detonateValue;
      world.events.push('detonate');
      world.sparks.push(...makeSpark(mine.x, mine.y, '#ff4d6d', 16, world.rng));
    }
    return !hit;
  });
  world.asteroids = world.asteroids.filter((rock) => {
    const hit = Math.hypot(rock.x - pulse.x, rock.y - pulse.y) <= radius + rock.radius * 0.6;
    if (hit) {
      world.score += ASTEROID.pulseClearValue;
      world.sparks.push(...makeSpark(rock.x, rock.y, '#c98a5a', 14, world.rng));
    }
    return !hit;
  });
  world.shards.forEach((shard) => {
    if (!shard.pulseCaught && Math.hypot(shard.x - pulse.x, shard.y - pulse.y) <= radius) {
      shard.pulseCaught = true;
    }
  });
}

function collideWithHazards(world) {
  const skiff = world.skiff;
  if (world.time < skiff.invulnUntil) return;
  for (const rock of world.asteroids) {
    const dist = Math.hypot(rock.x - skiff.x, rock.y - skiff.y);
    if (dist < rock.radius * 0.85 + skiff.radius * 0.8) {
      loseLife(world, 'HULL BREACH — ASTEROID');
      return;
    }
  }
  for (const mine of world.mines) {
    const dist = Math.hypot(mine.x - skiff.x, mine.y - skiff.y);
    if (dist < mine.radius + skiff.radius * 0.8) {
      // Touching a live mine costs a life; the pulse is the way to cash one in.
      loseLife(world, 'MINE DETONATION');
      return;
    }
  }
}

function collectNearbyShards(world) {
  const skiff = world.skiff;
  world.shards = world.shards.filter((shard) => {
    const dist = Math.hypot(shard.x - skiff.x, shard.y - skiff.y);
    if (dist < shard.radius + skiff.radius + 6) {
      collectShard(world, shard, shard.pulseCaught);
      return false;
    }
    return true;
  });
  if (world.mode === 'playing') refillShards(world);
}

function driftField(world, dt) {
  for (const shard of world.shards) updateShard(shard, world.skiff, dt);
  for (const rock of world.asteroids) updateAsteroid(rock, dt);
  for (const mine of world.mines) updateMine(mine, dt);
}

export function updateWorld(world, input, dt) {
  world.time += dt;
  if (world.mode === 'title') {
    driftField(world, dt);
    world.sparks = world.sparks.filter((spark) => updateSpark(spark, dt));
    if (input.startQueued || input.restartQueued) {
      input.startQueued = false;
      input.restartQueued = false;
      startGame(world);
    }
    input.pulseQueued = false;
    return;
  }
  if (world.mode === 'over') {
    driftField(world, dt);
    world.sparks = world.sparks.filter((spark) => updateSpark(spark, dt));
    if (input.restartQueued) {
      input.restartQueued = false;
      restart(world);
    }
    input.pulseQueued = false;
    input.startQueued = false;
    return;
  }
  if (world.mode === 'clear') {
    driftField(world, dt);
    world.sparks = world.sparks.filter((spark) => updateSpark(spark, dt));
    if (world.time >= world.clearUntil) advanceWave(world);
    input.pulseQueued = false;
    return;
  }

  // Playing.
  if (input.muteQueued) {
    input.muteQueued = false;
    world.muted = !world.muted;
  }
  if (input.pulseQueued) {
    input.pulseQueued = false;
    triggerPulse(world);
  }
  const thrust = input.thrustVector();
  updateSkiff(world.skiff, thrust, dt, world.time);

  world.pulses = world.pulses.filter((pulse) => {
    resolvePulseHits(world, pulse);
    return updatePulse(pulse, dt);
  });
  driftField(world, dt);
  world.sparks = world.sparks.filter((spark) => updateSpark(spark, dt));

  collectNearbyShards(world);
  if (world.mode === 'playing') collideWithHazards(world);

  // Keep the field stocked: hazards trickle back in after a pulse clears them.
  if (world.mode === 'playing') {
    const scale = WAVES.speedScaleFor(world.wave);
    if (world.asteroids.length < WAVES.asteroidCountFor(world.wave) && world.rng() < dt * 0.5) {
      world.asteroids.push(makeAsteroid(world.rng, scale));
    }
    if (world.mines.length < WAVES.mineCountFor(world.wave) && world.rng() < dt * 0.25) {
      world.mines.push(makeMine(world.rng));
    }
  }
}

export function quotaProgress(world) {
  return { collected: world.collected, quota: world.quota };
}

export function comboMultiplier(world) {
  return world.time <= world.comboEndsAt ? world.combo : 0;
}

export function starPulse(world) {
  // 0..1 heartbeat of the dying star, for the renderer's glow.
  return 0.5 + 0.5 * Math.sin((world.time / STAR.pulsePeriod) * Math.PI * 2);
}

export function randomInRange(world, min, max) {
  return randomIn(world.rng, min, max);
}
