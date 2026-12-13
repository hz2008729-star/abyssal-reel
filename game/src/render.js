// ABYSSAL REEL — all Canvas drawing. Neon salvage-yard trench: layered
// ruins, light shafts, riveted mechanical fish, a robot angler on a dock,
// and a HUD that always shows the day's worth (catch log + coins + parts).
import { W, H, SURFACE_Y, FLOOR_Y, DOCK_X, ROD_TIP, clamp, lerp, depthOf } from './state.js';
import { SPECIES, UPGRADES } from './species.js';
import { upgradeCost } from './state.js';

const FONT = '"Segoe UI", system-ui, sans-serif';
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function panel(c, x, y, w, h, alpha = 0.78) {
  c.save();
  c.fillStyle = `rgba(3,18,28,${alpha})`; rr(c, x, y, w, h, 10); c.fill();
  c.strokeStyle = 'rgba(77,243,255,0.45)'; c.lineWidth = 1.5; rr(c, x, y, w, h, 10); c.stroke();
  c.restore();
}
function text(c, s, x, y, size = 14, color = '#e0f7fa', align = 'left', weight = 600) {
  c.save(); c.font = `${weight} ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle';
  c.fillStyle = color; c.fillText(s, x, y); c.restore();
}

export function drawGear(c, x, y, r, teeth, rot, color) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2, a2 = a + Math.PI / teeth;
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    c.lineTo(Math.cos(a + 0.16) * r * 1.22, Math.sin(a + 0.16) * r * 1.22);
    c.lineTo(Math.cos(a2 - 0.16) * r * 1.22, Math.sin(a2 - 0.16) * r * 1.22);
    c.lineTo(Math.cos(a2) * r, Math.sin(a2) * r);
  }
  c.closePath(); c.fill();
  c.globalCompositeOperation = 'destination-out';
  c.beginPath(); c.arc(0, 0, r * 0.42, 0, Math.PI * 2); c.fill();
  c.restore();
}

// One riveted salvage-fish. dir flips it; wag drives the tail/propeller.
export function drawMechFish(c, f, scale = 1, wag = 0) {
  const sp = f.sp, s = sp.size * scale;
  const tint = f.mutation && f.mutation.tint;
  c.save(); c.translate(f.x, f.y); c.scale(f.dir * s, s);
  const body = tint || sp.hue, glow = sp.glow;
  const tailSwing = Math.sin(wag * 6 + f.phase) * 0.35;
  // tail fin + propeller
  c.save(); c.translate(-52, 0); c.rotate(tailSwing);
  c.fillStyle = body; c.globalAlpha = 0.92;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(-30, -24); c.lineTo(-22, 0); c.lineTo(-30, 24); c.closePath(); c.fill();
  c.globalAlpha = 1; c.strokeStyle = glow; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-4, 0); c.lineTo(-26, -18); c.moveTo(-4, 0); c.lineTo(-26, 18); c.stroke();
  c.restore();
  drawGear(c, -46, 0, 9, 7, wag * 7 + f.phase, 'rgba(20,30,44,0.9)');
  // hull: three riveted plates
  const grad = c.createLinearGradient(0, -30, 0, 30);
  grad.addColorStop(0, body); grad.addColorStop(0.55, body); grad.addColorStop(1, '#101c2a');
  c.fillStyle = grad;
  c.beginPath();
  c.moveTo(58, 0);
  c.quadraticCurveTo(40, -27, 4, -29);
  c.quadraticCurveTo(-38, -27, -56, -6);
  c.quadraticCurveTo(-60, 0, -56, 6);
  c.quadraticCurveTo(-38, 27, 4, 29);
  c.quadraticCurveTo(40, 27, 58, 0);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 2; c.stroke();
  // plate seams + rivets
  c.strokeStyle = 'rgba(6,14,22,0.65)'; c.lineWidth = 2;
  for (const px of [26, -2, -30]) {
    c.beginPath(); c.moveTo(px, -26 + Math.abs(px) * 0.18); c.quadraticCurveTo(px - 6, 0, px, 26 - Math.abs(px) * 0.18); c.stroke();
    c.fillStyle = 'rgba(230,245,255,0.85)';
    for (const ry of [-18, -6, 6, 18]) { c.beginPath(); c.arc(px - 3, ry, 2.1, 0, Math.PI * 2); c.fill(); }
  }
  // glowing spine stripe
  c.save(); c.shadowColor = glow; c.shadowBlur = 12;
  c.strokeStyle = glow; c.lineWidth = 3.4;
  c.beginPath(); c.moveTo(52, -4); c.quadraticCurveTo(0, -14, -50, -3); c.stroke();
  c.restore();
  // dorsal + side fins
  c.fillStyle = body; c.globalAlpha = 0.95;
  for (let i = 0; i < Math.min(3, sp.fins); i++) {
    const fx = 18 - i * 24;
    c.beginPath(); c.moveTo(fx, -24); c.lineTo(fx - 12, -44 - i * 3); c.lineTo(fx - 24, -22); c.closePath(); c.fill();
    c.strokeStyle = glow; c.lineWidth = 1.6; c.stroke();
  }
  c.globalAlpha = 1;
  const finFlap = Math.sin(wag * 8 + f.phase) * 0.5;
  c.save(); c.translate(16, 14); c.rotate(0.7 + finFlap);
  c.fillStyle = body; c.beginPath(); c.moveTo(0, 0); c.lineTo(-26, 16); c.lineTo(-4, 20); c.closePath(); c.fill();
  c.strokeStyle = glow; c.lineWidth = 1.6; c.stroke(); c.restore();
  // side gear porthole
  drawGear(c, -8, 2, 11, sp.gear, -wag * 4 - f.phase, 'rgba(10,20,32,0.92)');
  c.save(); c.shadowColor = glow; c.shadowBlur = 9; c.fillStyle = glow;
  c.beginPath(); c.arc(-8, 2, 3.4, 0, Math.PI * 2); c.fill(); c.restore();
  // jaw + teeth
  c.fillStyle = '#0b1622';
  c.beginPath(); c.moveTo(58, 2); c.lineTo(38, 10); c.lineTo(56, 14); c.closePath(); c.fill();
  c.fillStyle = '#e8f6ff';
  for (let i = 0; i < 4; i++) {
    const tx = 55 - i * 5;
    c.beginPath(); c.moveTo(tx, 4 + i * 1.6); c.lineTo(tx - 2.4, 11 + i); c.lineTo(tx - 5, 4.6 + i * 1.6); c.closePath(); c.fill();
  }
  // eye: camera lens
  c.save(); c.shadowColor = glow; c.shadowBlur = 14;
  c.fillStyle = '#07121e'; c.beginPath(); c.arc(38, -10, 8.5, 0, Math.PI * 2); c.fill();
  c.fillStyle = glow; c.beginPath(); c.arc(38, -10, 4.6, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(39.6, -11.6, 1.7, 0, Math.PI * 2); c.fill();
  c.restore();
  // antenna beacon on the big ones
  if (sp.size > 1.2) {
    c.strokeStyle = body; c.lineWidth = 3;
    c.beginPath(); c.moveTo(30, -24); c.quadraticCurveTo(48, -46, 62, -40); c.stroke();
    c.save(); c.shadowColor = glow; c.shadowBlur = 16; c.fillStyle = glow;
    const pulse = 4 + Math.sin(wag * 5) * 1.4;
    c.beginPath(); c.arc(62, -40, pulse, 0, Math.PI * 2); c.fill(); c.restore();
  }
  c.restore();
}

function drawBackground(c, g) {
  const grad = c.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0a2e3f'); grad.addColorStop(0.22, '#07263a');
  grad.addColorStop(0.55, '#041a2e'); grad.addColorStop(1, '#020b18');
  c.fillStyle = grad; c.fillRect(0, 0, W, H);
  // sky band + distant rig silhouettes
  c.fillStyle = '#0d3d52'; c.fillRect(0, 0, W, SURFACE_Y);
  c.fillStyle = 'rgba(4,20,32,0.85)';
  for (const [x, w, h] of [[560, 90, 52], [700, 26, 70], [980, 130, 44], [1140, 30, 66]]) {
    c.fillRect(x, SURFACE_Y - h, w, h);
    c.fillRect(x + w / 2 - 3, SURFACE_Y - h - 16, 6, 16);
  }
  c.save(); c.shadowColor = '#ffb300'; c.shadowBlur = 10; c.fillStyle = '#ffb300';
  for (const x of [605, 713, 1045, 1155]) { c.beginPath(); c.arc(x, SURFACE_Y - 58, 2.6, 0, Math.PI * 2); c.fill(); }
  c.restore();
  // light shafts
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = 330 + i * 190 + Math.sin(g.t * 0.24 + i * 1.7) * 26;
    const lg = c.createLinearGradient(x, SURFACE_Y, x - 90, FLOOR_Y);
    lg.addColorStop(0, 'rgba(77,243,255,0.13)'); lg.addColorStop(1, 'rgba(77,243,255,0)');
    c.fillStyle = lg;
    c.beginPath(); c.moveTo(x, SURFACE_Y); c.lineTo(x + 74, SURFACE_Y);
    c.lineTo(x - 30, FLOOR_Y); c.lineTo(x - 130, FLOOR_Y); c.closePath(); c.fill();
  }
  c.restore();
  // sunken ruins + cables
  c.fillStyle = 'rgba(6,26,42,0.9)';
  c.beginPath(); c.moveTo(300, FLOOR_Y);
  for (let x = 300; x <= W; x += 60) c.lineTo(x, FLOOR_Y - 14 - ((x * 37) % 43));
  c.lineTo(W, H); c.lineTo(300, H); c.closePath(); c.fill();
  c.fillRect(430, FLOOR_Y - 92, 54, 92); c.fillRect(1060, FLOOR_Y - 128, 66, 128);
  c.strokeStyle = 'rgba(20,60,86,0.9)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(457, FLOOR_Y - 92); c.quadraticCurveTo(760, FLOOR_Y - 170, 1093, FLOOR_Y - 128); c.stroke();
  c.save(); c.fillStyle = 'rgba(77,243,255,0.5)';
  for (const [x, y] of [[445, FLOOR_Y - 70], [465, FLOOR_Y - 44], [1082, FLOOR_Y - 100], [1104, FLOOR_Y - 64], [1082, FLOOR_Y - 30]])
    c.fillRect(x, y, 9, 6);
  c.restore();
  // kelp-cables swaying
  c.strokeStyle = 'rgba(24,120,110,0.75)'; c.lineWidth = 5; c.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = 360 + i * 104, sway = Math.sin(g.t * 1.1 + i * 2.2) * 13;
    c.beginPath(); c.moveTo(x, FLOOR_Y + 8);
    c.quadraticCurveTo(x + sway, FLOOR_Y - 44, x + sway * 1.7, FLOOR_Y - 78 - (i % 3) * 22); c.stroke();
  }
  // depth ruler
  c.save(); c.font = `600 11px ${FONT}`; c.textAlign = 'left';
  for (let d = 0; d <= 4; d++) {
    const y = SURFACE_Y + (FLOOR_Y - SURFACE_Y) * d / 4;
    c.strokeStyle = 'rgba(77,243,255,0.16)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(292, y); c.lineTo(1018, y); c.stroke();
    c.fillStyle = 'rgba(160,225,245,0.75)'; c.fillText(`${d * 25}m`, 262, y + 4);
  }
  c.restore();
  // bubbles + plankton glow
  c.fillStyle = 'rgba(190,240,255,0.55)';
  for (const b of g.bubbles) { c.beginPath(); c.arc(b.x, b.y, b.r, 0, Math.PI * 2); c.fill(); }
  c.save(); c.shadowColor = '#4df3ff'; c.shadowBlur = 7; c.fillStyle = 'rgba(120,240,255,0.8)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 173 + Math.sin(g.t * 0.7 + i) * 18) % W;
    const y = SURFACE_Y + 40 + ((i * 97) % 320) + Math.cos(g.t * 0.9 + i * 2) * 8;
    c.beginPath(); c.arc(x, y, 1.6, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  // waterline sparkle
  c.save(); c.strokeStyle = 'rgba(140,240,255,0.85)'; c.lineWidth = 2.4;
  c.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE_Y + Math.sin(x * 0.05 + g.t * 3.2) * 2.4;
    x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
  }
  c.stroke(); c.restore();
}

function drawDockAndAngler(c, g) {
  // dock
  c.fillStyle = '#12303f'; c.fillRect(0, SURFACE_Y + 26, 268, 16);
  c.fillStyle = '#0b2231';
  for (const x of [26, 120, 224]) c.fillRect(x, SURFACE_Y + 42, 18, 120);
  c.fillStyle = '#1b4257'; c.fillRect(0, SURFACE_Y + 20, 268, 8);
  c.save(); c.shadowColor = '#ffb300'; c.shadowBlur = 12; c.fillStyle = '#ffb300';
  c.beginPath(); c.arc(252, SURFACE_Y + 12, 5, 0, Math.PI * 2); c.fill(); c.restore();
  c.fillStyle = '#0e2a3a'; c.fillRect(18, SURFACE_Y - 34, 74, 54);       // salvage crate stack
  c.strokeStyle = 'rgba(77,243,255,0.5)'; c.lineWidth = 2; c.strokeRect(18, SURFACE_Y - 34, 74, 54);
  c.beginPath(); c.moveTo(18, SURFACE_Y - 7); c.lineTo(92, SURFACE_Y - 7); c.stroke();
  drawGear(c, 55, SURFACE_Y - 20, 13, 8, g.t * 0.8, 'rgba(77,243,255,0.55)');
  // robot angler
  const ax = DOCK_X, ay = SURFACE_Y + 20;
  const lean = g.mode === 'fight' && g.fight ? clamp(g.fight.tension / 130, 0, 0.8) : g.charging ? -0.25 : 0.08;
  c.save(); c.translate(ax, ay); c.scale(0.52, 0.52);
  c.fillStyle = '#26374a'; c.fillRect(-13, -34, 11, 34); c.fillRect(4, -34, 11, 34);   // legs
  c.fillStyle = '#ffb300'; c.fillRect(-15, -4, 15, 5); c.fillRect(3, -4, 15, 5);       // boots
  c.rotate(lean * 0.35);
  const torso = c.createLinearGradient(0, -86, 0, -30);
  torso.addColorStop(0, '#ffcf5c'); torso.addColorStop(1, '#e08a2e');
  c.fillStyle = torso; rr(c, -21, -88, 44, 58, 12); c.fill();
  c.strokeStyle = 'rgba(60,30,0,0.6)'; c.lineWidth = 2; rr(c, -21, -88, 44, 58, 12); c.stroke();
  c.fillStyle = '#0d2436'; rr(c, -14, -76, 30, 22, 6); c.fill();                      // chest screen
  c.save(); c.shadowColor = '#4df3ff'; c.shadowBlur = 8; c.fillStyle = '#4df3ff';
  c.font = `800 13px ${FONT}`; c.textAlign = 'center';
  c.fillText(g.mode === 'fight' ? '!!' : g.mode === 'bite' ? '!?' : '><>', 1, -61); c.restore();
  drawGear(c, 1, -42, 9, 7, -g.t * 2.4, 'rgba(13,36,54,0.9)');
  // head: diving helmet
  c.fillStyle = '#d7e6f2'; c.beginPath(); c.arc(2, -104, 21, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#7d97ad'; c.lineWidth = 3; c.stroke();
  const visor = c.createLinearGradient(-14, -118, 16, -92);
  visor.addColorStop(0, '#123a52'); visor.addColorStop(1, '#2b7ea6');
  c.fillStyle = visor; c.beginPath(); c.arc(6, -104, 14.5, 0, Math.PI * 2); c.fill();
  c.save(); c.shadowColor = '#4df3ff'; c.shadowBlur = 10; c.fillStyle = '#bffcff';
  c.beginPath(); c.arc(10, -106, 3.6, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(1, -106, 2.6, 0, Math.PI * 2); c.fill(); c.restore();
  c.strokeStyle = '#7d97ad'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(2, -125); c.lineTo(2, -138); c.stroke();
  c.save(); c.shadowColor = '#ff5d5d'; c.shadowBlur = 10; c.fillStyle = '#ff5d5d';
  c.beginPath(); c.arc(2, -141, 4, 0, Math.PI * 2); c.fill(); c.restore();
  // arms to rod grip
  c.strokeStyle = '#e08a2e'; c.lineWidth = 11; c.lineCap = 'round';
  c.beginPath(); c.moveTo(16, -78); c.quadraticCurveTo(44, -66, 58, -50); c.stroke();
  c.beginPath(); c.moveTo(-14, -74); c.quadraticCurveTo(26, -52, 44, -42); c.stroke();
  c.restore();
  // rod, bent by tension / charge
  const bend = g.mode === 'fight' && g.fight ? g.fight.tension / 118 : g.charging ? g.charge / 160 : 0.12;
  const grip = { x: ax + 30, y: ay - 28 };
  const tip = { x: ROD_TIP.x + bend * 26, y: ROD_TIP.y + bend * 34 };
  c.strokeStyle = '#20303f'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(grip.x - 26, grip.y + 14); c.lineTo(grip.x, grip.y); c.stroke();
  c.strokeStyle = '#4df3ff'; c.lineWidth = 3.4;
  c.beginPath(); c.moveTo(grip.x, grip.y);
  c.quadraticCurveTo(lerp(grip.x, tip.x, 0.55), lerp(grip.y, tip.y, 0.55) - 16 + bend * 30, tip.x, tip.y);
  c.stroke();
  drawGear(c, grip.x + 4, grip.y + 8, 9, 7, g.t * (g.mode === 'fight' ? 9 : 1.2), '#ffb300');
  return tip;
}

function drawLine(c, tip, x, y, tension = 0) {
  const sag = clamp(46 - tension * 0.42, 2, 46);
  c.save();
  c.strokeStyle = tension > 88 ? '#ff5252' : 'rgba(224,247,250,0.9)';
  c.lineWidth = tension > 88 ? 2.6 : 1.8;
  if (tension > 88) { c.shadowColor = '#ff5252'; c.shadowBlur = 8; }
  c.beginPath(); c.moveTo(tip.x, tip.y);
  c.quadraticCurveTo((tip.x + x) / 2, Math.max(tip.y, y) + sag, x, y);
  c.stroke(); c.restore();
}

function drawLure(c, g) {
  const L = g.lure; if (!L) return;
  const jiggle = L.jigT > 0 ? Math.sin(g.t * 40) * 4 : 0;
  c.save(); c.translate(L.x + jiggle, L.y);
  c.save(); c.shadowColor = '#4df3ff'; c.shadowBlur = 18;
  c.fillStyle = '#4df3ff'; c.beginPath(); c.arc(0, 0, 6, 0, Math.PI * 2); c.fill(); c.restore();
  c.fillStyle = '#ffb300'; c.beginPath(); c.arc(0, -8, 4.4, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#e0f7fa'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(0, 5); c.quadraticCurveTo(9, 14, 3, 20); c.stroke();
  c.beginPath(); c.moveTo(0, 5); c.quadraticCurveTo(-9, 14, -3, 20); c.stroke();
  c.restore();
  // sonar ping rings
  c.save(); c.strokeStyle = 'rgba(77,243,255,0.35)'; c.lineWidth = 2;
  const pr = (g.t * 60) % 90;
  c.globalAlpha = 1 - pr / 90;
  c.beginPath(); c.arc(L.x, L.y, 14 + pr, 0, Math.PI * 2); c.stroke();
  c.restore();
}

function bar(c, x, y, w, h, frac, color, bg = 'rgba(255,255,255,0.13)') {
  c.fillStyle = bg; rr(c, x, y, w, h, h / 2); c.fill();
  c.fillStyle = color; rr(c, x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2); c.fill();
}

function drawTopBar(c, g) {
  panel(c, 12, 10, 1256, 40, 0.72);
  text(c, 'ABYSSAL REEL', 26, 30, 21, '#4df3ff', 'left', 900);
  text(c, 'salvage fishing · cyber deep', 196, 31, 12.5, '#8fd8ea');
  text(c, `DAY ${g.day}`, 430, 30, 17, '#ffffff', 'center', 800);
  // casts as bobber icons
  for (let i = 0; i < 8; i++) {
    c.beginPath(); c.arc(492 + i * 21, 30, 7, 0, Math.PI * 2);
    c.fillStyle = i < g.castsLeft ? '#ffb300' : 'rgba(255,255,255,0.16)'; c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 1.4; c.stroke();
  }
  text(c, 'CASTS', 492, 30, 1, 'rgba(0,0,0,0)');
  text(c, `◉ ${g.coins} coins`, 700, 30, 16, '#ffd54a', 'center', 800);
  text(c, `⚙ ${g.parts} parts`, 822, 30, 16, '#b0bec5', 'center', 800);
  text(c, `CAUGHT ${g.caughtCount}`, 950, 30, 16, '#69f0ae', 'center', 800);
  text(c, `DAY'S WORTH ${g.worth}`, 1136, 30, 16, '#ffab91', 'center', 800);
}

