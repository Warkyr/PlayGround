// battle/flow.js — battle session, round loop, victory and defeat
import { wait, rand } from '../util.js';
import { audio } from '../audio.js';
import { ui } from '../ui.js';
import { SKILLS, xpToNext, levelUpMember } from '../data.js';
import {
  setupBattleUI, teardownBattleUI, logMsg, syncHUD, battleActorPos,
} from '../battle-ui.js';
import {
  makeEnemy, tickStart, endTurnStatus, beginRound, allDead,
} from './combat.js';
import { allyTurn, enemyTurn } from './ai.js';

let activeBattle = null;
export function getActiveBattle() { return activeBattle; }

const ARENA_AMBIENT = {
  snow: 'snow', castle: 'embers', night: 'embers', prison: 'embers', shrine: 'dust', temple: 'dust',
};

async function runBattleLoop(state) {
  state.round = 0;
  state.turnIndex = 0;
  state.order = [];
  while (true) {
    if (allDead(state.enemies)) return 'victory';
    if (allDead(state.allies)) return 'defeat';
    if (state.fleeResult) return 'flee';
    if (!state.order.length || state.turnIndex >= state.order.length) beginRound(state);
    const actor = state.order[state.turnIndex];
    if (!actor) { state.turnIndex++; continue; }
    if (actor.hp <= 0) { state.turnIndex++; continue; }
    state.current = actor;
    state.phase = actor.isEnemy ? 'enemy' : 'command';
    syncHUD(state);
    await wait(actor.isEnemy ? 130 : 45);
    const skipped = tickStart(state, actor);
    syncHUD(state);
    if (!skipped) {
      if (actor.isEnemy) await enemyTurn(state, actor);
      else {
        const r = await allyTurn(state, actor);
        if (r === 'flee') return 'flee';
      }
    }
    endTurnStatus(actor);
    syncHUD(state);
    state.turnIndex++;
    await wait(60);
    if (allDead(state.enemies)) return 'victory';
    if (allDead(state.allies)) return 'defeat';
    if (state.fleeResult) return 'flee';
  }
}

function resetBattle(state) {
  state.enemies = state.enemyIds.map((id, i) => makeEnemy(id, i, state.enemyScale));
  for (const m of state.allies) {
    m.hp = m.maxHp;
    m.mp = m.maxMp;
    m.status = {};
    m.buffs = [];
    m.defending = false;
    m.flashT = 0;
    m.anim = null;
  }
  state.logMsgs = [];
  state.order = [];
  state.turnIndex = 0;
  state.round = 0;
  state.current = null;
  state.phase = 'command';
  state.fleeResult = false;
  if (state.fx) state.fx.clear();
  setupBattleUI(state);
}

