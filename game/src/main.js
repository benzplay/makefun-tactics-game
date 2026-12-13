// Input, animation loop and phase flow. Logic lives in state.js.
import { W, H, COLS, ROWS, TILE, BOARD_X, BOARD_Y } from './config.js';
import { newCampaign, loadMap, byId, unitAt, heroes, reachable, canHit, forecast,
  attack, useAbility, abilityTiles, moveUnit, endPlayerPhase, say } from './state.js';
import { draw, BTN } from './render.js';
import { stageShot } from './shots.js';
import { sfx, toggleMute } from './audio.js';
import { key } from './rng.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const st = newCampaign(seed);
st.screen = 'title';
loadMap(st, 0);
st.banner = null;
if (params.get('shot')) stageShot(st, params.get('shot'));

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let last = performance.now();

function selected() { return st.selectedId ? byId(st, st.selectedId) : null; }

function updateForecast() {
  st.forecastView = null;
  const sel = selected();
  if (!sel || sel.acted || !st.hover || st.mode !== 'move') return;
  const target = unitAt(st, st.hover.x, st.hover.y);
  if (target && target.side === 'foe' && canHit(st, sel, target))
    st.forecastView = { attacker: sel, defender: target, f: forecast(st, sel, target) };
}

function afterAction(u) {
  if (st.phase !== 'player') { st.selectedId = null; return; }
  if (u.acted) {
    st.selectedId = null; st.mode = 'move';
    const next = heroes(st).find(h => !h.acted);
    if (!next) say(st, 'All heroes have acted — press SPACE to end the turn.');
  }
  updateForecast();
}

function doAttack(sel, target) {
  const before = target.alive;
  attack(st, sel, target);
  if (Math.abs(sel.x - target.x) + Math.abs(sel.y - target.y) > 1) sfx.shoot(); else sfx.strike();
  if (before && !target.alive) sfx.fall();
  if (st.phase === 'campaign' || st.phase === 'won') sfx.victory();
  if (st.phase === 'lost') sfx.defeat();
  afterAction(sel);
}

function doAbility(sel, x, y) {
  const tiles = abilityTiles(st, sel);
  if (!tiles.some(t => t.x === x && t.y === y)) return false;
  const wasActed = sel.acted;
  if (!useAbility(st, sel, x, y)) return false;
  st.mode = 'move';
  if (sel.id === 'tomas') sfx.heal();
  else if (sel.id === 'mira' || sel.id === 'wren') { sfx.magic(); sfx.strike(); }
  else sfx.horn();
  if (st.phase === 'campaign' || st.phase === 'won') sfx.victory();
  if (!wasActed) afterAction(sel);
  return true;
}

function endTurn() {
  if (st.phase !== 'player' || st.screen !== 'battle') return;
  sfx.horn();
  const hpBefore = new Map(heroes(st).map(h => [h.id, h.hp]));
  endPlayerPhase(st);
  const hurtHero = heroes(st).some(h => h.hp < (hpBefore.get(h.id) ?? h.hp));
  if (hurtHero) setTimeout(() => sfx.strike(), 350);
  if (st.phase === 'lost') sfx.defeat();
  updateForecast();
}

function clickTile(x, y) {
  if (st.phase !== 'player') return;
  const clicked = unitAt(st, x, y);
  const sel = selected();
  if (sel && !sel.acted && st.mode === 'ability') {
    if (doAbility(sel, x, y)) return;
    st.mode = 'move';
  }
  if (clicked && clicked.side === 'hero' && !clicked.acted) {
    st.selectedId = clicked.id; st.mode = 'move'; sfx.select(); updateForecast(); return;
  }
  if (!sel || sel.acted) return;
  if (clicked && clicked.side === 'foe' && canHit(st, sel, clicked)) { doAttack(sel, clicked); return; }
  if (!sel.hasMoved && !clicked) {
    const reach = reachable(st, sel);
    if (reach.tiles.has(key(x, y)) && (x !== sel.x || y !== sel.y)) {
      moveUnit(st, sel, x, y); sfx.move(); updateForecast(); return;
    }
  }
  if (x === sel.x && y === sel.y) { sel.acted = true; say(st, `${sel.name} waits, watching the field.`); afterAction(sel); }
}

function tileFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * (W / r.width);
  const my = (e.clientY - r.top) * (H / r.height);
  return { mx, my,
    x: Math.floor((mx - BOARD_X) / TILE), y: Math.floor((my - BOARD_Y) / TILE) };
}
const inBtn = (b, mx, my) => mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h;