function drawLogPanel(c, g) {
  const x = 1028, y = 60, w = 240;
  panel(c, x, y, w, 300, 0.8);
  text(c, '⚙ SALVAGE LOG', x + 14, y + 20, 15, '#4df3ff', 'left', 900);
  text(c, `worth ${g.worth} ◉`, x + w - 14, y + 20, 13, '#ffd54a', 'right', 800);
  c.strokeStyle = 'rgba(77,243,255,0.35)'; c.beginPath(); c.moveTo(x + 12, y + 34); c.lineTo(x + w - 12, y + 34); c.stroke();
  if (!g.log.length) {
    text(c, 'No salvage yet today.', x + 14, y + 58, 13, '#90a4ae');
    text(c, 'Cast deep. The big ones', x + 14, y + 80, 13, '#90a4ae');
    text(c, 'patrol below 60m…', x + 14, y + 100, 13, '#90a4ae');
  }
  g.log.slice(0, 7).forEach((r, i) => {
    const ry = y + 56 + i * 30;
    text(c, r.name.length > 20 ? r.name.slice(0, 19) + '…' : r.name, x + 12, ry, 11.5, i === 0 ? '#ffffff' : '#b0c4d4', 'left', 700);
    text(c, `${r.kg.toFixed(1)}kg`, x + 174, ry, 12, '#8fd8ea', 'right');
    text(c, `+${r.value}◉`, x + w - 14, ry, 12.5, '#ffd54a', 'right', 800);
  });
  const by = y + 272;
  c.fillStyle = 'rgba(255,179,0,0.16)'; rr(c, x + 12, by - 13, w - 24, 26, 8); c.fill();
  c.strokeStyle = 'rgba(255,179,0,0.7)'; rr(c, x + 12, by - 13, w - 24, 26, 8); c.stroke();
  text(c, '⚙  WORKSHOP  [B]', x + w / 2, by, 13, '#ffcc80', 'center', 800);
}

