// story/ch6.js — CHAPTER VI
import { set, lines, fight, finalBattle } from './shared.js';

export const ch6 = {
  async castle_arrival(g, ctx) {
    if (g.flags.castleArrived) return;
    set(g, 'castleArrived');
    ctx.chapter(5);
    await lines([
      ['Narrador', 'O Castelo de Valdoria arde sem fumaça. As tochas queimam verde, e o ar cheira a ferro e mel.'],
      ['Lyra', 'Ele está no trono. Eu sinto a Brasa puxando.'],
      ['Garrick', 'Então vamos dar a ela um motivo para soltar.'],
      ['Mira', 'Pela primeira vez, eu gostaria de estar em uma taverna.'],
    ]);
    ctx.quest('Abra caminho até o trono.');
  },

  async castle_knights(g, ctx) {
    if (g.flags.castleKnightsDown) return;
    await lines([
      ['Dorian', 'Você demorou, Kael. Até a morte tem paciência.'],
      ['Narrador', 'Cavaleiros sombrios descem das galerias. Espectros sussurram entre as colunas.'],
      ['Garrick', 'Eu seguro a esquerda.'],
      ['Mira', 'Eu seguro a direita.'],
      ['Lyra', 'E eu seguro a Brasa.'],
    ]);
    await fight(g, ctx, ['darkknight', 'darkknight', 'wraith'], {
      bg: 'castle', canFlee: false,
      intro: 'A guarda sombria de Dorian bloqueia o salão.',
    });
    set(g, 'castleKnightsDown');
    ctx.levelTo('kael', 10);
    ctx.levelTo('garrick', 10);
    ctx.levelTo('mira', 10);
    ctx.levelTo('lyra', 10);
    ctx.healAll(1);
    await lines([
      ['Narrador', 'O último cavaleiro sombrio se desfaz. A porta do trono se abre sozinha.'],
      ['Kael', 'Dorian.'],
    ]);
    ctx.quest('Enfrente Dorian no trono.');
  },

  async final_dorian(g, ctx) {
    return finalBattle(g, ctx);
  },

  async final_battle(g, ctx) {
    return finalBattle(g, ctx);
  },
};
