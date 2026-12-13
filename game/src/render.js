// Painting Glasswater Cove: a sunrise-to-golden-hour alpine lake. Layered sky, snow
// peaks, a pine shore, glassy water with a sun path, the dock and angler, fish that look
// like their species, and the line that ties it all together. The HUD lives in hud.js.
import { DOCK_X, PHASE_BITE, PHASE_CASTING, PHASE_FIGHT, PHASE_WAITING, VIEW_H, VIEW_W, WATER_Y } from './world.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1);
  const b = p(c2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

// Sky keyframes: dawn, noon, golden hour.
const SKY = [
  { top: '#2e4a7d', mid: '#e08a63', low: '#ffd9a0', sun: '#ffb347', waterTop: '#5d8aa8', waterDeep: '#1d3a4d' },
  { top: '#2f6fb4', mid: '#79bfe8', low: '#e3f4fb', sun: '#fff3b0', waterTop: '#4f9bb8', waterDeep: '#16405a' },
  { top: '#3d3f7d', mid: '#dd7057', low: '#ffcf87', sun: '#ff9e57', waterTop: '#5a7fa3', waterDeep: '#1a2c44' },
];

export function skyAt(dayFrac) {
  if (dayFrac < 0.5) {
    const t = dayFrac * 2;
    const out = {};
    for (const k of Object.keys(SKY[0])) out[k] = mixColor(SKY[0][k], SKY[1][k], t);
    return out;
  }
  const t = (dayFrac - 0.5) * 2;
  const out = {};
  for (const k of Object.keys(SKY[0])) out[k] = mixColor(SKY[1][k], SKY[2][k], t);
  return out;
}

export function sunPos(dayFrac) {
  return {
    x: lerp(170, 1110, dayFrac),
    y: 320 - Math.sin(dayFrac * Math.PI) * 215,
  };
}

function drawSky(ctx, dayFrac, time) {
  const sky = skyAt(dayFrac);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.55, sky.mid);
  grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, WATER_Y);
  const sun = sunPos(dayFrac);
  const glow = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 190);
  glow.addColorStop(0, 'rgba(255,240,200,0.85)');
  glow.addColorStop(0.25, 'rgba(255,220,160,0.35)');
  glow.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sun.x - 200, sun.y - 200, 400, 400);
  ctx.fillStyle = sky.sun;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2);
  ctx.fill();
  // Clouds drift slowly; positions are fixed per index so the scene is stable.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 6; i += 1) {
    const cx = ((i * 263 + time * (4 + i)) % (VIEW_W + 240)) - 120;
    const cy = 52 + (i % 3) * 44 + Math.sin(time * 0.2 + i) * 3;
    const s = 0.7 + (i % 3) * 0.25;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 38 * s, cy + 5 * s, 44 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 42 * s, cy + 6 * s, 40 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return sky;
}

const FAR_PEAKS = [
  [0, 408], [90, 300], [170, 348], [260, 238], [350, 330], [450, 205], [540, 315],
  [640, 255], [740, 345], [830, 215], [930, 320], [1030, 265], [1130, 340], [1210, 285], [1280, 330], [1280, 408],
];
const NEAR_PEAKS = [
  [0, 408], [60, 350], [150, 385], [240, 318], [340, 378], [440, 335], [560, 392],
  [680, 340], [800, 388], [900, 330], [1010, 385], [1110, 345], [1200, 388], [1280, 360], [1280, 408],
];