function drawFightHud(c, g) {
  const F = g.fight, f = g.hooked; if (!F || !f) return;
  const x = 300, y = 372, w = 700;
  panel(c, x, y, w, 96, 0.85);
  text(c, `⚔ ${f.mutation.name}${f.sp.name}`, x + 16, y + 18, 16, '#ffffff', 'left', 900);
  text(c, `${Math.round(F.distance)}m out`, x + w - 16, y + 18, 14, '#8fd8ea', 'right', 800);
  // tension gauge with sweet + danger zones
  const gx = x + 16, gw = w - 32, gy = y + 36;
  const sweetLo = 38 - g.upgrades.reel * 2.5, sweetHi = 76 + g.upgrades.reel * 2.5;
  c.fillStyle = 'rgba(255,255,255,0.12)'; rr(c, gx, gy, gw, 16, 8); c.fill();
  c.fillStyle = 'rgba(105,240,174,0.5)';
  c.fillRect(gx + gw * sweetLo / 118, gy, gw * (sweetHi - sweetLo) / 118, 16);
  c.fillStyle = 'rgba(255,82,82,0.55)';
  c.fillRect(gx + gw * 88 / 118, gy, gw * 30 / 118, 16);
  const tx = gx + gw * clamp(F.tension, 0, 118) / 118;
  c.save(); c.shadowColor = F.tension > 88 ? '#ff5252' : '#ffd54a'; c.shadowBlur = 10;
  c.fillStyle = F.tension > 88 ? '#ff5252' : '#ffd54a';
  c.beginPath(); c.moveTo(tx, gy - 6); c.lineTo(tx - 8, gy - 16); c.lineTo(tx + 8, gy - 16); c.closePath(); c.fill();
  c.fillRect(tx - 2, gy, 4, 16); c.restore();
  text(c, 'SLACK', gx + 4, gy + 8, 10, '#b0bec5', 'left', 800);
  text(c, 'SWEET SPOT — drains stamina', gx + gw * 0.48, gy + 8, 10.5, '#06281a', 'center', 900);
  text(c, 'SNAP!', gx + gw - 6, gy + 8, 10.5, '#ffffff', 'right', 900);
  // stamina + integrity
  text(c, 'FISH STAMINA', gx, y + 66, 11, '#ffab91', 'left', 800);
  bar(c, gx + 104, y + 60, 250, 12, F.stamina / F.maxStamina, '#ff7043');
  text(c, 'LINE', gx + 372, y + 66, 11, '#8fd8ea', 'left', 800);
  bar(c, gx + 412, y + 60, 180, 12, F.integrity / (100 + g.upgrades.line * 22), F.integrity < 30 ? '#ff5252' : '#4df3ff');
  text(c, 'HOLD to reel · release to give line', x + w / 2, y + 86, 13.5, '#ffffff', 'center', 800);
  // surge QTE
  if (F.qte) {
    const qx = f.x, qy = Math.max(120, f.y - 92);
    c.save(); c.shadowColor = '#ff5252'; c.shadowBlur = 18;
    c.fillStyle = 'rgba(60,4,4,0.88)'; rr(c, qx - 92, qy - 26, 184, 52, 12); c.fill();
    c.strokeStyle = '#ff5252'; c.lineWidth = 2.5; rr(c, qx - 92, qy - 26, 184, 52, 12); c.stroke();
    c.restore();
    text(c, 'SURGE!', qx, qy - 12, 15, '#ff8a80', 'center', 900);
    text(c, F.qte.dir < 0 ? '◀◀  PRESS LEFT  ◀◀' : '▶▶  PRESS RIGHT  ▶▶', qx, qy + 10, 16, '#ffffff', 'center', 900);
  }
}

