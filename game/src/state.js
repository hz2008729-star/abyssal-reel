// ABYSSAL REEL — game state and rules. Pure logic, no drawing: the same
// engine drives live play, the deterministic screenshot scenes and the
// headless balance simulation.
import { SPECIES, UPGRADES, pickMutation } from './species.js';

export const W = 1280, H = 480;
export const SURFACE_Y = 86;          // waterline
export const FLOOR_Y = 452;
export const DOCK_X = 150;            // angler stands here
export const ROD_TIP = { x: 242, y: 66 };

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const depthOf = y => clamp((y - SURFACE_Y) / (FLOOR_Y - SURFACE_Y), 0, 1);
export const yOfDepth = d => SURFACE_Y + d * (FLOOR_Y - SURFACE_Y);

let nextFishId = 1;
export function makeFish(rng, day, forceSpecies = null) {
  // deeper / rarer species get likelier as days pass
  let sp = forceSpecies;
  if (!sp) {
    const weights = SPECIES.map((s, i) => Math.max(0.4, 10 - i * 1.35 + day * i * 0.55));
    let total = weights.reduce((a, b) => a + b, 0), r = rng() * total;
    sp = SPECIES[0];
    for (let i = 0; i < SPECIES.length; i++) { r -= weights[i]; if (r <= 0) { sp = SPECIES[i]; break; } }
  }
  const depth = lerp(sp.band[0], sp.band[1], rng());
  const dir = rng() < 0.5 ? -1 : 1;
  return {
    id: nextFishId++, sp, mutation: pickMutation(rng),
    x: 350 + rng() * 620, y: yOfDepth(depth), homeDepth: depth,
    dir, speed: 14 + rng() * 22 + sp.size * 4, phase: rng() * Math.PI * 2,
    interest: 0, state: 'swim', vx: 0, vy: 0, flash: 0,
  };
}

export function newGame(seed = 7) {
  const rng = mulberry32(seed);
  const g = {
    seed, rng, t: 0, mode: 'aim',           // aim|fly|lure|bite|fight|caught|shop|dayend
    day: 1, castsLeft: 8, coins: 40, parts: 0, worth: 0,
    log: [], best: null, caughtCount: 0,
    upgrades: { rod: 0, line: 0, lure: 0, reel: 0 },
    fish: [], particles: [], floaters: [], bubbles: [],
    charge: 0, chargeDir: 1, charging: false,
    bobber: null, lure: null, hooked: null, biteFish: null, biteT: 0,
    fight: null, lastCatch: null, message: '', messageT: 0,
    shopReturn: 'aim', combo: 0, perfectHooks: 0,
  };
  for (let i = 0; i < 9; i++) { const f = makeFish(rng, 1); f.x = 380 + i * 68 + rng() * 30; f.homeDepth = 0.16 + (i % 5) * 0.19 + rng() * 0.06; f.y = yOfDepth(f.homeDepth); g.fish.push(f); }
  // guarantee a spread of depths on screen from the first frame
  g.fish[0] = makeFish(rng, 1, SPECIES[3]); g.fish[0].x = 720;
  g.fish[1] = makeFish(rng, 1, SPECIES[5]); g.fish[1].x = 900;
  g.fish[2] = makeFish(rng, 1, SPECIES[6]); g.fish[2].x = 620;
  for (let i = 0; i < 46; i++) g.bubbles.push({ x: rng() * W, y: SURFACE_Y + rng() * (FLOOR_Y - SURFACE_Y), r: 1 + rng() * 3, s: 6 + rng() * 16 });
  return g;
}

export function upgradeCost(g, id) {
  const u = UPGRADES.find(x => x.id === id);
  return Math.round(u.base * Math.pow(1.75, g.upgrades[id]));
}
export function buyUpgrade(g, id) {
  if (g.upgrades[id] >= 5) return 'max';
  const cost = upgradeCost(g, id);
  if (g.coins < cost) return 'poor';
  g.coins -= cost; g.upgrades[id]++;
  return 'ok';
}

function say(g, text) { g.message = text; g.messageT = 3.2; }
function floater(g, x, y, text, color = '#ffe082', big = false) {
  g.floaters.push({ x, y, text, color, big, t: 0, life: big ? 2.2 : 1.5 });
}
export function splash(g, x, y, n = 26, color = '#b3e5fc') {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (g.rng() - 0.5) * 1.7, v = 60 + g.rng() * 190;
    g.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.5 + g.rng() * 0.6, r: 1.5 + g.rng() * 3, color, grav: 420 });
  }
}
export function sparks(g, x, y, n = 18, color = '#ffd54a') {
  for (let i = 0; i < n; i++) {
    const a = g.rng() * Math.PI * 2, v = 40 + g.rng() * 160;
    g.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0, life: 0.4 + g.rng() * 0.5, r: 1 + g.rng() * 2.4, color, grav: 130 });
  }
}

