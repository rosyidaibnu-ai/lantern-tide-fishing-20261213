// render-hud.js — everything the player reads: the top bar (spot, time,
// casts, coins, catch count), cast power, line tension, the bite cue,
// and the panels — title, catch log, gear shop, caught banner, day tally.
// Text stays large and the panels stay off the water's centre.

import { DAY_GOAL_COINS, SPOTS, TENSION_SAFE, TIMES, VIEW } from './config.js';
import { RARITY_COL } from './species-table.js';
import { daySummary, journalRows, shopRows } from './catch-log-and-shop.js';
import { spotOf, timeOf } from './lake-world.js';
import { drawFish, roundRect } from './render-angler-and-fish.js';

const INK = '#f7ecd4';
const PANEL = 'rgba(16,34,44,0.92)';
const GOLD = '#ffd27a';

function pill(ctx, x, y, w, label, value, accent = GOLD) {
  ctx.fillStyle = 'rgba(13,30,40,0.78)';
  roundRect(ctx, x, y, w, 46, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,122,0.35)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, 46, 12); ctx.stroke();
  ctx.fillStyle = 'rgba(247,236,212,0.72)';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 14, y + 19);
  ctx.fillStyle = accent;
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText(value, x + 14, y + 40);
}

export function drawTopBar(ctx, day, ui) {
  // Spot tabs (clickable, keys 1-3).
  SPOTS.forEach((s, i) => {
    const x = 16 + i * 196;
    const active = day.spot === i;
    ctx.fillStyle = active ? 'rgba(122,74,32,0.94)' : 'rgba(13,30,40,0.72)';
    roundRect(ctx, x, 14, 186, 46, 12); ctx.fill();
    ctx.strokeStyle = active ? GOLD : 'rgba(255,210,122,0.3)';
    ctx.lineWidth = active ? 2.2 : 1.3;
    roundRect(ctx, x, 14, 186, 46, 12); ctx.stroke();
    ctx.fillStyle = active ? '#fff3d8' : 'rgba(247,236,212,0.85)';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${i + 1} · ${s.label}`, x + 93, 43);
    ui.buttons.push({ x, y: 14, w: 186, h: 46, action: 'spot:' + i });
  });
  pill(ctx, 612, 14, 128, 'TIME', `${timeOf(day).label} ${timeIcon(timeOf(day).id)}`);
  pill(ctx, 752, 14, 128, 'CASTS LEFT', String(day.castsLeft));
  pill(ctx, 892, 14, 168, 'CATCH COUNT', `🐟 ${day.catchCount} caught`);
  pill(ctx, 1072, 14, 192, 'COINS · DAY GOAL', `◉ ${day.coins}  /  ${DAY_GOAL_COINS}`);
}

function timeIcon(id) {
  return { dawn: '🌅', noon: '☀', dusk: '🌇', night: '🌙' }[id] || '';
}

export function drawPrompt(ctx, day) {
  const prompts = {
    aim: 'Hold SPACE (or mouse) to charge the cast — farther reaches rarer fish',
    charging: 'Release to cast!',
    castFly: '…',
    waiting: day.bite && day.bite.state === 'nibble'
      ? 'A nibble… do NOT strike yet. Wait for the bobber to pull under!'
      : 'Watch the bobber… strike only when it pulls under with a gold ring',
    bite: 'STRIKE! Press SPACE now!',
    fight: day.fight && day.fight.mood === 'run'
      ? 'IT RUNS — release to ease the line!'
      : day.fight && day.fight.mood === 'telegraph'
        ? 'It shivers… a run is coming. Get ready to ease off'
        : 'Hold SPACE to reel while it rests',
    caught: 'Press SPACE to cast again',
    dayEnd: 'Press SPACE for a new day',
    title: '',
  };
  const text = prompts[day.phase] || '';
  if (!text || day.overlay) return;
  ctx.font = '800 24px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 52;
  const x = (VIEW.w - w) / 2;
  const y = VIEW.h - 64;
  const urgent = day.phase === 'bite' || (day.phase === 'fight' && day.fight.mood === 'run');
  ctx.fillStyle = urgent ? 'rgba(140,44,28,0.94)' : 'rgba(13,30,40,0.84)';
  roundRect(ctx, x, y, w, 46, 14); ctx.fill();
  ctx.strokeStyle = urgent ? '#ffb36b' : 'rgba(255,210,122,0.4)';
  ctx.lineWidth = 1.8;
  roundRect(ctx, x, y, w, 46, 14); ctx.stroke();
  ctx.fillStyle = '#fff6e0';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.w / 2, y + 31);
}

export function drawMessage(ctx, day) {
  if (!day.message || day.messageT <= 0 || day.overlay) return;
  ctx.font = '700 21px system-ui, sans-serif';
  const w = Math.min(980, ctx.measureText(day.message).width + 48);
  const x = (VIEW.w - w) / 2;
  ctx.fillStyle = 'rgba(13,30,40,0.82)';
  roundRect(ctx, x, 74, w, 42, 12); ctx.fill();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(day.message, VIEW.w / 2, 102);
}

export function drawPowerMeter(ctx, day) {
  if (day.overlay || (day.phase !== 'charging' && day.phase !== 'aim')) return;
  const x = 470, y = 596, w = 420, h = 26;
  ctx.fillStyle = 'rgba(13,30,40,0.85)';
  roundRect(ctx, x - 14, y - 40, w + 28, h + 58, 14); ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CAST POWER', x, y - 14);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(247,236,212,0.75)';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('farther = deeper = rarer', x + w, y - 14);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57b8a2');
  grad.addColorStop(0.65, '#ffd27a');
  grad.addColorStop(1, '#e8763a');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  const power = day.phase === 'charging' ? day.cast.power : 0;
  if (power > 0) {
    ctx.fillStyle = grad;
    roundRect(ctx, x, y, Math.max(14, w * power), h, 8); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,210,122,0.5)';
  roundRect(ctx, x, y, w, h, 8); ctx.stroke();
}

export function drawFightMeters(ctx, day) {
  if (day.phase !== 'fight' || !day.fight) return;
  const f = day.fight;
  const x = 400, y = 556, w = 560;
  ctx.fillStyle = 'rgba(13,30,40,0.88)';
  roundRect(ctx, x - 18, y - 16, w + 36, 104, 16); ctx.fill();
  ctx.strokeStyle = f.mood === 'run' ? '#ff8a5a' : 'rgba(255,210,122,0.45)';
  ctx.lineWidth = 2;
  roundRect(ctx, x - 18, y - 16, w + 36, 104, 16); ctx.stroke();

  // Tension: green → gold → red, with the danger zone marked.
  ctx.fillStyle = INK;
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LINE TENSION', x, y + 8);
  ctx.textAlign = 'right';
  ctx.fillStyle = f.mood === 'run' ? '#ff9a6a' : '#8fe3c0';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText(f.mood === 'run' ? '▶ IT RUNS — EASE OFF!' : f.mood === 'telegraph' ? '…it shivers…' : '● REEL NOW', x + w, y + 8);
  meter(ctx, x, y + 16, w, 20, Math.min(1, f.tension),
    f.tension > TENSION_SAFE ? '#e84a3a' : f.tension > 0.5 ? '#ffb36b' : '#57d8a2');
  ctx.fillStyle = 'rgba(232,74,58,0.5)';
  ctx.fillRect(x + w * TENSION_SAFE, y + 16, w * (1 - TENSION_SAFE), 20);
  ctx.fillStyle = '#ffb0a0';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('SNAP ZONE', x + w - 6, y + 31);

  // Distance to the dock and the fish's remaining stamina.
  ctx.fillStyle = INK;
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISTANCE TO DOCK', x, y + 60);
  meter(ctx, x, y + 66, w * 0.62, 14, Math.min(1, f.distance), '#6ab8ff');
  ctx.fillText('FISH STAMINA', x + w * 0.68, y + 60);
  meter(ctx, x + w * 0.68, y + 66, w * 0.32, 14, Math.max(0, Math.min(1, f.stamina / 1.6)), '#c89aff');
}

function meter(ctx, x, y, w, h, frac, colour) {
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  if (frac > 0.01) {
    ctx.fillStyle = colour;
    roundRect(ctx, x, y, Math.max(h, w * frac), h, h / 2); ctx.fill();
  }
}

export function drawBobber(ctx, day) {
  const c = day.cast;
  if (!c || !['waiting', 'bite'].includes(day.phase)) return;
  const dip = c.bobberDip || 0;
  const x = c.bobberX;
  const y = VIEW.waterY - 6 + dip;
  const trueBite = day.phase === 'bite';
  // Rings: pale for a nibble, gold and bold for the true bite.
  const ringR = trueBite ? 30 + Math.sin(day.clock * 14) * 5 : 17 + Math.sin(day.clock * 5) * 3;
  ctx.strokeStyle = trueBite ? 'rgba(255,210,90,0.95)' : 'rgba(235,250,250,0.55)';
  ctx.lineWidth = trueBite ? 4 : 2.2;
  ctx.beginPath(); ctx.ellipse(x, VIEW.waterY + 3, ringR, ringR * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  if (trueBite) {
    ctx.strokeStyle = 'rgba(255,170,60,0.7)';
    ctx.beginPath(); ctx.ellipse(x, VIEW.waterY + 3, ringR * 1.55, ringR * 0.46, 0, 0, Math.PI * 2); ctx.stroke();
    // The unmissable cue.
    ctx.fillStyle = '#ffd23a';
    ctx.strokeStyle = '#7a3a10';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y - 58, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7a3a10';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x, y - 47);
  }
  // Bobber: red top, white belly, stem.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(day.clock * 3.1) * 0.14);
  ctx.fillStyle = '#e84a3a';
  ctx.beginPath(); ctx.arc(0, 0, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fdf6e8';
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(30,40,50,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#7a3a10';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -22); ctx.stroke();
  ctx.fillStyle = '#ffd23a';
  ctx.beginPath(); ctx.arc(0, -24, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawTitle(ctx, day) {
  if (day.phase !== 'title') return;
  ctx.fillStyle = 'rgba(8,20,30,0.42)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const cx = VIEW.w / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '900 84px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.fillText('LANTERN TIDE', cx, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff3d8';
  ctx.font = 'italic 700 30px Georgia, serif';
  ctx.fillText('— the Duskwater catch —', cx, 212);
  const lines = [
    'Cast from the lantern dock across three spots and four times of day.',
    'Read the bobber: nibbles tease, the true bite pulls under with a gold ring.',
    'Fight on tension — reel while it rests, ease off when it runs.',
    `Log every species, spend the coins on gear, and make the day worth ${DAY_GOAL_COINS}.`,
  ];
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillStyle = INK;
  lines.forEach((line, i) => ctx.fillText(line, cx, 282 + i * 34));
  const pulse = 0.75 + 0.25 * Math.sin(day.clock * 3.4);
  ctx.fillStyle = `rgba(255,210,122,${pulse.toFixed(3)})`;
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('Press SPACE to fish', cx, 492);
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(247,236,212,0.85)';
  ctx.fillText('1–3 change spot · B gear shop · L catch log · mouse works too', cx, 532);
}

export function drawCaughtBanner(ctx, day) {
  if (day.phase !== 'caught' || !day.lastCatch) return;
  const { species, kg, coins, isNew } = day.lastCatch;
  const x = 640, y = 118, w = 590, h = 208;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = RARITY_COL[species.rarity];
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 20); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText(isNew ? '★ NEW SPECIES!' : 'CAUGHT!', x + 28, y + 44);
  drawFish(ctx, species, x + 126, y + 122, 148, 1, { time: day.clock, wagSpeed: 7 });
  ctx.fillStyle = '#fff6e0';
  ctx.font = '900 40px Georgia, serif';
  ctx.fillText(species.name, x + 262, y + 96);
  ctx.fillStyle = RARITY_COL[species.rarity];
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(species.rarity.toUpperCase(), x + 264, y + 124);
  ctx.fillStyle = INK;
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText(`${kg.toFixed(1)} kg   ·   +${coins} coins`, x + 262, y + 162);
  ctx.font = 'italic 600 17px Georgia, serif';
  ctx.fillStyle = 'rgba(247,236,212,0.82)';
  wrapText(ctx, species.note, x + 28, y + 188, w - 56, 21);
  ctx.textAlign = 'right';
  ctx.fillStyle = GOLD;
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(`Catch #${day.catchCount} · day ◉ ${day.dayEarned}`, x + w - 24, y + 44);
}

export function drawShopPanel(ctx, day, ui) {
  if (day.overlay !== 'shop') return;
  panel(ctx, 300, 92, 680, 536, '⚙  DOCKSIDE GEAR SHOP', `◉ ${day.coins} coins — gear changes the next cast`);
  shopRows(day).forEach((row, i) => {
    const y = 196 + i * 128;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, 336, y, 608, 112, 14); ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = GOLD;
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText(row.gear.label.toUpperCase(), 362, y + 36);
    ctx.fillStyle = '#fff6e0';
    ctx.font = '800 25px system-ui, sans-serif';
    ctx.fillText(row.current, 362, y + 68);
    ctx.fillStyle = 'rgba(247,236,212,0.78)';
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(row.gear.blurb, 362, y + 94);
    // Tier pips.
    for (let t = 0; t < row.gear.tiers.length; t++) {
      ctx.fillStyle = t <= row.tier ? GOLD : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(560 + t * 22, y + 30, 7, 0, Math.PI * 2); ctx.fill();
    }
    if (row.next) {
      const bx = 726, by = y + 26, bw = 192, bh = 62;
      ctx.fillStyle = row.affordable ? '#b8641e' : 'rgba(90,90,90,0.55)';
      roundRect(ctx, bx, by, bw, bh, 12); ctx.fill();
      ctx.strokeStyle = row.affordable ? GOLD : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 2;
      roundRect(ctx, bx, by, bw, bh, 12); ctx.stroke();
      ctx.fillStyle = '#fff6e0';
      ctx.textAlign = 'center';
      ctx.font = '800 18px system-ui, sans-serif';
      ctx.fillText(row.next, bx + bw / 2, by + 26);
      ctx.font = '900 20px system-ui, sans-serif';
      ctx.fillStyle = row.affordable ? GOLD : '#c8c8c8';
      ctx.fillText(`Buy · ◉ ${row.price}`, bx + bw / 2, by + 51);
      ui.buttons.push({ x: bx, y: by, w: bw, h: bh, action: 'buy:' + row.gear.id });
    } else {
      ctx.fillStyle = '#8fe3c0';
      ctx.font = '900 21px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FINEST ON THE LAKE', 822, y + 62);
    }
  });
  panelFooter(ctx, 'Click to buy · B or ESC to close · spots 1–3 · L catch log');
}

