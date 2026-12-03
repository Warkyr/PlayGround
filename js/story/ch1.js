// story/ch1.js — CHAPTER I
import { set, lines, fight } from './shared.js';

export const ch1 = {
  async village_intro(g, ctx) {
    if (g.flags.introDone) return;
    set(g, 'introDone');
    ctx.chapter(0);
    await lines([
      ['Narrador', 'Brumalva cheira a trigo e fumaça doce. É o Festival da Colheita, e pela primeira vez em três anos Kael tem motivos para sorrir.'],
      ['Kael', 'Se eu demorar mais, Lyra vai jogar minha torta no rio.'],
      ['Narrador', 'Ele não sabe que esta será a última noite em que chamará este lugar de lar.'],
    ]);
    ctx.quest('Encontre Lyra no centro da vila.');
  },

  async lyra_festival(g, ctx) {
    if (g.flags.talkedLyra) {
      await lines([
        ['Lyra', 'Dorian está no norte da praça. E Kael... não demore. Quero conversar depois do festival.'],
      ]);
      return;
    }
    set(g, 'talkedLyra');
    await lines([
      ['Lyra', 'Você veio! Achei que ia passar o festival consertando cercas.'],
      ['Kael', 'Consertei a cerca. Depois a ponte. Depois o telhado do Tolan — e ele ainda me deve três moedas.'],
      ['Lyra', 'Você é impossível.'],
      ['Kael', 'E ainda assim você está aqui.'],
      ['Lyra', 'Ainda estou com o medalhão. Não tiro nem para dormir.'],
      ['Narrador', 'Ela toca o pingente de prata no peito. O metal brilha como se guardasse o calor dela.'],
      ['Lyra', 'Dorian estava procurando você. Disse que tem algo para mostrar no Santuário da Brasa, ao norte.'],
      ['Kael', 'Dorian sempre tem algo para mostrar.'],
      ['Lyra', 'Kael... depois do festival, quero conversar. Sobre nós.'],
    ]);
    ctx.quest('Fale com Dorian, no norte da vila.');
  },

  async dorian_village(g, ctx) {
    if (g.flags.festivalDone) {
      await lines([
        ['Dorian', 'Ao anoitecer, no Santuário. Não conte a ninguém. Nem a Lyra.'],
      ]);
      return;
    }
    set(g, 'festivalDone');
    await lines([
      ['Dorian', 'Kael! O herói do festival. Ainda tem farinha no cabelo.'],
      ['Kael', 'É o preço da glória.'],
      ['Dorian', 'Preciso te mostrar uma coisa no Santuário da Brasa. Algo que muda tudo. Ao anoitecer.'],
      ['Kael', 'Você está estranho.'],
      ['Dorian', 'Estou apenas... ansioso.'],
      ['Narrador', 'Dorian sorri. É o mesmo sorriso de quando eram crianças. Por isso Kael não percebe o que há por trás dele.'],
    ]);
    ctx.quest('Investigue os uivos ao norte da vila.');
  },

  async elder_village(g, ctx) {
    if (g.flags.festivalDone) {
      await lines([
        ['Anciã Maeve', 'Ouvi uivos. A Brasa está inquieta. E Dorian anda perto do santuário demais para o meu gosto.'],
        ['Kael', 'Dorian é meu amigo, Maeve.'],
        ['Anciã Maeve', 'Amizade não é escudo, menino. É uma porta que a gente escolhe deixar aberta.'],
      ]);
      return;
    }
    await lines([
      ['Anciã Maeve', 'Kael. Ainda carregando lenha para todo mundo?'],
      ['Kael', 'Alguém precisa.'],
      ['Anciã Maeve', 'A Brasa Eterna já ardeu por duzentos anos. Enquanto ela queimar, Brumalva não conhece inverno.'],
      ['Kael', 'E se apagar?'],
      ['Anciã Maeve', 'Aí o reino aprende o que é frio de verdade.'],
    ]);
  },

  async merchant_village(g, ctx) {
    await lines([
      ['Tolan', 'Kael! Meu cliente favorito. E o único que me deve três moedas.'],
      ['Kael', 'Considere um investimento no seu futuro.'],
      ['Tolan', 'O futuro paga juros. Veja o que tenho.'],
    ]);
    await ctx.shop(['potion', 'potion2', 'ether', 'antidote', 'bomb', 'smoke'], 'Tolan · Mercador');
  },

  async blacksmith_village(g, ctx) {
    if (!g.flags.metBlacksmith) {
      set(g, 'metBlacksmith');
      await lines([
        ['Haldor', 'Kael. Ainda usando a espada do seu pai? Ela já viu mais lenha do que aço.'],
        ['Kael', 'Ela nunca reclamou.'],
        ['Haldor', 'Armas boas não reclamam. Elas só duram. Deixe-me mostrar o que saiu da forja.'],
      ]);
    } else {
      await lines([
        ['Haldor', 'A bigorna está quente. Se o ouro estiver frio, volte depois.'],
      ]);
    }
    await ctx.weaponShop(['ironSword', 'steelSword'], 'Haldor · Ferreiro');
  },

  async blacksmith_night(g, ctx) {
    if (!g.flags.metAnka) {
      set(g, 'metAnka');
      await lines([
        ['Ferreira Anka', 'Então vocês são os loucos que vão enfrentar Dorian.'],
        ['Garrick', 'Loucos ou desesperados. A diferença é o aço.'],
        ['Ferreira Anka', 'Então escolham bem. O que tenho aqui foi feito para durar uma revolução.'],
      ]);
    } else {
      await lines([
        ['Ferreira Anka', 'A forja não dorme. Nem a resistência.'],
      ]);
    }
    await ctx.weaponShop([
      'steelSword', 'dawnblade',
      'steelGreatsword', 'bulwark',
      'crystalStaff', 'auroraStaff',
      'blessedStaff', 'dawnStaff',
    ], 'Ferreira Anka · Forja da Resistência');
  },

  async child_village(g, ctx) {
    await lines([
      ['Pip', 'Kael! Kael! Você vai casar com a Lyra?'],
      ['Kael', 'Quem foi que disse isso?'],
      ['Pip', 'Todo mundo. Menos o Dorian. Ele fica com uma cara estranha quando falam dela.'],
      ['Kael', 'Dorian é só... sério.'],
      ['Pip', 'Sério é quem não sabe rir. Eu não confio em gente que não sabe rir.'],
    ]);
  },

  async garrick_village(g, ctx) {
    await lines([
      ['Garrick', 'Então você é o lenhador que todos chamam de herói.'],
      ['Kael', 'Eu só ajudo as pessoas.'],
      ['Garrick', 'É o que todo herói diz antes de descobrir o preço.'],
      ['Kael', 'Quem é você?'],
      ['Garrick', 'Alguém que já escolheu errado. A espada não faz o homem, garoto. A escolha faz. Lembre disso quando o mundo pedir que você escolha.'],
    ]);
  },

  async villager_village(g, ctx) {
    const who = g.flags.festivalDone
      ? 'Depois do festival, a vila fica quieta demais. Não gosto disso.'
      : 'O festival deste ano está maior! A Brasa deve estar contente.';
    await lines([['Narrador', who]]);
  },

  async farmer_village(g, ctx) {
    if (g.flags.festivalDone) {
      await lines([
        ['Bento', 'Os cães não voltaram esta noite. Isso devia me deixar aliviado.'],
        ['Bento', 'Mas o gado também não. Nem os pássaros. A vila inteira está prendendo a respiração.'],
      ]);
      return;
    }
    await lines([
      ['Bento', 'Kael! Se ver o Pip correndo perto do poço, manda ele voltar. A colheita não se carrega sozinha.'],
      ['Kael', 'Pip tem sete anos e energia para três colheitas.'],
      ['Bento', 'É por isso que eu planto e ele colhe. Todo mundo sai ganhando.'],
    ]);
  },

  async sena_home(g, ctx) {
    if (!g.flags.metSena) {
      set(g, 'metSena');
      await lines([
        ['Sena', 'Kael! Entra, entra. Deixei pão na mesa e sopa no fogo.'],
        ['Kael', 'Mãe, eu moro aqui.'],
        ['Sena', 'E mesmo assim esquece de comer. Senta.'],
        ['Narrador', 'A casa cheira a lenha, pão e ervas secas. É pequena, mas cada canto parece maior por dentro.'],
        ['Sena', 'A Lyra passou por aqui procurando você. Disse que queria conversar depois do festival.'],
        ['Kael', 'Eu sei. Estou... pensando no que dizer.'],
        ['Sena', 'Então pense menos e escute mais. Funcionou com seu pai.'],
      ]);
      return;
    }
    if (g.flags.festivalDone) {
      await lines([
        ['Sena', 'Dorian esteve estranho hoje. Não gosto do jeito que ele olha para o norte.'],
        ['Kael', 'Eu vou falar com ele.'],
        ['Sena', 'Fale. Mas leve a espada. E volte para jantar.'],
      ]);
      return;
    }
    await lines([
      ['Sena', 'O pão está esfriando. E você ainda está de pé.'],
      ['Kael', 'Só mais um pouco, mãe.'],
      ['Sena', 'Foi o que seu pai disse. Depois foi embora e a sopa ficou.'],
      ['Kael', 'Eu volto.'],
      ['Sena', 'Eu sei. Só estou lembrando você de que voltar também é uma escolha.'],
    ]);
  },

  async nina_home(g, ctx) {
    if (!g.flags.ninaGift) {
      set(g, 'ninaGift');
      await lines([
        ['Nina', 'Kael! A Anciã saiu para a praça. Eu fiquei cuidando das ervas.'],
        ['Kael', 'Você está aprendendo com ela?'],
        ['Nina', 'Tentando. Metade do que ela diz eu entendo depois de dormir.'],
        ['Nina', 'Leva esta poção. Fiz ontem. Ainda tem gosto de mato, mas funciona.'],
        ['Narrador', 'Nina entrega um frasco pequeno, tampado com cera e um barbante verde.'],
      ]);
      ctx.give('potion', 1);
      return;
    }
    if (g.flags.festivalDone) {
      await lines([
        ['Nina', 'A Anciã voltou falando de uivos. Disse para eu não sair depois do escuro.'],
        ['Nina', 'Kael... você vai voltar, né?'],
        ['Kael', 'Vou.'],
        ['Nina', 'Então eu guardo mais uma poção para você.'],
      ]);
      return;
    }
    await lines([
      ['Nina', 'Se a Anciã perguntar, eu terminei de secar todas as folhas.'],
      ['Kael', 'E terminou?'],
      ['Nina', 'Quase todas. A metade que importa.'],
    ]);
  },

  async guard_gate(g, ctx) {
    if (g.flags.festivalDone) {
      await lines([
        ['Guarda', 'Se for ao norte, leve aço. E não confie em sorrisos bonitos.'],
      ]);
    } else {
      await lines([
        ['Guarda', 'O portão norte fica fechado até o festival acabar. E ultimamente... há uivos no bosque.'],
      ]);
    }
  },

  async wolves_attack(g, ctx) {
    if (g.flags.wolvesDone) return;
    await lines([
      ['Narrador', 'Um grito corta o festival. Duas crianças correm do bosque, perseguidas por lobos cinzentos.'],
      ['Pip', 'Kael! Socorro!'],
      ['Kael', 'Pip! Atrás de mim!'],
    ]);
    await fight(g, ctx, ['wolf', 'wolf'], {
      bg: 'village', canFlee: false,
      intro: 'Os lobos cercam as crianças. Kael ergue o que tem: coragem e um machado.',
    });
    set(g, 'wolvesDone');
    set(g, 'northOpen');
    ctx.give('potion', 2);
    await lines([
      ['Narrador', 'Os lobos recuam para a escuridão. As crianças choram, mas estão inteiras.'],
      ['Pip', 'Você é o maior herói de Brumalva!'],
      ['Kael', 'Hoje eu só quero que todo mundo volte para casa.'],
    ]);
    ctx.quest('Vá ao Santuário da Brasa, ao norte do bosque.');
  },

  async forest_night(g, ctx) {
    if (g.flags.forestSeen) return;
    set(g, 'forestSeen');
    await lines([
      ['Narrador', 'O bosque engole o som do festival. Entre as árvores, uma luz azul pulsa: o Santuário da Brasa.'],
      ['Kael', 'Dorian disse ao anoitecer. Estranho... não há guardas.'],
      ['Narrador', 'No silêncio, o medalhão de prata no bolso de Kael parece pesar mais.'],
    ]);
    ctx.quest('Entre no Santuário da Brasa.');
  },
};
