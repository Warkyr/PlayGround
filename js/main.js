// main.js — game boot, exploration, map rendering and session flow
import {
  Input, Store, clamp, lerp, wait, chance, pick, rand, hash2, formatTime,
} from './util.js';
import { audio } from './audio.js';
import { ui } from './ui.js';
import {
  drawCharacter, drawProp, drawChest, propSolidRect, propBaseY, propDoorTile,
  renderGround, tileWalkable, drawWaterShimmer, drawTitleBG, THEMES, getCharSprite, isBlinking,
} from './art.js';
import {
  CHAPTERS, ITEMS, ENCOUNTERS, CLASSES, makeMember, levelUpMember, getMap, MAPS,
  normalizeWeapon, recalcMember, maxOutMember, pointsPerLevel, getQuestTarget,
} from './data.js';
import { pauseMenu, shopMenu, weaponShopMenu } from './ui-menus.js';
import { drawMinimap } from './minimap.js';
import { startBattle, getActiveBattle } from './battle.js';
import { drawBattleFrame } from './battle-ui.js';
import { runScript, hasScript, TITLE_EXIT } from './story.js';

const SAVE_KEY = 'lamina-do-amanhecer-v1';
const STEP_TIME = 0.145;
const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const hudMinimap = document.getElementById('hud-minimap-canvas');
const hudMinimapName = document.getElementById('hud-minimap-name');
// Short labels keep the corner map name on one line.
const HUD_MAP_NAMES = {
  village: 'Brumalva', village_night: 'Brumalva',
  house_kael: 'Casa de Kael', house_elder: 'Casa da Anciã',
  smithy: 'Ferraria', shop: 'Empório', forest: 'Bosque',
  shrine: 'S. da Brasa', prison: 'Forte Abissal',
  mountain: 'Pico', temple: 'S. da Aurora', castle: 'Castelo',
};

let dpr = 1;
let VW = 0;
let VH = 0;
let mode = 'title';
let game = null;
let currentMap = null;
let groundCanvas = null;
let player = null;
let ambientType = 'dust';
let blockers = new Set();
let transitioning = false;
let sessionResolve = null;
let sessionEnded = false;
let lastFrame = 0;
let time = 0;
let hudTimer = 0;
let encounterSteps = 0;
let stepSound = 0;
let frameDt = 0.016;
const cam = { x: null, y: null };
const dust = [];
let dustTimer = 0;

// ------------------------------------------------------------------ utilities
function block(key) { blockers.add(key); }
function unblock(key) { blockers.delete(key); }
function isBusy() { return blockers.size > 0; }
// Touch controls are only useful on coarse pointers or narrow screens. This is
// reused after battle because hiding them there must not make them reappear on
// a desktop keyboard/mouse session.
function wantsTouchControls() {
  return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 820;
}

function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  VW = window.innerWidth;
  VH = window.innerHeight;
  canvas.width = Math.max(1, Math.round(VW * dpr));
  canvas.height = Math.max(1, Math.round(VH * dpr));
  canvas.style.width = `${VW}px`;
  canvas.style.height = `${VH}px`;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.imageSmoothingEnabled = false;
}

function computeZoom(map) {
  const base = Math.min(VW / (map.w * 16), VH / (map.h * 16)) * 1.06;
  return clamp(base, 2, 3.25);
}

function playerPixel() {
  // Uniform grid-to-grid motion prevents the character from seeming to leap
  // or rubber-band toward the destination. Ease curves belong in UI motion,
  // not in collision-oriented tile movement.
  const t = player.moving ? clamp(player.t, 0, 1) : 1;
  const x = lerp(player.fromX, player.x, t);
  const y = lerp(player.fromY, player.y, t);
  return { x: x * 16 + 8, y: y * 16 + 16 };
}

function inRect(x, y, r) {
  return x >= r.x && x < r.x + (r.w || 1) && y >= r.y && y < r.y + (r.h || 1);
}

function npcPresent(n) { return !n.when || n.when(game); }
function chestPresent(c) { return !c.when || c.when(game); }

