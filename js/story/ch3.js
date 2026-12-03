// story/ch3.js — CHAPTER III
import { set, lines, fight } from './shared.js';

export const ch3 = {
  async prison_wake(g, ctx) {
    if (g.flags.wokePrison) return;
    set(g, 'wokePrison');
    ctx.chapter(2);
    await lines([
      ['Narrador', 'Três anos. O abismo não tem dias, só o eco de uma gota caindo.'],
      ['Kael', '...'],
      ['Garrick', 'Ainda vivo, garoto?'],
      ['Kael', 'Quem...?'],
      ['Garrick', 'Garrick. Último cavaleiro da Velha Guarda. Pelo menos era, antes de Dorian me jogar aqui por fazer perguntas demais.'],
      ['Kael', 'Dorian é o regente agora.'],
      ['Garrick', 'E você é o ladrão que roubou a Brasa. Ouvi os guardas. A história é boa. Mentira bem contada.'],
      ['Kael', 'Lyra... ela estava lá.'],
      ['Garrick', 'A garota que você amava? Dorian a usa como usa todos. Mas não é isso que te mantém acordado, é?'],
      ['Kael', 'Não.'],
      ['Garrick', 'Bom. Ódio é combustível. Mas não é destino. Fale comigo. Temos tempo.'],
    ]);
    ctx.quest('Fale com Garrick.');
  },

  async garrick_cell(g, ctx) {
    if (g.flags.garrickFree) {
      await lines([['Garrick', 'A saída é para baixo, garoto. E cuidado com o que encontra pelo caminho.']]);
      return;
    }
    set(g, 'garrickFree');
    await lines([
      ['Garrick', 'Quer sair daqui? Então me ouça. O carcereiro Groth tem a chave. E eu tenho um plano que exige duas pessoas e nenhuma dignidade.'],
      ['Kael', 'Estou ouvindo.'],
      ['Garrick', 'Dorian coroou-se regente. A Brasa Eterna está no castelo, e o povo de Brumalva passa fome enquanto ele vende milagres.'],
      ['Kael', 'E Lyra?'],
      ['Garrick', 'Viva. Perto dele. Não sei se por escolha ou por corrente. Se quiser respostas, precisamos sair.'],
      ['Narrador', 'Garrick chuta a fechadura enferrujada. O metal range, cede, e a cela se abre.'],
      ['Garrick', 'Ainda tenho um pouco de aço nos ossos. E você tem um nome para limpar.'],
    ]);
    ctx.join('garrick', 5);
    ctx.give('potion2', 2);
    set(g, 'cellOpen');
    ctx.quest('Saia da cela e atravesse o Forte Abissal.');
    await lines([
      ['Kael', 'Por que me ajudar?'],
      ['Garrick', 'Porque alguém precisa me lembrar que ainda sou um cavaleiro. E você precisa de alguém que saiba onde enfiar uma espada.'],
    ]);
  },

  async prison_guards(g, ctx) {
    if (g.flags.prisonGuardsDown) return;
    await lines([
      ['Guarda', 'Os ratos saíram da toca!'],
      ['Garrick', 'Fica atrás de mim, garoto. Ou melhor... fica ao meu lado.'],
    ]);
    await fight(g, ctx, ['guard', 'guard'], {
      bg: 'prison', canFlee: false,
      intro: 'Guardas reais bloqueiam o corredor.',
    });
    set(g, 'prisonGuardsDown');
    ctx.levelTo('kael', 4);
    ctx.levelTo('garrick', 5);
    await lines([
      ['Kael', 'Você luta como se não sentisse dor.'],
      ['Garrick', 'Sinto. Só não deixo ela decidir por mim.'],
      ['Narrador', 'No fundo do corredor, uma porta de ferro se abre. O cheiro de carvão e suor anuncia o carcereiro.'],
    ]);
    ctx.quest('Encontre o Carcereiro Groth no salão leste.');
  },

  async prison_jailer(g, ctx) {
    if (g.flags.jailerDown) return;
    await lines([
      ['Carcereiro Groth', 'O velho cavaleiro e o ladrão. Dorian pagou bem pela sua cabeça, Kael.'],
      ['Kael', 'Então venha receber.'],
      ['Carcereiro Groth', 'Eu quebrei homens maiores que você com uma mão.'],
      ['Garrick', 'E eu ensinei esse garoto a não quebrar.'],
    ]);
    await fight(g, ctx, ['jailer', 'guard'], {
      boss: true, bg: 'prison', canFlee: false,
      intro: 'Groth ergue o clavão. O chão treme.',
    });
    set(g, 'jailerDown');
    set(g, 'prisonEscape');
    ctx.levelTo('kael', 5);
    ctx.levelTo('garrick', 6);
    await lines([
      ['Narrador', 'Groth cai de joelhos. A chave do portão rola pelo chão.'],
      ['Garrick', 'A saída leste. O portão dos fundos. Vamos.'],
      ['Kael', 'E depois?'],
      ['Garrick', 'Depois a gente decide o que fazer com a raiva.'],
    ]);
    ctx.quest('Fuja pelo portão leste do forte.');
  },

  async prison_escape(g, ctx) {
    if (g.flags.escapedPrison) return;
    set(g, 'escapedPrison');
    await lines([
      ['Narrador', 'O portão se abre para um vento que Kael não sentia há três anos. A neve do Pico do Amanhecer brilha como vidro.'],
      ['Kael', 'Lá em cima... o Santuário da Aurora.'],
      ['Garrick', 'A lenda diz que a primeira luz do amanhecer escolhe um portador. Se Dorian teme alguma coisa, é isso.'],
    ]);
    ctx.chapter(3);
    ctx.quest('Atravesse o Pico do Amanhecer.');
    await ctx.goto('mountain', 13, 18, 'up', { fade: 650 });
  },
};
