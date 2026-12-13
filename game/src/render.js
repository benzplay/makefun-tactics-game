// Canvas rendering: board, terrain, hand-drawn unit figures, HUD, effects.
import { W, H, COLS, ROWS, TILE, BOARD_X, BOARD_Y, TERRAIN } from './config.js';
import { mapOf, terrainAt, unitAt, byId, heroes, foes, turnOrder, reachable, threatTiles, abilityTiles, defenceOf, attackRange } from './state.js';
import { key } from './rng.js';

export const PANEL_X = 812;
export const BTN = {
  ability: { x: PANEL_X + 16, y: 470, w: 196, h: 42, label: '★ ABILITY  [Q]' },
  wait:    { x: PANEL_X + 224, y: 470, w: 196, h: 42, label: 'WAIT  [W]' },
  end:     { x: PANEL_X + 16, y: 522, w: 404, h: 48, label: 'END TURN  [SPACE]' },
};
const FONT = '"Trebuchet MS", Verdana, sans-serif';
const hash = (x, y, n) => { let h = (x * 374761393 + y * 668265263 + n * 2246822519) >>> 0; h = (h ^ (h >> 13)) * 1274126177 >>> 0; return ((h ^ (h >> 16)) >>> 0) / 4294967296; };

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, s, x, y, size, color, align = 'left', weight = 'bold') {
  c.font = `${weight} ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle';
  c.fillStyle = color; c.fillText(s, x, y);
}
function wrap(c, s, x, y, maxW, size, color, lh = size + 5) {
  c.font = `${size}px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = color;
  let line = '', yy = y;
  for (const word of s.split(' ')) {
    if (c.measureText(line + word).width > maxW && line) { c.fillText(line, x, yy); yy += lh; line = ''; }
    line += word + ' ';
  }
  if (line) c.fillText(line.trim(), x, yy);
  return yy + lh;
}

const TILE_COLORS = {
  '.': ['#7fae56', '#76a34f'], 'r': ['#c9b083', '#bfa578'], 'f': ['#4e7d46', '#47743f'],
  'h': ['#b3a06b', '#a8945f'], 'w': ['#3d7ea6', '#37779e'], 'b': ['#9a7648', '#8f6c41'],
  't': ['#8d8d94', '#82828a'], 'g': ['#a08b6d', '#96805f'], 'a': ['#5c5450', '#544c48'],
};

