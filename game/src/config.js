// Ember Harvest — tuning constants.
// One place for every number the game balances on, so the feel can be
// retuned without touching the logic in world.js or entities.js.

export const VIEW = { width: 960, height: 640 };

export const PALETTE = {
  space: '#070b1e',
  spaceEdge: '#0b1030',
  starCore: '#ffb347',
  starCoreHot: '#fff3c4',
  starRing: '#ff7a1a',
  shard: '#ffd23f',
  shardGlow: '#ffea8a',
  skiff: '#4de8ff',
  skiffTrim: '#e8fbff',
  asteroid: '#c98a5a',
  asteroidDark: '#7a4a28',
  mine: '#ff4d6d',
  mineBlink: '#ff9db1',
  pulse: '#7dffd4',
  particle: '#ffe9a8',
  text: '#f4f7ff',
  textDim: '#9fb2d8',
  danger: '#ff5a5a',
  banner: '#ffd23f',
};

export const SKIFF = {
  radius: 14,
  accel: 1500, // logical px / s^2 while a thrust key is held
  maxSpeed: 360,
  drag: 2.4, // exponential damping per second when no thrust
  turnSnap: 0.12, // how fast the nose follows the velocity
  invulnSeconds: 1.5,
  startLives: 3,
};

export const SHARD = {
  radius: 9,
  value: 10, // base points; multiplied by the combo
  drift: 26, // slow ambient drift, px / s
  magnetRadius: 90, // shards inside this ring drift toward the skiff
  magnetPull: 220,
  pulseDoubleRadius: 150, // shards caught by a pulse pay double
};

export const ASTEROID = {
  minRadius: 16,
  maxRadius: 34,
  minSpeed: 55,
  maxSpeed: 150,
  pulseClearValue: 15, // points for an asteroid shattered by a pulse
  spin: 1.6,
};

export const MINE = {
  radius: 13,
  drift: 18,
  detonateValue: 25, // bonus for pulse-detonating a mine
  blinkPeriod: 0.9, // seconds per blink cycle
};

export const PULSE = {
  radius: 150,
  expandSeconds: 0.45,
  startCharges: 3,
  maxCharges: 5,
  cooldownSeconds: 0.6,
};

export const COMBO = {
  max: 5, // combo multiplier caps at x5
  windowSeconds: 4, // picking up within this window keeps the chain alive
};

export const WAVES = {
  quotaFor: (wave) => 8 + 2 * wave, // shards to clear wave N
  clearBonus: 250,
  pulseChargeOnClear: 1,
  // Each wave adds a little speed and a little traffic.
  asteroidCountFor: (wave) => Math.min(3 + wave, 9),
  mineCountFor: (wave) => Math.min(1 + Math.floor(wave / 2), 5),
  speedScaleFor: (wave) => 1 + 0.09 * (wave - 1),
  shardTargetFor: (wave) => Math.min(6 + wave, 12), // shards on screen at once
};

export const STAR = {
  // The dying star core at the centre of the field: a visual anchor only,
  // never a hazard. Its pulse sets the rhythm of the background.
  x: VIEW.width / 2,
  y: VIEW.height / 2,
  radius: 46,
  pulsePeriod: 2.4, // seconds per heartbeat
};

export const TIMING = {
  waveClearBannerSeconds: 2.2,
  deathReasonSeconds: 1.8,
  respawnFlashSeconds: 0.4,
};