// ------------------------------------------------------------------ state
function newGame(classId = 'warrior') {
  const hero = makeMember('kael', 1, CLASSES[classId] ? classId : 'warrior');
  game = {
    flags: {}, triggers: {}, chests: {}, seen: {}, visited: {},
    party: [hero],
    gold: 45,
    inventory: { potion: 3, ether: 1 },
    weapons: { [hero.weapon]: true },
    dev: { infiniteGold: false, maxStats: false },
    chapter: 0,
    chapterLabel: 'Capítulo I',
    quest: 'Encontre Lyra no centro da vila.',
    journal: [{ chapter: 'I', text: 'Encontre Lyra no centro da vila.', active: true }],
    playTime: 0,
    playTimeLabel: '0m',
    battlesWon: 0,
    completed: false,
    mapId: 'village',
    mapName: 'Brumalva',
  };
  const m = game.party[0];
  m.hp = m.maxHp;
  m.mp = m.maxMp;
  encounterSteps = 0;
  const map = MAPS.village;
  setMap('village', map.spawn.x, map.spawn.y, map.spawn.dir);
  ui.updateHUD(game);
}

function loadGame(save) {
  if (!save || save.version !== 1 || !Array.isArray(save.party) || !save.party.length) return false;
  game = {
    ...save,
    flags: save.flags || {},
    triggers: save.triggers || {},
    chests: save.chests || {},
    seen: save.seen || {},
    visited: save.visited || {},
    inventory: save.inventory || {},
    weapons: save.weapons || {},
    dev: { infiniteGold: false, maxStats: false, ...(save.dev || {}) },
    journal: Array.isArray(save.journal) ? save.journal.filter((mission) => mission && typeof mission.text === 'string') : [],
    party: save.party,
    chapter: save.chapter || 0,
    gold: save.gold || 0,
    quest: save.quest || 'Encontre um caminho adiante.',
    playTime: save.playTime || 0,
    battlesWon: save.battlesWon || 0,
    completed: !!save.completed,
  };
  let currentMission = -1;
  game.journal.forEach((mission, index) => {
    mission.active = false;
    if (mission.text === game.quest) currentMission = index;
  });
  if (currentMission < 0) {
    game.journal.push({ chapter: CHAPTERS[game.chapter]?.n || 'I', text: game.quest, active: true });
  } else {
    game.journal[currentMission].active = true;
  }
  for (const m of game.party) {
    m.status = {};
    m.buffs = [];
    m.defending = false;
    if (!m.skills) m.skills = [];
    // normalizeWeapon resolves legacy saves without a class (the old data was
    // tied to a specific character) and fixes any weapon above the level cap.
    normalizeWeapon(m);
    if (m.points == null) {
      // Saves from before stat points existed receive the points they would
      // have earned on the way to their current level.
      m.points = Math.max(0, ((m.level || 1) - 1) * pointsPerLevel(m.classId));
    }
    recalcMember(m);
    m.hp = clamp(Number(m.hp) || 0, 0, m.maxHp);
    m.mp = clamp(Number(m.mp) || 0, 0, m.maxMp);
    if (m.weapon) game.weapons[m.weapon] = true;
  }
  const map = getMap(save.mapId) || MAPS.village;
  const p = save.player || {};
  setMap(map.id, Number.isFinite(p.x) ? p.x : map.spawn.x, Number.isFinite(p.y) ? p.y : map.spawn.y, p.dir || map.spawn.dir);
  game.chapterLabel = `Capítulo ${CHAPTERS[game.chapter]?.n || 'I'}`;
  game.playTimeLabel = formatTime(game.playTime);
  ui.updateHUD(game);
  return true;
}

function saveGame(silent = true) {
  if (!game || !player) return false;
  const data = {
    version: 1,
    flags: game.flags,
    triggers: game.triggers,
    chests: game.chests,
    seen: game.seen,
    visited: game.visited || {},
    party: game.party,
    gold: game.gold,
    inventory: game.inventory,
    weapons: game.weapons || {},
    dev: game.dev || {},
    chapter: game.chapter,
    quest: game.quest,
    journal: game.journal,
    playTime: game.playTime,
    battlesWon: game.battlesWon,
    completed: !!game.completed,
    mapId: game.mapId,
    mapName: game.mapName,
    player: { x: player.x, y: player.y, dir: player.dir },
  };
  const ok = Store.set(SAVE_KEY, data);
  if (ok && !silent) audio.sfx('save');
  return ok;
}

function readSave() {
  const save = Store.get(SAVE_KEY, null);
  if (!save || save.version !== 1) return null;
  save.label = `Capítulo ${CHAPTERS[save.chapter]?.n || 'I'} · ${save.mapName || 'Brumalva'}`;
  return save;
}

