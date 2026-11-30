// Ember Harvest — entities.
// Factories and per-frame motion for everything that flies: the skiff,
// ember shards, asteroids, mines, pulse shockwaves and sparks. This file
// knows how things move; world.js decides what the movement means.

import { ASTEROID, MINE, PULSE, SHARD, SKIFF, VIEW } from './config.js';

// A small deterministic RNG so staged screenshots render the same scene
// every time. Gameplay uses a fresh seed per run; shots pin one.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomIn(rng, min, max) {
  return min + rng() * (max - min);
}

export function pickEdgeSpawn(rng, margin) {
  // A point just outside one of the four edges, for drifting hazards.
  const side = Math.floor(rng() * 4);
  if (side === 0) return { x: randomIn(rng, -margin, VIEW.width + margin), y: -margin };
  if (side === 1) return { x: randomIn(rng, -margin, VIEW.width + margin), y: VIEW.height + margin };
  if (side === 2) return { x: -margin, y: randomIn(rng, -margin, VIEW.height + margin) };
  return { x: VIEW.width + margin, y: randomIn(rng, -margin, VIEW.height + margin) };
}

export function makeSkiff() {
  return {
    kind: 'skiff',
    x: VIEW.width / 2,
    y: VIEW.height - 110,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // nose up
    radius: SKIFF.radius,
    invulnUntil: 0,
    thrusting: false,
  };
}

export function makeShard(rng, x, y) {
  const px = x ?? randomIn(rng, 60, VIEW.width - 60);
  const py = y ?? randomIn(rng, 70, VIEW.height - 70);
  const driftAngle = rng() * Math.PI * 2;
  return {
    kind: 'shard',
    x: px,
    y: py,
    vx: Math.cos(driftAngle) * SHARD.drift,
    vy: Math.sin(driftAngle) * SHARD.drift,
    radius: SHARD.radius,
    phase: rng() * Math.PI * 2, // twinkle phase
    pulseCaught: false,
  };
}

export function makeAsteroid(rng, speedScale) {
  const spawn = pickEdgeSpawn(rng, 50);
  const target = { x: VIEW.width / 2 + randomIn(rng, -220, 220), y: VIEW.height / 2 + randomIn(rng, -160, 160) };
  const dx = target.x - spawn.x;
  const dy = target.y - spawn.y;
  const len = Math.hypot(dx, dy) || 1;
  const speed = randomIn(rng, ASTEROID.minSpeed, ASTEROID.maxSpeed) * speedScale;
  const radius = randomIn(rng, ASTEROID.minRadius, ASTEROID.maxRadius);
  return {
    kind: 'asteroid',
    x: spawn.x,
    y: spawn.y,
    vx: (dx / len) * speed,
    vy: (dy / len) * speed,
    radius,
    angle: rng() * Math.PI * 2,
    spin: randomIn(rng, -ASTEROID.spin, ASTEROID.spin),
    // Jagged silhouette, fixed per rock so it reads as one rock.
    crags: Array.from({ length: 9 }, () => 0.78 + rng() * 0.4),
  };
}

export function makeMine(rng) {
  const spawn = pickEdgeSpawn(rng, 40);
  const driftAngle = rng() * Math.PI * 2;
  return {
    kind: 'mine',
    x: spawn.x,
    y: spawn.y,
    vx: Math.cos(driftAngle) * MINE.drift,
    vy: Math.sin(driftAngle) * MINE.drift,
    radius: MINE.radius,
    phase: rng() * Math.PI * 2,
  };
}

export function makePulse(x, y) {
  return { kind: 'pulse', x, y, radius: 12, maxRadius: PULSE.radius, age: 0, life: PULSE.expandSeconds };
}

export function makeSpark(x, y, color, count, rng) {
  const sparks = [];
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const speed = randomIn(rng, 40, 260);
    sparks.push({
      kind: 'spark',
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: randomIn(rng, 0.25, 0.7),
      age: 0,
      size: randomIn(rng, 1.5, 3.5),
      color,
    });
  }
  return sparks;
}

function wrapCoordinate(value, limit, margin) {
  if (value < -margin) return limit + margin;
  if (value > limit + margin) return -margin;
  return value;
}