function drawBottomHint(c, g) {
  if (g.mode === 'fight' || g.mode === 'shop' || g.mode === 'caught' || g.mode === 'dayend') return;
  const hints = {
    aim: g.castsLeft > 0 ? 'HOLD mouse / SPACE to charge the cast — release to launch. Deeper water, richer salvage.' : 'Out of casts.',
    fly: 'Away it goes…',
    lure: 'Steer the lure (mouse / WASD) · CLICK or J = jiggle to attract · R = reel in early',
    bite: 'IT BITES! Press SPACE / CLICK when the ring crosses the green!',
  };
  panel(c, 300, 428, 700, 40, 0.78);
  text(c, hints[g.mode] || '', 650, 448, 15, g.mode === 'bite' ? '#69f0ae' : '#e0f7fa', 'center', 800);
  if (g.messageT > 0 && g.message) { panel(c, 430, 392, 440, 30, 0.88); text(c, g.message, 650, 407, 14.5, '#ffe082', 'center', 800); }
}

export function shopButtons(g) {
  return UPGRADES.map((u, i) => ({ id: u.id, x: 330 + (i % 2) * 330, y: 186 + Math.floor(i / 2) * 100, w: 310, h: 88 }));
}
function drawShop(c, g) {
  c.fillStyle = 'rgba(2,10,18,0.72)'; c.fillRect(0, 0, W, H);
  panel(c, 300, 64, 680, 372, 0.94);
  text(c, '⚙  SALVAGE WORKSHOP', 640, 94, 25, '#ffb300', 'center', 900);
  text(c, `You hold  ◉ ${g.coins} coins   ·   ⚙ ${g.parts} parts   ·   today's worth ${g.worth} ◉`, 640, 122, 15, '#e0f7fa', 'center', 700);
  text(c, 'Spend the day\'s catch on gear. Tomorrow the trench pays better.', 640, 144, 13.5, '#90a4ae', 'center');
  for (const b of shopButtons(g)) {
    const u = UPGRADES.find(x => x.id === b.id), lvl = g.upgrades[b.id], cost = upgradeCost(g, b.id);
    const afford = lvl < 5 && g.coins >= cost;
    c.fillStyle = afford ? 'rgba(0,229,255,0.10)' : 'rgba(255,255,255,0.045)';
    rr(c, b.x, b.y, b.w, b.h, 12); c.fill();
    c.strokeStyle = afford ? 'rgba(77,243,255,0.8)' : 'rgba(255,255,255,0.22)'; c.lineWidth = 2;
    rr(c, b.x, b.y, b.w, b.h, 12); c.stroke();
    text(c, u.icon, b.x + 16, b.y + 24, 13, '#4df3ff', 'left', 900);
    text(c, u.name, b.x + 70, b.y + 24, 17, '#ffffff', 'left', 800);
    text(c, u.desc, b.x + 16, b.y + 50, 13, '#b0c4d4');
    for (let i = 0; i < 5; i++) {
      c.beginPath(); c.arc(b.x + 24 + i * 22, b.y + 74, 7, 0, Math.PI * 2);
      c.fillStyle = i < lvl ? '#69f0ae' : 'rgba(255,255,255,0.15)'; c.fill();
    }
    text(c, lvl >= 5 ? 'MAX' : `BUY  ◉ ${cost}`, b.x + b.w - 16, b.y + 74, 16, afford ? '#ffd54a' : '#78909c', 'right', 900);
  }
  c.fillStyle = 'rgba(105,240,174,0.18)'; rr(c, 520, 388, 240, 36, 10); c.fill();
  c.strokeStyle = '#69f0ae'; c.lineWidth = 2; rr(c, 520, 388, 240, 36, 10); c.stroke();
  text(c, g.shopReturn === 'dayend' ? 'END THE DAY  ▶' : 'BACK TO FISHING  ▶', 640, 406, 15, '#69f0ae', 'center', 900);
}

