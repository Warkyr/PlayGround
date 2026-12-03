// battle/ai.js — player command loop and enemy decision making
import { wait, chance, pick } from '../util.js';
import { audio } from '../audio.js';
import { ui } from '../ui.js';
import { SKILLS, ITEMS } from '../data.js';
import {
  logMsg, syncHUD, commandMenu, skillMenu, itemMenu, targetMenu, battleActorPos,
} from '../battle-ui.js';
import { performSkill, basicAttack, damageTarget, healTarget } from './combat.js';

async function pickPlayerTarget(state, actor, sk) {
  // `null` means the player cancelled; `undefined` means the skill needs no
  // explicit target (self / all allies / all enemies). Keeping those two
  // states distinct is what lets area and self skills actually resolve.
  if (sk.target === 'enemy') {
    return await targetMenu(state, { side: 'enemy' });
  }
  if (sk.target === 'ally') {
    return await targetMenu(state, { side: 'ally' });
  }
  if (sk.target === 'deadAlly') {
    const dead = state.allies.filter((m) => m.hp <= 0);
    if (!dead.length) { ui.toast('Nenhum aliado caído.', 'red', '✚'); return null; }
    const t = await targetMenu(state, { side: 'ally', allowDead: true, onlyDead: true });
    if (!t) return null;
    return t;
  }
  return undefined;
}

async function useBattleItem(state, actor, id) {
  const it = ITEMS[id];
  const game = state.game;
  if (!it || !game.inventory[id]) return 'cancelled';
  let targets = [];
  if (it.target === 'ally') {
    const t = await targetMenu(state, { side: 'ally', allowDead: false });
    if (!t) return 'cancelled';
    targets = [t];
  } else if (it.target === 'allEnemies') {
    targets = state.enemies.filter((e) => e.hp > 0);
  } else {
    targets = [actor];
  }

  if (it.heal && targets.every((t) => t.hp >= t.maxHp)) {
    ui.toast('Ninguém precisa de cura.', 'red', '♥');
    return false;
  }
  if (it.mp && targets.every((t) => t.mp >= t.maxMp)) {
    ui.toast('Ninguém precisa de MP.', 'red', '✦');
    return false;
  }

  logMsg(state, `${actor.name} usa <b>${it.name}</b>.`);
  if (it.heal) {
    for (const t of targets) {
      if (t.hp < t.maxHp) healTarget(state, t, it.heal);
    }
  }
  if (it.mp) {
    for (const t of targets) {
      if (t.mp >= t.maxMp) continue;
      t.mp = Math.min(t.maxMp, t.mp + it.mp);
      const p = battleActorPos(t);
      state.fx.number(p.x, p.y, `+${it.mp} MP`, { color: '#8ac8ff', size: 20 });
    }
  }
  if (it.cure) for (const t of targets) t.status = {};
  if (it.full) {
    for (const t of targets) {
      t.hp = t.maxHp; t.mp = t.maxMp; t.status = {};
      const p = battleActorPos(t);
      state.fx.ring(p.x, p.y, { r0: 10, r1: 70, color: '#ffe6a0', width: 3 });
    }
  }
  if (it.damage) {
    for (const t of targets) {
      damageTarget(state, actor, t, it.damage, { color: '#ff9a4a' });
      state.fx.burst(battleActorPos(t).x, battleActorPos(t).y, { count: 18, colors: ['#ff9a4a', '#ffd27a'], speedMin: 40, speedMax: 170 });
    }
    state.fx.shake(6, 0.25);
  }
  if (it.flee) {
    state.fleeResult = true;
    logMsg(state, 'A fumaça cobre a fuga.');
    audio.sfx('flee');
  }
  game.inventory[id]--;
  if (game.inventory[id] <= 0) delete game.inventory[id];
  audio.sfx(it.heal ? 'heal' : it.damage ? 'fire' : 'buff');
  syncHUD(state);
  await wait(190);
  return true;
}

async function allyTurn(state, actor) {
  while (true) {
    state.phase = 'command';
    state.current = actor;
    syncHUD(state);
    const cmd = await commandMenu(state, actor);
    if (cmd === 'attack') {
      state.phase = 'target';
      const target = await targetMenu(state, { side: 'enemy' });
      if (!target) continue;
      await basicAttack(state, actor, target);
      return;
    }
    if (cmd === 'skill') {
      const sid = await skillMenu(state, actor);
      if (!sid) continue;
      const sk = SKILLS[sid];
      if (actor.mp < sk.cost) { ui.toast('MP insuficiente.', 'red', '✦'); continue; }
      state.phase = 'target';
      const target = await pickPlayerTarget(state, actor, sk);
      if (target === null) continue;
      await performSkill(state, actor, sid, target);
      return;
    }
    if (cmd === 'item') {
      while (true) {
        const id = await itemMenu(state, state.game);
        if (!id) break;
        const used = await useBattleItem(state, actor, id);
        if (used === 'cancelled') continue;
        if (used) return;
      }
      continue;
    }
    if (cmd === 'defend') {
      actor.defending = true;
      audio.sfx('guard');
      logMsg(state, `${actor.name} ergue a guarda.`);
      const p = battleActorPos(actor);
      state.fx.ring(p.x, p.y, { r0: 8, r1: 50, color: '#8ac8ff' });
      syncHUD(state);
      await wait(140);
      return;
    }
    if (cmd === 'flee') {
      if (!state.canFlee) {
        ui.toast('Não é possível fugir desta batalha.', 'red', '➜');
        continue;
      }
      const ok = chance(0.55 + (actor.lck || 0) * 0.01);
      audio.sfx(ok ? 'flee' : 'cancel');
      if (ok) {
        state.fleeResult = true;
        logMsg(state, 'O grupo escapa.');
        await wait(220);
        return 'flee';
      }
      logMsg(state, 'A fuga falhou!');
      await wait(160);
      return;
    }
  }
}

async function enemyTurn(state, actor) {
  const usable = actor.skills.map((id) => ({ id, sk: SKILLS[id] })).filter((s) => s.sk);
  let choice = null;
  if (actor.hp < actor.maxHp * 0.42) {
    choice = usable.find((s) => s.sk.kind === 'heal');
  }
  if (!choice && chance(0.16)) choice = { id: null, sk: { name: 'Ataque', kind: 'phys', power: 1, element: 'none', fx: 'slash', sfx: 'hit' } };
  if (!choice) choice = usable.length ? pick(usable) : null;
  if (!choice) {
    const target = pick(state.allies.filter((a) => a.hp > 0));
    if (target) await basicAttack(state, actor, target);
    return;
  }
  if (!choice.id) {
    const target = pick(state.allies.filter((a) => a.hp > 0));
    if (target) await basicAttack(state, actor, target);
    return;
  }
  await performSkill(state, actor, choice.id, null, true);
}

export { allyTurn, enemyTurn };
