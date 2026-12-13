// Screenshot scenes (?shot=cover|cast|fight|shop) and the autopilot that stages them.
// Each scene plays the real rules forward with a patient angler — charge, cast, hook on
// the dip, reel only while the tension is kind — so every frame is a moment the game
// itself produced, and the same seed always gives the same frame.
import {
  PHASE_AIM, PHASE_BITE, PHASE_CAUGHT, PHASE_DAY_END, PHASE_FIGHT, PHASE_TITLE, PHASE_WAITING,
} from './world.js';

const STEP = 1 / 60;
const IDLE = {
  moveAim: 0, aimAt: null, pressCast: false, releaseCast: false, reelHeld: false,
  confirm: false, toggleShop: false, toggleLog: false, closePanels: false, toggleMute: false, buy: null,
};

/** One frame of the patient angler's intent, reading only what a player could see. */
export function autopilotIntent(state, aimX = 860) {
  const intent = { ...IDLE };
  switch (state.phase) {
    case PHASE_TITLE:
      intent.confirm = true;
      break;
    case PHASE_AIM:
      intent.aimAt = aimX;
      if (!state.charging) intent.pressCast = true;
      else if (state.power >= 0.72 && state.powerDir > 0) intent.releaseCast = true;
      break;
    case PHASE_BITE:
      intent.pressCast = true;
      break;
    case PHASE_FIGHT:
      // Reel while tension is kind; rest through surges.
      intent.reelHeld = state.tension < 0.6 && state.surging <= 0;
      break;
    case PHASE_CAUGHT:
      intent.confirm = true;
      break;
    case PHASE_DAY_END:
      intent.confirm = true;
      break;
    default:
      break;
  }
  return intent;
}

/** Play forward until `done(state)` or the step budget runs out. Returns steps taken. */
export function playUntil(world, done, maxSeconds = 240, aimX = 860) {
  const state = world.state;
  let steps = 0;
  const limit = Math.floor(maxSeconds / STEP);
  while (steps < limit && !done(state)) {
    world.step(STEP, autopilotIntent(state, aimX));
    steps += 1;
  }
  return steps;
}

function settle(world, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP, { ...IDLE });
}

/**
 * Stage the named screenshot scene on a fresh world. Cover: mid-fight with the catch
 * log open and three fish already banked. Cast: the bobber just down, a fish circling.
 * Fight: a surge at high tension. Shop: the dockside shop with the day's log beside it.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.beginDay();
  if (name === 'cast') {
    playUntil(world, (s) => s.phase === PHASE_WAITING, 20, 980);
    settle(world, 1.4);
    return;
  }
  if (name === 'fight') {
    playUntil(world, (s) => s.phase === PHASE_FIGHT, 60, 1010);
    // Reel hard into the surge so the meter and the rod both read at a glance.
    let guard = 0;
    while (state.phase === PHASE_FIGHT && guard < 60 * 12) {
      world.step(STEP, { ...IDLE, reelHeld: state.tension < 0.86 });
      guard += 1;
      if (state.tension > 0.8 && state.fishDist < 0.6) break;
    }
    settle(world, 0.15);
    return;
  }
  if (name === 'shop') {
    playUntil(world, (s) => s.catches.length >= 3 && s.phase === PHASE_AIM, 200, 880);
    state.shopOpen = true;
    state.logOpen = true;
    settle(world, 0.2);
    return;
  }
  // Cover: bank three catches, then freeze a live fight with the log open.
  playUntil(world, (s) => s.catches.length >= 3 && s.phase === PHASE_AIM, 200, 900);
  playUntil(world, (s) => s.phase === PHASE_FIGHT, 60, 1020);
  let guard = 0;
  while (state.phase === PHASE_FIGHT && guard < 60 * 14) {
    world.step(STEP, { ...IDLE, reelHeld: state.tension < 0.66 });
    guard += 1;
    if (state.fishDist < 0.5 && state.tension > 0.45) break;
  }
  state.logOpen = true;
  settle(world, 0.1);
}