// ------------------------------------------------------------------ map
// The HUD minimap is redrawn on map changes and on the slow HUD tick. It uses
// a smaller tile than the pause menu so the whole room fits in the corner.
function updateHudMinimap() {
  if (!hudMinimap || !currentMap || !game) return;
  drawMinimap(hudMinimap, currentMap, {
    game,
    player: player ? { x: player.x, y: player.y, dir: player.dir } : null,
    target: getQuestTarget(game.quest),
    tile: 6,
  });
  if (hudMinimapName) hudMinimapName.textContent = HUD_MAP_NAMES[currentMap.id] || currentMap.name;
}

function setMap(id, x, y, dir = 'up') {
  const map = getMap(id) || MAPS.village;
  currentMap = map;
  player = {
    x, y, dir,
    fromX: x, fromY: y,
    moving: false, t: 1, frame: 0, walkStep: 0,
  };
  groundCanvas = renderGround(map);
  ambientType = map.ambient || 'dust';
  encounterSteps = 0;
  game.mapId = map.id;
  game.mapName = map.name;
  if (!game.visited) game.visited = {};
  game.visited[map.id] = true;
  updateHudMinimap();
  audio.playMusic(map.bgm || 'field');
}

function solidAt(tx, ty) {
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

function tryMove(dir) {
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
  // Two-frame walk, GBA style: each tile step swaps the leading leg. Tying the
  // pose to the step instead of a wall clock keeps the feet planted and avoids
  // the sprite flickering mid-stride.
  player.walkStep = player.walkStep ? 0 : 1;
  player.stepDuration = STEP_TIME * Math.hypot(dx, dy);
  stepSound++;
  if (stepSound % 2 === 0) audio.sfx('step');
}

function onStepComplete() {
  if (mode !== 'explore' || isBusy()) return;
  if (checkTriggers()) return;
  if (checkPortals()) return;
  checkEncounter();
}

function checkPortals() {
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
  const enc = currentMap.encounter;
  if (!enc) return;
  const ch = (currentMap.ground[player.y] || '')[player.x];
  if (!enc.tiles.includes(ch)) return;
  encounterSteps++;
  if (encounterSteps < (enc.minSteps || 10)) return;
  if (!chance(enc.rate || 0.05)) return;
  encounterSteps = 0;
  const groups = ENCOUNTERS[enc.groups] || [];
  if (!groups.length) return;
  const group = pick(groups);
  runBattle(group, { bg: currentMap.theme, intro: 'Uma emboscada no caminho!' }).then((res) => {
    if (res === 'title') endSession('title');
  });
}

// ------------------------------------------------------------------ movement loop
function updateExplore(dt) {
  if (mode !== 'explore' || isBusy() || !player) return;
  if (player.bump > 0) player.bump = Math.max(0, player.bump - dt);
  if (player.moving) {
    player.t += dt / (player.stepDuration || STEP_TIME);
    dustTimer += dt;
    if (dustTimer > 0.12) {
      dustTimer = 0;
      const pp = playerPixel();
      const snowy = currentMap?.theme === 'snow';
      for (let i = 0; i < 2; i++) {
        dust.push({
          x: pp.x + rand(-5, 5), y: pp.y - 1,
          vx: rand(-14, 14), vy: rand(-9, -2),
          life: 0, max: rand(0.3, 0.6), size: rand(1, 2.6),
          color: snowy ? '#e8f4ff' : '#b8a888',
        });
      }
    }
    if (player.t < 1) return;
    player.t = 1;
    player.moving = false;
    player.fromX = player.x;
    player.fromY = player.y;
    onStepComplete();
    // Fall through so held input starts the next tile in this same frame.
    // Previously the loop returned here and the renderer drew one idle frame
    // between steps, making the two-frame cycle flash with legs together at
    // every tile boundary.
    if (mode !== 'explore' || isBusy() || !player) return;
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
function interact() {
  if (!player || mode !== 'explore' || isBusy()) return;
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

// ------------------------------------------------------------------ story context
const storyCtx = {
  chapter(index) {
    game.chapter = index;
    game.chapterLabel = `Capítulo ${CHAPTERS[index]?.n || 'I'}`;
    ui.updateHUD(game);
  },
  quest(text) {
    if (game.quest !== text || !game.journal.some((mission) => mission.active && mission.text === text)) {
      for (const mission of game.journal) mission.active = false;
      game.journal.push({ chapter: CHAPTERS[game.chapter]?.n || 'I', text, active: true });
    }
    game.quest = text;
  },
  join(id, level) {
    if (game.party.some((m) => m.id === id)) { storyCtx.levelTo(id, level); return; }
    const m = makeMember(id, level);
    m.hp = m.maxHp;
    m.mp = m.maxMp;
    if (game.dev?.maxStats) maxOutMember(m);
    if (m.weapon) game.weapons[m.weapon] = true;
    game.party.push(m);
    ui.updateHUD(game);
    ui.toast(`${m.name} entrou no grupo!`, 'gold', '✦');
    audio.sfx('levelup');
  },
  levelTo(id, level) {
    const m = game.party.find((x) => x.id === id);
    if (!m) return;
    while (m.level < level) levelUpMember(m, 1);
    m.hp = m.maxHp;
    m.mp = m.maxMp;
    ui.updateHUD(game);
  },
  healAll(pct = 1) {
    for (const m of game.party) {
      m.hp = Math.max(1, Math.round(m.maxHp * pct));
      m.mp = Math.round(m.maxMp * pct);
      m.status = {};
      m.buffs = [];
      m.defending = false;
    }
    ui.updateHUD(game);
  },
  give(id, n = 1) {
    game.inventory[id] = (game.inventory[id] || 0) + n;
    ui.updateHUD(game);
  },
  async shop(stock, title) { await openShop(stock, title); },
  async weaponShop(stock, title) { await openWeaponShop(stock, title); },
  async goto(id, x, y, dir, opts) { await gotoMap(id, x, y, dir, opts); },
  async battle(ids, opts) { return await runBattle(ids, opts); },
  async modal(opts) { return await ui.modal(opts); },
  async ending() {
    game.completed = true;
    game.playTimeLabel = formatTime(game.playTime);
    await ui.ending(game);
  },
  save() { saveGame(true); },
};

let storyId = 0;
async function runStory(name) {
  if (!name) return;
  const blocker = `story-${++storyId}`;
  block(blocker);
  try {
    const result = await runScript(name, game, storyCtx);
    if (result === 'title') {
      if (game.completed) saveGame(true);
      endSession('title');
      return;
    }
    if (!sessionEnded) saveGame(true);
  } catch (err) {
    if (err === TITLE_EXIT) { endSession('title'); return; }
    console.error('Story error:', name, err);
  } finally {
    unblock(blocker);
  }
}

async function gotoMap(id, x, y, dir = 'up', opts = {}) {
  if (transitioning) return;
  transitioning = true;
  block('transition');
  try {
    await ui.fadeOut(opts.fade ?? 420);
    setMap(id, x, y, dir);
    await wait(70);
    await ui.fadeIn(opts.fade ?? 420);
  } finally {
    unblock('transition');
    transitioning = false;
  }
  if (!opts.skipEnter) {
    const map = currentMap;
    const key = `enter:${map.id}`;
    if (map.onEnter && !game.seen[key]) {
      game.seen[key] = true;
      await runStory(map.onEnter);
    }
  }
}

async function runBattle(ids, opts = {}) {
  if (mode === 'battle') return 'ok';
  mode = 'battle';
  Input.exploreAction = null;
  ui.setTouchVisible(false);
  const bg = opts.bg || currentMap?.theme || 'forest';
  try {
    const res = await startBattle(game, ids, { ...opts, bg });
    if (res === 'title') { endSession('title'); return 'title'; }
    return res;
  } finally {
    if (!sessionEnded) {
      mode = 'explore';
      Input.exploreAction = exploreAction;
      ui.setTouchVisible(wantsTouchControls());
      if (currentMap) audio.playMusic(currentMap.bgm || 'field');
      ui.updateHUD(game);
      saveGame(true);
    }
  }
}

// Shops are opened from inside story scripts, so the story blocker is still
// active here. Only reject the call when the game is in another mode (battle,
// title); the shop adds its own blocker while the menu is open.
async function openShop(stock, title) {
  if (mode !== 'explore') return;
  block('shop');
  try {
    await shopMenu(game, stock, title);
  } finally {
    unblock('shop');
    ui.updateHUD(game);
  }
}

async function openWeaponShop(stock, title) {
  if (mode !== 'explore') return;
  block('weapon-shop');
  try {
    await weaponShopMenu(game, stock, title);
  } finally {
    unblock('weapon-shop');
    ui.updateHUD(game);
  }
}

async function openPause() {
  if (mode !== 'explore' || isBusy()) return;
  block('pause');
  try {
    const result = await pauseMenu(game, {
      save: () => saveGame(true),
      player: () => ({ x: player.x, y: player.y, dir: player.dir }),
    });
    if (result === 'title') endSession('title');
  } finally {
    unblock('pause');
  }
}

function exploreAction(action) {
  if (mode !== 'explore' || isBusy()) return;
  if (action === 'confirm') interact();
  else if (action === 'cancel' || action === 'menu') openPause();
}

// ------------------------------------------------------------------ rendering
function drawWorld() {
  const map = currentMap;
  if (!map || !groundCanvas) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, VW, VH);

  const zoom = computeZoom(map);
  const vw = VW / zoom;
  const vh = VH / zoom;
  const pp = playerPixel();
  const mw = map.w * 16;
  const mh = map.h * 16;
  let camX = pp.x - vw / 2;
  let camY = pp.y - vh / 2;
  camX = mw <= vw ? (mw - vw) / 2 : clamp(camX, 0, mw - vw);
  camY = mh <= vh ? (mh - vh) / 2 : clamp(camY, 0, mh - vh);
  // Smooth follow; snap on map changes or large teleports.
  if (cam.x == null || Math.abs(camX - cam.x) > vw * 1.2 || Math.abs(camY - cam.y) > vh * 1.2) {
    cam.x = camX; cam.y = camY;
  } else {
    const k = Math.min(1, frameDt * 9);
    cam.x = lerp(cam.x, camX, k);
    cam.y = lerp(cam.y, camY, k);
  }
  camX = cam.x; camY = cam.y;

  g.save();
  g.translate(-camX * zoom, -camY * zoom);
  g.scale(zoom, zoom);
  g.imageSmoothingEnabled = false;
  g.drawImage(groundCanvas, 0, 0);

  const drawables = [];

  for (const p of map.props) {
    if (p.hidden) continue;
    const open = p.openFlag ? !!game.flags[p.openFlag] : false;
    drawables.push({
      y: propBaseY(p),
      draw: () => drawProp(g, p, map.theme, time, { open }),
    });
  }
  for (const c of map.chests) {
    if (!chestPresent(c)) continue;
    drawables.push({
      y: (c.y + 1) * 16,
      draw: () => drawChest(g, c.x, c.y, !!game.chests[c.id], time),
    });
  }
  for (const n of map.npcs) {
    if (!npcPresent(n)) continue;
    drawables.push({
      y: (n.y + 1) * 16,
      draw: () => {
        const bob = Math.sin(time * 1.6 + n.x * 0.7) * 0.6;
        const blink = isBlinking(time, n.x * 0.37 + n.y * 0.11);
        drawCharacter(g, n.sprite, n.x * 16 + 8, n.y * 16 + 16 + bob, n.dir || 'down', 0, 1, { blink });
      },
    });
  }

  const pp2 = playerPixel();
  // Two-frame walk: frame 1 leads with the left foot, frame 3 with the right.
  // The pose changes exactly when a new tile step starts, so the sprite never
  // swaps legs halfway through a stride and does not shimmer while standing.
  const walkingFrame = player.moving ? (player.walkStep ? 3 : 1) : 0;
  const playerBlink = !player.moving && isBlinking(time, 2.3);
  // Keep the sprite footprint fixed while walking; only the idle pose may breathe.
  const breathe = player.moving ? 1 : 1 + Math.sin(time * 2.1) * 0.012;
  drawables.push({
    y: pp2.y,
    draw: () => drawCharacter(g, 'kael', pp2.x, pp2.y, player.dir, walkingFrame, 1, {
      alpha: 1, blink: playerBlink, scaleY: breathe, weapon: game.party[0]?.weaponType,
    }),
  });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Footstep dust, drawn in world space so it sits on the ground.
  for (let i = dust.length - 1; i >= 0; i--) {
    const d = dust[i];
    d.life += frameDt;
    if (d.life >= d.max) { dust.splice(i, 1); continue; }
    d.x += d.vx * frameDt;
    d.y += d.vy * frameDt;
    d.vy += 12 * frameDt;
    g.globalAlpha = 0.5 * (1 - d.life / d.max);
    g.fillStyle = d.color;
    g.fillRect(Math.round(d.x), Math.round(d.y), Math.max(1, Math.round(d.size)), Math.max(1, Math.round(d.size)));
  }
  g.globalAlpha = 1;

  g.restore();

  drawWaterShimmer(g, map, { x: camX, y: camY, w: vw, h: vh }, time, zoom);
  drawAmbient();
  drawLighting(camX, camY, zoom);
}

function drawAmbient() {
  const type = ambientType;
  g.save();
  if (type === 'snow') {
    for (let i = 0; i < 90; i++) {
      const x = ((hash2(i, 1) * VW + Math.sin(time * 0.5 + i) * 26) % VW + VW) % VW;
      const y = ((hash2(i, 2) * VH + time * (22 + (i % 5) * 9)) % VH + VH) % VH;
      g.globalAlpha = 0.35 + (i % 4) * 0.12;
      g.fillStyle = '#eaf6ff';
      const s = i % 7 === 0 ? 2 : 1;
      g.fillRect(x, y, s, s);
    }
  } else if (type === 'embers') {
    for (let i = 0; i < 38; i++) {
      const x = ((hash2(i, 3) * VW + Math.sin(time * 0.8 + i * 1.7) * 20) % VW + VW) % VW;
      const y = ((hash2(i, 4) * VH - time * (14 + (i % 6) * 7)) % VH + VH) % VH;
      g.globalAlpha = 0.22 + Math.sin(time * 2 + i) * 0.16;
      g.fillStyle = i % 3 === 0 ? '#ffd27a' : '#ff8a4a';
      g.fillRect(x, y, 2, 2);
    }
  } else if (type === 'fireflies') {
    for (let i = 0; i < 26; i++) {
      const x = ((hash2(i, 5) * VW + Math.sin(time * 0.6 + i) * 45) % VW + VW) % VW;
      const y = ((hash2(i, 6) * VH + Math.cos(time * 0.5 + i * 1.3) * 30) % VH + VH) % VH;
      g.globalAlpha = 0.3 + Math.sin(time * 2.4 + i * 1.9) * 0.28;
      g.fillStyle = '#c8ffb0';
      g.fillRect(x, y, 2, 2);
    }
  } else if (type === 'leaves') {
    for (let i = 0; i < 24; i++) {
      const x = ((hash2(i, 7) * VW + time * (12 + (i % 4) * 8)) % (VW + 40)) - 20;
      const y = ((hash2(i, 8) * VH + Math.sin(time * 0.9 + i) * 20) % VH + VH) % VH;
      g.globalAlpha = 0.28 + (i % 3) * 0.12;
      g.fillStyle = i % 2 ? '#a8c47a' : '#d8b46a';
      g.fillRect(x, y, 3, 2);
    }
  } else {
    for (let i = 0; i < 34; i++) {
      const x = ((hash2(i, 9) * VW + Math.sin(time * 0.3 + i) * 14) % VW + VW) % VW;
      const y = ((hash2(i, 10) * VH + Math.cos(time * 0.22 + i) * 16) % VH + VH) % VH;
      g.globalAlpha = 0.12 + (i % 4) * 0.05;
      g.fillStyle = '#d8d0b8';
      g.fillRect(x, y, 1, 1);
    }
  }
  g.restore();
}

function drawLighting(camX, camY, zoom) {
  const th = THEMES[currentMap.theme];
  if (!th?.dark) return;
  const pp = playerPixel();
  const px = (pp.x - camX) * zoom;
  const py = (pp.y - camY) * zoom;
  g.save();
  for (const p of currentMap.props) {
    if (!['torch', 'campfire', 'forge', 'crystal', 'lamp', 'altar', 'portal'].includes(p.t)) continue;
    const wx = (p.x * 16 + 8 - camX) * zoom;
    const wy = (p.y * 16 + 8 - camY) * zoom;
    const radius = (p.t === 'campfire' || p.t === 'forge' ? 110 : p.t === 'lamp' ? 70 : 60) * zoom;
    const grd = g.createRadialGradient(wx, wy, 2, wx, wy, radius);
    grd.addColorStop(0, 'rgba(255,200,120,.22)');
    grd.addColorStop(1, 'rgba(255,180,90,0)');
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = grd;
    g.fillRect(wx - radius, wy - radius, radius * 2, radius * 2);
  }
  g.restore();

  const grd = g.createRadialGradient(px, py, 60, px, py, Math.max(VW, VH) * 0.78);
  grd.addColorStop(0, 'rgba(2,4,10,0)');
  grd.addColorStop(0.55, 'rgba(2,4,10,.16)');
  grd.addColorStop(1, 'rgba(2,4,10,.6)');
  g.fillStyle = grd;
  g.fillRect(0, 0, VW, VH);
}

function drawTitle() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, VW, VH);
  drawTitleBG(g, VW, VH, time, game?.completed ? 'ending' : 'title');
}

// ------------------------------------------------------------------ frame loop
function loop(now) {
  const dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0.016;
  lastFrame = now;
  frameDt = dt;
  time += dt;

  if (mode === 'title') {
    drawTitle();
  } else if (mode === 'battle') {
    const b = getActiveBattle();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, VW, VH);
    if (b) {
      b.w = VW; b.h = VH; b.ctx = g;
      drawBattleFrame(b, now);
    }
  } else if (mode === 'explore' && game && currentMap) {
    game.playTime += dt;
    updateExplore(dt);
    drawWorld();
    hudTimer += dt;
    if (hudTimer > 0.25) {
      hudTimer = 0;
      game.playTimeLabel = formatTime(game.playTime);
      ui.updateHUD(game);
      updateHudMinimap();
    }
  }
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ session
function endSession(reason) {
  if (sessionEnded) return;
  sessionEnded = true;
  mode = 'title';
  blockers.clear();
  Input.exploreAction = null;
  if (sessionResolve) sessionResolve(reason);
}

async function startSession() {
  ui.updateHUD(game);
  const map = currentMap;
  const key = `enter:${map.id}`;
  if (map.onEnter && !game.seen[key]) {
    game.seen[key] = true;
    runStory(map.onEnter);
  }
}

// Development/debug hook: useful for QA without exposing it in the UI.
window.__lamina = {
  get game() { return game; },
  get mode() { return mode; },
  get player() { return player; },
  get map() { return currentMap; },
  get blockers() { return [...blockers]; },
  get input() { return Input; },
  get battle() { return getActiveBattle(); },
  newGame, loadGame, saveGame, readSave,
  gotoMap, runBattle, runStory, storyCtx,
  sprite: getCharSprite,
};

async function boot() {
  resize();
  window.addEventListener('resize', resize);
  Input.init();
  ui.init();
  ui.updateMuteIcon(audio.muted);
  Input.exploreAction = exploreAction;
  // The HUD button is a real control, not decoration: without this listener
  // the pause menu only opened with Esc/X.
  document.getElementById('hud-menu')?.addEventListener('click', (e) => {
    e.preventDefault();
    openPause();
  });

  const unlock = () => {
    audio.unlock();
    audio.playMusic('title');
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);

  requestAnimationFrame(loop);

  while (true) {
    const save = readSave();
    sessionEnded = false;
    sessionResolve = null;
    mode = 'title';
    blockers.clear();
    ui.showHUD(false);
    ui.setTouchVisible(false);
    audio.playMusic('title');
    const action = await ui.title({
      save: !!save,
      saveLabel: save?.label || '',
      completed: !!save?.completed,
    });

    if (action === 'continue' && save) {
      if (!loadGame(save)) newGame();
    } else if (action === 'new') {
      const picked = await ui.choice('Escolha a classe de Kael', [
        { label: 'Guerreiro — espada, HP e defesa', value: 'warrior' },
        { label: 'Arqueiro — arco, velocidade e precisão', value: 'archer' },
        { label: 'Mago — magia, MP e cura', value: 'mage' },
      ]);
      if (!picked) continue;
      newGame(picked);
    } else {
      newGame();
    }

    mode = 'explore';
    ui.showHUD(true);
    ui.setTouchVisible(wantsTouchControls());
    ui.updateHUD(game);
    Input.exploreAction = exploreAction;

    const reason = await new Promise((resolve) => {
      sessionResolve = resolve;
      startSession();
    });
    ui.hideDialogue();
    ui.closeScreen();
    audio.stopMusic(0.5);
    if (reason === 'title') {
      await wait(120);
      continue;
    }
  }
}

boot();