// ---- casting -------------------------------------------------------------
export function startCharge(g) { if (g.mode === 'aim' && g.castsLeft > 0) { g.charging = true; g.charge = 0; g.chargeDir = 1; } }
export function releaseCast(g) {
  if (!g.charging) return null;
  g.charging = false;
  const power = g.charge / 100;
  const tx = 380 + power * 620;                       // landing x
  g.bobber = { x: ROD_TIP.x, y: ROD_TIP.y, tx, t: 0, dur: 0.55 + power * 0.45, power };
  g.mode = 'fly'; g.castsLeft--;
  return 'cast';
}
export function jig(g) {
  if (g.mode !== 'lure') return null;
  g.lure.jigT = 0.45; g.lure.vy -= 55;
  sparks(g, g.lure.x, g.lure.y, 8, '#4df3ff');
  for (const f of g.fish) {
    const d = Math.hypot(f.x - g.lure.x, f.y - g.lure.y);
    if (d < 190 + g.upgrades.lure * 26) f.interest = clamp(f.interest + 0.34, 0, 1.2);
  }
  return 'jig';
}
export function strike(g) {
  if (g.mode !== 'bite' || !g.biteFish) return null;
  const f = g.biteFish;
  const perfect = g.biteT > 0.34 && g.biteT < 0.72;
  f.state = 'hooked'; g.hooked = f; g.biteFish = null;
  const maxStam = f.sp.stamina * (f.mutation.id === 'overclk' ? 1.35 : 1);
  g.fight = {
    stamina: maxStam, maxStamina: maxStam,
    tension: perfect ? 46 : 62, integrity: 100 + g.upgrades.line * 22,
    distance: clamp((f.x - DOCK_X) / 9, 34, 96),
    surgeT: 1.6 + g.rng() * 1.4, surging: 0, surgeDir: 1, qte: null,
    slackT: 0, reelTick: 0, perfect,
  };
  if (perfect) { g.perfectHooks++; floater(g, f.x, f.y - 56, 'PERFECT HOOK!', '#4df3ff', true); }
  g.mode = 'fight';
  splash(g, f.x, Math.min(f.y, SURFACE_Y + 4), 20);
  return perfect ? 'perfect' : 'hook';
}

function endFight(g, outcome) {
  const f = g.hooked;
  if (outcome === 'caught' && f) {
    const kg = lerp(f.sp.kg[0], f.sp.kg[1], g.rng());
    const value = Math.round(f.sp.value * f.mutation.valueMul * (0.8 + kg / f.sp.kg[1] * 0.5));
    const parts = f.sp.parts + (f.mutation.id !== 'none' ? 2 : 0);
    const rec = { name: f.mutation.name + f.sp.name, kg, value, parts, day: g.day, perfect: !!(g.fight && g.fight.perfect) };
    g.log.unshift(rec); g.coins += value; g.parts += parts; g.worth += value; g.caughtCount++;
    if (!g.best || value > g.best.value) g.best = rec;
    g.lastCatch = { ...rec, fish: f };
    g.combo++;
    g.fish = g.fish.filter(x => x !== f);
    g.fish.push(makeFish(g.rng, g.day));
    g.mode = 'caught';
    splash(g, DOCK_X + 60, SURFACE_Y, 42); sparks(g, DOCK_X + 60, SURFACE_Y - 30, 30);
    floater(g, DOCK_X + 130, 130, `+${value} COINS`, '#ffd54a', true);
  } else {
    if (f) { f.state = 'swim'; f.interest = 0; f.x = clamp(f.x + 160, 340, 1080); }
    g.combo = 0;
    say(g, outcome === 'snap' ? 'LINE SNAPPED — it took the lure with it.' : 'It threw the hook and vanished into the trench.');
    g.mode = g.castsLeft > 0 ? 'aim' : 'dayend';
  }
  g.hooked = null; g.fight = null; g.lure = null; g.bobber = null;
  return outcome;
}

export function afterCatch(g, toShop) {
  if (g.castsLeft <= 0 && !toShop) { g.mode = 'dayend'; return; }
  g.shopReturn = g.castsLeft > 0 ? 'aim' : 'dayend';
  g.mode = toShop ? 'shop' : 'aim';
}
export function nextDay(g) {
  g.day++; g.castsLeft = 8; g.mode = 'aim'; g.lastCatch = null;
  g.fish = [];
  for (let i = 0; i < 9; i++) { const f = makeFish(g.rng, g.day); f.x = 380 + i * 68 + g.rng() * 30; g.fish.push(f); }
  say(g, `DAY ${g.day} — the trench runs deeper, the salvage richer.`);
}