function drawTerrain(c, st, x, y, px, py, time) {
  const g = mapOf(st).rows[y][x];
  const [c1, c2] = TILE_COLORS[g];
  c.fillStyle = (x + y) % 2 ? c1 : c2;
  c.fillRect(px, py, TILE, TILE);
  if (g === '.') { // grass tufts + occasional flower
    c.strokeStyle = 'rgba(46,90,34,.55)'; c.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const gx = px + 8 + hash(x, y, i) * 48, gy = py + 12 + hash(y, x, i + 9) * 44;
      c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - 3, gy - 7); c.moveTo(gx + 3, gy); c.lineTo(gx + 5, gy - 8); c.stroke();
    }
    if (hash(x, y, 31) > 0.72) { c.fillStyle = '#ffd76a'; c.beginPath(); c.arc(px + 14 + hash(x, y, 32) * 36, py + 14 + hash(x, y, 33) * 36, 3, 0, 7); c.fill(); }
  } else if (g === 'f') { // three pines
    for (let i = 0; i < 3; i++) {
      const tx = px + 14 + i * 18 + hash(x, y, i) * 6, ty = py + 46 - (i % 2) * 10, s = 15 + hash(y, x, i) * 7;
      c.fillStyle = '#5d4126'; c.fillRect(tx - 2, ty - 4, 4, 8);
      c.fillStyle = i % 2 ? '#2e5d33' : '#356b3a';
      for (let k = 0; k < 3; k++) {
        c.beginPath(); const wdt = s - k * 4, yy = ty - 6 - k * 9;
        c.moveTo(tx - wdt / 1.4, yy); c.lineTo(tx + wdt / 1.4, yy); c.lineTo(tx, yy - 14); c.closePath(); c.fill();
      }
    }
  } else if (g === 'h') { // contour arcs + peak
    c.strokeStyle = 'rgba(90,72,40,.5)'; c.lineWidth = 2;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(px + 32, py + 44, 8 + i * 9, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
    c.fillStyle = '#8a7648'; c.beginPath(); c.moveTo(px + 18, py + 44); c.lineTo(px + 32, py + 16); c.lineTo(px + 46, py + 44); c.closePath(); c.fill();
    c.fillStyle = '#e8e2d0'; c.beginPath(); c.moveTo(px + 27, py + 26); c.lineTo(px + 32, py + 16); c.lineTo(px + 37, py + 26); c.lineTo(px + 32, py + 30); c.closePath(); c.fill();
  } else if (g === 'w') { // animated waves
    c.strokeStyle = 'rgba(210,240,255,.65)'; c.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 18, off = Math.sin(time * 2 + x + i * 2) * 4;
      c.beginPath(); c.moveTo(px + 8 + off, wy); c.quadraticCurveTo(px + 20 + off, wy - 6, px + 32 + off, wy);
      c.quadraticCurveTo(px + 44 + off, wy + 6, px + 56 + off, wy); c.stroke();
    }
  } else if (g === 'b') { // bridge planks + rails
    c.fillStyle = '#7d5c33'; c.fillRect(px, py + 6, TILE, TILE - 12);
    c.strokeStyle = 'rgba(50,32,14,.6)'; c.lineWidth = 2;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(px + 6 + i * 13, py + 8); c.lineTo(px + 6 + i * 13, py + TILE - 8); c.stroke(); }
    c.fillStyle = '#5d4126'; c.fillRect(px, py + 2, TILE, 6); c.fillRect(px, py + TILE - 8, TILE, 6);
  } else if (g === 'r') { // road stones
    c.fillStyle = 'rgba(120,96,60,.45)';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(px + 10 + hash(x, y, i) * 44, py + 10 + hash(y, x, i + 4) * 44, 5, 3.4, hash(x, y, i + 8), 0, 7); c.fill(); }
  } else if (g === 't' || g === 'g') { // stone tower / gatehouse
    c.fillStyle = g === 't' ? '#6f6f78' : '#7d6a4e';
    rr(c, px + 12, py + 14, 40, 42, 4); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = g === 't' ? '#5a5a63' : '#66553c';
    for (let i = 0; i < 4; i++) c.fillRect(px + 12 + i * 11, py + 6, 7, 10);
    c.fillStyle = '#2c2c33'; rr(c, px + 26, py + 34, 12, 22, 5); c.fill();
    c.fillStyle = '#ffd76a'; c.fillRect(px + 28, py + 20, 8, 8);
    if (g === 'g') { c.fillStyle = '#3f7fbf'; c.beginPath(); c.moveTo(px + 32, py + 2); c.lineTo(px + 46, py + 7); c.lineTo(px + 32, py + 12); c.closePath(); c.fill(); }
  } else if (g === 'a') { // ash + embers
    c.fillStyle = 'rgba(20,16,14,.5)';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(px + 10 + hash(x, y, i) * 44, py + 12 + hash(y, x, i) * 40, 7, 4, 0, 0, 7); c.fill(); }
    const glow = 0.5 + 0.5 * Math.sin(time * 3 + x * 2 + y);
    c.fillStyle = `rgba(255,${110 + glow * 60},40,${0.55 + glow * 0.4})`;
    c.beginPath(); c.arc(px + 16 + hash(x, y, 7) * 32, py + 16 + hash(y, x, 7) * 32, 2.6, 0, 7); c.fill();
  }
}