function drawMountains(ctx, dayFrac) {
  const far = mixColor('#7d93b8', '#5d6f9e', dayFrac);
  ctx.fillStyle = far;
  ctx.beginPath();
  ctx.moveTo(FAR_PEAKS[0][0], FAR_PEAKS[0][1]);
  for (const [x, y] of FAR_PEAKS.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  // Snow caps on the tallest far peaks.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const [x, y] of [[260, 238], [450, 205], [640, 255], [830, 215], [1030, 265]]) {
    ctx.beginPath();
    ctx.moveTo(x - 30, y + 34);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 30, y + 34);
    ctx.lineTo(x + 12, y + 24);
    ctx.lineTo(x, y + 33);
    ctx.lineTo(x - 13, y + 23);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = mixColor('#3d6b5a', '#2e4a52', dayFrac);
  ctx.beginPath();
  ctx.moveTo(NEAR_PEAKS[0][0], NEAR_PEAKS[0][1]);
  for (const [x, y] of NEAR_PEAKS.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  // Pine shore: a dark tree line right at the water.
  ctx.fillStyle = '#1e4034';
  ctx.fillRect(0, WATER_Y - 16, VIEW_W, 16);
  ctx.fillStyle = '#26523f';
  for (let x = 6; x < VIEW_W; x += 26) {
    const h = 22 + ((x * 37) % 13);
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y - 12);
    ctx.lineTo(x + 8, WATER_Y - 12 - h);
    ctx.lineTo(x + 16, WATER_Y - 12);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, state, sky, dayFrac) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  grad.addColorStop(0, sky.waterTop);
  grad.addColorStop(0.35, mixColor('#2e6b8a', '#274b6b', dayFrac));
  grad.addColorStop(1, sky.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);
  // Sun path: a shimmering column under the sun.
  const sun = sunPos(dayFrac);
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 46; i += 1) {
    const y = WATER_Y + 8 + i * 6.4;
    const w = 26 + i * 2.6 + Math.sin(state.time * 2 + i * 1.7) * 12;
    ctx.fillStyle = i % 2 ? 'rgba(255,230,170,0.5)' : 'rgba(255,255,255,0.35)';
    ctx.fillRect(sun.x - w / 2 + Math.sin(state.time * 1.3 + i) * 7, y, w, 2.2);
  }
  ctx.restore();
  // Ripples.
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 26; i += 1) {
    const y = WATER_Y + 14 + i * 11;
    const x = ((i * 197 + state.time * (9 + i % 5)) % (VIEW_W + 80)) - 40;
    const len = 22 + (i % 4) * 9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
  // Light rays slanting into the depths.
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i += 1) {
    const x = 480 + i * 170 + Math.sin(state.time * 0.3 + i) * 10;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 46, WATER_Y);
    ctx.lineTo(x + 130, VIEW_H);
    ctx.lineTo(x + 30, VIEW_H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Bottom rocks and weed.
  ctx.fillStyle = 'rgba(12,30,42,0.85)';
  for (let i = 0; i < 9; i += 1) {
    const x = 420 + i * 98;
    ctx.beginPath();
    ctx.ellipse(x, VIEW_H - 8, 46 + (i % 3) * 12, 15, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(64,145,108,0.8)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 14; i += 1) {
    const x = 450 + i * 58;
    const sway = Math.sin(state.time * 1.4 + i * 2.1) * 6;
    ctx.beginPath();
    ctx.moveTo(x, VIEW_H);
    ctx.quadraticCurveTo(x + sway, VIEW_H - 26, x + sway * 1.6, VIEW_H - 44 - (i % 3) * 8);
    ctx.stroke();
  }
  // Surface line.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(0, WATER_Y - 1, VIEW_W, 2);
}

/** One fish: body, wagging tail, fin, eye, and its species pattern. dir = 1 faces right. */
export function drawFish(ctx, x, y, size, dir, species, phase, alpha = 1) {
  const L = 54 * size;
  const H = 21 * size;
  const wag = Math.sin(phase) * 0.35;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  // Tail.
  ctx.fillStyle = species ? species.fin : '#14344a';
  ctx.save();
  ctx.translate(-L * 0.42, 0);
  ctx.rotate(wag);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-L * 0.34, -H * 0.62);
  ctx.lineTo(-L * 0.3, 0);
  ctx.lineTo(-L * 0.34, H * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Body.
  const bodyGrad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  bodyGrad.addColorStop(0, species ? species.body : '#1d4a63');
  bodyGrad.addColorStop(1, species ? species.belly : '#2a5d7a');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.45, 0);
  ctx.quadraticCurveTo(-L * 0.1, -H * 0.62, L * 0.28, -H * 0.34);
  ctx.quadraticCurveTo(L * 0.52, -H * 0.08, L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.52, H * 0.1, L * 0.28, H * 0.36);
  ctx.quadraticCurveTo(-L * 0.1, H * 0.62, -L * 0.45, 0);
  ctx.fill();
  // Dorsal fin.
  ctx.fillStyle = species ? species.fin : '#14344a';
  ctx.beginPath();
  ctx.moveTo(-L * 0.12, -H * 0.42);
  ctx.quadraticCurveTo(L * 0.05, -H * 0.85, L * 0.2, -H * 0.4);
  ctx.closePath();
  ctx.fill();
  if (species) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-L * 0.45, 0);
    ctx.quadraticCurveTo(-L * 0.1, -H * 0.62, L * 0.28, -H * 0.34);
    ctx.quadraticCurveTo(L * 0.52, -H * 0.08, L * 0.5, 0);
    ctx.quadraticCurveTo(L * 0.52, H * 0.1, L * 0.28, H * 0.36);
    ctx.quadraticCurveTo(-L * 0.1, H * 0.62, -L * 0.45, 0);
    ctx.clip();
    if (species.pattern === 'bars') {
      ctx.fillStyle = 'rgba(90,64,20,0.45)';
      for (let i = 0; i < 4; i += 1) ctx.fillRect(-L * 0.3 + i * L * 0.18, -H / 2, L * 0.07, H);
    } else if (species.pattern === 'speckle') {
      ctx.fillStyle = 'rgba(40,70,30,0.55)';
      for (let i = 0; i < 12; i += 1) {
        ctx.beginPath();
        ctx.arc(-L * 0.3 + (i * 37 % 70) / 100 * L * 0.7, -H * 0.3 + (i * 23 % 60) / 100 * H * 0.6, 1.8 * size, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.pattern === 'scales') {
      ctx.strokeStyle = 'rgba(120,80,30,0.5)';
      ctx.lineWidth = 1.2;
      for (let r = 0; r < 3; r += 1) {
        for (let i = 0; i < 5; i += 1) {
          ctx.beginPath();
          ctx.arc(-L * 0.28 + i * L * 0.16 + (r % 2) * 4, -H * 0.25 + r * H * 0.25, 5 * size, 0, Math.PI);
          ctx.stroke();
        }
      }
    } else if (species.pattern === 'glow') {
      ctx.fillStyle = 'rgba(255,120,80,0.4)';
      ctx.beginPath();
      ctx.ellipse(0, 0, L * 0.36, H * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (species.pattern === 'chevrons') {
      ctx.strokeStyle = 'rgba(30,55,75,0.6)';
      ctx.lineWidth = 2.2 * size;
      for (let i = 0; i < 3; i += 1) {
        const cx = -L * 0.22 + i * L * 0.2;
        ctx.beginPath();
        ctx.moveTo(cx - 5 * size, -H * 0.3);
        ctx.lineTo(cx + 4 * size, 0);
        ctx.lineTo(cx - 5 * size, H * 0.3);
        ctx.stroke();
      }
    } else if (species.pattern === 'ribbon') {
      ctx.fillStyle = 'rgba(205,191,232,0.5)';
      ctx.fillRect(-L * 0.4, -H * 0.12, L * 0.85, H * 0.24);
    } else if (species.pattern === 'aurora') {
      const g = ctx.createLinearGradient(-L * 0.4, 0, L * 0.45, 0);
      g.addColorStop(0, 'rgba(127,231,196,0.65)');
      g.addColorStop(0.5, 'rgba(167,139,250,0.65)');
      g.addColorStop(1, 'rgba(251,191,232,0.65)');
      ctx.fillStyle = g;
      ctx.fillRect(-L * 0.45, -H * 0.5, L * 0.95, H);
    }
    ctx.restore();
  }
  // Eye.
  ctx.fillStyle = '#10202e';
  ctx.beginPath();
  ctx.arc(L * 0.34, -H * 0.08, Math.max(1.6, 2.4 * size), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(L * 0.34 + 0.8, -H * 0.08 - 0.8, Math.max(0.7, 0.9 * size), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDockAndAngler(ctx, state, tip) {
  // Dock planks and posts.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(0, 468, 318, 16);
  ctx.fillStyle = '#7d5836';
  for (let x = 4; x < 318; x += 42) ctx.fillRect(x, 468, 36, 16);
  ctx.fillStyle = '#4e3421';
  ctx.fillRect(38, 484, 12, 90);
  ctx.fillRect(268, 484, 12, 110);
  ctx.fillRect(150, 484, 12, 70);
  // A crate and bucket on the dock: the day's staging.
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(28, 436, 44, 32);
  ctx.strokeStyle = '#5e3c1f';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 436, 44, 32);
  ctx.beginPath();
  ctx.moveTo(28, 452);
  ctx.lineTo(72, 452);
  ctx.stroke();
  ctx.fillStyle = '#3f6d8e';
  ctx.beginPath();
  ctx.moveTo(252, 440);
  ctx.lineTo(284, 440);
  ctx.lineTo(280, 468);
  ctx.lineTo(256, 468);
  ctx.closePath();
  ctx.fill();

  // The angler: boots, waders, mustard jacket, cap, and an arm on the rod.
  const ax = DOCK_X;
  const feetY = 468;
  const fighting = state.phase === PHASE_FIGHT;
  const lean = fighting ? state.tension * 7 : state.charging ? -state.power * 3 : 0;
  ctx.fillStyle = '#2e3d33';
  ctx.fillRect(ax - 13, feetY - 52, 10, 52);
  ctx.fillRect(ax + 4, feetY - 52, 10, 52);
  ctx.fillStyle = '#1c1c1c';
  ctx.fillRect(ax - 16, feetY - 6, 16, 6);
  ctx.fillRect(ax + 2, feetY - 6, 16, 6);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.moveTo(ax - 16 + lean * 0.3, feetY - 52);
  ctx.lineTo(ax - 14 + lean, feetY - 108);
  ctx.lineTo(ax + 16 + lean, feetY - 108);
  ctx.lineTo(ax + 18 + lean * 0.3, feetY - 52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b9822e';
  ctx.fillRect(ax - 15 + lean * 0.3, feetY - 62, 34, 6);
  // Head and cap.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(ax + 2 + lean, feetY - 124, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f5d50';
  ctx.beginPath();
  ctx.arc(ax + 2 + lean, feetY - 130, 14, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(ax + 10 + lean, feetY - 132, 16, 4);
  // Arm to the rod grip.
  const grip = { x: ax + 26 + lean, y: feetY - 96 };
  ctx.strokeStyle = '#c68f33';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 12 + lean, feetY - 100);
  ctx.lineTo(grip.x, grip.y);
  ctx.stroke();
  // The rod, bending under tension.
  const bend = fighting ? state.tension * 30 : state.charging ? state.power * 10 : 2;
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(grip.x - 14, grip.y + 8);
  ctx.quadraticCurveTo(grip.x + 44, grip.y - 42 + bend * 0.4, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.arc(grip.x + 6, grip.y + 4, 5, 0, Math.PI * 2);
  ctx.fill();
  return grip;
}

function drawLineAndBobber(ctx, state, tip) {
  const fighting = state.phase === PHASE_FIGHT;
  const waiting = state.phase === PHASE_WAITING || state.phase === PHASE_BITE;
  if (state.phase === PHASE_CASTING) {
    const t = state.castT;
    const x = lerp(state.castFrom.x, state.castTo.x, t);
    const y = lerp(state.castFrom.y, state.castTo.y, t) - Math.sin(t * Math.PI) * 130;
    ctx.strokeStyle = 'rgba(240,248,255,0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + x) / 2, Math.min(tip.y, y) - 24, x, y);
    ctx.stroke();
    drawBobber(ctx, x, y, 0);
    return;
  }
  if (waiting) {
    const bobY = WATER_Y + 3 + Math.sin(state.time * 2.2) * 1.6 + state.bobber.dip * 7;
    ctx.strokeStyle = 'rgba(240,248,255,0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + state.bobber.x) / 2, Math.max(tip.y + 60, WATER_Y - 30), state.bobber.x, bobY);
    ctx.stroke();
    // Ripple rings around the bobber.
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 2; i += 1) {
      const r = 8 + ((state.time * 14 + i * 11) % 22);
      ctx.beginPath();
      ctx.ellipse(state.bobber.x, WATER_Y + 4, r, r * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawBobber(ctx, state.bobber.x, bobY, state.bobber.dip);
    if (state.phase === PHASE_BITE) {
      ctx.fillStyle = '#ffdf5e';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', state.bobber.x, WATER_Y - 26 - Math.abs(Math.sin(state.time * 9)) * 6);
    }
    return;
  }
  if (fighting && state.hooked) {
    const fx = state.fishX;
    const fy = state.fishY;
    const jitter = state.tension > 0.75 ? Math.sin(state.time * 60) * 1.6 : 0;
    ctx.strokeStyle = state.tension > 0.78 ? 'rgba(255,150,120,0.95)' : 'rgba(240,248,255,0.92)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(fx + jitter, fy);
    ctx.stroke();
    // The hooked fish, thrashing toward the dock.
    const size = 0.75 + state.hooked.sizeFrac * 0.85;
    drawFish(ctx, fx, fy, size, -1, state.hooked.species, state.time * 14);
    if (state.surging > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(fx, WATER_Y + 4, 20 + Math.sin(state.time * 16) * 5, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawBobber(ctx, x, y, dip) {
  ctx.fillStyle = '#f4f4f4';
  ctx.beginPath();
  ctx.arc(x, y + dip * 2, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e23b3b';
  ctx.beginPath();
  ctx.arc(x, y - 1 + dip * 2, 6, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 1.2, y - 11 + dip * 2, 2.4, 6);
}

function drawParticles(ctx, state) {
  ctx.fillStyle = 'rgba(235,248,255,0.9)';
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  return {
    ctx,
    drawScene(state, tip, dayFrac) {
      const sky = drawSky(ctx, dayFrac, state.time);
      drawMountains(ctx, dayFrac);
      drawWater(ctx, state, sky, dayFrac);
      // Ambient swimmers under the surface.
      for (const s of state.swimmers) {
        drawFish(ctx, s.x, s.y, s.size, s.dir, null, s.phase, 0.55);
      }
      drawLineAndBobber(ctx, state, tip);
      drawDockAndAngler(ctx, state, tip);
      drawParticles(ctx, state);
    },
  };
}
