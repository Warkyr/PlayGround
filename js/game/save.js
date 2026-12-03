// game/save.js — new game, load, save and save metadata
import { Store, clamp, formatTime } from '../util.js';
import { audio } from '../audio.js';
import { ui } from '../ui.js';
import {
  CHAPTERS, MAPS, makeMember, getMap, normalizeWeapon,
} from '../data.js';
import { SAVE_KEY, state } from './core.js';
import { setMap } from './world.js';

export function newGame() {
  state.game = {
    flags: {}, triggers: {}, chests: {}, seen: {}, visited: {},
    party: [makeMember('kael', 1)],
    gold: 45,
    inventory: { potion: 3, ether: 1 },
    weapons: { trainingSword: true },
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
  const m = state.game.party[0];
  m.hp = m.maxHp;
  m.mp = m.maxMp;
  state.encounterSteps = 0;
  const map = MAPS.village;
  setMap('village', map.spawn.x, map.spawn.y, map.spawn.dir);
  ui.updateHUD(state.game);
}

export function loadGame(save) {
  if (!save || save.version !== 1 || !Array.isArray(save.party) || !save.party.length) return false;
  state.game = {
    ...save,
    flags: save.flags || {},
    triggers: save.triggers || {},
    chests: save.chests || {},
    seen: save.seen || {},
    visited: save.visited || {},
    inventory: save.inventory || {},
    weapons: save.weapons || {},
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
  state.game.journal.forEach((mission, index) => {
    mission.active = false;
    if (mission.text === state.game.quest) currentMission = index;
  });
  if (currentMission < 0) {
    state.game.journal.push({ chapter: CHAPTERS[state.game.chapter]?.n || 'I', text: state.game.quest, active: true });
  } else {
    state.game.journal[currentMission].active = true;
  }
  for (const m of state.game.party) {
    m.status = {};
    m.buffs = [];
    m.defending = false;
    m.hp = clamp(Number(m.hp) || 0, 0, m.maxHp);
    m.mp = clamp(Number(m.mp) || 0, 0, m.maxMp);
    if (!m.skills) m.skills = [];
    normalizeWeapon(m);
    if (m.weapon) state.game.weapons[m.weapon] = true;
  }
  const map = getMap(save.mapId) || MAPS.village;
  const p = save.player || {};
  setMap(map.id, Number.isFinite(p.x) ? p.x : map.spawn.x, Number.isFinite(p.y) ? p.y : map.spawn.y, p.dir || map.spawn.dir);
  state.game.chapterLabel = `Capítulo ${CHAPTERS[state.game.chapter]?.n || 'I'}`;
  state.game.playTimeLabel = formatTime(state.game.playTime);
  ui.updateHUD(state.game);
  return true;
}

export function saveGame(silent = true) {
  const game = state.game;
  const player = state.player;
  if (!game || !player) return false;
  const data = {
    version: 1,
    flags: game.flags,
    triggers: game.triggers,
    chests: game.chests,
    seen: game.seen,
    visited: game.visited || {},
    party: game.party,
    // Test-mode money is session-only: persist the value from before it was enabled.
    gold: game.devGold && Number.isFinite(game.goldBeforeTest) ? game.goldBeforeTest : game.gold,
    inventory: game.inventory,
    weapons: game.weapons || {},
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

export function readSave() {
  const save = Store.get(SAVE_KEY, null);
  if (!save || save.version !== 1) return null;
  save.label = `Capítulo ${CHAPTERS[save.chapter]?.n || 'I'} · ${save.mapName || 'Brumalva'}`;
  return save;
}