function drawCaught(c, g) {
  const r = g.lastCatch; if (!r) return;
  c.fillStyle = 'rgba(2,10,18,0.55)'; c.fillRect(0, 0, W, H);
  panel(c, 400, 74, 480, 330, 0.95);
  text(c, '✦  CAUGHT & COUNTED!  ✦', 640, 104, 24, '#69f0ae', 'center', 900);
  const preview = { ...r.fish, x: 640, y: 188, dir: 1 };
  drawMechFish(c, preview, 0.98, g.t);
  text(c, r.name, 640, 238, 22, '#ffffff', 'center', 900);
  text(c, `${r.kg.toFixed(1)} kg of salvage${r.perfect ? ' · perfect hook bonus' : ''}`, 640, 264, 14.5, '#8fd8ea', 'center');
  text(c, `+${r.value} ◉ coins`, 545, 298, 19, '#ffd54a', 'center', 900);
  text(c, `+${r.parts} ⚙ parts`, 735, 298, 19, '#b0bec5', 'center', 900);
  text(c, `Day ${g.day} so far: ${g.caughtCount} caught · worth ${g.worth} ◉ · ${g.castsLeft} casts left`, 640, 328, 14, '#cfe8f5', 'center', 700);
  c.fillStyle = 'rgba(105,240,174,0.18)'; rr(c, 440, 348, 190, 40, 10); c.fill();
  c.strokeStyle = '#69f0ae'; c.lineWidth = 2; rr(c, 440, 348, 190, 40, 10); c.stroke();
  text(c, 'CAST AGAIN ▶', 535, 368, 15, '#69f0ae', 'center', 900);
  c.fillStyle = 'rgba(255,179,0,0.16)'; rr(c, 650, 348, 190, 40, 10); c.fill();
  c.strokeStyle = '#ffb300'; rr(c, 650, 348, 190, 40, 10); c.stroke();
  text(c, '⚙ WORKSHOP', 745, 368, 15, '#ffcc80', 'center', 900);
}