// ---- per-frame update ------------------------------------------------------
export function update(g, dt, input) {
  g.t += dt;
  if (g.messageT > 0) g.messageT -= dt;
  for (const b of g.bubbles) { b.y -= b.s * dt; if (b.y < SURFACE_Y + 4) { b.y = FLOOR_Y - 6; b.x = g.rng() * W; } }
  g.particles = g.particles.filter(p => (p.t += dt) < p.life);
  for (const p of g.particles) { p.vy += (p.grav || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  g.floaters = g.floaters.filter(f => (f.t += dt) < f.life);

  // free-swimming fish
  for (const f of g.fish) {
    if (f.state === 'hooked') continue;
    f.phase += dt * 3;
    const attracted = g.mode === 'lure' && g.lure && f.interest > 0.25;
    if (attracted) {
      const dx = g.lure.x - f.x, dy = g.lure.y - f.y, d = Math.hypot(dx, dy) || 1;
      const sp = 46 + f.interest * 60;
      f.x += (dx / d) * sp * dt; f.y += (dy / d) * sp * dt; f.dir = dx >= 0 ? 1 : -1;
      f.interest = clamp(f.interest + dt * (0.16 + g.upgrades.lure * 0.05), 0, 1.2);
      if (d < 34 && f.interest > 0.8 && g.mode === 'lure') {
        g.mode = 'bite'; g.biteFish = f; g.biteT = 1.0; f.state = 'bite';
        return 'bite';
      }
    } else {
      f.x += f.dir * f.speed * dt;
      f.y += Math.sin(f.phase) * 9 * dt + (yOfDepth(f.homeDepth) - f.y) * dt * 0.25;
      if (f.x > 990) f.dir = -1;
      if (f.x < 330) f.dir = 1;
      f.interest = clamp(f.interest - dt * 0.08, 0, 1.2);
    }
    if (f.flash > 0) f.flash -= dt;
  }
  // keep the school readable: gentle separation so hulls never stack
  for (let i = 0; i < g.fish.length; i++) for (let j = i + 1; j < g.fish.length; j++) {
    const a = g.fish[i], b = g.fish[j];
    if (a.state === 'hooked' || b.state === 'hooked') continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < 96) { const push = (96 - d) * dt * 1.4; a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push; }
  }

  if (g.charging) {
    g.charge += g.chargeDir * dt * 118;
    if (g.charge >= 100) { g.charge = 100; g.chargeDir = -1; }
    if (g.charge <= 0) { g.charge = 0; g.chargeDir = 1; }
  }

  if (g.mode === 'fly' && g.bobber) {
    const b = g.bobber; b.t += dt;
    const k = clamp(b.t / b.dur, 0, 1);
    b.x = lerp(ROD_TIP.x, b.tx, k);
    b.y = lerp(ROD_TIP.y, SURFACE_Y, k) - Math.sin(k * Math.PI) * (70 + b.power * 60);
    if (k >= 1) {
      g.lure = { x: b.tx, y: SURFACE_Y + 6, vy: 26, jigT: 0 };
      g.bobber = null; g.mode = 'lure';
      splash(g, g.lure.x, SURFACE_Y, 24);
      say(g, 'Lure down. Steer with mouse / WASD — click or J to jiggle. Watch for the bite ring!');
      return 'splash';
    }
  }

  if (g.mode === 'lure' && g.lure) {
    const L = g.lure;
    if (input.mouseIn) { L.x += (input.mx - L.x) * dt * 3.2; L.y += (input.my - L.y) * dt * 3.2; }
    if (input.left) L.x -= 190 * dt;
    if (input.right) L.x += 190 * dt;
    if (input.up) L.y -= 150 * dt;
    if (input.down) L.y += 150 * dt;
    L.vy = lerp(L.vy, 14, dt * 2); L.y += L.vy * dt;
    if (L.jigT > 0) L.jigT -= dt;
    L.x = clamp(L.x, 300, 1140); L.y = clamp(L.y, SURFACE_Y + 14, FLOOR_Y - 10);
    for (const f of g.fish) {
      const d = Math.hypot(f.x - L.x, f.y - L.y);
      if (d < 150 + g.upgrades.lure * 30) f.interest = clamp(f.interest + dt * 0.35, 0, 1.2);
    }
  }

  if (g.mode === 'bite') {
    g.biteT -= dt * 0.85;
    if (g.biteFish) { g.biteFish.x += (g.lure.x - g.biteFish.x) * dt * 6; g.biteFish.y += (g.lure.y - g.biteFish.y) * dt * 6; }
    if (g.biteT <= 0) {
      if (g.biteFish) { g.biteFish.state = 'swim'; g.biteFish.interest = 0.1; }
      g.biteFish = null; g.mode = 'lure';
      say(g, 'Too slow — it spat the lure. Jiggle to draw it back.');
      return 'escape';
    }
  }

  if (g.mode === 'fight' && g.fight && g.hooked) {
    const F = g.fight, f = g.hooked;
    const sweetLo = 38 - g.upgrades.reel * 2.5, sweetHi = 76 + g.upgrades.reel * 2.5;
    F.surgeT -= dt;
    if (F.surgeT <= 0 && F.surging <= 0) {
      F.surging = 0.85; F.surgeDir = g.rng() < 0.5 ? -1 : 1;
      F.qte = { dir: -F.surgeDir, t: 0.85 };
      F.surgeT = 2.4 + g.rng() * 1.8 - f.sp.temper * 0.5;
      splash(g, f.x, SURFACE_Y, 16);
      return 'surge';
    }
    if (F.surging > 0) {
      F.surging -= dt;
      F.tension += f.sp.surge * 34 * dt;
      F.distance += f.sp.surge * 7 * dt;
      f.x += F.surgeDir * 130 * dt; f.dir = F.surgeDir;
      if (F.qte) { F.qte.t -= dt; if (F.qte.t <= 0) F.qte = null; }
    }
    if (input.reel) {
      F.tension += (30 - g.upgrades.rod * 2) * dt;
      const pull = (7.5 + g.upgrades.rod * 1.7) * (F.stamina < F.maxStamina * 0.3 ? 1.5 : 1);
      F.distance -= pull * dt;
      F.reelTick -= dt;
      if (F.reelTick <= 0) { F.reelTick = 0.09; return 'reel'; }
    } else {
      F.tension -= 34 * dt;
      F.distance += 2.2 * dt;
    }
    F.tension = clamp(F.tension, 0, 118);
    F.distance = clamp(F.distance, 0, 110);
    if (F.tension >= sweetLo && F.tension <= sweetHi) {
      F.stamina -= (13 + g.upgrades.rod * 2) * dt * (input.reel ? 1.25 : 0.7);
      F.slackT = 0;
    } else if (F.tension < 16) {
      F.slackT += dt;
      if (F.slackT > 1.6) return endFight(g, 'escape');
    } else F.slackT = 0;
    if (F.tension > 88) {
      F.integrity -= (F.tension - 84) * dt * 1.15;
      if (g.rng() < dt * 6) sparks(g, f.x, f.y - 20, 3, '#ff8a65');
      if (F.integrity <= 0) return endFight(g, 'snap');
    }
    // fish fights toward open water, dragged toward the dock as distance falls
    const targetX = DOCK_X + 90 + F.distance * 8.4;
    f.x += (targetX - f.x) * dt * 1.6 + Math.sin(g.t * 7 + f.phase) * 26 * dt;
    f.y += ((SURFACE_Y + 60 + depthOf(f.y) * 120) - f.y) * dt * 0.35 + Math.cos(g.t * 9) * 22 * dt;
    f.y = clamp(f.y, SURFACE_Y + 26, FLOOR_Y - 40);
    if (F.distance <= 1.5 || F.stamina <= 0) return endFight(g, 'caught');
  }
  return null;
}

export function qtePress(g, dir) {
  if (g.mode !== 'fight' || !g.fight || !g.fight.qte) return null;
  if (dir === g.fight.qte.dir) {
    g.fight.qte = null; g.fight.surging = 0;
    g.fight.tension = clamp(g.fight.tension - 26, 5, 118);
    g.fight.stamina -= g.fight.maxStamina * 0.07;
    floater(g, g.hooked.x, g.hooked.y - 64, 'SURGE BROKEN!', '#69f0ae', true);
    sparks(g, g.hooked.x, g.hooked.y, 22, '#69f0ae');
    return 'qte';
  }
  g.fight.tension = clamp(g.fight.tension + 10, 0, 118);
  return 'qtebad';
}
export function reelInEarly(g) { // give up on a cast
  if (g.mode === 'lure' || g.mode === 'bite') {
    if (g.biteFish) { g.biteFish.state = 'swim'; g.biteFish = null; }
    g.lure = null; g.mode = g.castsLeft > 0 ? 'aim' : 'dayend';
  }
}
