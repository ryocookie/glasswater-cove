// Boot and the one loop: Glasswater Cove advances in fixed 1/60 s steps, input becomes
// intent, events become sound, and the renderer paints the lake and its HUD.
// ?seed=N fixes the lake. ?shot=cover|cast|fight|shop stages that scene, paints it,
// and sets window.__shotReady. window.__glasswater exposes the world for play-tests.
import { createAudio } from './audio.js';
import { drawHud } from './hud.js';
import { createInput } from './input.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { autopilotIntent, stageShot } from './shots.js';
import {
  createWorld, EVENT_BITE, EVENT_BOUGHT, EVENT_CAUGHT, EVENT_DAY_END, EVENT_HOOKED,
  EVENT_MISSED, EVENT_REEL, EVENT_SNAPPED, EVENT_SPLASH, PHASE_CASTING, VIEW_H, VIEW_W,
} from './world.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas, VIEW_W, VIEW_H);
const audio = createAudio();
const state = world.state;

function announce(text) {
  if (status) status.textContent = text;
}

function playEvents(events) {
  if (events & EVENT_SPLASH) audio.splash();
  if (events & EVENT_BITE) audio.bite();
  if (events & EVENT_HOOKED) audio.hooked();
  if (events & EVENT_CAUGHT) {
    audio.caught(state.lastCatch && state.lastCatch.value >= 120);
    announce(`Caught ${state.lastCatch ? state.lastCatch.name : 'a fish'}`);
  }
  if (events & EVENT_SNAPPED) audio.snapped();
  if (events & EVENT_MISSED) audio.missed();
  if (events & EVENT_BOUGHT) audio.bought();
  if (events & EVENT_DAY_END) audio.dayEnd();
  if (events & EVENT_REEL) audio.reel();
}

function paint() {
  renderer.drawScene(state, world.rodTip(), world.dayFrac());
  drawHud(renderer.ctx, state, world.dayFrac());
}

if (shot) {
  stageShot(shot, world);
  paint();
  paint();
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  let wasCasting = false;
  function frame(now) {
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    acc += dt;
    const intent = input.read();
    if (intent.toggleMute) audio.toggleMute();
    if (intent.pressCast || intent.confirm) audio.unlock();
    let first = true;
    while (acc >= STEP) {
      const stepIntent = first ? intent : { ...intent, pressCast: false, confirm: false, toggleShop: false, toggleLog: false, buy: null };
      const events = world.step(STEP, stepIntent);
      playEvents(events);
      if (state.phase === PHASE_CASTING && !wasCasting) audio.cast();
      wasCasting = state.phase === PHASE_CASTING;
      acc -= STEP;
      first = false;
    }
    paint();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Play-test handle: read the world, or let the patient angler play it forward.
window.__glasswater = {
  state: () => state,
  summary: () => ({
    phase: state.phase,
    day: state.day,
    dayTime: state.dayTime,
    coins: state.coins,
    catches: state.catches.length,
    totalValue: state.totalValue,
    tension: state.tension,
    fishDist: state.fishDist,
    bobberX: state.bobber.x,
    stats: { ...state.stats },
    gear: { ...state.gear },
    shopOpen: state.shopOpen,
    logOpen: state.logOpen,
  }),
  autoStep: (seconds, aimX = 900) => {
    const steps = Math.floor(seconds / STEP);
    for (let i = 0; i < steps; i += 1) world.step(STEP, autopilotIntent(state, aimX));
    paint();
    return window.__glasswater.summary();
  },
  buy: (track) => {
    state.shopOpen = true;
    const events = world.step(STEP, {
      moveAim: 0, aimAt: null, pressCast: false, releaseCast: false, reelHeld: false,
      confirm: false, toggleShop: false, toggleLog: false, closePanels: false, toggleMute: false, buy: track,
    });
    paint();
    return events;
  },
};
