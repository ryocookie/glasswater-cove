// The interface over the water: day clock and purse, cast power and aim, the tension
// fight meter, the catch card, the catch log, the dockside shop, and the title and
// day-end screens. Panels stay out of the water and say what the day was worth.
import { GEAR } from './species.js';
import { drawFish } from './render.js';
import {
  PHASE_AIM, PHASE_BITE, PHASE_CAUGHT, PHASE_CASTING, PHASE_DAY_END, PHASE_FIGHT,
  PHASE_TITLE, PHASE_WAITING, VIEW_H, VIEW_W, WATER_Y, zoneAt, zoneName,
} from './world.js';

const INK = '#f4f8fb';
const DIM = '#b9cfdd';
const PANEL = 'rgba(10, 28, 40, 0.82)';
const PANEL_EDGE = 'rgba(160, 210, 235, 0.35)';
const GOLD = '#ffd166';
const GREEN = '#6ee7a0';
const RED = '#ff7a66';

export function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, 'Segoe UI', sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function clockLabel(dayFrac) {
  const mins = 360 + dayFrac * 780; // 06:00 to 19:00
  const h = Math.floor(mins / 60);
  const m = Math.floor(mins % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function drawTopBar(ctx, state, dayFrac) {
  panel(ctx, 14, 12, 300, 64);
  text(ctx, 'GLASSWATER COVE', 28, 30, 15, GOLD, 'left', '800');
  const phaseName = dayFrac < 0.25 ? 'Dawn' : dayFrac < 0.7 ? 'Midday' : 'Golden hour';
  text(ctx, `Day ${state.day} · ${clockLabel(dayFrac)} · ${phaseName}`, 28, 50, 13.5, INK);
  // Day progress: a small sun track under the clock.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(28, 60, 272, 8, 4);
  ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.roundRect(28, 60, 272 * dayFrac, 8, 4);
  ctx.fill();

  panel(ctx, VIEW_W - 314, 12, 300, 64);
  // Coin.
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(VIEW_W - 284, 44, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6420';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('¢', VIEW_W - 284, 45);
  text(ctx, `${state.coins} coins`, VIEW_W - 264, 36, 16, INK, 'left', '800');
  text(ctx, `Caught ${state.catches.length} · Day value ${state.totalValue}¢`, VIEW_W - 264, 58, 13, DIM);
}

function drawAim(ctx, state) {
  if (state.phase !== PHASE_AIM || state.shopOpen || state.logOpen) return;
  const zone = zoneAt(state.aimX);
  // Landing reticle on the water.
  ctx.strokeStyle = 'rgba(255,209,102,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(state.aimX, WATER_Y + 5, 26, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(state.aimX - 34, WATER_Y + 5);
  ctx.lineTo(state.aimX + 34, WATER_Y + 5);
  ctx.stroke();
  panel(ctx, state.aimX - 84, WATER_Y - 52, 168, 34, 8);
  text(ctx, zoneName(zone), state.aimX, WATER_Y - 35, 14, GOLD, 'center', '800');
  // Zone buoys.
  for (const bx of [640, 920]) {
    ctx.fillStyle = '#e8eef2';
    ctx.beginPath();
    ctx.arc(bx, WATER_Y + 3, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e23b3b';
    ctx.fillRect(bx - 1, WATER_Y - 8, 2, 8);
  }
  if (state.charging) {
    panel(ctx, 330, 250, 34, 190, 8);
    const fillH = 170 * state.power;
    ctx.fillStyle = state.power > 0.8 ? RED : state.power > 0.5 ? GOLD : GREEN;
    ctx.beginPath();
    ctx.roundRect(339, 430 - fillH, 16, fillH, 4);
    ctx.fill();
    text(ctx, 'POWER', 347, 236, 11, INK, 'center', '800');
  }
}

function drawFightMeter(ctx, state) {
  if (state.phase !== PHASE_FIGHT || !state.hooked) return;
  const x = 390;
  const y = VIEW_H - 118;
  const w = 500;
  panel(ctx, x - 18, y - 44, w + 36, 116, 12);
  text(ctx, `Fighting: ${state.hooked.species.name} · ${state.hooked.cm} cm · worth ${state.hooked.value}¢`, x + w / 2, y - 26, 15, GOLD, 'center', '800');
  // Tension bar with the green zone and the snap line.
  const snapAt = 1 + state.gear.line * 0.27;
  const frac = Math.min(1, state.tension / snapAt);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y - 8, w, 20, 6);
  ctx.fill();
  ctx.fillStyle = state.tension > 0.78 ? RED : GOLD;
  ctx.beginPath();
  ctx.roundRect(x, y - 8, w * frac, 20, 6);
  ctx.fill();
  // The green sweet spot and the red snap zone stay readable over the fill.
  ctx.fillStyle = 'rgba(110,231,160,0.45)';
  ctx.fillRect(x + w * (0.3 / snapAt), y - 8, w * (0.48 / snapAt), 20);
  ctx.fillStyle = 'rgba(255,122,102,0.5)';
  ctx.fillRect(x + w * (0.85 / snapAt), y - 8, w * (0.15 / snapAt), 20);
  ctx.strokeStyle = 'rgba(110,231,160,0.9)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + w * (0.3 / snapAt), y - 8, w * (0.48 / snapAt), 20);
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + w * frac - 2, y - 12, 4, 28);
  text(ctx, 'TENSION — hold to reel, ease off in the red', x, y + 24, 12, DIM);
  // Distance bar: dock on the left.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y + 32, w, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#7ec3e8';
  ctx.beginPath();
  ctx.roundRect(x, y + 32, w * (1 - state.fishDist), 10, 5);
  ctx.fill();
  text(ctx, 'DOCK', x, y + 52, 10, DIM);
  text(ctx, state.surging > 0 ? 'IT SURGES!' : 'Distance to dock', x + w, y + 52, 11, state.surging > 0 ? RED : DIM, 'right', '800');
}

function drawCatchCard(ctx, state) {
  if (state.phase !== PHASE_CAUGHT || !state.lastCatch) return;
  const c = state.lastCatch;
  const x = VIEW_W / 2 - 230;
  const y = 120;
  panel(ctx, x, y, 460, 300, 16);
  text(ctx, 'CAUGHT!', VIEW_W / 2, y + 34, 26, GOLD, 'center', '800');
  drawFish(ctx, VIEW_W / 2, y + 110, 2.4, 1, c.species, state.time * 8);
  text(ctx, c.name, VIEW_W / 2, y + 168, 24, INK, 'center', '800');
  text(ctx, `${c.cm} cm · ${zoneName(c.zone)}`, VIEW_W / 2, y + 196, 15, DIM, 'center');
  text(ctx, `Sold at the dock for ${c.value} coins`, VIEW_W / 2, y + 224, 16, GREEN, 'center', '800');
  text(ctx, c.species.blurb, VIEW_W / 2, y + 250, 13, DIM, 'center');
  text(ctx, 'ENTER or SPACE — cast again · B shop · L log', VIEW_W / 2, y + 278, 12, INK, 'center');
}

export function drawLogPanel(ctx, state, x = VIEW_W - 336, y = 92, w = 322) {
  const rows = Math.min(state.catches.length, 9);
  const h = 92 + rows * 26 + 44;
  panel(ctx, x, y, w, h, 12);
  text(ctx, `Catch log — Day ${state.day}`, x + 16, y + 24, 15, GOLD, 'left', '800');
  text(ctx, `${state.catches.length} fish`, x + w - 16, y + 24, 13, DIM, 'right');
  if (state.catches.length === 0) {
    text(ctx, 'Nothing yet. The lake is waiting.', x + 16, y + 54, 13, DIM);
  }
  const shown = state.catches.slice(-9);
  shown.forEach((c, i) => {
    const ry = y + 56 + i * 26;
    drawFish(ctx, x + 30, ry, 0.42, 1, c.species, state.time * 5 + i);
    text(ctx, c.name, x + 56, ry, 13, INK);
    text(ctx, `${c.cm}cm`, x + w - 96, ry, 12, DIM, 'right');
    text(ctx, `${c.value}¢`, x + w - 16, ry, 13, GOLD, 'right', '800');
  });
  const fy = y + h - 24;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.beginPath();
  ctx.moveTo(x + 16, fy - 16);
  ctx.lineTo(x + w - 16, fy - 16);
  ctx.stroke();
  text(ctx, 'What the day was worth', x + 16, fy, 13, DIM);
  text(ctx, `${state.totalValue} coins`, x + w - 16, fy, 15, GREEN, 'right', '800');
}

export function drawShopPanel(ctx, state) {
  const x = 70;
  const y = 96;
  const w = 560;
  const h = 430;
  panel(ctx, x, y, w, h, 16);
  text(ctx, 'Dockside Shop', x + 24, y + 32, 22, GOLD, 'left', '800');
  text(ctx, `${state.coins} coins`, x + w - 24, y + 32, 16, INK, 'right', '800');
  text(ctx, 'Gear changes the fight: reel faster, hold more tension, stir rarer fish.', x + 24, y + 58, 13, DIM);
  GEAR.forEach((track, i) => {
    const ry = y + 92 + i * 96;
    const owned = state.gear[track.id];
    const next = track.tiers[owned + 1];
    panel(ctx, x + 18, ry, w - 36, 84, 10);
    text(ctx, `${i + 1}`, x + 40, ry + 42, 20, GOLD, 'center', '800');
    text(ctx, `${track.name}: ${track.tiers[owned].name}`, x + 62, ry + 24, 15, INK, 'left', '800');
    text(ctx, track.tiers[owned].note, x + 62, ry + 46, 12, DIM);
    if (next) {
      const afford = state.coins >= next.price;
      text(ctx, `Next: ${next.name} — ${next.price}¢`, x + 62, ry + 66, 13, afford ? GREEN : RED, 'left', '800');
      text(ctx, next.note, x + w - 40, ry + 66, 12, DIM, 'right');
    } else {
      text(ctx, 'Best on the dock ✓', x + 62, ry + 66, 13, GREEN, 'left', '800');
    }
  });
  const fy = y + h - 30;
  text(ctx, `Today so far: ${state.catches.length} fish · ${state.totalValue}¢ of catch`, x + 24, fy, 13, INK);
  text(ctx, 'Press 1/2/3 to buy · B or ESC to close', x + w - 24, fy, 12, DIM, 'right');
}

function drawHintBar(ctx, state) {
  let hint = '';
  if (state.phase === PHASE_AIM) hint = 'Mouse or A/D aims · HOLD Space / mouse to charge, release to cast · L log · B shop · M mute';
  else if (state.phase === PHASE_CASTING) hint = 'Away it goes…';
  else if (state.phase === PHASE_WAITING) hint = 'Watch the bobber — a fish is circling. SPACE reels in empty.';
  else if (state.phase === PHASE_BITE) hint = 'BITE! Press SPACE or click NOW to set the hook!';
  else if (state.phase === PHASE_FIGHT) hint = 'HOLD Space / mouse to reel · release to let tension fall · do not let it snap';
  else if (state.phase === PHASE_CAUGHT) hint = 'ENTER casts again · B shop · L log';
  if (!hint) return;
  panel(ctx, VIEW_W / 2 - 360, VIEW_H - 46, 720, 34, 9);
  text(ctx, hint, VIEW_W / 2, VIEW_H - 29, 13.5, state.phase === PHASE_BITE ? GOLD : INK, 'center', state.phase === PHASE_BITE ? '800' : '600');
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(6, 18, 28, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 330, 96, 660, 430, 18);
  text(ctx, 'GLASSWATER COVE', VIEW_W / 2, 160, 46, GOLD, 'center', '800');
  text(ctx, 'One alpine lake. One dock. Fish from dawn to golden hour.', VIEW_W / 2, 200, 16, INK, 'center');
  drawFish(ctx, VIEW_W / 2 - 130, 262, 1.5, 1, { body: '#e07a5f', belly: '#fbe3d3', fin: '#a84a32', pattern: 'glow' }, state.time * 6);
  drawFish(ctx, VIEW_W / 2 + 130, 262, 1.5, -1, { body: '#e8eef7', belly: '#ffffff', fin: '#b7a6e8', pattern: 'aurora' }, state.time * 6 + 2);
  const lines = [
    'Aim with the mouse or A/D — the Shallows, Open Water, and the Deep Drop hold different fish.',
    'Hold SPACE to charge your cast, release to throw. Watch the bobber dip, then hook fast.',
    'Win the tension fight: reel in the green, ease off when the fish surges, or the line snaps.',
    'Every catch banks coins. Spend them at the dockside shop on rod, line, and lure.',
    'Dawn and golden hour wake the big ones — the Aurora Koi is out there somewhere.',
  ];
  lines.forEach((line, i) => text(ctx, line, VIEW_W / 2, 322 + i * 26, 13.5, DIM, 'center'));
  text(ctx, 'Press ENTER to start Day 1', VIEW_W / 2, 478, 19, GREEN, 'center', '800');
}

function drawDayEnd(ctx, state) {
  ctx.fillStyle = 'rgba(6, 18, 28, 0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 340, 80, 680, 470, 18);
  text(ctx, `Day ${state.day} — the lake keeps its secrets`, VIEW_W / 2, 124, 24, GOLD, 'center', '800');
  text(ctx, `Caught ${state.catches.length} fish · the day was worth ${state.totalValue} coins`, VIEW_W / 2, 156, 16, INK, 'center', '800');
  if (state.bestCatch) {
    drawFish(ctx, VIEW_W / 2, 216, 2.0, 1, state.bestCatch.species, state.time * 7);
    text(ctx, `Best of the day: ${state.bestCatch.name}, ${state.bestCatch.cm} cm, ${state.bestCatch.value}¢`, VIEW_W / 2, 268, 15, GREEN, 'center', '800');
  } else {
    text(ctx, 'No fish today. Tomorrow the lake owes you one.', VIEW_W / 2, 216, 15, DIM, 'center');
  }
  const shown = state.catches.slice(-8);
  shown.forEach((c, i) => {
    const ry = 306 + i * 24;
    text(ctx, `${i + 1}. ${c.name}`, VIEW_W / 2 - 240, ry, 13, INK);
    text(ctx, `${c.cm} cm · ${zoneName(c.zone)}`, VIEW_W / 2 + 60, ry, 12, DIM, 'center');
    text(ctx, `${c.value}¢`, VIEW_W / 2 + 240, ry, 13, GOLD, 'right', '800');
  });
  text(ctx, `Coins banked: ${state.coins} · Gear: ${GEAR.map((g) => g.tiers[state.gear[g.id]].name).join(' · ')}`, VIEW_W / 2, 508, 12.5, DIM, 'center');
  text(ctx, `Press ENTER for Day ${state.day + 1}`, VIEW_W / 2, 532, 17, GREEN, 'center', '800');
}

export function drawHud(ctx, state, dayFrac) {
  if (state.phase === PHASE_TITLE) {
    drawTitle(ctx, state);
    return;
  }
  if (state.phase === PHASE_DAY_END) {
    drawDayEnd(ctx, state);
    return;
  }
  drawTopBar(ctx, state, dayFrac);
  drawAim(ctx, state);
  drawFightMeter(ctx, state);
  drawCatchCard(ctx, state);
  if (state.logOpen) drawLogPanel(ctx, state);
  if (state.shopOpen) drawShopPanel(ctx, state);
  if (state.shopOpen) return;
  if (state.message && state.time < state.messageUntil) {
    panel(ctx, VIEW_W / 2 - 300, 84, 600, 36, 9);
    text(ctx, state.message, VIEW_W / 2, 102, 14, GOLD, 'center', '800');
  }
  drawHintBar(ctx, state);
}
