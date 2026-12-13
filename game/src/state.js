// Pure battle logic — no DOM, so it can be simulated headlessly in Node.
import { COLS, ROWS, TERRAIN, HEROES, FOES, MAPS, foeName } from './config.js';
import { makeRng, clamp, dist, key } from './rng.js';

export function newCampaign(seed = 7) {
  return {
    seed, mapIndex: 0, round: 1, phase: 'player', // player | enemy | won | lost | campaign
    units: [], log: [], selectedId: null, mode: 'move', // move | ability
    hover: null, banner: null, score: 0, kills: 0, heroesLost: 0,
    fx: [], floaters: [], shake: 0, time: 0, rng: makeRng(seed),
    carry: null, // hero hp carried between maps
  };
}

export function loadMap(st, index) {
  const map = MAPS[index];
  st.mapIndex = index; st.round = 1; st.phase = 'player'; st.mode = 'move';
  st.selectedId = null; st.fx = []; st.floaters = [];
  st.units = [];
  HEROES.forEach((h, i) => {
    const [x, y] = map.heroes[i];
    const carried = st.carry && st.carry[h.id];
    const hp = carried == null ? h.hp : Math.max(Math.ceil(h.hp / 2), Math.min(h.hp, carried + 8));
    st.units.push({ ...h, side: 'hero', x, y, maxHp: h.hp, hp, acted: false, moved: 0, hasMoved: false,
      cooldown: 0, guard: 0, vanished: false, bonus: 0, alive: true, animX: x, animY: y, flash: 0 });
  });
  map.foes.forEach(([kind, x, y], i) => {
    const f = FOES[kind];
    st.units.push({ id: 'foe' + i, kind, name: kind === 'captain' ? 'Captain Varg' : foeName(i + index * 3),
      ...f, side: 'foe', x, y, maxHp: f.hp, hp: f.hp, acted: false, moved: 0, hasMoved: false,
      cooldown: 0, guard: 0, vanished: false, bonus: 0, alive: true, animX: x, animY: y, flash: 0 });
  });
  st.log = [`${map.title} — ${map.objective}`];
  st.banner = { text: map.title, sub: map.intro, t: 0 };
  return st;
}

export const mapOf = (st) => MAPS[st.mapIndex];
export const terrainAt = (st, x, y) => TERRAIN[mapOf(st).rows[y][x]];
export const unitAt = (st, x, y) => st.units.find(u => u.alive && u.x === x && u.y === y) || null;
export const byId = (st, id) => st.units.find(u => u.id === id) || null;
export const heroes = (st) => st.units.filter(u => u.side === 'hero' && u.alive);
export const foes = (st) => st.units.filter(u => u.side === 'foe' && u.alive);
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

// Turn order bar: fastest first, heroes win ties — pure display + AI order.
export function turnOrder(st) {
  return st.units.filter(u => u.alive)
    .sort((a, b) => b.spd - a.spd || (a.side === b.side ? 0 : a.side === 'hero' ? -1 : 1));
}

function rangeBonus(st, u) {
  const t = mapOf(st).rows[u.y][u.x];
  return (t === 'h' || t === 't') && u.range[1] > 1 ? 1 : 0;
}
export function attackRange(st, u) { return [u.range[0], u.range[1] + rangeBonus(st, u)]; }
export function canHit(st, u, target) {
  const [lo, hi] = attackRange(st, u);
  const d = dist(u, target);
  return d >= lo && d <= hi;
}

