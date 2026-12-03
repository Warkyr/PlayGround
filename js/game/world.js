// game/world.js — map state, collision, movement and exploration interaction
import { Input, rand, chance, pick } from '../util.js';
import { audio } from '../audio.js';
import { ui } from '../ui.js';
import {
  ENCOUNTERS, ITEMS, getMap, MAPS, getQuestTarget,
} from '../data.js';
import { drawMinimap } from '../minimap.js';
import { renderGround, tileWalkable, propSolidRect, propDoorTile } from '../art.js';
import {
  state, STEP_TIME, DIRV, HUD_MAP_NAMES, hudMinimap, hudMinimapName,
  isBusy, inRect, npcPresent, chestPresent, playerPixel,
} from './core.js';
import { hasScript } from '../story.js';
import { runStory, gotoMap, runBattle, endSession } from './session.js';

// The HUD minimap is redrawn on map changes and on the slow HUD tick. It uses
// a smaller tile than the pause menu so the whole room fits in the corner.
export function updateHudMinimap() {
  const { currentMap, game, player } = state;
  if (!hudMinimap || !currentMap || !game) return;
  drawMinimap(hudMinimap, currentMap, {
    game,
    player: player ? { x: player.x, y: player.y, dir: player.dir } : null,
    target: getQuestTarget(game.quest),
    tile: 6,
  });
  if (hudMinimapName) hudMinimapName.textContent = HUD_MAP_NAMES[currentMap.id] || currentMap.name;
}

export function setMap(id, x, y, dir = 'up') {
  const map = getMap(id) || MAPS.village;
  state.currentMap = map;
  state.player = {
    x, y, dir,
    fromX: x, fromY: y,
    moving: false, t: 1, frame: 0, walkFoot: 3, walkHold: 0,
  };
  state.groundCanvas = renderGround(map);
  state.ambientType = map.ambient || 'dust';
  state.encounterSteps = 0;
  state.game.mapId = map.id;
  state.game.mapName = map.name;
  if (!state.game.visited) state.game.visited = {};
  state.game.visited[map.id] = true;
  updateHudMinimap();
  audio.playMusic(map.bgm || 'field');
}

export function solidAt(tx, ty) {
  const { currentMap, game } = state;
  if (!currentMap) return true;
  if (tx < 0 || ty < 0 || tx >= currentMap.w || ty >= currentMap.h) return true;
  const ch = (currentMap.ground[ty] || '')[tx];
  if (!tileWalkable(ch)) return true;

  for (const p of currentMap.props) {
    const r = propSolidRect(p);
    if (!r) continue;
    if (p.openFlag && game.flags[p.openFlag]) continue;
    if (tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h) {
      // The doorway of an enterable house is walkable so the portal on the
      // threshold can fire. Every other tile of the footprint stays solid.
      const door = propDoorTile(p);
      if (door && tx >= door.x && tx < door.x + door.w && ty === door.y) continue;
      return true;
    }
  }
  for (const n of currentMap.npcs) {
    if (!npcPresent(n)) continue;
    if (n.x === tx && n.y === ty) return true;
  }
  for (const c of currentMap.chests) {
    if (!chestPresent(c)) continue;
    if (c.x === tx && c.y === ty) return true;
  }
  return false;
}

export function tryMove(dir) {
  const { player } = state;
  let dx = 0;
  let dy = 0;
  if (typeof dir === 'string') [dx, dy] = DIRV[dir] || [0, 0];
  else if (Array.isArray(dir)) [dx, dy] = dir;

  // Face the dominant axis of the input (and of any wall slide below) so the
  // sprite keeps looking where it is actually walking.
  const face = (vx, vy) => {
    if (!vx && !vy) return;
    player.dir = Math.abs(vx) >= Math.abs(vy)
      ? (vx < 0 ? 'left' : 'right')
      : (vy < 0 ? 'up' : 'down');
  };
  face(dx, dy);

  if (dx && dy) {
    const canX = !solidAt(player.x + dx, player.y);
    const canY = !solidAt(player.x, player.y + dy);
    const canDiagonal = !solidAt(player.x + dx, player.y + dy);
    if (canDiagonal && canX && canY) {
      // Move both grid axes together when the diagonal and both corner tiles
      // are clear; otherwise slide along the unobstructed axis.
    } else if (canX && !canY) {
      dy = 0;
    } else if (canY && !canX) {
      dx = 0;
    } else {
      player.bump = 0.12;
      return;
    }
    face(dx, dy);
  } else if (solidAt(player.x + dx, player.y + dy)) {
    player.bump = 0.12;
    return;
  }

  player.fromX = player.x;
  player.fromY = player.y;
  player.x += dx;
  player.y += dy;
  player.moving = true;
  player.t = 0;
  player.walkHold = 0;
  // Two-pose walk cycle in the spirit of GBA Pokémon: each tile advances one
  // step, so the left/right foot alternates exactly once per tile instead of
  // flickering through a fast four-frame loop.
  player.walkFoot = player.walkFoot === 1 ? 3 : 1;
  player.stepDuration = STEP_TIME * Math.hypot(dx, dy);
  state.stepSound++;
  if (state.stepSound % 2 === 0) audio.sfx('step');
}

function onStepComplete() {
  if (state.mode !== 'explore' || isBusy()) return;
  if (checkTriggers()) return;
  if (checkPortals()) return;
  checkEncounter();
}

