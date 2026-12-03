// story/shared.js — small helpers shared by every chapter script
import { ui } from '../ui.js';

export const TITLE_EXIT = { titleExit: true };

export const set = (g, flag, value = true) => { g.flags[flag] = value; };

export async function lines(list) {
  for (const l of list) {
    if (Array.isArray(l)) await ui.say(l[0], l[1], l[2]);
    else await ui.say('Narrador', l);
  }
}

export async function fight(g, ctx, ids, opts = {}) {
  const res = await ctx.battle(ids, opts);
  if (res === 'title') throw TITLE_EXIT;
  return res;
}

export async function finalBattle(g, ctx) {
  if (g.flags.finalStarted) return;
  set(g, 'finalStarted');
  await lines([
    ['Dorian', 'Aí está. O lenhador que virou lenda. A lenda que virou praga.'],
    ['Kael', 'Acabou, Dorian.'],
    ['Dorian', 'Acabou? Eu peguei um reino faminto e dei a ele um inimigo. Peguei uma garota assustada e dei a ela um propósito. Você só sabe destruir.'],
    ['Lyra', 'Você me deu uma corrente e chamou de propósito.'],
    ['Dorian', 'Lyra. Ainda defendendo o homem que te esqueceu?'],
    ['Kael', 'Eu nunca esqueci. Só parei de correr atrás do passado.'],
    ['Dorian', 'Então me mostre o futuro.'],
  ]);
  await fight(g, ctx, ['dorian', 'wraith'], {
    boss: true, bg: 'castle', canFlee: false,
    intro: 'Dorian ergue a Brasa Eterna. O trono se incendeia.',
  });
  set(g, 'dorianDown');
  await lines([
    ['Dorian', 'Você... ainda não entende. A Brasa não pode ser apagada. Ela só troca de dono.'],
    ['Lyra', 'Então eu serei a última.'],
    ['Narrador', 'Lyra segura a Lâmina Aurora. A Brasa Eterna grita — um som que atravessa pedra, carne e memória. E então... silêncio.'],
    ['Dorian', 'Eu só queria... que alguém lembrasse de mim.'],
    ['Kael', 'Eu lembro. É por isso que não vou te perdoar.'],
  ]);
  const choice = await ui.choice('O que Kael leva consigo?', [
    { label: 'Perdoar Lyra. Recomeçar.', value: 'forgive' },
    { label: 'Seguir em frente. Sozinho.', value: 'leave' },
  ]);
  set(g, 'forgaveLyra', choice === 'forgive');
  set(g, 'completed');
  g.completed = true;
  await ui.ending(g);
  return 'title';
}