// Dijkstra over terrain costs; enemies block, allies can be passed through.
export function reachable(st, u) {
  const best = new Map([[key(u.x, u.y), 0]]);
  const prev = new Map();
  const queue = [[0, u.x, u.y]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [cost, x, y] = queue.shift();
    if (cost > best.get(key(x, y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!inBoard(nx, ny)) continue;
      const occ = unitAt(st, nx, ny);
      if (occ && occ.side !== u.side) continue;
      const step = terrainAt(st, nx, ny).cost;
      if (step >= 99) continue;
      const nc = cost + step;
      if (nc > u.move) continue;
      if (nc < (best.get(key(nx, ny)) ?? 99)) {
        best.set(key(nx, ny), nc); prev.set(key(nx, ny), key(x, y));
        queue.push([nc, nx, ny]);
      }
    }
  }
  // Cannot end on an occupied tile (except own start).
  for (const k of [...best.keys()]) {
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(st, x, y);
    if (occ && occ !== u) best.delete(k);
  }
  return { tiles: best, prev };
}

export function pathTo(reach, x, y) {
  const path = [];
  let k = key(x, y);
  while (k) { const [px, py] = k.split(',').map(Number); path.unshift({ x: px, y: py }); k = reach.prev.get(k); }
  return path;
}

// Tiles a unit could strike from where it stands (red highlights).
export function threatTiles(st, u) {
  const [lo, hi] = attackRange(st, u);
  const out = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - u.x) + Math.abs(y - u.y);
    if (d >= lo && d <= hi) out.push({ x, y });
  }
  return out;
}

export function defenceOf(st, u) {
  let def = u.def + terrainAt(st, u.x, u.y).def + (u.guard > 0 ? 3 : 0);
  if (mapOf(st).rows[u.y][u.x] === 'a') def -= 1;
  return def;
}

// Damage forecast shown before the player commits: honest numbers, ±1 variance.
export function forecast(st, attacker, defender) {
  const bonus = attacker.bonus || 0;
  const charge = attacker.id === 'pavel' && attacker.moved >= 4 ? 7 : 0;
  const dmg = Math.max(1, attacker.atk + bonus + charge - defenceOf(st, defender));
  const counter = defender.alive && canHit(st, defender, attacker)
    ? Math.max(1, defender.atk - defenceOf(st, attacker)) : 0;
  const flank = st.units.some(o => o.alive && o.side === attacker.side && o !== attacker &&
    dist(o, defender) === 1);
  return { dmg: dmg + (flank ? 2 : 0), counter, flank, charge: charge > 0,
    kills: dmg + (flank ? 2 : 0) >= defender.hp };
}

function addFx(st, fx) { st.fx.push({ t: 0, ...fx }); }
function floater(st, x, y, text, color) { st.floaters.push({ x, y, text, color, t: 0 }); }
export function say(st, line) { st.log.unshift(line); st.log = st.log.slice(0, 7); }

function hurt(st, target, amount, source) {
  target.hp -= amount; target.flash = 1;
  floater(st, target.x, target.y, '-' + amount, target.side === 'hero' ? '#ff9a7a' : '#ffe27a');
  if (target.hp <= 0 && target.alive) {
    target.alive = false; target.hp = 0;
    addFx(st, { kind: 'burst', x: target.x, y: target.y, color: target.color });
    say(st, `${target.name} the ${target.cls} falls!`);
    if (target.side === 'foe') { st.kills++; st.score += target.kind === 'captain' ? 500 : 100; }
    else { st.heroesLost++; st.score = Math.max(0, st.score - 150); }
  }
  checkEnd(st);
}

export function checkEnd(st) {
  if (st.phase === 'won' || st.phase === 'lost' || st.phase === 'campaign') return;
  const rowan = byId(st, 'rowan');
  if (!rowan.alive || heroes(st).length === 0) {
    st.phase = 'lost';
    st.banner = { text: 'THE BANNER FALLS', sub: 'The vale goes quiet. Press R to try the battle again.', t: 0 };
    say(st, 'Defeat — the banner has fallen.');
  } else if (foes(st).length === 0) {
    st.score += 300 + heroes(st).reduce((s, u) => s + u.hp, 0);
    st.carry = {};
    for (const h of st.units.filter(u => u.side === 'hero')) st.carry[h.id] = h.alive ? h.hp : null;
    if (st.mapIndex >= MAPS.length - 1) {
      st.phase = 'campaign';
      st.banner = { text: 'THE VALE IS FREE!', sub: `Campaign won in ${st.round} rounds · Score ${st.score}. Press R to play again.`, t: 0 };
    } else {
      st.phase = 'won';
      st.banner = { text: 'VICTORY!', sub: 'The field is yours. Press ENTER for the next battle — heroes mend 8 HP on the march.', t: 0 };
    }
    say(st, 'Victory! Every raider is defeated.');
  }
}

