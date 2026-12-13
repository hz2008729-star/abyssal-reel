// ABYSSAL REEL — boot, input and the deterministic screenshot scenes.
// ?shot=fight|cast|caught|shop renders a fixed seeded scene (used for the
// entry screenshots; they are real renders of this same code).
import {
  newGame, update, startCharge, releaseCast, jig, strike, qtePress,
  buyUpgrade, afterCatch, nextDay, reelInEarly, splash, sparks, W, H, SURFACE_Y,
} from './state.js';
import { render, shopButtons } from './render.js';
import { ensureAudio, sfx } from './audio.js';
import { SPECIES } from './species.js';

const cv = document.getElementById('cv');
const c = cv.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '7', 10) || 7;
const g = newGame(seed);
const input = { left: false, right: false, up: false, down: false, reel: false, mx: 700, my: 260, mouseIn: false };

function play(event) {
  if (!event) return;
  if (sfx[event]) sfx[event]();
  if (event === 'perfect') sfx.hook();
  if (event === 'snap') sfx.snap();
  if (event === 'caught') { sfx.caught(); setTimeout(() => sfx.coin(), 420); }
  if (event === 'qtebad') sfx.deny();
}

function toGameCoords(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
function clickAt(x, y) {
  ensureAudio();
  if (g.mode === 'shop') {
    for (const b of shopButtons(g)) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        const r = buyUpgrade(g, b.id);
        if (r === 'ok') sfx.buy(); else sfx.deny();
        return;
      }
    }
    if (x >= 520 && x <= 760 && y >= 388 && y <= 424) {
      g.mode = g.shopReturn;
      if (g.mode === 'dayend') sfx.day();
    }
    return;
  }
  if (g.mode === 'caught') {
    if (x >= 440 && x <= 630 && y >= 348 && y <= 388) afterCatch(g, false);
    else if (x >= 650 && x <= 840 && y >= 348 && y <= 388) afterCatch(g, true);
    return;
  }
  if (g.mode === 'dayend') {
    if (x >= 500 && x <= 780 && y >= 356 && y <= 396) { nextDay(g); sfx.day(); }
    return;
  }
  if (x >= 1028 && x <= 1268 && y >= 319 && y <= 365 && (g.mode === 'aim' || g.mode === 'lure')) {
    g.shopReturn = g.mode === 'lure' ? 'aim' : g.mode;
    if (g.mode === 'lure') reelInEarly(g);
    g.mode = 'shop';
  }
}

cv.addEventListener('pointermove', e => {
  const p = toGameCoords(e);
  input.mx = p.x; input.my = p.y; input.mouseIn = true;
});
cv.addEventListener('pointerdown', e => {
  ensureAudio();
  const p = toGameCoords(e);
  if (g.mode === 'shop' || g.mode === 'caught' || g.mode === 'dayend') { clickAt(p.x, p.y); return; }
  if (p.x >= 1028 && p.y >= 319 && p.y <= 365 && (g.mode === 'aim' || g.mode === 'lure')) { clickAt(p.x, p.y); return; }
  if (g.mode === 'aim') startCharge(g);
  else if (g.mode === 'lure') play(jig(g));
  else if (g.mode === 'bite') play(strike(g));
  else if (g.mode === 'fight') input.reel = true;
});
window.addEventListener('pointerup', () => {
  if (g.charging) play(releaseCast(g));
  input.reel = false;
});
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  ensureAudio();
  if (k === 'a' || k === 'arrowleft') { input.left = true; if (g.mode === 'fight') play(qtePress(g, -1)); }
  if (k === 'd' || k === 'arrowright') { input.right = true; if (g.mode === 'fight') play(qtePress(g, 1)); }
  if (k === 'w' || k === 'arrowup') input.up = true;
  if (k === 's' || k === 'arrowdown') input.down = true;
  if (k === ' ' || k === 'spacebar') {
    e.preventDefault();
    if (e.repeat) return;
    if (g.mode === 'aim') startCharge(g);
    else if (g.mode === 'bite') play(strike(g));
    else if (g.mode === 'fight') input.reel = true;
    else if (g.mode === 'caught') afterCatch(g, false);
    else if (g.mode === 'dayend') { nextDay(g); sfx.day(); }
  }
  if (k === 'j' && g.mode === 'lure') play(jig(g));
  if (k === 'r') reelInEarly(g);
  if (k === 'b' && (g.mode === 'aim' || g.mode === 'caught')) {
    if (g.mode === 'caught') afterCatch(g, true);
    else { g.shopReturn = 'aim'; g.mode = 'shop'; }
  }
  if (k === 'escape' && g.mode === 'shop') g.mode = g.shopReturn;
});
window.addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  if (k === 'a' || k === 'arrowleft') input.left = false;
  if (k === 'd' || k === 'arrowright') input.right = false;
  if (k === 'w' || k === 'arrowup') input.up = false;
  if (k === 's' || k === 'arrowdown') input.down = false;
  if (k === ' ' || k === 'spacebar') {
    if (g.charging) play(releaseCast(g));
    input.reel = false;
  }
});

