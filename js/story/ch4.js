// story/ch4.js — CHAPTER IV
import { set, lines, fight } from './shared.js';

export const ch4 = {
  async mountain_mira(g, ctx) {
    if (g.flags.metMira) return;
    await lines([
      ['Narrador', 'Um grito corta o vento. Uma maga de cabelo violeta recua diante de dois lobos glaciais.'],
      ['Mira', 'Se vocês vão me comer, pelo menos esperem eu terminar o feitiço!'],
      ['Kael', 'Garrick!'],
      ['Garrick', 'Eu vejo. Vai!'],
    ]);
    await fight(g, ctx, ['icewolf', 'icewolf'], {
      bg: 'snow',
      intro: 'Lobos glaciais atacam a maga encurralada.',
    });
    set(g, 'metMira');
    await lines([
      ['Mira', 'Você... não é um soldado de Dorian, é?'],
      ['Kael', 'Não.'],
      ['Mira', 'Ótimo. Porque eu estava prestes a morrer feio. Sou Mira. Maga errante, sobrevivente da purga, especialista em piadas ruins.'],
      ['Garrick', 'Nós vamos ao Santuário da Aurora.'],
      ['Mira', 'Que coincidência. Eu também. Ouço vozes no gelo. E uma delas conhece seu nome, Kael.'],
      ['Kael', 'Isso deveria me assustar?'],
      ['Mira', 'Provavelmente. Mas assustar é o que o gelo faz melhor.'],
    ]);
    ctx.join('mira', 6);
    ctx.levelTo('kael', 6);
    ctx.levelTo('garrick', 6);
    ctx.healAll(1);
    ctx.quest('Chegue ao topo do Pico do Amanhecer.');
  },

  async mountain_sentinel(g, ctx) {
    if (g.flags.sentinelDown) return;
    await lines([
      ['Narrador', 'Diante do portal de gelo, uma sentinela de pedra desperta. Runas azuis acendem em seu peito.'],
      ['Sentinela de Pedra', 'AQUELE QUE CARREGA A AURORA NÃO PASSA.'],
      ['Kael', 'Eu nem sei o que isso significa.'],
      ['Mira', 'Significa que ela vai tentar nos matar. Levante a espada!'],
    ]);
    await fight(g, ctx, ['sentinel'], {
      boss: true, bg: 'snow', canFlee: false,
      intro: 'A Sentinela de Pedra desperta. O gelo racha sob seus pés.',
    });
    set(g, 'sentinelDown');
    ctx.levelTo('kael', 7);
    ctx.levelTo('garrick', 7);
    ctx.levelTo('mira', 7);
    await lines([
      ['Narrador', 'A sentinela se desfaz em poeira de cristal. O portal permanece aberto, pulsando como uma ferida de luz.'],
      ['Garrick', 'O portal... reconheceu você.'],
      ['Mira', 'Ou reconheceu o que você carrega. Vamos logo, antes que eu comece a acreditar em destino.'],
    ]);
    ctx.quest('Entre no Santuário da Aurora.');
  },

  async mira_temple(g, ctx) {
    if (g.flags.blessed) return;
    await lines([
      ['Mira', 'A lâmina está ali. O santuário decide quem pode tocá-la.'],
      ['Kael', 'E se eu não for digno?'],
      ['Mira', 'Aí você descobre rápido.'],
    ]);
  },

  async temple_blessing(g, ctx) {
    if (g.flags.blessed) return;
    await lines([
      ['Narrador', 'O Santuário da Aurora é feito de luz sólida. No centro, uma espada atravessada em pedra.'],
      ['Mira', 'A Lâmina Aurora. Dizem que ela queima quem carrega mentiras.'],
      ['Garrick', 'Então é uma boa hora para você admitir que roubou minha ração ontem.'],
      ['Mira', 'Isso foi um empréstimo tático.'],
      ['Narrador', 'Kael toca o punho. A luz não o queima. Ela o reconhece.'],
      ['Kael', 'Eu não vim me tornar um herói. Vim impedir que Dorian transforme o reino em cinzas.'],
      ['Voz da Aurora', 'Então seja a lâmina que não pede permissão ao fogo.'],
      ['Narrador', 'A espada desliza da pedra. O santuário inteiro respira.'],
    ]);
    set(g, 'blessed');
    ctx.give('aurora', 1);
    ctx.levelTo('kael', 8);
    ctx.levelTo('garrick', 8);
    ctx.levelTo('mira', 8);
    ctx.healAll(1);
    ctx.chapter(4);
    ctx.quest('Desça até Brumalva. A cidade está sob o jugo de Dorian.');
    await lines([
      ['Mira', 'Então é isso. O lenhador virou a lâmina.'],
      ['Kael', 'Ainda sou o mesmo.'],
      ['Garrick', 'Não. E é bom que não seja.'],
    ]);
  },
};
