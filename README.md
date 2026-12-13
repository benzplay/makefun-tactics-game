# Bannerfall of the Ashen Vale — turn-based tactics

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/benzplay/makefun-tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/benzplay/makefun-tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

Entered in the make.fun bounty [Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

A complete turn-based tactics game that runs offline in a desktop browser
from static files. Six named heroes — Banner Knight, Longbow Scout, Ember
Mage, Field Cleric, Dusk Rogue and Lance Rider — fight a three-battle
campaign against the Ashen Host: a river ford, a pinewood ambush, and the
Ashen Gate itself, where Captain Varg waits.

## How to play

- **Click a hero** — blue tiles are movement, red foes can be struck,
  gold tiles target the special ability
- **Hover a foe** in range for the exact **damage forecast** and
  counterattack before you commit; hover any foe to see its strike range
- **Q** special ability · **W** wait · **SPACE** end turn · **TAB** cycle
  heroes · **arrows + Enter** play by keyboard · **H** help · **M** mute
- Terrain matters: pinewood +2 DEF, hills and watchtowers +DEF and +1
  bow/spell range, gatehouses heal, rivers block, bridges funnel, ash
  fields weaken whoever stands on them
- Flank a foe an ally also stands beside for +2 damage; Pavel's charge
  hits harder after a long ride; Sable can vanish; Tomas mends; Mira and
  Wren clear clusters with Cinderburst and Arrow Volley
- The **turn order bar** (fastest first) dims as units act; the enemy AI
  hunts wounded heroes and your back line, takes cover, and focuses fire
- Rowan the Banner Knight must survive. Clear each map to march on —
  heroes mend 8 HP between battles, the fallen return at half strength

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static file server. No network, no build step,
no dependencies — canvas art and synthesized WebAudio only.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output and
writes `dossier.json` with `vendor/makefun-game.ts` from the kit.

## Layout

- `game/src/config.js` — heroes, foes, terrain, the three maps
- `game/src/state.js` — pure battle logic: movement, forecast, abilities, enemy AI
- `game/src/render.js` — board, hand-drawn figures, HUD, turn order, effects
- `game/src/main.js` — mouse + keyboard input, animation loop, phase flow
- `game/src/audio.js` — synthesized horns, strikes and fanfares
- `game/src/shots.js` — staged screenshot scenes (`?shot=cover&seed=7`)

MIT licensed. Original art, names, maps and sounds throughout.