// One hand-drawn figure per class/kind: silhouette first, trim second.
export function drawUnit(c, u, cx, cy, s = 1, time = 0) {
  const bob = Math.sin(time * 3 + u.x * 1.7 + u.y) * 1.6 * s;
  cy += bob;
  c.save(); c.translate(cx, cy); c.scale(s, s);
  // shadow + team ring
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 22, 17, 6, 0, 0, 7); c.fill();
  c.strokeStyle = u.side === 'hero' ? '#57b6ff' : '#ff5c47'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(0, 21, 17, 6.5, 0, 0, 7); c.stroke();
  const col = u.flash > 0.4 ? '#ffffff' : u.color;
  const kind = u.side === 'hero' ? u.id : u.kind;
  if (kind === 'hound') { // four-legged ember hound
    c.fillStyle = col; rr(c, -17, -2, 32, 15, 7); c.fill();
    c.beginPath(); c.arc(16, -6, 9, 0, 7); c.fill();
    c.beginPath(); c.moveTo(10, -13); c.lineTo(13, -22); c.lineTo(17, -13); c.closePath(); c.fill();
    c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(-16, 2); c.quadraticCurveTo(-26, -6, -24, -16); c.stroke();
    c.fillStyle = '#3a2a1c'; [-11, 8].forEach(lx => c.fillRect(lx, 10, 5, 12));
    c.fillStyle = u.trim; c.beginPath(); c.arc(19, -8, 2.4, 0, 7); c.fill();
    c.fillStyle = '#ff8a3c'; c.beginPath(); c.moveTo(-4, -4); c.lineTo(2, -14); c.lineTo(7, -4); c.closePath(); c.fill();
    c.restore(); return;
  }
  // cloak / body
  c.fillStyle = col;
  c.beginPath(); c.moveTo(-13, 22); c.quadraticCurveTo(-15, -6, -7, -12);
  c.lineTo(7, -12); c.quadraticCurveTo(15, -6, 13, 22); c.closePath(); c.fill();
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(-13, 12, 26, 4);
  // head + skin
  c.fillStyle = u.side === 'hero' ? '#f0c297' : '#c9a184';
  c.beginPath(); c.arc(0, -19, 8.5, 0, 7); c.fill();
  c.fillStyle = '#26221f'; c.beginPath(); c.arc(-3, -20, 1.4, 0, 7); c.arc(3, -20, 1.4, 0, 7); c.fill();
  const trim = u.trim;
  if (kind === 'rowan' || kind === 'brute' || kind === 'captain') {
    // helm with crest, big shield, sword / axe
    c.fillStyle = kind === 'rowan' ? '#c8ccd4' : '#4a4048';
    c.beginPath(); c.arc(0, -21, 9.5, Math.PI, 0); c.fill(); c.fillRect(-9.5, -22, 19, 4);
    c.fillStyle = trim; c.fillRect(-2, -36, 4, 9);
    c.fillStyle = kind === 'rowan' ? '#2f639c' : '#5c3434';
    c.beginPath(); c.moveTo(-24, -12); c.lineTo(-10, -12); c.lineTo(-10, 8); c.quadraticCurveTo(-17, 18, -24, 8); c.closePath(); c.fill();
    c.strokeStyle = trim; c.lineWidth = 2.4; c.stroke();
    c.fillStyle = trim; c.beginPath(); c.arc(-17, -1, 3.6, 0, 7); c.fill();
    c.strokeStyle = '#dfe6ee'; c.lineWidth = 3.4;
    c.beginPath(); c.moveTo(13, 6); c.lineTo(25, -16); c.stroke();
    c.strokeStyle = '#7d5c33'; c.lineWidth = 3; c.beginPath(); c.moveTo(10, 10); c.lineTo(15, 3); c.stroke();
    if (kind === 'captain') { c.fillStyle = '#ff7a5c'; c.beginPath(); c.moveTo(-14, -30); c.lineTo(-22, -40); c.lineTo(-8, -34); c.closePath(); c.moveTo(14, -30); c.lineTo(22, -40); c.lineTo(8, -34); c.closePath(); c.fill(); }
  } else if (kind === 'wren' || kind === 'crossbow') {
    c.fillStyle = col; c.beginPath(); c.arc(0, -20, 10, Math.PI * 0.95, Math.PI * 2.05); c.lineTo(9, -14); c.lineTo(-9, -14); c.closePath(); c.fill(); // hood
    c.strokeStyle = '#7d5c33'; c.lineWidth = 3.4;
    c.beginPath(); c.arc(14, -4, 17, -1.25, 1.25); c.stroke();
    c.strokeStyle = '#e8e2d0'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(14 + 17 * Math.cos(-1.25), -4 + 17 * Math.sin(-1.25));
    c.lineTo(14 + 17 * Math.cos(1.25), -4 + 17 * Math.sin(1.25)); c.stroke();
    c.strokeStyle = '#dfe6ee'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(2, -4); c.lineTo(30, -4); c.stroke();
    c.fillStyle = trim; c.fillRect(-12, -8, 5, 14); // quiver strap
  } else if (kind === 'mira' || kind === 'warlock') {
    c.fillStyle = col; // tall pointed hat
    c.beginPath(); c.moveTo(-13, -24); c.lineTo(13, -24); c.lineTo(3, -50); c.quadraticCurveTo(-2, -40, -6, -34); c.closePath(); c.fill();
    c.fillStyle = trim; c.fillRect(-13, -26, 26, 4);
    c.strokeStyle = '#5d4126'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(14, 20); c.lineTo(18, -26); c.stroke();
    const glow = 0.6 + 0.4 * Math.sin(time * 5 + u.x);
    c.fillStyle = kind === 'mira' ? `rgba(255,150,60,${glow})` : `rgba(190,130,255,${glow})`;
    c.beginPath(); c.arc(18, -30, 6, 0, 7); c.fill();
    c.fillStyle = '#fff2d8'; c.beginPath(); c.arc(18, -30, 2.6, 0, 7); c.fill();
  } else if (kind === 'tomas') {
    c.fillStyle = '#f2c14e'; c.beginPath(); c.arc(0, -27, 11, Math.PI, 0); c.fill(); // mitre band
    c.fillRect(-11, -28, 22, 4);
    c.strokeStyle = '#8a6a2a'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(15, 20); c.lineTo(15, -22); c.stroke();
    c.strokeStyle = '#f2c14e'; c.lineWidth = 3.6;
    c.beginPath(); c.moveTo(15, -30); c.lineTo(15, -16); c.moveTo(9, -24); c.lineTo(21, -24); c.stroke();
    c.fillStyle = '#b5542d'; c.fillRect(-4, -8, 8, 16); c.fillStyle = '#f2c14e'; c.fillRect(-1.5, -5, 3, 10); c.fillRect(-4, -2.5, 8, 3);
  } else if (kind === 'sable') {
    c.fillStyle = '#232a33'; c.beginPath(); c.arc(0, -20, 10, Math.PI * 0.9, Math.PI * 2.1); c.lineTo(8, -12); c.lineTo(-8, -12); c.closePath(); c.fill();
    c.fillStyle = '#9fd8e8'; c.fillRect(-8, -22, 16, 3.4); // eye slit glow
    c.strokeStyle = '#dfe6ee'; c.lineWidth = 2.8;
    c.beginPath(); c.moveTo(12, 8); c.lineTo(26, -2); c.stroke();
    c.beginPath(); c.moveTo(-12, 8); c.lineTo(-24, 0); c.stroke();
    if (u.vanished) { c.fillStyle = 'rgba(159,216,232,.35)'; c.beginPath(); c.arc(0, -6, 24, 0, 7); c.fill(); }
  } else if (kind === 'pavel' || kind === 'spear') {
    c.fillStyle = kind === 'pavel' ? '#c8ccd4' : '#6b5a48';
    c.beginPath(); c.arc(0, -21, 9.5, Math.PI, 0); c.fill(); c.fillRect(-9.5, -22, 19, 4);
    c.fillStyle = trim; c.beginPath(); c.moveTo(0, -31); c.quadraticCurveTo(12, -34, 14, -24); c.quadraticCurveTo(6, -27, 0, -26); c.closePath(); c.fill();
    c.strokeStyle = '#7d5c33'; c.lineWidth = 3.6; c.beginPath(); c.moveTo(16, 22); c.lineTo(20, -38); c.stroke();
    c.fillStyle = '#dfe6ee'; c.beginPath(); c.moveTo(17, -36); c.lineTo(21, -50); c.lineTo(24, -35); c.closePath(); c.fill();
    c.fillStyle = trim; c.beginPath(); c.moveTo(19, -34); c.lineTo(30, -28); c.lineTo(19, -22); c.closePath(); c.fill(); // pennant
  }
  c.restore();
}