function drawDayEnd(c, g) {
  c.fillStyle = 'rgba(2,10,18,0.66)'; c.fillRect(0, 0, W, H);
  panel(c, 380, 70, 520, 340, 0.95);
  text(c, `✦  DAY ${g.day} — THE HAUL  ✦`, 640, 104, 25, '#ffb300', 'center', 900);
  text(c, `caught ${g.caughtCount} mechanical fish`, 640, 140, 16, '#e0f7fa', 'center', 700);
  text(c, `today's worth  ${g.worth} ◉`, 640, 172, 21, '#ffd54a', 'center', 900);
  if (g.best) text(c, `best salvage: ${g.best.name} · ${g.best.kg.toFixed(1)}kg · +${g.best.value}◉`, 640, 202, 14.5, '#8fd8ea', 'center');
  text(c, `perfect hooks: ${g.perfectHooks}   ·   coins held: ${g.coins} ◉   ·   parts: ${g.parts} ⚙`, 640, 230, 14.5, '#cfe8f5', 'center');
  g.log.slice(0, 4).forEach((r, i) =>
    text(c, `${r.name} — ${r.kg.toFixed(1)}kg — +${r.value}◉`, 640, 262 + i * 24, 14, '#b0c4d4', 'center'));
  c.fillStyle = 'rgba(105,240,174,0.18)'; rr(c, 500, 356, 280, 40, 10); c.fill();
  c.strokeStyle = '#69f0ae'; c.lineWidth = 2; rr(c, 500, 356, 280, 40, 10); c.stroke();
  text(c, `START DAY ${g.day + 1}  ▶`, 640, 376, 16, '#69f0ae', 'center', 900);
}

