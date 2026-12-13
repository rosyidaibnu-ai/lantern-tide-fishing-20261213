// render-lake.js — Duskwater itself: sky and sun/moon, layered hills,
// the cutaway water with light rays, weeds and stones, the dock, reeds
// and the lantern whose glow names the game.

import { VIEW } from './config.js';
import { spotOf, timeOf } from './lake-world.js';
import { drawFish } from './render-angler-and-fish.js';
import { makeRng } from './random.js';

const decor = makeRng(20261213);
const STARS = Array.from({ length: 90 }, () => ({ x: decor() * 1280, y: decor() * 240, r: 0.8 + decor() * 1.7, p: decor() * 6 }));
const WEEDS = Array.from({ length: 46 }, () => ({ x: 330 + decor() * 930, h: 60 + decor() * 190, p: decor() * 6, w: 5 + decor() * 7 }));
const STONES = Array.from({ length: 26 }, () => ({ x: 320 + decor() * 940, y: 648 + decor() * 56, r: 12 + decor() * 34 }));
const SPARKLES = Array.from({ length: 70 }, () => ({ x: 330 + decor() * 930, y: VIEW.waterY + 8 + decor() * 380, p: decor() * 6 }));

export function drawLake(ctx, day) {
  const time = timeOf(day);
  const spot = spotOf(day);
  drawSky(ctx, day, time);
  drawHills(ctx, day, spot, time);
  drawSunMoon(ctx, day, time);
  drawWater(ctx, day, time);
  drawUnderwater(ctx, day, time);
  drawDock(ctx, day, time);
  drawReeds(ctx, day, spot, time);
  if (time.dark > 0.05) drawFireflies(ctx, day, time);
}