function drawHp(c, u, px, py) {
  const w = 46, x = px + (TILE - w) / 2, y = py + TILE - 11;
  c.fillStyle = 'rgba(10,12,10,.75)'; rr(c, x - 1, y - 1, w + 2, 9, 3); c.fill();
  const frac = Math.max(0, u.hp / u.maxHp);
  c.fillStyle = frac > 0.5 ? '#6fce62' : frac > 0.28 ? '#f2c14e' : '#ff5c47';
  if (u.side === 'foe' && frac > 0.5) c.fillStyle = '#e86a5c';
  rr(c, x, y, w * frac, 7, 3); c.fill();
  text(c, String(u.hp), px + TILE / 2, y + 3.5, 10, '#ffffff', 'center');
}

function drawTopBar(c, st) {
  const grad = c.createLinearGradient(0, 0, 0, 86);
  grad.addColorStop(0, '#22304a'); grad.addColorStop(1, '#16213a');
  c.fillStyle = grad; c.fillRect(0, 0, W, 86);
  c.fillStyle = '#f2c14e'; c.fillRect(0, 84, W, 2);
  text(c, 'BANNERFALL', 24, 28, 27, '#ffe9b0');
  text(c, 'of the Ashen Vale — turn-based tactics', 24, 56, 14, '#a9bdd8', 'left', 'normal');
  text(c, mapOf(st).title, 24, 76, 13, '#ffd76a');
  // Turn order: fastest acts first, chips dim once a unit has acted.
  text(c, 'TURN ORDER - fastest first', 430, 18, 12, '#8fa8c8');
  const order = turnOrder(st);
  order.forEach((u, i) => {
    const step = Math.min(46, 545 / Math.max(1, order.length));
    const x = 442 + i * step, y = 52;
    c.globalAlpha = u.acted ? 0.38 : 1;
    c.fillStyle = u.side === 'hero' ? '#2c4a73' : '#5c2e2e';
    c.beginPath(); c.arc(x, y, Math.min(19, step / 2 - 2), 0, 7); c.fill();
    c.strokeStyle = st.selectedId === u.id ? '#ffd76a' : u.side === 'hero' ? '#57b6ff' : '#ff5c47';
    c.lineWidth = st.selectedId === u.id ? 3.4 : 2; c.stroke();
    drawUnit(c, u, x, y + 6, 0.42, st.time);
    text(c, u.name[0], x + 13, y - 13, 11, '#ffffff', 'center');
    c.globalAlpha = 1;
    if (i < order.length - 1 && step >= 40) text(c, '>', x + step / 2, y, 16, '#5f789c', 'center');
  });
  const phase = st.phase === 'player' ? `ROUND ${st.round} · YOUR MOVE` :
    st.phase === 'enemy' ? `ROUND ${st.round} · ENEMY PHASE` : 'BATTLE OVER';
  text(c, phase, W - 24, 28, 19, st.phase === 'player' ? '#9fe8a8' : '#ff9a7a', 'right');
  text(c, `Heroes ${heroes(st).length}/6 · Foes ${foes(st).length} · Score ${st.score}`, W - 24, 56, 15, '#d8e4f2', 'right', 'normal');
  text(c, 'Click hero → blue tile moves → red foe strikes', W - 24, 76, 12.5, '#8fa8c8', 'right', 'normal');
}