export function render(c, g) {
  drawBackground(c, g);
  // free fish first (behind line), hooked fish last
  for (const f of g.fish) {
    if (f.state === 'hooked') continue;
    const d = depthOf(f.y);
    c.save(); c.globalAlpha = 0.92;
    drawMechFish(c, f, 0.8, g.t);
    c.restore();
    if (f.interest > 0.3 && g.mode === 'lure') {
      text(c, f.interest > 0.75 ? '!' : '?', f.x, f.y - 44 * f.sp.size, 22, f.interest > 0.75 ? '#ff5252' : '#ffe082', 'center', 900);
      bar(c, f.x - 26, f.y - 34 * f.sp.size, 52, 6, clamp(f.interest, 0, 1), '#ffe082');
    }
    void d;
  }
  const tip = drawDockAndAngler(c, g);
  if (g.mode === 'aim' && g.charging) {
    // cast trajectory preview
    const power = g.charge / 100, tx = 380 + power * 620;
    c.save(); c.strokeStyle = 'rgba(255,213,74,0.85)'; c.lineWidth = 2.4; c.setLineDash([7, 7]);
    c.beginPath(); c.moveTo(tip.x, tip.y);
    c.quadraticCurveTo((tip.x + tx) / 2, tip.y - 90 - power * 70, tx, SURFACE_Y); c.stroke();
    c.setLineDash([]);
    c.strokeStyle = '#ffd54a'; c.beginPath(); c.arc(tx, SURFACE_Y, 13 + Math.sin(g.t * 8) * 3, 0, Math.PI * 2); c.stroke();
    c.restore();
    panel(c, 430, 372, 420, 44, 0.85);
    text(c, 'CAST POWER', 446, 394, 12, '#8fd8ea', 'left', 800);
    bar(c, 536, 386, 250, 16, power, power > 0.82 ? '#ff7043' : '#ffd54a');
    text(c, `${Math.round(power * 100)}%`, 800, 394, 15, '#ffd54a', 'left', 900);
  }
  if (g.mode === 'fly' && g.bobber) {
    drawLine(c, tip, g.bobber.x, g.bobber.y, 8);
    c.save(); c.shadowColor = '#ffb300'; c.shadowBlur = 12; c.fillStyle = '#ffb300';
    c.beginPath(); c.arc(g.bobber.x, g.bobber.y, 7, 0, Math.PI * 2); c.fill(); c.restore();
  }
  if ((g.mode === 'lure' || g.mode === 'bite') && g.lure) {
    drawLine(c, tip, g.lure.x, g.lure.y, 14);
    drawLure(c, g);
  }
  if (g.mode === 'bite' && g.biteFish) {
    const f = g.biteFish;
    drawMechFish(c, f, 1, g.t);
    // shrinking strike ring: green window 0.34..0.72
    const r = 26 + g.biteT * 74;
    c.save();
    c.strokeStyle = 'rgba(105,240,174,0.9)'; c.lineWidth = 7;
    c.beginPath(); c.arc(f.x, f.y, 26 + 0.53 * 74, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = g.biteT > 0.34 && g.biteT < 0.72 ? '#69f0ae' : '#ffd54a';
    c.lineWidth = 4; c.shadowColor = c.strokeStyle; c.shadowBlur = 12;
    c.beginPath(); c.arc(f.x, f.y, r, 0, Math.PI * 2); c.stroke();
    c.restore();
    text(c, 'STRIKE!', f.x, f.y - 86, 24, '#69f0ae', 'center', 900);
  }
  if (g.mode === 'fight' && g.hooked) {
    drawLine(c, tip, g.hooked.x + g.hooked.dir * 40 * g.hooked.sp.size, g.hooked.y, g.fight.tension);
    c.save();
    if (g.fight.surging > 0) { c.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5); }
    drawMechFish(c, g.hooked, 1.06, g.t * 1.7);
    c.restore();
    text(c, g.hooked.mutation.name + g.hooked.sp.name, g.hooked.x, g.hooked.y - 58 * g.hooked.sp.size, 14, '#ffffff', 'center', 800);
  }
  // particles + floaters
  for (const p of g.particles) {
    c.save(); c.globalAlpha = 1 - p.t / p.life; c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill(); c.restore();
  }
  for (const f of g.floaters) {
    c.save(); c.globalAlpha = 1 - f.t / f.life;
    text(c, f.text, f.x, f.y - f.t * 34, f.big ? 22 : 15, f.color, 'center', 900);
    c.restore();
  }
  drawTopBar(c, g);
  drawLogPanel(c, g);
  drawFightHud(c, g);
  drawBottomHint(c, g);
  if (g.mode === 'shop') drawShop(c, g);
  if (g.mode === 'caught') drawCaught(c, g);
  if (g.mode === 'dayend') drawDayEnd(c, g);
  if (g.mode === 'aim' && g.caughtCount === 0 && g.day === 1 && g.castsLeft === 8) {
    panel(c, 356, 150, 570, 128, 0.88);
    text(c, 'The trench is full of machines that swim.', 641, 180, 19, '#ffffff', 'center', 800);
    text(c, 'Charge a cast, jiggle the lure, strike on the ring —', 641, 208, 15, '#b0c4d4', 'center');
    text(c, 'then hold the tension sweet-spot while it surges.', 641, 230, 15, '#b0c4d4', 'center');
    text(c, '8 casts a day · sell the salvage · upgrade the gear', 641, 256, 14, '#ffd54a', 'center', 800);
  }
}
export { SPECIES };
