// main.js — boot, frame loop and the public debug surface
import { Input, wait, formatTime } from './util.js';
import { audio } from './audio.js';
import { ui } from './ui.js';
import { getCharSprite } from './art.js';
import { getActiveBattle } from './battle.js';
import { drawBattleFrame } from './battle-ui.js';
import {
  state, g, resize, wantsTouchControls,
} from './game/core.js';
import {
  newGame, loadGame, saveGame, readSave,
} from './game/save.js';
import { updateExplore, updateHudMinimap } from './game/world.js';
import { drawWorld, drawTitle } from './game/render.js';
import {
  runStory, gotoMap, runBattle, storyCtx,
  openPause, exploreAction, startSession,
} from './game/session.js';

// ------------------------------------------------------------------ frame loop
function loop(now) {
  const dt = state.lastFrame ? Math.min(0.05, (now - state.lastFrame) / 1000) : 0.016;
  state.lastFrame = now;
  state.frameDt = dt;
  state.time += dt;

  if (state.mode === 'title') {
    drawTitle();
  } else if (state.mode === 'battle') {
    const b = getActiveBattle();
    g.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    g.clearRect(0, 0, state.VW, state.VH);
    if (b) {
      b.w = state.VW; b.h = state.VH; b.ctx = g;
      drawBattleFrame(b, now);
    }
  } else if (state.mode === 'explore' && state.game && state.currentMap) {
    state.game.playTime += dt;
    updateExplore(dt);
    drawWorld();
    state.hudTimer += dt;
    if (state.hudTimer > 0.25) {
      state.hudTimer = 0;
      state.game.playTimeLabel = formatTime(state.game.playTime);
      ui.updateHUD(state.game);
      updateHudMinimap();
    }
  }
  requestAnimationFrame(loop);
}

// Development/debug hook: useful for QA without exposing it in the UI.
window.__lamina = {
  get game() { return state.game; },
  get mode() { return state.mode; },
  get player() { return state.player; },
  get map() { return state.currentMap; },
  get blockers() { return [...state.blockers]; },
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
    state.sessionEnded = false;
    state.sessionResolve = null;
    state.mode = 'title';
    state.blockers.clear();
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
    } else {
      newGame();
    }

    state.mode = 'explore';
    ui.showHUD(true);
    ui.setTouchVisible(wantsTouchControls());
    ui.updateHUD(state.game);
    Input.exploreAction = exploreAction;

    const reason = await new Promise((resolve) => {
      state.sessionResolve = resolve;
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