function drawPanel(c, st) {
  c.fillStyle = '#1b2740'; rr(c, PANEL_X, BOARD_Y, W - PANEL_X - 24, ROWS * TILE, 12); c.fill();
  c.strokeStyle = '#33476b'; c.lineWidth = 2; c.stroke();
  const x = PANEL_X + 16, w = W - PANEL_X - 56;
  text(c, 'OBJECTIVE', x, BOARD_Y + 22, 13, '#8fa8c8');
  let y = wrap(c, mapOf(st).objective, x, BOARD_Y + 44, w, 15.5, '#ffe9b0', 20);
  const sel = st.selectedId ? byId(st, st.selectedId) : null;
  const hoverUnit = st.hover ? unitAt(st, st.hover.x, st.hover.y) : null;
  const focus = sel || hoverUnit;
  y += 6;
  if (focus) {
    c.fillStyle = focus.side === 'hero' ? '#24365a' : '#4a2c33'; rr(c, x, y, w, 128, 10); c.fill();
    drawUnit(c, focus, x + 42, y + 58, 1.15, st.time);
    text(c, `${focus.name}`, x + 84, y + 24, 22, '#ffffff');
    text(c, focus.cls + (focus.side === 'foe' ? ' · Ashen Host' : ''), x + 84, y + 48, 14, '#a9bdd8', 'left', 'normal');
    const [lo, hi] = attackRange(st, focus);
    text(c, `HP ${focus.hp}/${focus.maxHp}   ATK ${focus.atk}   DEF ${defenceOf(st, focus)}`, x + 84, y + 74, 15.5, '#d8e4f2');
    text(c, `MOVE ${focus.move}   RANGE ${lo}–${hi}   SPEED ${focus.spd}`, x + 84, y + 96, 15.5, '#d8e4f2');
    if (focus.side === 'hero') {
      text(c, `★ ${focus.ability}${focus.cooldown ? ` (ready in ${focus.cooldown})` : ''}`, x + 84, y + 118, 13.5, '#ffd76a');
    } else {
      text(c, 'Red tiles = where it can strike from here.', x + 84, y + 118, 13, '#ff9a7a', 'left', 'normal');
    }
    y += 140;
  } else {
    c.fillStyle = '#24365a'; rr(c, x, y, w, 128, 10); c.fill();
    wrap(c, 'Select a hero. Blue tiles are movement, red tiles are strike range, gold tiles are the special ability. Hover any foe to see its reach; hover a target for the damage forecast.', x + 14, y + 26, w - 28, 15, '#d8e4f2', 21);
    y += 140;
  }
  // Damage forecast box — the decision the whole game turns on.
  const fv = st.forecastView;
  c.fillStyle = fv ? '#3a2c1c' : '#202f4e'; rr(c, x, y, w, 96, 10); c.fill();
  c.strokeStyle = fv ? '#f2c14e' : '#33476b'; c.lineWidth = 1.6; c.stroke();
  text(c, 'DAMAGE FORECAST', x + 14, y + 20, 13, fv ? '#ffd76a' : '#8fa8c8');
  if (fv) {
    text(c, `${fv.attacker.name} → ${fv.defender.name}:  ${fv.f.dmg} dmg${fv.f.kills ? '  - LETHAL!' : ''}`, x + 14, y + 46, 17, '#ffffff');
    text(c, fv.f.counter ? `Counter: ${fv.f.counter} dmg back` : 'No counterattack possible', x + 14, y + 70, 14.5, fv.f.counter ? '#ff9a7a' : '#9fe8a8', 'left', 'normal');
    if (fv.f.flank) text(c, 'Flanking ally: +2 dmg', x + w - 14, y + 70, 13.5, '#ffd76a', 'right');
    if (fv.f.charge) text(c, 'Full charge: +7', x + w - 14, y + 46, 13.5, '#ffd76a', 'right');
  } else if (st.hover) {
    const t = terrainAt(st, st.hover.x, st.hover.y);
    text(c, `${t.name} — ${t.note}`, x + 14, y + 46, 15, '#d8e4f2', 'left', 'normal');
    text(c, 'Hover a foe in range to preview the trade.', x + 14, y + 70, 13.5, '#8fa8c8', 'left', 'normal');
  } else {
    text(c, 'No target hovered.', x + 14, y + 52, 15, '#8fa8c8', 'left', 'normal');
  }
  // Buttons
  for (const [name, b] of Object.entries(BTN)) {
    const disabled = name !== 'end' && (!sel || sel.acted || (name === 'ability' && sel.cooldown > 0));
    const active = name === 'ability' && st.mode === 'ability';
    c.fillStyle = disabled ? '#2a3854' : active ? '#8a6a1c' : name === 'end' ? '#2e7d4f' : '#33507f';
    rr(c, b.x, b.y, b.w, b.h, 10); c.fill();
    c.strokeStyle = active ? '#ffd76a' : 'rgba(255,255,255,.25)'; c.lineWidth = active ? 2.6 : 1.4; c.stroke();
    text(c, name === 'ability' && sel ? `★ ${sel.ability.toUpperCase()} [Q]` : b.label,
      b.x + b.w / 2, b.y + b.h / 2, name === 'end' ? 19 : 15.5,
      disabled ? '#7186a8' : '#ffffff', 'center');
  }
  // Battle log
  text(c, 'BATTLE LOG', x, 596, 12.5, '#8fa8c8');
  st.log.slice(0, 4).forEach((line, i) => {
    text(c, '· ' + (line.length > 58 ? line.slice(0, 57) + '…' : line), x, 618 + i * 19, 13,
      i === 0 ? '#ffe9b0' : '#a9bdd8', 'left', i === 0 ? 'bold' : 'normal');
  });
}

