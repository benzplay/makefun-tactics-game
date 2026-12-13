// Staged screenshot scenes (?shot=cover|volley|captain|victory&seed=7).
// Every scene is the real game state + renderer, posed mid-battle.
import { loadMap, byId, forecast, say } from './state.js';

function place(st, id, x, y, hp) {
  const u = byId(st, id); if (!u) return;
  u.x = x; u.y = y; u.animX = x; u.animY = y;
  if (hp != null) u.hp = hp;
}
function foe(st, i, x, y, hp) { place(st, 'foe' + i, x, y, hp); }

export function stageShot(st, name) {
  st.screen = 'battle';
  if (name === 'volley') {
    loadMap(st, 1); st.round = 4; st.score = 640; st.banner = null;
    place(st, 'rowan', 5, 5, 26); place(st, 'wren', 4, 6, 18); place(st, 'mira', 6, 6, 20);
    place(st, 'tomas', 5, 7, 24); place(st, 'sable', 8, 5, 15); place(st, 'pavel', 3, 5, 28);
    foe(st, 0, 2, 3, 14); foe(st, 1, 9, 3, 20); foe(st, 2, 6, 3, 12); foe(st, 3, 3, 4, 18);
    foe(st, 4, 9, 5, 11); foe(st, 5, 6, 4, 29); foe(st, 6, 5, 3, 19); foe(st, 7, 8, 4, 26);
    st.selectedId = 'mira'; st.mode = 'ability';
    st.hover = { x: 6, y: 3 };
    st.fx.push({ kind: 'blast', x: 6, y: 3, color: '#ffb36a', t: 0.32 });
    st.floaters.push({ x: 6, y: 3, text: '-8', color: '#ffe27a', t: 0.25 });
    st.floaters.push({ x: 6, y: 4, text: '-6', color: '#ffe27a', t: 0.4 });
    st.log = ['Mira hurls a Cinderburst into the ambush!', 'Sable flanked the hound for 14.', '— Round 4: your move —'];
    return st;
  }
  if (name === 'captain') {
    loadMap(st, 2); st.round = 6; st.score = 1480; st.banner = null;
    place(st, 'rowan', 5, 3, 21); place(st, 'wren', 3, 6, 16); place(st, 'mira', 7, 6, 13);
    place(st, 'tomas', 6, 5, 19); place(st, 'sable', 4, 2, 17); place(st, 'pavel', 8, 4, 24);
    foe(st, 0, 5, 2, 31); foe(st, 1, 3, 1, 9); foe(st, 2, 8, 1, 19); foe(st, 3, 4, 3, 22);
    foe(st, 4, 7, 3, 36); foe(st, 5, 1, 3, 12); foe(st, 6, 10, 3, 20); foe(st, 7, 2, 5, 8); foe(st, 8, 9, 5, 18);
    const rowan = byId(st, 'rowan'), captain = byId(st, 'foe0');
    rowan.hasMoved = true; rowan.moved = 3;
    st.selectedId = 'rowan'; st.hover = { x: 5, y: 2 };
    st.forecastView = { attacker: rowan, defender: captain, f: forecast(st, rowan, captain) };
    st.fx.push({ kind: 'strike', x: 8, y: 4, tx: 7, ty: 3, color: '#ffe3b3', ranged: false, t: 0.3 });
    st.log = ['Captain Varg: "The banner burns today."', 'Tomas mends Rowan for 11 HP.', '— Round 6: your move —'];
    return st;
  }
  if (name === 'victory') {
    loadMap(st, 2); st.round = 9; st.score = 2310; st.kills = 24;
    place(st, 'rowan', 5, 3, 14); place(st, 'wren', 4, 5, 11); place(st, 'mira', 7, 5, 8);
    place(st, 'tomas', 6, 4, 17); place(st, 'sable', 5, 2, 19); place(st, 'pavel', 6, 3, 16);
    st.units.forEach(u => { if (u.side === 'foe') { u.alive = false; u.hp = 0; } });
    st.phase = 'campaign';
    st.banner = { text: 'THE VALE IS FREE!', sub: 'Campaign won in 9 rounds · Score 2310 · 24 foes defeated. Press R to play again.', t: 0 };
    st.log = ['Victory! Every raider is defeated.', 'Captain Varg the Ashen Captain falls!', 'Sable hits Captain Varg for 18 (flanked!).'];
    return st;
  }
  // cover: mid-battle at the ford — grid, blue moves, red target, forecast,
  // turn order and the whole enemy force in one frame.
  loadMap(st, 0); st.round = 3; st.score = 420; st.banner = null;
  place(st, 'rowan', 5, 4, 29); place(st, 'wren', 4, 5, 22); place(st, 'mira', 2, 6, 17);
  place(st, 'tomas', 4, 6, 24); place(st, 'sable', 6, 3, 19); place(st, 'pavel', 6, 5, 25);
  foe(st, 0, 6, 4, 18); foe(st, 1, 10, 2, 20); foe(st, 2, 8, 6, 13); foe(st, 3, 9, 4, 31);
  foe(st, 4, 7, 3, 21); foe(st, 5, 11, 5, 19); foe(st, 6, 9, 7, 18);
  const wren = byId(st, 'wren'), spear = byId(st, 'foe0');
  byId(st, 'rowan').acted = true; byId(st, 'sable').acted = true;
  st.selectedId = 'wren'; st.hover = { x: 6, y: 4 };
  st.forecastView = { attacker: wren, defender: spear, f: forecast(st, wren, spear) };
  st.fx.push({ kind: 'strike', x: 6, y: 3, tx: 7, ty: 3, color: '#9fd8e8', ranged: false, t: 0.3 });
  st.floaters.push({ x: 7, y: 3, text: '-9', color: '#ffe27a', t: 0.3 });
  st.log = ['Sable hits Marn for 9 (flanked!).', 'Rowan raises the Shield Wall — nearby allies +3 DEF.', '— Round 3: your move —'];
  say(st, 'Wren draws a bead on the spearman…');
  return st;
}