function drawSky(ctx, day, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.waterY + 30);
  g.addColorStop(0, time.sky[0]);
  g.addColorStop(0.62, time.sky[1]);
  g.addColorStop(1, time.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.waterY + 30);

  if (time.id === 'night' || time.id === 'dusk') {
    for (const s of STARS) {
      const a = (time.id === 'night' ? 0.9 : 0.4) * (0.55 + 0.45 * Math.sin(day.clock * 1.6 + s.p));
      ctx.fillStyle = `rgba(255,250,230,${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawClouds(ctx, day, time);
}

function drawSunMoon(ctx, day, time) {
  // Sun or moon with a halo, low over the far shore.
  const [sx, sy] = time.sun;
  const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, time.sunR * 4.4);
  halo.addColorStop(0, time.glow + '0.55)');
  halo.addColorStop(1, time.glow + '0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - time.sunR * 4.4, sy - time.sunR * 4.4, time.sunR * 8.8, time.sunR * 8.8);
  ctx.fillStyle = time.sunCol;
  ctx.beginPath(); ctx.arc(sx, sy, time.sunR, 0, Math.PI * 2); ctx.fill();
  if (time.id === 'night') {
    ctx.fillStyle = 'rgba(190,200,215,0.5)';
    for (const [dx, dy, r] of [[-11, -6, 7], [9, 10, 5], [13, -13, 4]]) {
      ctx.beginPath(); ctx.arc(sx + dx, sy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }

}

function drawClouds(ctx, day, time) {
  // Slow clouds, tinted by the hour and kept translucent.
  ctx.save();
  const tint = { dawn: 'rgba(255,205,180,0.55)', noon: 'rgba(255,252,245,0.72)', dusk: 'rgba(255,180,170,0.5)', night: 'rgba(34,54,88,0.7)' }[time.id];
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + day.clock * (5 + i * 1.7)) % 1500) - 110;
    const cy = 58 + (i % 3) * 40;
    const s = 0.62 + (i % 3) * 0.28;
    ctx.fillStyle = tint;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -13, 26]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.5, r * s * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function hillPath(ctx, baseY, amp, seedOff) {
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY + 2);
  for (let x = 0; x <= 1280; x += 64) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seedOff)) * amp - Math.sin(x * 0.011 + seedOff * 2) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(1280, VIEW.waterY + 2);
  ctx.closePath();
}

function drawHills(ctx, day, spot, time) {
  ctx.fillStyle = shade(spot.hill, 26 + time.dark * -10);
  hillPath(ctx, VIEW.waterY - 38, 92, 1.7);
  ctx.fill();
  ctx.fillStyle = shade(spot.hill, 4 - time.dark * 22);
  hillPath(ctx, VIEW.waterY - 6, 54, 4.2);
  ctx.fill();
  // Pine silhouettes along the near shore.
  ctx.fillStyle = shade(spot.hill, -16 - time.dark * 26);
  const rng = makeRng(777);
  for (let i = 0; i < 34; i++) {
    const x = 330 + rng() * 940;
    const baseY = VIEW.waterY - 4 - Math.abs(Math.sin(x * 0.004 + 4.2)) * 40;
    const h = 34 + rng() * 46;
    pine(ctx, x, baseY, h);
  }
  // A far shore lantern or two, answering ours.
  for (const lx of [742, 1158]) {
    const flicker = 0.75 + 0.25 * Math.sin(day.clock * 7 + lx);
    const g = ctx.createRadialGradient(lx, VIEW.waterY - 26, 2, lx, VIEW.waterY - 26, 44);
    g.addColorStop(0, `rgba(255,196,110,${0.75 * flicker})`);
    g.addColorStop(1, 'rgba(255,196,110,0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - 44, VIEW.waterY - 70, 88, 88);
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath(); ctx.arc(lx, VIEW.waterY - 26, 3.4, 0, Math.PI * 2); ctx.fill();
  }
}

function pine(ctx, x, baseY, h) {
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x + h * 0.26, baseY - h * 0.34);
  ctx.lineTo(x + h * 0.13, baseY - h * 0.34);
  ctx.lineTo(x + h * 0.32, baseY);
  ctx.lineTo(x - h * 0.32, baseY);
  ctx.lineTo(x - h * 0.13, baseY - h * 0.34);
  ctx.lineTo(x - h * 0.26, baseY - h * 0.34);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, day, time) {
  const g = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.h);
  g.addColorStop(0, time.water[0]);
  g.addColorStop(0.45, time.water[1]);
  g.addColorStop(1, time.water[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, VIEW.waterY, VIEW.w, VIEW.h - VIEW.waterY);

  // Sun/moon glitter path on the surface.
  const [sx] = time.sun;
  ctx.save();
  for (let i = 0; i < 34; i++) {
    const y = VIEW.waterY + 8 + i * 11;
    const spread = 26 + i * 5.2;
    const wob = Math.sin(day.clock * 2.2 + i * 1.7) * spread * 0.4;
    ctx.fillStyle = time.glow + `${(0.34 - i * 0.008).toFixed(3)})`;
    const w = spread * (0.5 + 0.5 * Math.abs(Math.sin(i * 2.3 + day.clock)));
    ctx.beginPath();
    ctx.ellipse(sx + wob, y, w, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Surface line with moving wavelets.
  ctx.strokeStyle = 'rgba(235,250,250,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= 1280; x += 16) {
    const y = VIEW.waterY + Math.sin(x * 0.045 + day.clock * 2.6) * 2.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,240,245,0.28)';
  ctx.lineWidth = 1.6;
  for (const off of [13, 27]) {
    ctx.beginPath();
    for (let x = 300; x <= 1280; x += 22) {
      const y = VIEW.waterY + off + Math.sin(x * 0.03 + day.clock * 1.8 + off) * 2;
      if (x === 300) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Ripples where things touched the water.
  for (const r of day.ripples) {
    ctx.strokeStyle = `rgba(235,250,250,${Math.max(0, r.alpha).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawUnderwater(ctx, day, time) {
  // Light rays slanting down.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = 430 + i * 150 + Math.sin(day.clock * 0.4 + i) * 22;
    const grad = ctx.createLinearGradient(x, VIEW.waterY, x + 130, 720);
    grad.addColorStop(0, time.glow + '0.13)');
    grad.addColorStop(1, time.glow + '0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.waterY);
    ctx.lineTo(x + 56, VIEW.waterY);
    ctx.lineTo(x + 210, 720);
    ctx.lineTo(x + 96, 720);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Sandy bed and stones.
  ctx.fillStyle = 'rgba(214,192,150,0.30)';
  ctx.beginPath();
  ctx.moveTo(300, 720);
  for (let x = 300; x <= 1280; x += 80) ctx.lineTo(x, 688 + Math.sin(x * 0.01) * 12);
  ctx.lineTo(1280, 720);
  ctx.closePath(); ctx.fill();
  for (const s of STONES) {
    ctx.fillStyle = 'rgba(70,92,100,0.85)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(200,225,220,0.25)';
    ctx.beginPath(); ctx.ellipse(s.x - s.r * 0.25, s.y - s.r * 0.2, s.r * 0.5, s.r * 0.2, -0.3, 0, Math.PI * 2); ctx.fill();
  }

  // Weeds swaying.
  ctx.lineCap = 'round';
  for (const w of WEEDS) {
    const sway = Math.sin(day.clock * 1.3 + w.p) * 13;
    ctx.strokeStyle = 'rgba(46,130,96,0.75)';
    ctx.lineWidth = w.w;
    ctx.beginPath();
    ctx.moveTo(w.x, 716);
    ctx.quadraticCurveTo(w.x + sway * 0.4, 716 - w.h * 0.55, w.x + sway, 716 - w.h);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(90,180,130,0.55)';
    ctx.lineWidth = w.w * 0.45;
    ctx.beginPath();
    ctx.moveTo(w.x + 7, 716);
    ctx.quadraticCurveTo(w.x + 7 - sway * 0.3, 716 - w.h * 0.4, w.x + 7 - sway * 0.7, 716 - w.h * 0.78);
    ctx.stroke();
  }

  // Sparkle motes and the ambient fish.
  for (const s of SPARKLES) {
    const a = 0.14 + 0.16 * (0.5 + 0.5 * Math.sin(day.clock * 2 + s.p));
    ctx.fillStyle = `rgba(220,245,250,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  for (const f of day.ambient) {
    drawFish(ctx, f.species, f.x, f.y + Math.sin(f.phase) * 5, f.size, f.dir,
      { time: day.clock, phase: f.phase, alpha: 0.88, wagSpeed: 5 });
  }
}

function drawDock(ctx, day, time) {
  // Posts going into the water.
  ctx.fillStyle = '#4a3220';
  for (const px of [36, 150, 292]) ctx.fillRect(px, VIEW.waterY - 6, 15, 150);
  ctx.fillStyle = 'rgba(20,40,50,0.35)';
  for (const px of [36, 150, 292]) ctx.fillRect(px, VIEW.waterY + 40, 15, 110);

  // Planks.
  for (let i = 0; i < 7; i++) {
    const x = i * 47;
    ctx.fillStyle = i % 2 ? '#7d5636' : '#8a623e';
    ctx.fillRect(x, VIEW.waterY - 14, 45, 15);
    ctx.fillStyle = 'rgba(255,225,180,0.20)';
    ctx.fillRect(x, VIEW.waterY - 14, 45, 3);
    ctx.fillStyle = 'rgba(40,24,12,0.8)';
    ctx.beginPath(); ctx.arc(x + 8, VIEW.waterY - 7, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 37, VIEW.waterY - 7, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#5f4028';
  ctx.fillRect(0, VIEW.waterY + 1, VIEW.dockEndX, 9);

  // Bucket with the day's catch peeking out, and a coiled rope.
  ctx.fillStyle = '#3d6e8c';
  ctx.beginPath();
  ctx.moveTo(96, VIEW.waterY - 42); ctx.lineTo(134, VIEW.waterY - 42);
  ctx.lineTo(129, VIEW.waterY - 14); ctx.lineTo(101, VIEW.waterY - 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5b93b4';
  ctx.fillRect(94, VIEW.waterY - 46, 42, 6);
  if (day.catchCount > 0) {
    ctx.fillStyle = '#e8763a';
    ctx.beginPath();
    ctx.moveTo(115, VIEW.waterY - 44);
    ctx.quadraticCurveTo(104, VIEW.waterY - 66, 112, VIEW.waterY - 70);
    ctx.quadraticCurveTo(122, VIEW.waterY - 58, 124, VIEW.waterY - 44);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(168, VIEW.waterY - 17 - i * 3, 17 - i * 3.4, 6 - i, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawLanternPost(ctx, day, time);
}

function drawLanternPost(ctx, day, time) {
  const x = 52;
  ctx.fillStyle = '#3d2a1a';
  ctx.fillRect(x - 4, VIEW.waterY - 168, 9, 156);
  ctx.fillRect(x - 4, VIEW.waterY - 168, 44, 8);
  const lx = x + 34;
  const ly = VIEW.waterY - 138;
  const flicker = 0.86 + 0.14 * Math.sin(day.clock * 9) * Math.sin(day.clock * 5.3);
  const glowR = 120 + time.dark * 90;
  const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, glowR);
  g.addColorStop(0, `rgba(255,198,110,${(0.5 + time.dark * 0.3) * flicker})`);
  g.addColorStop(1, 'rgba(255,198,110,0)');
  ctx.fillStyle = g;
  ctx.fillRect(lx - glowR, ly - glowR, glowR * 2, glowR * 2);
  // Lantern body.
  ctx.strokeStyle = '#2c1e12';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(lx, VIEW.waterY - 160); ctx.lineTo(lx, ly - 20); ctx.stroke();
  ctx.fillStyle = '#2c1e12';
  ctx.beginPath();
  ctx.moveTo(lx - 15, ly - 14); ctx.lineTo(lx + 15, ly - 14); ctx.lineTo(lx + 9, ly - 24); ctx.lineTo(lx - 9, ly - 24);
  ctx.closePath(); ctx.fill();
  const glass = ctx.createRadialGradient(lx, ly, 2, lx, ly, 17);
  glass.addColorStop(0, '#fff3cf');
  glass.addColorStop(0.55, '#ffc46e');
  glass.addColorStop(1, '#e8863a');
  ctx.fillStyle = glass;
  roundRectPath(ctx, lx - 12, ly - 14, 24, 32, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(44,30,18,0.9)';
  ctx.lineWidth = 2;
  roundRectPath(ctx, lx - 12, ly - 14, 24, 32, 6);
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx, ly - 14); ctx.lineTo(lx, ly + 18); ctx.stroke();
  ctx.fillStyle = '#2c1e12';
  ctx.fillRect(lx - 13, ly + 18, 26, 5);
}

function drawReeds(ctx, day, spot, time) {
  const rng = makeRng(4242);
  const count = Math.round(20 * spot.reed) + 6;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = 318 + rng() * 300 + (i % 3) * 260;
    const h = 48 + rng() * 62;
    const sway = Math.sin(day.clock * 1.5 + x * 0.05) * 7;
    ctx.strokeStyle = shade('#2e6b4f', -time.dark * 30);
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.waterY + 26);
    ctx.quadraticCurveTo(x + sway * 0.4, VIEW.waterY - h * 0.5, x + sway, VIEW.waterY - h);
    ctx.stroke();
    if (rng() < 0.55) {
      ctx.fillStyle = shade('#7a4a26', -time.dark * 20);
      ctx.beginPath();
      ctx.ellipse(x + sway, VIEW.waterY - h - 12, 5, 17, sway * 0.012, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFireflies(ctx, day, time) {
  for (const f of day.fireflies) {
    const x = f.x + Math.sin(day.clock * 0.7 + f.phase) * f.drift * 2.4;
    const y = f.y + Math.cos(day.clock * 0.9 + f.phase * 1.7) * 16;
    const a = time.dark * (0.35 + 0.65 * Math.max(0, Math.sin(day.clock * 2.2 + f.phase)));
    const g = ctx.createRadialGradient(x, y, 0, x, y, 13);
    g.addColorStop(0, `rgba(255,230,150,${a.toFixed(3)})`);
    g.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 13, y - 13, 26, 26);
    ctx.fillStyle = `rgba(255,244,190,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, 2.1, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawSplashes(ctx, day) {
  ctx.fillStyle = 'rgba(240,252,252,0.92)';
  for (const s of day.splashes) {
    for (const d of s.drops) {
      if (d.y > VIEW.waterY + 6) continue;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Lighten (amt > 0) or darken a #rrggbb colour.
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp((n >> 16) + amt);
  const g = clamp(((n >> 8) & 255) + amt);
  const b = clamp((n & 255) + amt);
  return `rgb(${r},${g},${b})`;
}
