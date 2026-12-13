// render-angler-and-fish.js — the two living things in the frame:
// the lantern-keeper angler with a bending rod, and every fish species
// drawn from its table row so each one looks like itself.

import { ANGLER } from './config.js';

// A fish centred at (x, y), `size` px nose-to-tail-base, facing `dir` (1 = right).
export function drawFish(ctx, species, x, y, size, dir, opts = {}) {
  const t = opts.time || 0;
  const wag = Math.sin(t * (opts.wagSpeed || 6) + (opts.phase || 0)) * 0.16;
  const L = size * (species.long ? 1.4 : 1.12);
  const H = size * (species.long ? 0.25 : 0.345);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate((opts.tilt || 0) * dir);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  if (species.glow) {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, L * 0.85);
    g.addColorStop(0, species.glow + '55');
    g.addColorStop(1, species.glow + '00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, L * 0.85, 0, Math.PI * 2); ctx.fill();
  }

  // Tail fin, wagging.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.60, -H * (0.72 + wag), -L * 0.68, -H * (1.02 + wag));
  ctx.quadraticCurveTo(-L * 0.56, 0, -L * 0.68, H * (1.02 - wag));
  ctx.quadraticCurveTo(-L * 0.60, H * (0.72 - wag), -L * 0.42, 0);
  ctx.fill();

  // Body.
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(L * 0.52, 0);
    ctx.bezierCurveTo(L * 0.30, -H * 0.95, -L * 0.18, -H * 1.02, -L * 0.46, -H * 0.28);
    ctx.bezierCurveTo(-L * 0.52, 0, -L * 0.52, 0, -L * 0.46, H * 0.28);
    ctx.bezierCurveTo(-L * 0.18, H * 1.02, L * 0.30, H * 0.95, L * 0.52, 0);
    ctx.closePath();
  };
  const grad = ctx.createLinearGradient(0, -H, 0, H);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  bodyPath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Pattern, clipped to the body.
  ctx.save();
  bodyPath();
  ctx.clip();
  drawPattern(ctx, species, L, H);
  // Gill curve and sheen.
  ctx.strokeStyle = 'rgba(20,40,50,0.35)';
  ctx.lineWidth = Math.max(1.4, size * 0.02);
  ctx.beginPath();
  ctx.arc(L * 0.22, 0, H * 0.78, -1.15, 1.15);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath();
  ctx.ellipse(L * 0.02, -H * 0.52, L * 0.34, H * 0.26, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dorsal and pectoral fins.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.05, -H * 0.88);
  ctx.quadraticCurveTo(L * 0.08, -H * 1.42, L * 0.26, -H * 0.80);
  ctx.quadraticCurveTo(L * 0.08, -H * 0.72, -L * 0.05, -H * 0.88);
  ctx.fill();
  ctx.save();
  ctx.translate(L * 0.16, H * 0.42);
  ctx.rotate(0.7 + wag * 1.6);
  ctx.beginPath();
  ctx.ellipse(0, H * 0.34, L * 0.10, H * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (species.pattern === 'whiskers') {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = Math.max(1.6, size * 0.022);
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.48, H * 0.12 * s);
      ctx.quadraticCurveTo(L * 0.72, H * 0.30 * s, L * 0.86, H * 0.08 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(L * 0.46, H * 0.26 * s);
      ctx.quadraticCurveTo(L * 0.66, H * 0.52 * s, L * 0.80, H * 0.44 * s);
      ctx.stroke();
    }
  }

  // Eye and mouth.
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(L * 0.36, -H * 0.28, Math.max(2.4, size * 0.055), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#12222e';
  ctx.beginPath(); ctx.arc(L * 0.375, -H * 0.28, Math.max(1.3, size * 0.03), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(18,34,46,0.55)';
  ctx.lineWidth = Math.max(1.3, size * 0.018);
  ctx.beginPath();
  ctx.arc(L * 0.50, H * 0.10, H * 0.20, Math.PI * 0.7, Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();
}

function drawPattern(ctx, species, L, H) {
  ctx.save();
  if (species.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(90,32,16,0.55)';
    for (let i = 0; i < 5; i++) {
      const x = L * (0.30 - i * 0.17);
      ctx.beginPath();
      ctx.moveTo(x, -H * 1.05);
      ctx.quadraticCurveTo(x - L * 0.05, 0, x, H * 1.05);
      ctx.lineTo(x - L * 0.075, H * 1.05);
      ctx.quadraticCurveTo(x - L * 0.12, 0, x - L * 0.075, -H * 1.05);
      ctx.fill();
    }
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(220,240,190,0.75)';
    const spots = [[0.34, -0.3], [0.14, 0.18], [-0.04, -0.42], [-0.2, 0.3], [-0.34, -0.15], [0.24, 0.45], [-0.12, -0.05]];
    for (const [fx, fy] of spots) {
      ctx.beginPath(); ctx.ellipse(fx * L, fy * H, L * 0.045, H * 0.16, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'rainbow') {
    const bands = ['rgba(232,110,140,0.75)', 'rgba(245,180,90,0.75)', 'rgba(120,210,160,0.7)', 'rgba(110,170,240,0.7)'];
    bands.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, (-0.34 + i * 0.22) * H, L * 0.55, H * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(40,60,80,0.5)';
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.arc(L * (0.4 - (i % 7) * 0.13), H * (i < 7 ? -0.55 : 0.5), 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'koi' || species.pattern === 'lanternback') {
    ctx.fillStyle = species.pattern === 'koi' ? 'rgba(216,74,52,0.9)' : 'rgba(255,190,90,0.95)';
    const blobs = [[0.28, -0.35, 0.16], [-0.02, 0.3, 0.2], [-0.3, -0.25, 0.14], [0.42, 0.3, 0.1]];
    for (const [fx, fy, r] of blobs) {
      ctx.beginPath(); ctx.ellipse(fx * L, fy * H, L * r, H * r * 1.5, 0.5, 0, Math.PI * 2); ctx.fill();
    }
    if (species.pattern === 'lanternback') {
      ctx.fillStyle = '#ffe9b0';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.arc(L * (0.34 - i * 0.18), -H * 0.62, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (species.pattern === 'armor') {
    ctx.fillStyle = 'rgba(230,240,238,0.85)';
    for (let i = 0; i < 6; i++) {
      const x = L * (0.36 - i * 0.15);
      ctx.beginPath();
      ctx.moveTo(x, -H * 0.62); ctx.lineTo(x + L * 0.05, 0); ctx.lineTo(x, H * 0.62); ctx.lineTo(x - L * 0.05, 0);
      ctx.closePath(); ctx.fill();
    }
  } else if (species.pattern === 'shine') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(0, 0, L * 0.5, H * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  } else if (species.pattern === 'whiskers') {
    ctx.fillStyle = 'rgba(200,225,245,0.35)';
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(L * (0.36 - (i % 4) * 0.2), H * (i < 4 ? -0.4 : 0.42), 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// The angler on the dock. `bend` 0..1 curves the rod; `pose` shifts the arms:
// 'aim' rod up, 'charge' rod back, 'fight' leaning into the fish.
export function drawAngler(ctx, time, bend, pose) {
  const { x, feetY } = ANGLER;
  const bob = Math.sin(time * 1.7) * 1.6;
  const lean = pose === 'fight' ? 7 + bend * 7 : pose === 'charge' ? -6 : 2;
  ctx.save();
  ctx.translate(x + lean, feetY + bob);

  // Legs and boots.
  ctx.fillStyle = '#2c3e50';
  ctx.fillRect(-13, -58, 11, 52);
  ctx.fillRect(4, -58, 11, 52);
  ctx.fillStyle = '#5a3d26';
  ctx.fillRect(-16, -9, 17, 9);
  ctx.fillRect(2, -9, 18, 9);

  // Coat: deep teal with a warm lining, belt, and a creel at the hip.
  const coat = ctx.createLinearGradient(0, -128, 0, -40);
  coat.addColorStop(0, '#1f6f6b');
  coat.addColorStop(1, '#14474f');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-19, -122);
  ctx.quadraticCurveTo(0, -132, 19, -122);
  ctx.lineTo(23, -46);
  ctx.quadraticCurveTo(0, -38, -23, -46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8a04a';
  ctx.fillRect(-20, -76, 42, 6);
  ctx.fillStyle = '#8a5a33';
  roundRect(ctx, -34, -74, 24, 30, 5); ctx.fill();
  ctx.strokeStyle = '#6b4226'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-34, -64); ctx.lineTo(-10, -64); ctx.stroke();

  // Scarf, head, wide hat with a lantern pin.
  ctx.fillStyle = '#e8763a';
  ctx.beginPath();
  ctx.ellipse(2, -124, 15, 8, 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, -120); ctx.quadraticCurveTo(-20, -96, -14, -82);
  ctx.quadraticCurveTo(-4, -96, 0, -118); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(3, -140, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2c22';
  ctx.beginPath(); ctx.arc(10, -138, 2.2, 0, Math.PI * 2); ctx.fill();   // eye
  ctx.strokeStyle = '#b87a52'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(10, -131, 5, 0.2, 1.5); ctx.stroke();          // smile
  ctx.fillStyle = '#c98a3a';
  ctx.beginPath(); ctx.ellipse(2, -150, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-15, -150); ctx.quadraticCurveTo(2, -176, 19, -150); ctx.closePath();
  ctx.fillStyle = '#a86f2c'; ctx.fill();
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath(); ctx.arc(17, -156, 4, 0, Math.PI * 2); ctx.fill();

  // Arms reaching to the rod grip; the far arm braces lower.
  const grip = rodGrip(pose);
  ctx.strokeStyle = '#185a5e';
  ctx.lineCap = 'round';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(8, -112); ctx.quadraticCurveTo(30, -100, grip.x - 4, grip.y + 8); ctx.stroke();
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(14, -114); ctx.quadraticCurveTo(36, -108, grip.x, grip.y); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(grip.x, grip.y, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(grip.x - 5, grip.y + 9, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  return drawRod(ctx, time, bend, pose, lean, bob);
}

function rodGrip(pose) {
  if (pose === 'charge') return { x: 26, y: -96 };
  if (pose === 'fight') return { x: 40, y: -102 };
  return { x: 36, y: -106 };
}

// The rod itself: a tapered curve whose tip the line hangs from.
export function drawRod(ctx, time, bend, pose, lean = 0, bob = 0) {
  const grip = rodGrip(pose);
  const gx = ANGLER.x + lean + grip.x;
  const gy = ANGLER.feetY + bob + grip.y;
  const back = pose === 'charge' ? -0.55 : 0;
  const tipX = gx + 178 * Math.cos(-0.88 + back + bend * 0.42);
  const tipY = gy + 178 * Math.sin(-0.88 + back + bend * 0.42) + bend * 64;
  const ctrlX = gx + 98 * Math.cos(-0.98 + back);
  const ctrlY = gy + 98 * Math.sin(-0.98 + back) + bend * 18;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#6b4226';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(gx - 16, gy + 13); ctx.lineTo(gx + 8, gy - 4); ctx.stroke();
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 4.2;
  ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,160,0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(gx, gy - 2); ctx.quadraticCurveTo(ctrlX, ctrlY - 2, tipX, tipY); ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9a24a';
  ctx.beginPath(); ctx.arc(gx + 2, gy + 12, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5c22';
  ctx.beginPath(); ctx.arc(gx + 2, gy + 12, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return { tipX, tipY };
}

// The line from rod tip to its end (bobber or fish), sagging with slack.
export function drawLine(ctx, tip, endX, endY, taut) {
  const sag = taut ? 6 : 46;
  ctx.save();
  ctx.strokeStyle = taut ? 'rgba(255,240,200,0.95)' : 'rgba(230,240,245,0.75)';
  ctx.lineWidth = taut ? 2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo((tip.tipX + endX) / 2, Math.max(tip.tipY, endY) + sag, endX, endY);
  ctx.stroke();
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
