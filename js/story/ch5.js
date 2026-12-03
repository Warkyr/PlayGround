// story/ch5.js — CHAPTER V
import { set, lines, fight } from './shared.js';
import { ui } from '../ui.js';

export const ch5 = {
  async night_arrival(g, ctx) {
    if (g.flags.nightArrived) return;
    set(g, 'nightArrived');
    await lines([
      ['Narrador', 'Brumalva não tem mais festivais. As casas estão apagadas, e soldados de Dorian marcham sob bandeiras vermelhas.'],
      ['Kael', 'O lugar onde eu cresci...'],
      ['Mira', 'Olhe para eles. Não estão protegendo. Estão ocupando.'],
      ['Garrick', 'A resistência deve estar nas ruínas ao sul. Maeve ainda vive?'],
      ['Kael', 'Se alguém sobreviveu, é ela.'],
    ]);
    ctx.quest('Encontre a resistência de Brumalva.');
  },

  async night_elder(g, ctx) {
    await lines([
      ['Anciã Maeve', 'Kael? Pelos deuses... você está vivo.'],
      ['Kael', 'Maeve. O que aconteceu?'],
      ['Anciã Maeve', 'Dorian tomou o trono. A Brasa Eterna queima no castelo, mas não aquece mais as casas. Ele chama de ordem. Nós chamamos de fome.'],
      ['Kael', 'E Lyra?'],
      ['Anciã Maeve', 'Ela está no castelo. Dizem que é a voz dele. Dizem também que chora à noite. Não sei o que acreditar.'],
      ['Anciã Maeve', 'Fale com Brann, nas ruínas. Ele tem um plano — e uma teimosia que vai te matar.'],
    ]);
    ctx.quest('Fale com Brann, o líder da resistência.');
  },

  async night_resistance(g, ctx) {
    if (g.flags.talkedResistance) {
      await lines([['Brann', 'Varek está no centro da vila. Quanto antes ele cair, antes a cidade respira.']]);
      return;
    }
    set(g, 'talkedResistance');
    await lines([
      ['Brann', 'Então o fantasma do Forte Abissal voltou. Ouvi dizer que você matou o carcereiro com uma colher.'],
      ['Kael', 'Foi uma colher grande.'],
      ['Brann', 'Gosto de você. Precisamos de alguém para abrir o caminho até o castelo. Sir Varek comanda a ocupação. Se ele cair, a cidade respira.'],
      ['Mira', 'E Dorian?'],
      ['Brann', 'Dorian não sai do castelo. Ele tem medo do povo. E medo é uma porta.'],
      ['Brann', 'Leve isto. A resistência economizou durante meses.'],
    ]);
    ctx.give('potion2', 2);
    ctx.give('elixir', 1);
    ctx.quest('Derrote Sir Varek no centro de Brumalva.');
  },

  async night_guard(g, ctx) {
    if (g.flags.nightGuardDown) {
      await lines([['Narrador', 'Os guardas que sobraram evitam seu olhar.']]);
      return;
    }
    await lines([
      ['Guarda', 'Toque o sino, e a cidade queima. Volte para a sua casa, lenhador.'],
      ['Kael', 'Minha casa está aqui. E você está nela.'],
    ]);
    await fight(g, ctx, ['guard', 'hound'], {
      bg: 'night', canFlee: false,
      intro: 'A patrulha de Dorian avança.',
    });
    set(g, 'nightGuardDown');
    await lines([
      ['Narrador', 'A última patrulha cai. Uma janela se acende ao longe — alguém viu.'],
    ]);
    ctx.quest('Derrote Sir Varek no centro de Brumalva.');
  },

  async night_varek(g, ctx) {
    if (g.flags.varekDown) return;
    await lines([
      ['Sir Varek', 'O lenhador traidor. Dorian falou de você. Disse que era teimoso.'],
      ['Kael', 'Dorian fala demais.'],
      ['Sir Varek', 'Ele também disse que você ainda ama a garota. Isso te torna previsível.'],
      ['Kael', 'E você é previsível por obedecer.'],
      ['Sir Varek', 'Eu obedeço porque alguém precisa manter este reino de pé.'],
    ]);
    await fight(g, ctx, ['champion', 'guard'], {
      boss: true, bg: 'night', canFlee: false,
      intro: 'Sir Varek ergue a espada carmesim.',
    });
    set(g, 'varekDown');
    set(g, 'manorOpen');
    ctx.levelTo('kael', 9);
    ctx.levelTo('garrick', 9);
    ctx.levelTo('mira', 9);
    await lines([
      ['Narrador', 'Varek cai. Do bolso de seu manto, um decreto selado com a marca de Dorian.'],
      ['Mira', '“A portadora da Brasa não deve ser ferida. Dorian.”'],
      ['Kael', 'Portadora?'],
      ['Garrick', 'A Brasa não escolhe o rei. Ela escolhe um recipiente. Lyra não é cúmplice. Ela é a prisão.'],
      ['Kael', 'Onde ela está?'],
      ['Garrick', 'Ainda nesta vila. Eu a vi no terraço da casa grande.'],
    ]);
    ctx.quest('Procure Lyra no centro da vila.');
  },

  async night_lyra(g, ctx) {
    if (g.flags.lyraJoined) {
      await lines([['Lyra', 'O castelo espera. Eu sinto a Brasa puxando. Vamos.']]);
      return;
    }
    await lines([
      ['Lyra', 'Kael.'],
      ['Kael', 'Três anos.'],
      ['Lyra', 'Eu sei.'],
      ['Kael', 'Você estava lá. Você me viu ser levado.'],
      ['Lyra', 'Dorian segurou a Brasa contra o peito do meu pai. Ele disse que, se eu abrisse a boca, o fogo consumiria ele primeiro. Eu escolhi. Todos os dias, eu escolhi.'],
      ['Kael', 'Você poderia ter me contado.'],
      ['Lyra', 'Como? Eu era a voz dele. O que eu dissesse, ele transformava em lei. A única coisa que eu podia proteger era a vida de vocês. A sua... e a do meu pai.'],
      ['Kael', 'E agora?'],
      ['Lyra', 'Agora ele quer que eu acenda a Brasa no castelo. Se eu fizer, o reino inteiro vira combustível. Se eu não fizer, ele mata todo mundo que amo. De novo.'],
      ['Mira', 'Então não deixamos ele escolher.'],
      ['Garrick', 'A Lâmina Aurora foi feita para apagar a Brasa. Se alguém pode chegar perto dela, é você, Lyra.'],
      ['Lyra', 'Você confiaria em mim?'],
    ]);
    const choice = await ui.choice('O que Kael responde?', [
      { label: 'Eu confio em você.', value: 'trust' },
      { label: 'Prove que mudou.', value: 'prove' },
    ]);
    set(g, 'trustedLyra', choice === 'trust');
    if (choice === 'trust') {
      await lines([
        ['Kael', 'Eu não confio no que aconteceu. Mas confio em quem você escolhe ser agora.'],
        ['Lyra', 'Então eu vou escolher certo.'],
      ]);
    } else {
      await lines([
        ['Kael', 'Você tem uma chance. Uma. Não desperdice.'],
        ['Lyra', 'Uma é mais do que eu mereço.'],
      ]);
    }
    set(g, 'lyraJoined');
    ctx.join('lyra', 9);
    ctx.levelTo('kael', 9);
    ctx.levelTo('garrick', 9);
    ctx.levelTo('mira', 9);
    ctx.healAll(1);
    ctx.give('locket', 1);
    await lines([
      ['Narrador', 'Lyra tira o medalhão de prata do bolso e o coloca na mão de Kael.'],
      ['Lyra', 'Eu guardei. Todos esses anos.'],
      ['Kael', 'Então vamos terminar isso. Juntos.'],
    ]);
    ctx.quest('Vá ao Castelo de Valdoria. Enfrente Dorian.');
  },
};
