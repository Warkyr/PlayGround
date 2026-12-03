// game/session.js — story flow, transitions, battles, shops and pause menu
import { Input, wait, formatTime } from '../util.js';
import { audio } from '../audio.js';
import { ui } from '../ui.js';
import { CHAPTERS, makeMember, levelUpMember } from '../data.js';
import { runScript, TITLE_EXIT } from '../story.js';
import { pauseMenu, shopMenu, weaponShopMenu } from '../ui-menus.js';
import { startBattle } from '../battle.js';
import { state, block, unblock, isBusy, wantsTouchControls } from './core.js';
import { setMap, interact } from './world.js';
import { saveGame } from './save.js';

// ------------------------------------------------------------------ story context
export const storyCtx = {
  chapter(index) {
    state.game.chapter = index;
    state.game.chapterLabel = `Capítulo ${CHAPTERS[index]?.n || 'I'}`;
    ui.updateHUD(state.game);
  },
  quest(text) {
    const game = state.game;
    if (game.quest !== text || !game.journal.some((mission) => mission.active && mission.text === text)) {
      for (const mission of game.journal) mission.active = false;
      game.journal.push({ chapter: CHAPTERS[game.chapter]?.n || 'I', text, active: true });
    }
    game.quest = text;
  },
  join(id, level) {
    const game = state.game;
    if (game.party.some((m) => m.id === id)) { storyCtx.levelTo(id, level); return; }
    const m = makeMember(id, level);
    m.hp = m.maxHp;
    m.mp = m.maxMp;
    if (m.weapon) game.weapons[m.weapon] = true;
    game.party.push(m);
    ui.updateHUD(game);
    ui.toast(`${m.name} entrou no grupo!`, 'gold', '✦');
    audio.sfx('levelup');
  },
  levelTo(id, level) {
    const game = state.game;
    const m = game.party.find((x) => x.id === id);
    if (!m) return;
    while (m.level < level) levelUpMember(m, 1);
    m.hp = m.maxHp;
    m.mp = m.maxMp;
    ui.updateHUD(game);
  },
  healAll(pct = 1) {
    const game = state.game;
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
    const game = state.game;
    game.inventory[id] = (game.inventory[id] || 0) + n;
    ui.updateHUD(game);
  },
  async shop(stock, title) { await openShop(stock, title); },
  async weaponShop(stock, title) { await openWeaponShop(stock, title); },
  async goto(id, x, y, dir, opts) { await gotoMap(id, x, y, dir, opts); },
  async battle(ids, opts) { return await runBattle(ids, opts); },
  async modal(opts) { return await ui.modal(opts); },
  async ending() {
    state.game.completed = true;
    state.game.playTimeLabel = formatTime(state.game.playTime);
    await ui.ending(state.game);
  },
  save() { saveGame(true); },
};

let storyId = 0;
export async function runStory(name) {
  if (!name) return;
  const blocker = `story-${++storyId}`;
  block(blocker);
  try {
    const result = await runScript(name, state.game, storyCtx);
    if (result === 'title') {
      if (state.game.completed) saveGame(true);
      endSession('title');
      return;
    }
    if (!state.sessionEnded) saveGame(true);
  } catch (err) {
    if (err === TITLE_EXIT) { endSession('title'); return; }
    console.error('Story error:', name, err);
  } finally {
    unblock(blocker);
  }
}

export async function gotoMap(id, x, y, dir = 'up', opts = {}) {
  if (state.transitioning) return;
  state.transitioning = true;
  block('transition');
  try {
    await ui.fadeOut(opts.fade ?? 420);
    setMap(id, x, y, dir);
    await wait(70);
    await ui.fadeIn(opts.fade ?? 420);
  } finally {
    unblock('transition');
    state.transitioning = false;
  }
  if (!opts.skipEnter) {
    const map = state.currentMap;
    const key = `enter:${map.id}`;
    if (map.onEnter && !state.game.seen[key]) {
      state.game.seen[key] = true;
      await runStory(map.onEnter);
    }
  }
}

export async function runBattle(ids, opts = {}) {
  if (state.mode === 'battle') return 'ok';
  state.mode = 'battle';
  Input.exploreAction = null;
  ui.setTouchVisible(false);
  const bg = opts.bg || state.currentMap?.theme || 'forest';
  try {
    const res = await startBattle(state.game, ids, { ...opts, bg });
    if (res === 'title') { endSession('title'); return 'title'; }
    return res;
  } finally {
    if (!state.sessionEnded) {
      state.mode = 'explore';
      Input.exploreAction = exploreAction;
      ui.setTouchVisible(wantsTouchControls());
      if (state.currentMap) audio.playMusic(state.currentMap.bgm || 'field');
      ui.updateHUD(state.game);
      saveGame(true);
    }
  }
}

// Shops are opened from inside story scripts, so the story blocker is still
// active here. Only reject the call when the game is in another mode (battle,
// title); the shop adds its own blocker while the menu is open.
async function openShop(stock, title) {
  if (state.mode !== 'explore') return;
  block('shop');
  try {
    await shopMenu(state.game, stock, title);
  } finally {
    unblock('shop');
    ui.updateHUD(state.game);
  }
}

async function openWeaponShop(stock, title) {
  if (state.mode !== 'explore') return;
  block('weapon-shop');
  try {
    await weaponShopMenu(state.game, stock, title);
  } finally {
    unblock('weapon-shop');
    ui.updateHUD(state.game);
  }
}

export async function openPause() {
  if (state.mode !== 'explore' || isBusy()) return;
  block('pause');
  try {
    const result = await pauseMenu(state.game, {
      save: () => saveGame(true),
      player: () => ({ x: state.player.x, y: state.player.y, dir: state.player.dir }),
    });
    if (result === 'title') endSession('title');
  } finally {
    unblock('pause');
  }
}

export function exploreAction(action) {
  if (state.mode !== 'explore' || isBusy()) return;
  if (action === 'confirm') interact();
  else if (action === 'cancel' || action === 'menu') openPause();
}

// ------------------------------------------------------------------ session
export function endSession(reason) {
  if (state.sessionEnded) return;
  state.sessionEnded = true;
  state.mode = 'title';
  state.blockers.clear();
  Input.exploreAction = null;
  if (state.sessionResolve) state.sessionResolve(reason);
}

export async function startSession() {
  // Give the opening map/HUD and first story beat a moment to appear before
  // accepting input, so a held key cannot skip the intro by accident.
  Input.lock(1000);
  ui.updateHUD(state.game);
  const map = state.currentMap;
  const key = `enter:${map.id}`;
  if (map.onEnter && !state.game.seen[key]) {
    state.game.seen[key] = true;
    runStory(map.onEnter);
  }
}