function checkPortals() {
  const { currentMap, player, transitioning, game } = state;
  if (transitioning) return false;
  for (const p of currentMap.portals) {
    if (p.when && !p.when(game)) continue;
    if (!inRect(player.x, player.y, p)) continue;
    audio.sfx('door');
    gotoMap(p.to, p.tx, p.ty, p.dir || 'up');
    return true;
  }
  return false;
}

function checkTriggers() {
  const { currentMap, player, game } = state;
  for (const t of currentMap.triggers) {
    if (game.triggers[t.id]) continue;
    if (t.when && !t.when(game)) continue;
    if (!inRect(player.x, player.y, t)) continue;
    game.triggers[t.id] = true;
    runStory(t.script);
    return true;
  }
  return false;
}

function checkEncounter() {
  const { currentMap, player, game } = state;
  const enc = currentMap.encounter;
  if (!enc) return;
  const ch = (currentMap.ground[player.y] || '')[player.x];
  if (!enc.tiles.includes(ch)) return;
  state.encounterSteps++;
  if (state.encounterSteps < (enc.minSteps || 10)) return;
  if (!chance(enc.rate || 0.05)) return;
  state.encounterSteps = 0;
  const groups = ENCOUNTERS[enc.groups] || [];
  if (!groups.length) return;
  const group = pick(groups);
  runBattle(group, { bg: currentMap.theme, intro: 'Uma emboscada no caminho!' }).then((res) => {
    if (res === 'title') endSession('title');
  });
}

// ------------------------------------------------------------------ movement loop
export function updateExplore(dt) {
  const { player, currentMap } = state;
  if (state.mode !== 'explore' || isBusy() || !player) return;
  if (player.bump > 0) player.bump = Math.max(0, player.bump - dt);
  if (player.walkHold > 0 && !player.moving) player.walkHold = Math.max(0, player.walkHold - dt);
  if (player.moving) {
    player.t += dt / (player.stepDuration || STEP_TIME);
    state.dustTimer += dt;
    if (state.dustTimer > 0.12) {
      state.dustTimer = 0;
      const pp = playerPixel();
      const snowy = currentMap?.theme === 'snow';
      for (let i = 0; i < 2; i++) {
        state.dust.push({
          x: pp.x + rand(-5, 5), y: pp.y - 1,
          vx: rand(-14, 14), vy: rand(-9, -2),
          life: 0, max: rand(0.3, 0.6), size: rand(1, 2.6),
          color: snowy ? '#e8f4ff' : '#b8a888',
        });
      }
    }
    if (player.t >= 1) {
      player.t = 1;
      player.moving = false;
      // Bridge the single idle frame between consecutive tiles, otherwise the
      // two-pose cycle flashes the standing frame on every step boundary.
      player.walkHold = 0.08;
      player.fromX = player.x;
      player.fromY = player.y;
      onStepComplete();
    }
    return;
  }
  const horizontal = Input.isDown('left') ? -1 : Input.isDown('right') ? 1 : 0;
  const vertical = Input.isDown('up') ? -1 : Input.isDown('down') ? 1 : 0;

  if (horizontal || vertical) {
    // Resolve both joystick axes in the same grid step so diagonals are real
    // diagonal movement rather than alternating horizontal/vertical steps.
    tryMove([horizontal, vertical]);
  }
}

// ------------------------------------------------------------------ interaction
export function interact() {
  const { player, currentMap } = state;
  if (!player || state.mode !== 'explore' || isBusy()) return;
  const [dx, dy] = DIRV[player.dir];
  const tx = player.x + dx;
  const ty = player.y + dy;

  const npcAt = (x, y) => currentMap.npcs.find((n) => npcPresent(n) && n.x === x && n.y === y);

  let npc = npcAt(tx, ty);
  // Shops use a counter between the keeper and the customer. If the tile in
  // front of the player is a counter, allow talking to whoever stands behind it.
  if (!npc) {
    const counter = currentMap.props.find((p) => p.t === 'counter' && tx >= p.x && tx < p.x + (p.w ?? 3) && p.y === ty);
    if (counter) npc = npcAt(tx + dx, ty + dy);
  }
  if (npc) {
    audio.sfx('confirm');
    if (npc.talk && hasScript(npc.talk)) runStory(npc.talk);
    else ui.say(npc.name || 'Narrador', '...');
    return;
  }

  const chest = currentMap.chests.find((c) => chestPresent(c) && c.x === tx && c.y === ty);
  if (chest) { openChest(chest); return; }

  const prop = currentMap.props.find((p) => p.x === tx && p.y === ty && p.t === 'sign');
  if (prop) {
    audio.sfx('confirm');
    ui.say('Narrador', prop.text || 'A placa está gasta pelo tempo. Resta apenas uma palavra: “Aurora”.');
  }
}

function openChest(chest) {
  const { game } = state;
  if (game.chests[chest.id]) { ui.toast('O baú está vazio.', '', '◈'); return; }
  if (chest.when && !chest.when(game)) { ui.toast('O baú está trancado.', 'red', '⚿'); return; }
  game.chests[chest.id] = true;
  const n = chest.n || 1;
  game.inventory[chest.item] = (game.inventory[chest.item] || 0) + n;
  const it = ITEMS[chest.item];
  audio.sfx('chest');
  ui.toast(`Encontrou ${it?.name || chest.item} ×${n}.`, 'gold', it?.icon || '◈');
  ui.updateHUD(game);
}
