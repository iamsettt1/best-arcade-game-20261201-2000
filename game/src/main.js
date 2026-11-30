// Ember Harvest — boot and game loop.
// Wires the canvas, input, world and renderer together and runs the
// frame loop. The canvas scales the 960x640 logical field to whatever
// window it is given, letterboxed on a starfield-coloured page.

import { createAudio } from './audio.js';
import { VIEW } from './config.js';
import { createInput } from './input.js';
import { drawWorld } from './render.js';
import { shotSeed, stageScene } from './shots.js';
import { createWorld, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');
const seed = shotSeed(params);

// The staged screenshot scene, or a fresh live game.
const world = shotMode ? stageScene(shotMode, seed) : createWorld();
const audio = createAudio();
world.muted = audio.muted;

// Fit the logical field into the window, centred, keeping its shape.
let scale = 1;
let offsetX = 0;
let offsetY = 0;
function resizeCanvas() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width;
  canvas.height = height;
  scale = Math.min(width / VIEW.width, height / VIEW.height);
  offsetX = (width - VIEW.width * scale) / 2;
  offsetY = (height - VIEW.height * scale) / 2;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function toLogical(clientX, clientY) {
  return { x: (clientX - offsetX) / scale, y: (clientY - offsetY) / scale };
}

const input = createInput(canvas, toLogical);

// Sound starts on the first gesture, never before.
window.addEventListener('pointerdown', () => audio.ensure(), { once: true });
window.addEventListener('keydown', () => audio.ensure(), { once: true });

let lastTime = performance.now();
function frame(now) {
  // Clamp the step so a backgrounded tab never jumps the simulation.
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  updateWorld(world, input, dt);
  if (world.muted !== audio.muted) audio.muted = world.muted;
  while (world.events.length > 0) audio.play(world.events.shift());

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#04071a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  drawWorld(ctx, world);

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