// One attack with counterattack. Returns a small report for tests/animation.
export function attack(st, attacker, defender) {
  const f = forecast(st, attacker, defender);
  const variance = st.rng.int(3) - 1;
  const dmg = Math.max(1, f.dmg + variance);
  addFx(st, { kind: 'strike', x: attacker.x, y: attacker.y, tx: defender.x, ty: defender.y,
    color: attacker.trim, ranged: dist(attacker, defender) > 1 });
  say(st, `${attacker.name} hits ${defender.name} for ${dmg}${f.flank ? ' (flanked!)' : ''}${f.charge ? ' (full charge!)' : ''}.`);
  attacker.bonus = 0;
  hurt(st, defender, dmg, attacker);
  let counterDmg = 0;
  if (defender.alive && attacker.alive && canHit(st, defender, attacker)) {
    counterDmg = Math.max(1, f.counter + st.rng.int(3) - 1);
    addFx(st, { kind: 'strike', x: defender.x, y: defender.y, tx: attacker.x, ty: attacker.y,
      color: defender.trim, ranged: dist(attacker, defender) > 1, delay: 0.35 });
    say(st, `${defender.name} counters for ${counterDmg}.`);
    hurt(st, attacker, counterDmg, defender);
  }
  attacker.acted = true;
  return { dmg, counterDmg, defenderAlive: defender.alive };
}

// Special abilities — one button, six very different tricks. Cooldown 3 rounds.
export function abilityTiles(st, u) {
  const out = [];
  const push = (x, y) => { if (inBoard(x, y)) out.push({ x, y }); };
  if (u.id === 'wren') { for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++)
    if (dist(u, { x, y }) >= 2 && dist(u, { x, y }) <= 4) push(x, y); }
  else if (u.id === 'mira') { for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++)
    if (dist(u, { x, y }) >= 1 && dist(u, { x, y }) <= 3) push(x, y); }
  else if (u.id === 'tomas') { for (const a of heroes(st)) if (dist(u, a) <= 3) push(a.x, a.y); }
  else push(u.x, u.y); // rowan / sable / pavel are self or stance abilities
  return out;
}

export function useAbility(st, u, tx, ty) {
  if (u.cooldown > 0 || u.acted) return false;
  if (u.id === 'rowan') {
    u.guard = 1;
    for (const a of heroes(st)) if (dist(u, a) === 1) a.guard = 1;
    addFx(st, { kind: 'ring', x: u.x, y: u.y, color: '#ffd76a' });
    say(st, 'Rowan raises the Shield Wall — nearby allies +3 DEF.');
  } else if (u.id === 'sable') {
    u.vanished = true; u.bonus = 6;
    addFx(st, { kind: 'ring', x: u.x, y: u.y, color: '#9fd8e8' });
    say(st, 'Sable vanishes into dusk. Next strike +6.');
  } else if (u.id === 'pavel') {
    u.bonus = 4;
    addFx(st, { kind: 'ring', x: u.x, y: u.y, color: '#ffb36a' });
    say(st, 'Pavel lowers the lance — next hit +4, more after a long ride.');
    u.cooldown = 3; return true; // stance: still gets to move and attack
  } else if (u.id === 'tomas') {
    const ally = unitAt(st, tx, ty);
    if (!ally || ally.side !== 'hero') return false;
    const healed = Math.min(14, ally.maxHp - ally.hp);
    ally.hp += healed;
    floater(st, ally.x, ally.y, '+' + healed, '#9fe8a8');
    addFx(st, { kind: 'ring', x: ally.x, y: ally.y, color: '#9fe8a8' });
    say(st, `Tomas mends ${ally.name} for ${healed} HP.`);
  } else if (u.id === 'wren' || u.id === 'mira') {
    const power = u.id === 'wren' ? 7 : 9;
    addFx(st, { kind: 'blast', x: tx, y: ty, color: u.id === 'wren' ? '#e8f3c8' : '#ffb36a' });
    say(st, u.id === 'wren' ? 'Wren looses an Arrow Volley!' : 'Mira hurls a Cinderburst!');
    for (const t of [...st.units]) {
      if (t.alive && Math.abs(t.x - tx) <= 1 && Math.abs(t.y - ty) <= 1) {
        const dmg = Math.max(1, power - Math.floor(defenceOf(st, t) / 2));
        hurt(st, t, t.side === 'hero' ? Math.ceil(dmg / 2) : dmg, u);
      }
    }
    st.shake = Math.max(st.shake, 0.35);
  } else return false;
  u.cooldown = 3; u.acted = true;
  checkEnd(st);
  return true;
}