async function victory(state) {
  const game = state.game;
  const xp = state.enemies.reduce((n, e) => n + (e.xp || 0), 0);
  const gold = state.enemies.reduce((n, e) => n + (e.gold || 0), 0);
  game.gold += gold;
  game.battlesWon = (game.battlesWon || 0) + 1;
  const levelUps = [];
  for (const m of game.party) {
    if (m.hp <= 0) m.hp = Math.max(1, Math.round(m.maxHp * 0.15));
    m.xp += xp;
    while (m.xp >= xpToNext(m.level) && m.level < 60) {
      m.xp -= xpToNext(m.level);
      const gains = levelUpMember(m, 1);
      levelUps.push({ member: m, gains });
    }
  }
  for (const m of game.party) {
    m.status = {}; m.buffs = []; m.defending = false; m.flashT = 0; m.anim = null;
    m.celebrate = rand(0, 0.5);
  }
  // A short celebration plays before the results modal: the party hops, gold
  // motes rise and the last enemy bursts in a bright flash.
  state.victoryT = 1.0;
  for (const e of state.enemies) {
    const p = battleActorPos(e);
    state.fx.impact(p.x, p.y, { color: '#ffe6a0' });
    state.fx.burst(p.x, p.y - 20, {
      count: 22, colors: ['#ffe6a0', '#fff6d8', '#e7c77b'],
      speedMin: 30, speedMax: 130, gravity: -46, glow: true, streak: true,
    });
  }
  state.fx.flashScreen('#ffe6a0', 0.28, 0.45);
  audio.playMusic('victory', { restart: true });
  audio.sfx('victory');
  await wait(520);
  const lvHtml = levelUps.length
    ? `<div class="levelup-list">${levelUps.map(({ member, gains }) => {
        const g = gains[0];
        const newSkills = g.newSkills.map((sid) => SKILLS[sid]?.name).filter(Boolean);
        return `<div class="levelup-row"><b>${member.name}</b> alcançou o nível ${member.level}!${newSkills.length ? `<span class="newskill">Nova habilidade: ${newSkills.join(', ')}</span>` : ''}</div>`;
      }).join('')}</div>`
    : '';
  await ui.modal({
    kicker: 'Vitória',
    title: 'A aurora resiste',
    sub: `+${xp} XP · +${gold} ◈`,
    body: `<p style="font-size:18px;color:#c9c5b8;text-align:center">A poeira baixa. O caminho continua.</p>${lvHtml}`,
    actions: [{ label: 'Continuar', value: 'ok', primary: true }],
  });
  if (levelUps.length) audio.sfx('levelup');
  syncHUD(state);
  ui.updateHUD(game);
}

async function defeat(state) {
  audio.playMusic('defeat', { restart: true });
  audio.sfx('defeat');
  const choice = await ui.modal({
    kicker: 'Derrota',
    title: 'A aurora se apagou',
    sub: 'Mas o amanhecer insiste.',
    body: '<p style="font-size:18px;color:#c9c5b8;text-align:center">Kael cai. Por um instante, não há mais nada — só o eco de uma promessa.<br><br>Você pode tentar novamente ou voltar ao título.</p>',
    actions: [
      { label: 'Tentar novamente', value: 'retry', primary: true },
      { label: 'Voltar ao título', value: 'title', cancel: true },
    ],
  });
  return choice;
}

export async function startBattle(game, ids, opts = {}) {
  const state = {
    game,
    allies: game.party,
    enemies: [],
    enemyIds: ids,
    enemyScale: opts.scale || 1,
    ctx: document.getElementById('game').getContext('2d'),
    w: window.innerWidth, h: window.innerHeight,
    bg: opts.bg || 'forest',
    ambient: opts.ambient || ARENA_AMBIENT[opts.bg] || 'dust',
    canFlee: opts.canFlee !== false,
    time: 0, lastTime: 0,
    current: null, phase: 'command', round: 0,
    order: [], turnIndex: 0,
    log: [], logMsgs: [],
    fx: null, hoverTarget: null,
    fleeResult: false,
    hitstop: 0, zoom: 0, hurtT: 0, introT: 0.4,
  };
  activeBattle = state;
  state.enemies = ids.map((id, i) => makeEnemy(id, i, state.enemyScale));
  setupBattleUI(state);
  audio.playMusic(opts.boss ? 'boss' : 'battle', { restart: true });
  logMsg(state, opts.intro || 'O inimigo bloqueia o caminho!');
  syncHUD(state);
  await wait(240);

  let outcome = 'ok';
  while (true) {
    const result = await runBattleLoop(state);
    if (result === 'victory') {
      await victory(state);
      break;
    }
    if (result === 'flee') {
      audio.sfx('flee');
      logMsg(state, 'O grupo recua.');
      await wait(400);
      outcome = 'flee';
      break;
    }
    const choice = await defeat(state);
    if (choice === 'retry') {
      resetBattle(state);
      audio.playMusic(opts.boss ? 'boss' : 'battle', { restart: true });
      logMsg(state, 'A aurora responde. Levante-se.');
      syncHUD(state);
      await wait(260);
      continue;
    }
    teardownBattleUI();
    activeBattle = null;
    return 'title';
  }

  teardownBattleUI();
  activeBattle = null;
  audio.stopMusic(0.3);
  return outcome;
}