export function drawLogPanel(ctx, day) {
  if (day.overlay !== 'log') return;
  const summary = daySummary(day);
  panel(ctx, 252, 78, 776, 564, '📖  CATCH LOG — WHAT THE DAY WAS WORTH',
    `${summary.caught} fish · ${summary.speciesFound}/${summary.speciesTotal} species · day worth ◉ ${summary.earned} of ${summary.goal}`);
  journalRows(day).forEach((row, i) => {
    const col = i % 2;
    const x = 288 + col * 384;
    const y = 176 + Math.floor(i / 2) * 104;
    const found = row.count > 0;
    ctx.fillStyle = found ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
    roundRect(ctx, x, y, 368, 92, 14); ctx.fill();
    drawFish(ctx, row.species, x + 74, y + 46, 104, 1,
      { time: day.clock, alpha: found ? 1 : 0.22, wagSpeed: 4 });
    ctx.textAlign = 'left';
    ctx.fillStyle = found ? '#fff6e0' : 'rgba(247,236,212,0.45)';
    ctx.font = '900 22px Georgia, serif';
    ctx.fillText(found ? row.species.name : '??? undiscovered', x + 142, y + 36);
    ctx.fillStyle = RARITY_COL[row.species.rarity];
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(row.species.rarity.toUpperCase(), x + 144, y + 57);
    ctx.fillStyle = INK;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(found ? `× ${row.count}   best ${row.bestKg.toFixed(1)} kg   ◉ ${row.coins}` : 'the lake keeps its secrets…', x + 144, y + 80);
  });
  panelFooter(ctx, 'L or ESC to close · B gear shop · the rarest fish bite deep, late, on a fine lure');
}

