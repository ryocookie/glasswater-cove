// The lake simulation: casting, bobber, fish that swim up to look, the bite, the tension
// fight, the catch ledger, the shop's effects, and the day clock that runs dawn to golden
// hour. The renderer only reads this state; input only writes intents into it.
import { GEAR, rollFish, ZONE_DEEP, ZONE_MIDWATER, ZONE_SHALLOWS } from './species.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WATER_Y = 408; // the surface line; the dock and angler stand left of it
export const DOCK_X = 210; // where the angler's feet are
export const DAY_SECONDS = 120; // one fishing day, dawn to golden hour

export const PHASE_TITLE = 'title';
export const PHASE_AIM = 'aim'; // ready to cast; charge power, pick a spot
export const PHASE_CASTING = 'casting'; // bobber in the air
export const PHASE_WAITING = 'waiting'; // bobber afloat, fish deciding
export const PHASE_BITE = 'bite'; // the bite window: hook it now
export const PHASE_FIGHT = 'fight'; // tension fight
export const PHASE_CAUGHT = 'caught'; // catch reveal card
export const PHASE_DAY_END = 'day-end'; // summary; start the next day

export const EVENT_SPLASH = 1;
export const EVENT_BITE = 2;
export const EVENT_HOOKED = 4;
export const EVENT_CAUGHT = 8;
export const EVENT_SNAPPED = 16;
export const EVENT_MISSED = 32;
export const EVENT_DAY_END = 64;
export const EVENT_REEL = 128;
export const EVENT_BOUGHT = 256;

const CAST_MIN_X = 430;
const CAST_MAX_X = 1180;
const ZONE_BOUNDS = [640, 920]; // x < 640 shallows, < 920 midwater, else deep

export function zoneAt(x) {
  if (x < ZONE_BOUNDS[0]) return ZONE_SHALLOWS;
  if (x < ZONE_BOUNDS[1]) return ZONE_MIDWATER;
  return ZONE_DEEP;
}

export function zoneName(zone) {
  return ['The Shallows', 'Open Water', 'The Deep Drop'][zone];
}

