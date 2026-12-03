// story/ch2.js — CHAPTER II
import { set, lines } from './shared.js';

export const ch2 = {
  async shrine_traitor(g, ctx) {
    if (g.flags.traitorSeen) return;
    set(g, 'traitorSeen');
    ctx.chapter(1);
    await lines([
      ['Narrador', 'O Santuário está em silêncio. Sobre o altar, o pedestal da Brasa Eterna — vazio.'],
      ['Dorian', 'Você demorou.'],
      ['Kael', 'Dorian? O que aconteceu? Onde está a Brasa?'],
      ['Dorian', 'Onde sempre esteve. Comigo.'],
      ['Narrador', 'Dorian ergue a mão. Entre os dedos, uma chama dourada pulsa como um coração doente.'],
      ['Kael', 'Você... roubou a Brasa?'],
      ['Dorian', 'Roubei? Eu a salvei. Este reino apodrece sob um fogo que só aquece os ricos. Vou acender uma aurora nova.'],
      ['Lyra', 'Kael, eu... eu sinto muito.'],
      ['Kael', 'Lyra? Você sabia?'],
      ['Lyra', 'Dorian disse que se eu não ajudasse, ele—'],
      ['Dorian', 'Lyra fez o que precisava. Assim como você fará.'],
      ['Narrador', 'Guardas saem das sombras. A lâmina de uma lança encosta nas costas de Kael.'],
      ['Dorian', 'O lenhador que roubou a Brasa. A história se escreve sozinha.'],
      ['Kael', 'Eu confiei em você. Nos dois.'],
      ['Lyra', 'Não olhe para mim assim. Por favor.'],
      ['Dorian', 'Três anos no Forte Abissal. Tempo suficiente para o mundo esquecer seu nome.'],
      ['Narrador', 'O último som que Kael ouve antes da escuridão é o medalhão de prata caindo no chão.'],
    ]);
    set(g, 'betrayed');
    set(g, 'brasaStolen');
    if (g.inventory.locket) delete g.inventory.locket;
    ctx.quest('Sobreviva ao Forte Abissal.');
    await ctx.goto('prison', 7, 4, 'down', { fade: 700 });
  },
};
