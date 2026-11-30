// Ember Harvest — render.
// Every pixel the game draws: the dying star and its field, the neon
// vector sprites, the HUD (score top-centre, lives top-left, wave
// top-right, combo under the score) and the title / wave-clear /
// game-over screens. Nothing here changes the game state.

import { PALETTE, PULSE, SKIFF, STAR, VIEW } from './config.js';
import { comboMultiplier, quotaProgress, starPulse } from './world.js';

function drawBackground(ctx, world) {
  const grad = ctx.createRadialGradient(
    STAR.x, STAR.y, 20, STAR.x, STAR.y, Math.max(VIEW.width, VIEW.height) * 0.75,
  );
  grad.addColorStop(0, '#1a1440');
  grad.addColorStop(0.45, PALETTE.spaceEdge);
  grad.addColorStop(1, PALETTE.space);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  for (const star of world.backdrop) {
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(world.time * 1.4 + star.twinkle));
    ctx.globalAlpha = twinkle * 0.85;
    ctx.fillStyle = '#cfe0ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawStarCore(ctx, world) {
  const beat = starPulse(world);
  const radius = STAR.radius * (0.94 + 0.1 * beat);
  const glow = ctx.createRadialGradient(STAR.x, STAR.y, 4, STAR.x, STAR.y, radius * 3.2);
  glow.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 122, 26, 0.22)');
  glow.addColorStop(1, 'rgba(255, 122, 26, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(STAR.x - radius * 3.2, STAR.y - radius * 3.2, radius * 6.4, radius * 6.4);

  ctx.save();
  ctx.translate(STAR.x, STAR.y);
  ctx.fillStyle = PALETTE.starCoreHot;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.starRing;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  // Solar flares: short arcs that crawl around the rim.
  ctx.strokeStyle = 'rgba(255, 179, 71, 0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const a0 = world.time * 0.35 + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 7, a0, a0 + 0.7);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSkiffSprite(ctx, x, y, angle, scale, ghost) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.globalAlpha = ghost ? 0.35 : 1;
  ctx.lineJoin = 'round';
  // Hull: a swept dart.
  ctx.fillStyle = PALETTE.skiff;
  ctx.strokeStyle = PALETTE.skiffTrim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Canopy ember.
  ctx.fillStyle = PALETTE.shard;
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSkiff(ctx, world) {
  const skiff = world.skiff;
  const ghost = skiff.invulnerable && Math.floor(world.time * 12) % 2 === 0;
  drawSkiffSprite(ctx, skiff.x, skiff.y, skiff.angle, 1, ghost);
  if (skiff.thrusting) {
    // Engine flare behind the tail.
    const backX = skiff.x - Math.cos(skiff.angle) * 14;
    const backY = skiff.y - Math.sin(skiff.angle) * 14;
    const flicker = 8 + Math.random() * 8;
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = PALETTE.starCore;
    ctx.beginPath();
    ctx.moveTo(backX - Math.cos(skiff.angle) * flicker, backY - Math.sin(skiff.angle) * flicker);
    ctx.lineTo(backX + Math.cos(skiff.angle + 2.5) * 6, backY + Math.sin(skiff.angle + 2.5) * 6);
    ctx.lineTo(backX + Math.cos(skiff.angle - 2.5) * 6, backY + Math.sin(skiff.angle - 2.5) * 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawShard(ctx, world, shard) {
  const twinkle = 0.75 + 0.25 * Math.sin(world.time * 5 + shard.phase);
  const r = shard.radius * twinkle;
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(world.time * 0.8 + shard.phase);
  ctx.shadowColor = PALETTE.shard;
  ctx.shadowBlur = 12;
  ctx.fillStyle = shard.pulseCaught ? PALETTE.pulse : PALETTE.shard;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.7, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.shardGlow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAsteroid(ctx, world, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.angle);
  ctx.fillStyle = PALETTE.asteroidDark;
  ctx.strokeStyle = PALETTE.asteroid;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < rock.crags.length; i += 1) {
    const angle = (i / rock.crags.length) * Math.PI * 2;
    const r = rock.radius * rock.crags[i];
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Crater marks so the rock reads at a glance.
  ctx.fillStyle = 'rgba(60, 30, 12, 0.55)';
  ctx.beginPath();
  ctx.arc(-rock.radius * 0.3, -rock.radius * 0.15, rock.radius * 0.22, 0, Math.PI * 2);
  ctx.arc(rock.radius * 0.35, rock.radius * 0.3, rock.radius * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMine(ctx, world, mine) {
  const blink = 0.5 + 0.5 * Math.sin((world.time / 0.9) * Math.PI * 2 + mine.phase);
  ctx.save();
  ctx.translate(mine.x, mine.y);
  ctx.shadowColor = PALETTE.mine;
  ctx.shadowBlur = 10 + blink * 10;
  ctx.fillStyle = '#2a0a14';
  ctx.strokeStyle = PALETTE.mine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, mine.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Spikes.
  ctx.strokeStyle = PALETTE.mine;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * mine.radius, Math.sin(a) * mine.radius);
    ctx.lineTo(Math.cos(a) * (mine.radius + 6), Math.sin(a) * (mine.radius + 6));
    ctx.stroke();
  }
  ctx.fillStyle = blink > 0.5 ? PALETTE.mineBlink : PALETTE.mine;
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPulseRing(ctx, pulse) {
  if (pulse.age < 0 || pulse.radius <= 0) return; // not born yet
  const t = Math.min(1, pulse.age / pulse.life);
  ctx.save();
  ctx.globalAlpha = 1 - t * 0.8;
  ctx.strokeStyle = PALETTE.pulse;
  ctx.lineWidth = 5 - t * 3;
  ctx.shadowColor = PALETTE.pulse;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(pulse.x, pulse.y, pulse.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = (1 - t) * 0.18;
  ctx.fillStyle = PALETTE.pulse;
  ctx.beginPath();
  ctx.arc(pulse.x, pulse.y, pulse.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSparks(ctx, world) {
  for (const spark of world.sparks) {
    const t = 1 - spark.age / spark.life;
    ctx.globalAlpha = Math.max(0, t);
    ctx.fillStyle = spark.color;
    ctx.fillRect(spark.x - spark.size / 2, spark.y - spark.size / 2, spark.size, spark.size);
  }
  ctx.globalAlpha = 1;
}

function drawLivesIcon(ctx, x, y) {
  drawSkiffSprite(ctx, x, y, -Math.PI / 2, 0.85, false);
}

function drawHud(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // Score, top centre.
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 34px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = 'rgba(77, 232, 255, 0.55)';
  ctx.shadowBlur = 10;
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 40);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('S C O R E', VIEW.width / 2, 58);

  // Combo meter under the score.
  const combo = comboMultiplier(world);
  if (combo > 0) {
    const barWidth = 110;
    const barX = VIEW.width / 2 - barWidth / 2;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(barX, 66, barWidth, 7);
    ctx.fillStyle = PALETTE.shard;
    ctx.fillRect(barX, 66, barWidth * (combo / 5), 7);
    ctx.fillStyle = PALETTE.banner;
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`COMBO x${combo}`, VIEW.width / 2, 92);
  }

  // Lives, top-left corner: one skiff icon per life.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('LIVES', 20, 24);
  for (let i = 0; i < world.lives; i += 1) drawLivesIcon(ctx, 34 + i * 30, 44);

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, VIEW.width - 20, 38);
  const progress = quotaProgress(world);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`SHARDS ${progress.collected}/${progress.quota}`, VIEW.width - 20, 58);

  // Pulse charges, bottom-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PULSE', 20, VIEW.height - 40);
  for (let i = 0; i < PULSE.maxCharges; i += 1) {
    ctx.beginPath();
    ctx.arc(28 + i * 22, VIEW.height - 22, 6, 0, Math.PI * 2);
    if (i < world.pulseCharges) {
      ctx.fillStyle = PALETTE.pulse;
      ctx.shadowColor = PALETTE.pulse;
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      ctx.strokeStyle = 'rgba(125, 255, 212, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SPACE / CLICK', 140, VIEW.height - 18);

  // Mute hint, bottom-right.
  ctx.textAlign = 'right';
  ctx.fillText(world.muted ? 'M — SOUND OFF' : 'M — MUTE', VIEW.width - 20, VIEW.height - 18);
}

function drawCenteredLine(ctx, text, y, font, color, glow) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = font;
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 16;
  }
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW.width / 2, y);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(4, 7, 20, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawCenteredLine(ctx, 'EMBER HARVEST', 180, '800 64px "Segoe UI", system-ui, sans-serif', PALETTE.banner, 'rgba(255, 210, 63, 0.7)');
  drawCenteredLine(ctx, 'Harvest the dying star. Dodge the rocks. Cash in the mines.', 222, '600 18px "Segoe UI", system-ui, sans-serif', PALETTE.text, null);
  // The control lines sit below the star's glow, so they stay readable.
  drawCenteredLine(ctx, 'WASD / ARROWS — thrust      SPACE / CLICK — pulse shockwave', 380, '600 16px "Segoe UI", system-ui, sans-serif', PALETTE.textDim, null);
  drawCenteredLine(ctx, 'Shards pay xCOMBO — a shard inside a pulse pays DOUBLE', 406, '600 16px "Segoe UI", system-ui, sans-serif', PALETTE.textDim, null);
  drawCenteredLine(ctx, 'Mines detonate for +25 in a pulse. Asteroids cost a life.', 432, '600 16px "Segoe UI", system-ui, sans-serif', PALETTE.textDim, null);
  const blink = 0.55 + 0.45 * Math.sin(world.time * 3.2);
  ctx.save();
  ctx.globalAlpha = blink;
  drawCenteredLine(ctx, 'CLICK OR PRESS ENTER TO LAUNCH', 505, '700 22px "Segoe UI", system-ui, sans-serif', PALETTE.text, 'rgba(77, 232, 255, 0.6)');
  ctx.restore();
  drawCenteredLine(ctx, '3 LIVES  ·  CLEAR THE SHARD QUOTA TO OPEN THE NEXT WAVE', 570, '600 14px "Segoe UI", system-ui, sans-serif', PALETTE.textDim, null);
}

function drawWaveClear(ctx, world) {
  drawCenteredLine(ctx, world.banner, 240, '800 40px "Segoe UI", system-ui, sans-serif', PALETTE.banner, 'rgba(255, 210, 63, 0.7)');
  drawCenteredLine(ctx, `WAVE ${world.wave + 1} INCOMING — FASTER ROCKS, MORE MINES`, 282, '600 16px "Segoe UI", system-ui, sans-serif', PALETTE.text, null);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(4, 7, 20, 0.68)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawCenteredLine(ctx, 'GAME OVER', 200, '800 62px "Segoe UI", system-ui, sans-serif', PALETTE.danger, 'rgba(255, 90, 90, 0.7)');
  if (world.deathReason) {
    drawCenteredLine(ctx, world.deathReason, 246, '700 18px "Segoe UI", system-ui, sans-serif', PALETTE.text, null);
  }
  drawCenteredLine(ctx, 'FINAL SCORE', 320, '600 14px "Segoe UI", system-ui, sans-serif', PALETTE.textDim, null);
  drawCenteredLine(ctx, String(world.finalScore).padStart(6, '0'), 372, '800 52px "Segoe UI", system-ui, sans-serif', PALETTE.text, 'rgba(77, 232, 255, 0.55)');
  drawCenteredLine(ctx, `BEST WAVE ${world.bestWave}  ·  SHARDS ${world.collected}/${world.quota}`, 414, '600 16px "Segoe UI", system-ui, sans-serif', PALETTE.textDim, null);
  const blink = 0.55 + 0.45 * Math.sin(world.time * 3.2);
  ctx.save();
  ctx.globalAlpha = blink;
  drawCenteredLine(ctx, 'PRESS R / ENTER TO RESTART — INSTANT', 480, '700 20px "Segoe UI", system-ui, sans-serif', PALETTE.text, null);
  ctx.restore();
}

function drawDeathReason(ctx, world) {
  if (!world.deathReason || world.time > world.deathReasonUntil) return;
  if (world.mode === 'over') return; // the game-over screen already names it
  drawCenteredLine(ctx, world.deathReason, 150, '800 26px "Segoe UI", system-ui, sans-serif', PALETTE.danger, 'rgba(255, 90, 90, 0.8)');
}

export function drawWorld(ctx, world) {
  drawBackground(ctx, world);
  drawStarCore(ctx, world);
  for (const shard of world.shards) drawShard(ctx, world, shard);
  for (const mine of world.mines) drawMine(ctx, world, mine);
  for (const rock of world.asteroids) drawAsteroid(ctx, world, rock);
  for (const pulse of world.pulses) drawPulseRing(ctx, pulse);
  if (world.mode !== 'title' && world.mode !== 'over') drawSkiff(ctx, world);
  drawSparks(ctx, world);
  drawHud(ctx, world);
  drawDeathReason(ctx, world);
  if (world.mode === 'title') drawTitle(ctx, world);
  if (world.mode === 'clear') drawWaveClear(ctx, world);
  if (world.mode === 'over') drawGameOver(ctx, world);
}