export function createWorld(random) {
  const state = {
    phase: PHASE_TITLE,
    time: 0,
    day: 1,
    dayTime: 0, // seconds into the day
    coins: 0,
    catches: [], // { name, cm, value, zone, dayFrac }
    totalValue: 0,
    bestCatch: null,
    gear: { rod: 0, line: 0, lure: 0 },
    shopOpen: false,
    logOpen: false,
    message: '',
    messageUntil: 0,
    // Casting
    aimX: 760,
    charging: false,
    power: 0,
    powerDir: 1,
    castFrom: { x: 0, y: 0 },
    castTo: { x: 0, y: 0 },
    castT: 0,
    // Bobber + fish interest
    bobber: { x: 0, y: 0, dip: 0 },
    hooked: null, // the rolled fish on the line
    waitTimer: 0,
    biteTimer: 0,
    nibbleTimer: 0,
    // Fight
    fishDist: 1, // 1 = far out, 0 = at the dock
    fishX: 0,
    fishY: 0,
    tension: 0,
    surgeTimer: 0,
    surging: 0,
    reelHeld: false,
    // Ambient fish silhouettes
    swimmers: [],
    particles: [],
    lastCatch: null,
    snapped: false,
    stats: { casts: 0, bites: 0, hookedCount: 0, snappedCount: 0, missedCount: 0 },
  };

  function spawnSwimmers() {
    state.swimmers = [];
    for (let i = 0; i < 7; i += 1) {
      state.swimmers.push({
        x: random.range(420, 1220),
        y: random.range(WATER_Y + 46, VIEW_H - 60),
        dir: random.chance(0.5) ? 1 : -1,
        speed: random.range(14, 34),
        size: random.range(0.5, 1.25),
        phase: random.range(0, Math.PI * 2),
        curious: 0,
      });
    }
  }

  function dayFrac() {
    return Math.min(1, state.dayTime / DAY_SECONDS);
  }

  function say(text, seconds = 2.6) {
    state.message = text;
    state.messageUntil = state.time + seconds;
  }

  function splash(x, y, count, spread = 60) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x: x + random.range(-8, 8),
        y,
        vx: random.range(-spread, spread),
        vy: random.range(-150, -40),
        life: random.range(0.3, 0.7),
        maxLife: 0.7,
        r: random.range(1.5, 3.5),
      });
    }
  }

  function rodTip() {
    // The rod bends with tension during a fight; the tip is where the line starts.
    const bend = state.phase === PHASE_FIGHT ? state.tension * 26 : state.charging ? state.power * 8 : 0;
    return { x: DOCK_X + 92 - bend * 0.4, y: WATER_Y - 168 + bend };
  }

  function beginDay() {
    state.dayTime = 0;
    state.phase = PHASE_AIM;
    state.shopOpen = false;
    state.logOpen = false;
    state.hooked = null;
    state.lastCatch = null;
    say(`Day ${state.day} — the lake is glass. Cast when ready.`, 3.4);
  }

  function startCast() {
    const tip = rodTip();
    state.castFrom = { x: tip.x, y: tip.y };
    const reach = CAST_MIN_X + state.power * (CAST_MAX_X - CAST_MIN_X) * (0.82 + state.gear.rod * 0.09);
    state.castTo = { x: Math.min(CAST_MAX_X, Math.max(CAST_MIN_X, state.aimX * 0.35 + reach * 0.65)), y: WATER_Y + 4 };
    state.castT = 0;
    state.phase = PHASE_CASTING;
    state.stats.casts += 1;
  }

  function landCast() {
    state.bobber.x = state.castTo.x;
    state.bobber.y = WATER_Y + 4;
    state.bobber.dip = 0;
    state.phase = PHASE_WAITING;
    const lure = state.gear.lure;
    state.waitTimer = random.range(2.2, 5.2) * (1 - lure * 0.18);
    state.nibbleTimer = random.range(0.8, 1.6);
    // The nearest swimmer gets curious and drifts toward the bobber.
    let nearest = null;
    for (const s of state.swimmers) {
      if (nearest === null || Math.abs(s.x - state.bobber.x) < Math.abs(nearest.x - state.bobber.x)) nearest = s;
    }
    if (nearest) nearest.curious = 1;
  }

  function beginBite() {
    state.phase = PHASE_BITE;
    state.biteTimer = 1.35;
    state.bobber.dip = 1;
    state.stats.bites += 1;
    splash(state.bobber.x, WATER_Y + 2, 7, 40);
    return EVENT_BITE;
  }

  function hookFish() {
    const zone = zoneAt(state.bobber.x);
    state.hooked = rollFish(random, zone, dayFrac(), state.gear.lure);
    state.hooked.zone = zone;
    state.phase = PHASE_FIGHT;
    state.fishDist = 0.62 + state.power * 0.3;
    state.fishX = state.bobber.x;
    state.fishY = WATER_Y + 60;
    state.tension = 0.3;
    state.surgeTimer = random.range(1.2, 2.2);
    state.surging = 0;
    state.stats.hookedCount += 1;
    splash(state.bobber.x, WATER_Y + 2, 14, 70);
    say(`${state.hooked.species.name} on! Keep the tension in the green.`, 2.2);
    return EVENT_HOOKED;
  }

  function landFish() {
    const fish = state.hooked;
    const entry = {
      name: fish.species.name,
      cm: fish.cm,
      value: fish.value,
      zone: fish.zone,
      dayFrac: dayFrac(),
      species: fish.species,
    };
    state.catches.push(entry);
    state.coins += fish.value;
    state.totalValue += fish.value;
    if (!state.bestCatch || fish.value > state.bestCatch.value) state.bestCatch = entry;
    state.lastCatch = entry;
    state.hooked = null;
    state.phase = PHASE_CAUGHT;
    splash(DOCK_X + 130, WATER_Y + 2, 22, 90);
    return EVENT_CAUGHT;
  }

  function snapLine() {
    state.hooked = null;
    state.phase = PHASE_AIM;
    state.tension = 0;
    state.stats.snappedCount += 1;
    say('The line snapped! Ease off when it surges.', 3);
    return EVENT_SNAPPED;
  }

  function stepFight(dt) {
    const fish = state.hooked;
    const rodSpeed = 0.16 * (1 + state.gear.rod * 0.32);
    const snapAt = 1 + state.gear.line * 0.27;
    state.surgeTimer -= dt;
    if (state.surgeTimer <= 0) {
      state.surging = random.range(0.7, 1.3);
      state.surgeTimer = random.range(1.6, 3.2) / fish.species.fight;
    }
    if (state.surging > 0) state.surging -= dt;
    const surge = state.surging > 0 ? 0.55 * fish.species.fight : 0;
    let events = 0;
    if (state.reelHeld) {
      state.tension += dt * (0.85 + surge * 1.5);
      const green = state.tension >= 0.3 && state.tension <= 0.78;
      state.fishDist -= dt * rodSpeed * (green ? 1.35 : 0.75);
      events |= EVENT_REEL;
    } else {
      state.tension -= dt * 1.5;
      state.fishDist += dt * 0.045 * fish.species.fight * (1 + surge);
    }
    state.tension = Math.max(0, Math.min(snapAt + 0.2, state.tension));
    state.fishDist = Math.max(0, Math.min(1.05, state.fishDist));
    // The fish fights toward its zone; the line's far end tracks it.
    const targetX = DOCK_X + 150 + state.fishDist * (state.bobber.x - DOCK_X - 150);
    state.fishX += (targetX - state.fishX) * Math.min(1, dt * 3);
    state.fishY = WATER_Y + 34 + Math.sin(state.time * 3.1) * 16 + state.fishDist * 40;
    if (state.fishDist > 0.98) {
      // It shook the hook at full stretch.
      state.hooked = null;
      state.phase = PHASE_AIM;
      state.stats.missedCount += 1;
      say('It shook free at full stretch. Reel sooner, rest shorter.', 3);
      return EVENT_MISSED;
    }
    if (state.tension >= snapAt) return snapLine();
    if (state.fishDist <= 0.02) return landFish();
    return events;
  }

  function stepSwimmers(dt) {
    for (const s of state.swimmers) {
      s.phase += dt * 6;
      if (s.curious > 0 && (state.phase === PHASE_WAITING || state.phase === PHASE_BITE)) {
        const dx = state.bobber.x - s.x;
        const dy = WATER_Y + 42 - s.y;
        s.x += dx * Math.min(1, dt * 1.4);
        s.y += dy * Math.min(1, dt * 1.4);
        s.dir = dx >= 0 ? 1 : -1;
      } else {
        s.x += s.dir * s.speed * dt;
        s.y += Math.sin(s.phase * 0.4) * 6 * dt;
        if (s.x < 400) s.dir = 1;
        if (s.x > 1240) s.dir = -1;
      }
      s.y = Math.max(WATER_Y + 26, Math.min(VIEW_H - 34, s.y));
    }
  }

  function stepParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.vy += 420 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  /** Advance the lake by dt seconds. `intent` carries this frame's player input. */
  function step(dt, intent) {
    let events = 0;
    state.time += dt;
    stepSwimmers(dt);
    stepParticles(dt);

    if (state.phase === PHASE_TITLE) {
      if (intent.confirm) beginDay();
      return events;
    }
    if (state.phase === PHASE_DAY_END) {
      if (intent.confirm) {
        state.day += 1;
        beginDay();
      }
      return events;
    }

    // Panels pause the fishing, never the lake's life.
    if (intent.toggleShop) state.shopOpen = !state.shopOpen;
    if (intent.toggleLog) state.logOpen = !state.logOpen;
    if (intent.closePanels) {
      state.shopOpen = false;
      state.logOpen = false;
    }
    if (state.shopOpen && intent.buy !== null && intent.buy !== undefined) {
      events |= buyGear(intent.buy);
    }
    if (state.shopOpen || state.logOpen) return events;

    state.dayTime += dt;
    if (state.dayTime >= DAY_SECONDS && state.phase !== PHASE_FIGHT && state.phase !== PHASE_CAUGHT) {
      state.phase = PHASE_DAY_END;
      say('Golden hour fades. The day is done.', 4);
      return events | EVENT_DAY_END;
    }

    if (intent.moveAim) state.aimX = Math.max(CAST_MIN_X, Math.min(CAST_MAX_X, state.aimX + intent.moveAim * 420 * dt));
    if (intent.aimAt !== null && intent.aimAt !== undefined) state.aimX = Math.max(CAST_MIN_X, Math.min(CAST_MAX_X, intent.aimAt));

    switch (state.phase) {
      case PHASE_AIM: {
        if (intent.pressCast) {
          state.charging = true;
          state.power = 0;
          state.powerDir = 1;
        }
        if (state.charging) {
          state.power += state.powerDir * dt * 0.85;
          if (state.power >= 1) {
            state.power = 1;
            state.powerDir = -1;
          }
          if (state.power <= 0) {
            state.power = 0;
            state.powerDir = 1;
          }
        }
        if (intent.releaseCast && state.charging) {
          state.charging = false;
          startCast();
        }
        break;
      }
      case PHASE_CASTING: {
        state.castT += dt / 0.85;
        if (state.castT >= 1) {
          events |= EVENT_SPLASH;
          landCast();
          splash(state.bobber.x, WATER_Y + 2, 10, 50);
        }
        break;
      }
      case PHASE_WAITING: {
        state.nibbleTimer -= dt;
        if (state.nibbleTimer <= 0) {
          state.bobber.dip = 0.45;
          state.nibbleTimer = random.range(0.7, 1.5);
        }
        state.bobber.dip = Math.max(0, state.bobber.dip - dt * 2.2);
        state.waitTimer -= dt;
        if (state.waitTimer <= 0) events |= beginBite();
        if (intent.pressCast) {
          // Reel in empty and try another spot.
          state.phase = PHASE_AIM;
          say('Reeled in. Pick a new spot.', 1.8);
        }
        break;
      }
      case PHASE_BITE: {
        state.biteTimer -= dt;
        state.bobber.dip = 1;
        if (intent.pressCast || intent.confirm) {
          events |= hookFish();
        } else if (state.biteTimer <= 0) {
          state.phase = PHASE_WAITING;
          state.waitTimer = random.range(1.6, 3.6);
          state.stats.missedCount += 1;
          say('Too slow — it spat the hook. Watch for the dip!', 2.6);
          events |= EVENT_MISSED;
        }
        break;
      }
      case PHASE_FIGHT: {
        state.reelHeld = !!intent.reelHeld;
        events |= stepFight(dt);
        break;
      }
      case PHASE_CAUGHT: {
        if (intent.confirm || intent.pressCast) {
          state.phase = PHASE_AIM;
          state.lastCatch = null;
          if (state.dayTime >= DAY_SECONDS) {
            state.phase = PHASE_DAY_END;
            events |= EVENT_DAY_END;
          }
        }
        break;
      }
      default:
        break;
    }
    return events;
  }

  function buyGear(trackIndex) {
    const track = GEAR[trackIndex];
    if (!track) return 0;
    const owned = state.gear[track.id];
    if (owned >= track.tiers.length - 1) {
      say(`${track.name} is already the best on the dock.`, 2);
      return 0;
    }
    const next = track.tiers[owned + 1];
    if (state.coins < next.price) {
      say(`${next.name} costs ${next.price} coins — the lake owes you more fish.`, 2.6);
      return 0;
    }
    state.coins -= next.price;
    state.gear[track.id] = owned + 1;
    say(`${next.name} fitted. ${next.note}.`, 3);
    return EVENT_BOUGHT;
  }

  spawnSwimmers();

  return { state, step, beginDay, buyGear, dayFrac, rodTip, zoneAt, splash };
}