export function moveUnit(st, u, x, y) {
  const reach = reachable(st, u);
  const cost = reach.tiles.get(key(x, y));
  if (cost == null) return false;
  u.moved = cost; u.hasMoved = true; u.x = x; u.y = y;
  return true;
}

// Enemy brain: pick the best reachable tile + target by expected value,
// favouring kills, wounded heroes, good terrain, and not standing in a
// mage's lap. Hounds hunt the back line; warlocks keep their distance.
export function enemyTurn(st) {
  const report = [];
  const order = turnOrder(st).filter(u => u.side === 'foe');
  for (const foe of order) {
    if (!foe.alive || st.phase === 'lost') continue;
    const targets = heroes(st).filter(h => !h.vanished);
    if (!targets.length) break;
    const reach = reachable(st, foe);
    let best = null;
    for (const k of reach.tiles.keys()) {
      const [x, y] = k.split(',').map(Number);
      const ghost = { ...foe, x, y };
      for (const t of targets) {
        if (!canHit(st, ghost, t)) continue;
        const f = forecast(st, ghost, t);
        let value = f.dmg * 3 - f.counter * 2 + (f.kills ? 60 : 0)
          + (t.maxHp - t.hp) * 0.4 + terrainAt(st, x, y).def * 2;
        if (foe.kind === 'hound' && (t.id === 'mira' || t.id === 'wren' || t.id === 'tomas')) value += 12;
        if (t.id === 'rowan') value += 2;
        if (!best || value > best.value) best = { value, x, y, target: t };
      }
    }
    if (best) {
      foe.moved = reach.tiles.get(key(best.x, best.y)) || 0;
      foe.x = best.x; foe.y = best.y;
      const r = attack(st, foe, best.target);
      report.push({ foe: foe.name, target: best.target.name, dmg: r.dmg });
    } else {
      // No shot: advance toward the nearest hero, preferring cover.
      let bestTile = { x: foe.x, y: foe.y }, bestScore = -1e9;
      for (const k of reach.tiles.keys()) {
        const [x, y] = k.split(',').map(Number);
        const nearest = Math.min(...targets.map(t => Math.abs(t.x - x) + Math.abs(t.y - y)));
        const score = -nearest * 4 + terrainAt(st, x, y).def * 2 + st.rng.next();
        if (score > bestScore) { bestScore = score; bestTile = { x, y }; }
      }
      foe.x = bestTile.x; foe.y = bestTile.y;
      report.push({ foe: foe.name, target: null, dmg: 0 });
    }
    foe.acted = true;
  }
  return report;
}

export function startPlayerRound(st) {
  st.round++; st.phase = 'player'; st.mode = 'move'; st.selectedId = null;
  for (const u of st.units) {
    u.acted = false; u.moved = 0; u.hasMoved = false;
    if (u.cooldown > 0) u.cooldown--;
    if (u.guard > 0) u.guard--;
    u.vanished = false;
    if (u.alive && mapOf(st).rows[u.y][u.x] === 'g' && u.hp < u.maxHp) {
      u.hp = Math.min(u.maxHp, u.hp + 4);
      floater(st, u.x, u.y, '+4', '#9fe8a8');
    }
  }
  st.banner = { text: 'ROUND ' + st.round, sub: 'Your move, commander. Blue = move, red = strike range.', t: 0, small: true };
  say(st, `— Round ${st.round}: your move —`);
}

export function endPlayerPhase(st) {
  if (st.phase !== 'player') return [];
  st.phase = 'enemy'; st.selectedId = null;
  st.banner = { text: 'ENEMY PHASE', sub: 'The Ashen Host advances…', t: 0, small: true };
  const report = enemyTurn(st);
  if (st.phase === 'enemy') startPlayerRound(st);
  return report;
}