export function draw(c, st) {
  c.fillStyle = '#101827'; c.fillRect(0, 0, W, H);
  const shX = st.shake > 0 ? (Math.random() - 0.5) * 10 * st.shake : 0;
  const shY = st.shake > 0 ? (Math.random() - 0.5) * 8 * st.shake : 0;
  c.save(); c.translate(shX, shY);
  drawTopBar(c, st);
  // Board frame + terrain
  c.fillStyle = '#0c1424'; rr(c, BOARD_X - 6, BOARD_Y - 6, COLS * TILE + 12, ROWS * TILE + 12, 10); c.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++)
    drawTerrain(c, st, x, y, BOARD_X + x * TILE, BOARD_Y + y * TILE, st.time);
  // Highlights
  const sel = st.selectedId ? byId(st, st.selectedId) : null;
  const hoverUnit = st.hover ? unitAt(st, st.hover.x, st.hover.y) : null;
  const tileFill = (x, y, fill, stroke) => {
    c.fillStyle = fill; c.fillRect(BOARD_X + x * TILE + 1, BOARD_Y + y * TILE + 1, TILE - 2, TILE - 2);
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.strokeRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4); }
  };
  if (sel && sel.alive && !sel.acted && st.phase === 'player') {
    if (st.mode === 'ability') {
      for (const t of abilityTiles(st, sel)) tileFill(t.x, t.y, 'rgba(255,200,60,.38)', 'rgba(255,215,106,.9)');
    } else {
      if (!sel.hasMoved) for (const k of reachable(st, sel).tiles.keys()) {
        const [x, y] = k.split(',').map(Number);
        tileFill(x, y, 'rgba(70,150,255,.34)', 'rgba(140,200,255,.75)');
      }
      for (const t of threatTiles(st, sel)) {
        const occ = unitAt(st, t.x, t.y);
        if (occ && occ.side === 'foe') tileFill(t.x, t.y, 'rgba(255,70,50,.45)', '#ff7a5c');
        else if (sel.hasMoved) tileFill(t.x, t.y, 'rgba(255,70,50,.16)', null);
      }
    }
  } else if (hoverUnit && hoverUnit.side === 'foe') {
    for (const t of threatTiles(st, hoverUnit)) tileFill(t.x, t.y, 'rgba(255,70,50,.22)', null);
  }
  // Grid lines
  c.strokeStyle = 'rgba(20,30,20,.28)'; c.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) { c.beginPath(); c.moveTo(BOARD_X + x * TILE, BOARD_Y); c.lineTo(BOARD_X + x * TILE, BOARD_Y + ROWS * TILE); c.stroke(); }
  for (let y = 0; y <= ROWS; y++) { c.beginPath(); c.moveTo(BOARD_X, BOARD_Y + y * TILE); c.lineTo(BOARD_X + COLS * TILE, BOARD_Y + y * TILE); c.stroke(); }
  // Units (painter order by row)
  const sorted = [...st.units].filter(u => u.alive).sort((a, b) => a.animY - b.animY);
  for (const u of sorted) {
    const px = BOARD_X + u.animX * TILE, py = BOARD_Y + u.animY * TILE;
    if (st.selectedId === u.id) {
      const pulse = 0.6 + 0.4 * Math.sin(st.time * 6);
      c.strokeStyle = `rgba(255,215,106,${pulse})`; c.lineWidth = 3.4;
      rr(c, px + 3, py + 3, TILE - 6, TILE - 6, 8); c.stroke();
    }
    c.globalAlpha = u.acted && u.side === 'hero' ? 0.55 : 1;
    drawUnit(c, u, px + TILE / 2, py + TILE / 2 - 2, 0.92, st.time);
    c.globalAlpha = 1;
    drawHp(c, u, px, py);
    if (u.acted && u.side === 'hero') text(c, '✓', px + TILE - 11, py + 12, 16, '#9fe8a8', 'center');
    if (u.guard > 0) text(c, 'S', px + 12, py + 12, 14, '#ffd76a', 'center');
    if (u.cooldown === 0 && u.side === 'hero' && !u.acted) text(c, '★', px + 12, py + 12, 14, '#ffd76a', 'center');
  }
  // Hover cursor
  if (st.hover && st.phase === 'player') {
    c.strokeStyle = '#ffffff'; c.lineWidth = 2.6;
    rr(c, BOARD_X + st.hover.x * TILE + 2, BOARD_Y + st.hover.y * TILE + 2, TILE - 4, TILE - 4, 7); c.stroke();
  }
  // Effects
  for (const fx of st.fx) {
    const px = BOARD_X + fx.x * TILE + 32, py = BOARD_Y + fx.y * TILE + 30;
    if (fx.kind === 'strike') {
      const tx = BOARD_X + fx.tx * TILE + 32, ty = BOARD_Y + fx.ty * TILE + 30;
      const p = Math.min(1, Math.max(0, (fx.t - (fx.delay || 0)) / 0.32));
      if (p <= 0) continue;
      const x = px + (tx - px) * p, y = py + (ty - py) * p - Math.sin(p * Math.PI) * (fx.ranged ? 46 : 8);
      c.strokeStyle = fx.color; c.lineWidth = 3.4;
      c.beginPath(); c.moveTo(x - (tx - px) * 0.06, y - (ty - py) * 0.06 + 4); c.lineTo(x, y); c.stroke();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill();
      if (p >= 1) { c.strokeStyle = 'rgba(255,220,120,.9)'; c.lineWidth = 3;
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + fx.t * 4;
          c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + Math.cos(a) * 20, ty + Math.sin(a) * 20); c.stroke(); } }
    } else if (fx.kind === 'blast') {
      const r = 20 + fx.t * 130;
      c.fillStyle = fx.color + '55'; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill();
      c.strokeStyle = fx.color; c.lineWidth = 4; c.beginPath(); c.arc(px, py, r, 0, 7); c.stroke();
      for (let i = 0; i < 10; i++) { const a = i * 2.4 + fx.t * 3;
        c.fillStyle = '#ffd76a'; c.beginPath(); c.arc(px + Math.cos(a) * r * 0.8, py + Math.sin(a) * r * 0.8, 3.4, 0, 7); c.fill(); }
    } else if (fx.kind === 'ring' || fx.kind === 'burst') {
      const r = 12 + fx.t * 90;
      c.strokeStyle = fx.color; c.globalAlpha = Math.max(0, 1 - fx.t * 1.6); c.lineWidth = 4;
      c.beginPath(); c.ellipse(px, py + 16, r, r * 0.38, 0, 0, 7); c.stroke(); c.globalAlpha = 1;
    }
  }
  // Floating damage numbers
  for (const f of st.floaters) {
    const px = BOARD_X + f.x * TILE + 32, py = BOARD_Y + f.y * TILE + 8 - f.t * 44;
    c.globalAlpha = Math.max(0, 1 - f.t * 0.9);
    c.font = `bold 24px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.strokeStyle = 'rgba(0,0,0,.75)'; c.lineWidth = 4; c.strokeText(f.text, px, py);
    c.fillStyle = f.color; c.fillText(f.text, px, py);
    c.globalAlpha = 1;
  }
  drawPanel(c, st);
  // Bottom help strip
  text(c, 'Mouse: select / move / attack · Arrows+Enter: keyboard cursor · Q ability · W wait · SPACE end turn · H help · M mute · R restart',
    BOARD_X, H - 22, 13.5, '#7186a8', 'left', 'normal');
  // Phase / victory banner
  if (st.banner && st.banner.t < (st.banner.small ? 1.5 : 999)) {
    const a = st.banner.small ? Math.min(1, st.banner.t * 4, (1.5 - st.banner.t) * 3) : 1;
    c.globalAlpha = Math.max(0, a);
    const bw = 620, bh = st.banner.small ? 84 : 150, bx = (W - bw) / 2, by = st.banner.small ? 250 : 230;
    c.fillStyle = 'rgba(14,20,36,.92)'; rr(c, bx, by, bw, bh, 16); c.fill();
    c.strokeStyle = '#f2c14e'; c.lineWidth = 2.6; c.stroke();
    text(c, st.banner.text, W / 2, by + (st.banner.small ? 32 : 48), st.banner.small ? 34 : 44, '#ffe9b0', 'center');
    wrap(c, st.banner.sub, bx + 40, by + (st.banner.small ? 62 : 92), bw - 80, 15.5, '#d8e4f2', 21);
    c.globalAlpha = 1;
  }
  if (st.screen === 'title') drawTitle(c, st);
  if (st.screen === 'help') drawHelp(c);
  c.restore();
}

function drawTitle(c, st) {
  c.fillStyle = 'rgba(10,15,28,.78)'; c.fillRect(0, 0, W, H);
  text(c, 'BANNERFALL', W / 2, 150, 72, '#ffe9b0', 'center');
  text(c, 'of the Ashen Vale', W / 2, 205, 34, '#ffd76a', 'center', 'normal');
  text(c, 'A three-battle turn-based tactics campaign. Six heroes. One banner. No mercy from the pines.', W / 2, 262, 18, '#d8e4f2', 'center', 'normal');
  const lines = [
    'Click a hero — blue tiles move, red foes can be struck, gold is the special ability.',
    'Hover a target to see the exact damage forecast and counterattack before you commit.',
    'Forest, hills, towers and gatehouses grant defence. Rivers block; bridges funnel.',
    '★  Every hero has a signature ability: Shield Wall, Arrow Volley, Cinderburst, Dawn Mend, Vanish, Full Charge.',
    'Rowan the Banner Knight must survive. Clear each map to march to the next.',
  ];
  lines.forEach((l, i) => text(c, l, W / 2, 322 + i * 36, 17.5, '#c8d6ea', 'center', 'normal'));
  const pulse = 0.75 + 0.25 * Math.sin(st.time * 4);
  c.globalAlpha = pulse;
  text(c, 'CLICK OR PRESS ENTER TO BEGIN', W / 2, 560, 28, '#9fe8a8', 'center');
  c.globalAlpha = 1;
  text(c, 'Keyboard + mouse · works fully offline · H for help', W / 2, 606, 14, '#7186a8', 'center', 'normal');
}

function drawHelp(c) {
  c.fillStyle = 'rgba(10,15,28,.9)'; c.fillRect(0, 0, W, H);
  text(c, 'HOW TO COMMAND', W / 2, 92, 40, '#ffe9b0', 'center');
  const rows = [
    ['Click hero / TAB', 'Select a hero (TAB cycles un-acted heroes)'],
    ['Click blue tile', 'Move there — terrain costs movement (forest/hill 2, river blocked)'],
    ['Click red foe', 'Attack. Hover first for the damage forecast + counterattack'],
    ['Q / ★ button', 'Special ability, then click a gold tile (3-round cooldown)'],
    ['W', 'Wait — end this hero\'s activation'],
    ['SPACE / END TURN', 'Hand over to the Ashen Host AI'],
    ['Arrow keys + Enter', 'Move the white cursor and confirm without a mouse'],
    ['ESC', 'Cancel ability targeting / deselect'],
    ['R · M · H', 'Restart battle · mute · this help'],
    ['Flanking', 'Attack a foe an ally also stands beside: +2 damage'],
    ['Terrain', 'Pinewood +2 DEF · Hill/Tower +DEF and +1 bow/spell range · Gatehouse heals'],
  ];
  rows.forEach(([k, v], i) => {
    text(c, k, 300, 152 + i * 40, 17, '#ffd76a', 'right');
    text(c, v, 330, 152 + i * 40, 17, '#d8e4f2', 'left', 'normal');
  });
  text(c, 'Press H or click to return to battle', W / 2, 640, 16, '#9fe8a8', 'center');
}