// ---- deterministic screenshot scenes ---------------------------------------
function seedLog() {
  g.log = [
    { name: 'GILDED Lantern Koi', kg: 3.8, value: 74, parts: 4, day: 1, perfect: true },
    { name: 'Rivet Pike', kg: 5.6, value: 41, parts: 3, day: 1, perfect: false },
    { name: 'Volt Eel MK-II', kg: 2.4, value: 18, parts: 2, day: 1, perfect: false },
    { name: 'Copper Sprat', kg: 0.9, value: 7, parts: 1, day: 1, perfect: false },
  ];
  g.caughtCount = 4; g.worth = 140; g.coins = 168; g.parts = 11; g.castsLeft = 4;
  g.best = g.log[0];
}
function shotScene(name) {
  seedLog();
  if (name === 'fight') {
    const f = g.fish[1];                       // Sawfin Shark, mid-surge
    f.x = 760; f.y = 238; f.dir = 1; f.state = 'hooked';
    f.mutation = { id: 'overclk', name: 'OVERCLOCKED ', valueMul: 2.8, tint: '#ff5d8f' };
    g.hooked = f; g.mode = 'fight';
    g.fight = { stamina: 96, maxStamina: 223, tension: 64, integrity: 78, distance: 58,
      surgeT: 9, surging: 0.6, surgeDir: 1, qte: { dir: -1, t: 0.8 }, slackT: 0, reelTick: 0, perfect: true };
    splash(g, f.x + 60, SURFACE_Y, 30); sparks(g, f.x, f.y - 30, 16, '#ff5d8f');
    g.floaters.push({ x: 560, y: 150, text: 'PERFECT HOOK!', color: '#4df3ff', big: true, t: 0.3, life: 2.2 });
  } else if (name === 'cast') {
    g.mode = 'lure'; g.castsLeft = 5;
    g.lure = { x: 655, y: 248, vy: 0, jigT: 0.3 };
    const near = g.fish[0]; near.x = 560; near.y = 262; near.dir = 1; near.interest = 0.86;
    const near2 = g.fish[2]; near2.x = 790; near2.y = 330; near2.dir = -1; near2.interest = 0.55;
    g.message = 'Something big is circling the lure…'; g.messageT = 9;
    sparks(g, 655, 248, 12, '#4df3ff');
  } else if (name === 'caught') {
    const f = g.fish[2];                        // Neon Angler
    f.mutation = { id: 'gilded', name: 'GILDED ', valueMul: 2.2, tint: '#ffd54a' };
    g.lastCatch = { name: 'GILDED Neon Angler', kg: 14.6, value: 312, parts: 10, day: 1, perfect: true, fish: f };
    g.log.unshift({ name: 'GILDED Neon Angler', kg: 14.6, value: 312, parts: 10, day: 1, perfect: true });
    g.caughtCount = 5; g.worth = 452; g.coins = 480; g.parts = 21; g.castsLeft = 3;
    g.mode = 'caught';
    splash(g, 210, SURFACE_Y, 36); sparks(g, 640, 150, 26);
  } else if (name === 'shop') {
    g.upgrades = { rod: 2, line: 1, lure: 2, reel: 1 };
    g.coins = 214; g.mode = 'shop'; g.shopReturn = 'aim';
  }
  // settle particles/floaters deterministically
  for (let i = 0; i < 14; i++) update(g, 1 / 60, { ...input, reel: name === 'fight' });
  if (name === 'fight' && g.fight) { g.fight.tension = 64; g.fight.qte = { dir: -1, t: 0.8 }; g.fight.surging = 0.6; }
  render(c, g);
}

const shot = params.get('shot');
if (shot) {
  shotScene(shot);
} else {
  let last = performance.now();
  const frame = now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    play(update(g, dt, input));
    render(c, g);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
window.__abyssal = { g, SPECIES };