canvas.addEventListener('mousemove', (e) => {
  const { x, y } = tileFromEvent(e);
  st.hover = (x >= 0 && y >= 0 && x < COLS && y < ROWS) ? { x, y } : null;
  updateForecast();
});
canvas.addEventListener('click', (e) => {
  if (st.screen === 'title') { st.screen = 'battle'; st.banner = { text: 'ROUND 1', sub: 'Your move, commander. Blue = move, red = strike range.', t: 0, small: true }; sfx.horn(); return; }
  if (st.screen === 'help') { st.screen = 'battle'; return; }
  const { mx, my, x, y } = tileFromEvent(e);
  if (inBtn(BTN.end, mx, my)) { endTurn(); return; }
  const sel = selected();
  if (inBtn(BTN.ability, mx, my) && sel && !sel.acted && sel.cooldown === 0) {
    if (sel.id === 'rowan' || sel.id === 'sable' || sel.id === 'pavel') doAbility(sel, sel.x, sel.y);
    else { st.mode = st.mode === 'ability' ? 'move' : 'ability'; sfx.select(); }
    return;
  }
  if (inBtn(BTN.wait, mx, my) && sel && !sel.acted) {
    sel.acted = true; say(st, `${sel.name} waits, watching the field.`); afterAction(sel); return;
  }
  if (x >= 0 && y >= 0 && x < COLS && y < ROWS) { st.hover = { x, y }; clickTile(x, y); }
});

function restart() {
  const keepScore = 0;
  const fresh = newCampaign(seed);
  Object.assign(st, fresh, { screen: 'battle', score: keepScore });
  loadMap(st, 0);
  st.banner = { text: 'ROUND 1', sub: 'Your move, commander. Blue = move, red = strike range.', t: 0, small: true };
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (st.screen === 'title' && (k === 'enter' || k === ' ')) {
    st.screen = 'battle'; st.banner = { text: 'ROUND 1', sub: 'Your move, commander.', t: 0, small: true }; sfx.horn(); return;
  }
  if (k === 'h') { st.screen = st.screen === 'help' ? 'battle' : 'help'; return; }
  if (k === 'm') { say(st, toggleMute() ? 'Sound off.' : 'Sound on.'); return; }
  if (k === 'r') { restart(); return; }
  if (st.phase === 'won' && k === 'enter') {
    loadMap(st, st.mapIndex + 1); sfx.horn(); return;
  }
  if (st.screen !== 'battle' || st.phase !== 'player') return;
  if (k === ' ' || k === 'e') { e.preventDefault(); endTurn(); return; }
  if (k === 'tab') {
    e.preventDefault();
    const ready = heroes(st).filter(h => !h.acted);
    if (ready.length) {
      const i = ready.findIndex(h => h.id === st.selectedId);
      const next = ready[(i + 1) % ready.length];
      st.selectedId = next.id; st.mode = 'move';
      st.hover = { x: next.x, y: next.y }; sfx.select(); updateForecast();
    }
    return;
  }
  const sel = selected();
  if (k === 'q' && sel && !sel.acted && sel.cooldown === 0) {
    if (sel.id === 'rowan' || sel.id === 'sable' || sel.id === 'pavel') doAbility(sel, sel.x, sel.y);
    else st.mode = st.mode === 'ability' ? 'move' : 'ability';
    return;
  }
  if (k === 'w' && sel && !sel.acted) { sel.acted = true; say(st, `${sel.name} waits.`); afterAction(sel); return; }
  if (k === 'escape') { st.mode = 'move'; st.selectedId = null; updateForecast(); return; }
  // Keyboard cursor: arrows move the white cursor, Enter confirms.
  const cur = st.hover || { x: 0, y: 0 };
  if (k === 'arrowleft') st.hover = { x: Math.max(0, cur.x - 1), y: cur.y };
  else if (k === 'arrowright') st.hover = { x: Math.min(COLS - 1, cur.x + 1), y: cur.y };
  else if (k === 'arrowup') st.hover = { x: cur.x, y: Math.max(0, cur.y - 1) };
  else if (k === 'arrowdown') st.hover = { x: cur.x, y: Math.min(ROWS - 1, cur.y + 1) };
  else if (k === 'enter' && st.hover) clickTile(st.hover.x, st.hover.y);
  else return;
  e.preventDefault(); updateForecast();
});

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  st.time += dt;
  if (st.banner) st.banner.t += dt;
  st.shake = Math.max(0, st.shake - dt * 1.4);
  for (const u of st.units) {
    u.animX += (u.x - u.animX) * Math.min(1, dt * 7);
    u.animY += (u.y - u.animY) * Math.min(1, dt * 7);
    u.flash = Math.max(0, u.flash - dt * 3);
  }
  st.fx = st.fx.filter(fx => (fx.t += dt) < 0.85);
  st.floaters = st.floaters.filter(f => (f.t += dt) < 1.15);
  draw(ctx, st);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