export function updateSkiff(skiff, thrust, dt, now) {
  skiff.thrusting = thrust.x !== 0 || thrust.y !== 0;
  if (skiff.thrusting) {
    skiff.vx += thrust.x * SKIFF.accel * dt;
    skiff.vy += thrust.y * SKIFF.accel * dt;
  }
  // Exponential damping: the skiff glides, it never slides forever.
  const damp = Math.exp(-SKIFF.drag * dt);
  skiff.vx *= damp;
  skiff.vy *= damp;
  const speed = Math.hypot(skiff.vx, skiff.vy);
  if (speed > SKIFF.maxSpeed) {
    skiff.vx = (skiff.vx / speed) * SKIFF.maxSpeed;
    skiff.vy = (skiff.vy / speed) * SKIFF.maxSpeed;
  }
  skiff.x += skiff.vx * dt;
  skiff.y += skiff.vy * dt;
  // Soft walls: bounce the skiff back inside the field.
  if (skiff.x < SKIFF.radius) { skiff.x = SKIFF.radius; skiff.vx = Math.abs(skiff.vx) * 0.6; }
  if (skiff.x > VIEW.width - SKIFF.radius) { skiff.x = VIEW.width - SKIFF.radius; skiff.vx = -Math.abs(skiff.vx) * 0.6; }
  if (skiff.y < SKIFF.radius) { skiff.y = SKIFF.radius; skiff.vy = Math.abs(skiff.vy) * 0.6; }
  if (skiff.y > VIEW.height - SKIFF.radius) { skiff.y = VIEW.height - SKIFF.radius; skiff.vy = -Math.abs(skiff.vy) * 0.6; }
  if (speed > 24) {
    const target = Math.atan2(skiff.vy, skiff.vx);
    let diff = target - skiff.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    skiff.angle += diff * Math.min(1, SKIFF.turnSnap * 60 * dt);
  }
  skiff.invulnerable = now < skiff.invulnUntil;
}

export function updateShard(shard, skiff, dt) {
  // Shards drift slowly, and lean toward the skiff when it comes close.
  const dx = skiff.x - shard.x;
  const dy = skiff.y - shard.y;
  const dist = Math.hypot(dx, dy);
  if (dist < SHARD.magnetRadius && dist > 1) {
    shard.vx += (dx / dist) * SHARD.magnetPull * dt;
    shard.vy += (dy / dist) * SHARD.magnetPull * dt;
  }
  shard.x += shard.vx * dt;
  shard.y += shard.vy * dt;
  shard.x = wrapCoordinate(shard.x, VIEW.width, 30);
  shard.y = wrapCoordinate(shard.y, VIEW.height, 30);
}

export function updateAsteroid(asteroid, dt) {
  asteroid.x += asteroid.vx * dt;
  asteroid.y += asteroid.vy * dt;
  asteroid.angle += asteroid.spin * dt;
  asteroid.x = wrapCoordinate(asteroid.x, VIEW.width, 60);
  asteroid.y = wrapCoordinate(asteroid.y, VIEW.height, 60);
}

export function updateMine(mine, dt) {
  mine.x += mine.vx * dt;
  mine.y += mine.vy * dt;
  mine.x = wrapCoordinate(mine.x, VIEW.width, 50);
  mine.y = wrapCoordinate(mine.y, VIEW.height, 50);
}

export function updatePulse(pulse, dt) {
  pulse.age += dt;
  const t = Math.min(1, pulse.age / pulse.life);
  // Fast out, slow settle: the ring reads as a shockwave, not a circle.
  // Clamped at zero so a staged pulse with a negative starting age never
  // hands the renderer a negative radius.
  pulse.radius = Math.max(0, 12 + (pulse.maxRadius - 12) * (1 - (1 - t) * (1 - t)));
  return pulse.age < pulse.life;
}

export function updateSpark(spark, dt) {
  spark.age += dt;
  spark.x += spark.vx * dt;
  spark.y += spark.vy * dt;
  spark.vx *= Math.exp(-2.2 * dt);
  spark.vy *= Math.exp(-2.2 * dt);
  return spark.age < spark.life;
}