export function drawDayEnd(ctx, day) {
  if (day.phase !== 'dayEnd') return;
  const s = daySummary(day);
  ctx.fillStyle = 'rgba(8,20,30,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 340, 108, 600, 470, '🌙  THE DAY\'S TALLY', s.goalMet ? 'A day the lake will remember.' : 'The lantern dims; tomorrow the lake resets.');
  ctx.textAlign = 'left';
  const rows = [
    ['Fish caught', `${s.caught}`],
    ['Species logged', `${s.speciesFound} of ${s.speciesTotal}`],
    ['Heaviest', s.heaviest ? `${s.heaviest.species.name}, ${s.heaviest.bestKg.toFixed(1)} kg` : '—'],
    ['Escaped / snapped', `${s.escaped} / ${s.snapped}`],
    ['Day worth', `◉ ${s.earned} of ${s.goal} goal`],
    ['Coins in purse', `◉ ${day.coins}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 232 + i * 48;
    ctx.fillStyle = 'rgba(247,236,212,0.75)';
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillText(label, 396, y);
    ctx.fillStyle = i === 4 ? GOLD : '#fff6e0';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(value, 884, y);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = GOLD;
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(s.goalMet ? '★ GOAL MET — spend it in the shop (B), then SPACE for a new day' : 'Press SPACE for a new day · B to spend coins first', VIEW.w / 2, 548);
}

function panel(ctx, x, y, w, h, title, subtitle) {
  ctx.fillStyle = 'rgba(8,20,30,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,122,0.65)';
  ctx.lineWidth = 2.4;
  roundRect(ctx, x, y, w, h, 22); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '900 31px Georgia, serif';
  ctx.fillText(title, x + w / 2, y + 52);
  ctx.fillStyle = 'rgba(247,236,212,0.88)';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText(subtitle, x + w / 2, y + 82);
}

function panelFooter(ctx, text) {
  ctx.fillStyle = 'rgba(247,236,212,0.8)';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.w / 2, 606);
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = '';
      yy += lineH;
    }
    line += word + ' ';
  }
  if (line) ctx.fillText(line, x, yy);
}

export { TIMES };
