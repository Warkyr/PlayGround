// data/items.js — consumables, key items and weapon catalogue
export const ITEMS = {
  potion: { name: 'Poção', icon: '♥', desc: 'Restaura 70 de HP de um aliado.', price: 30, target: 'ally', heal: 70 },
  potion2: { name: 'Poção Maior', icon: '♥', desc: 'Restaura 200 de HP de um aliado.', price: 90, target: 'ally', heal: 200 },
  ether: { name: 'Éter', icon: '✦', desc: 'Restaura 35 de MP de um aliado.', price: 60, target: 'ally', mp: 35 },
  antidote: { name: 'Antídoto', icon: '✚', desc: 'Cura queimadura e veneno.', price: 20, target: 'ally', cure: ['poison', 'burn'] },
  elixir: { name: 'Elixir', icon: '◈', desc: 'Restaura todo o HP e MP de um aliado.', price: 300, target: 'ally', full: true },
  bomb: { name: 'Bomba', icon: '✹', desc: 'Causa 55 de dano a todos os inimigos.', price: 80, target: 'allEnemies', damage: 55 },
  smoke: { name: 'Bomba de Fumaça', icon: '☁', desc: 'Fuga garantida de batalhas comuns.', price: 50, target: 'self', flee: true },
  locket: { name: 'Medalhão de Prata', icon: '◉', desc: 'O presente que Kael fez a Lyra. Ainda guarda o calor dela.', key: true },
  ember: { name: 'Brasa Eterna', icon: '✧', desc: 'O coração flamejante de Valdoria. Sussurra com uma voz que não é sua.', key: true },
  aurora: { name: 'Lâmina Aurora', icon: '†', desc: 'A espada de Garrick, banhada pela primeira luz do amanhecer.', key: true },
  cellkey: { name: 'Chave da Cela', icon: '⚿', desc: 'Ferro enferrujado. Abre o que o abismo trancou.', key: true },
};

// Weapons are kept separate from consumables: they are bought at the smith,
// auto-equipped to their owner and never appear in the battle item menu.
export const WEAPONS = {
  trainingSword: { name: 'Espada de Treino', icon: '†', user: 'kael', price: 0, atk: 0,
    desc: 'A velha espada de lenhador. Gasta, mas ainda corta.' },
  ironSword: { name: 'Espada de Ferro', icon: '†', user: 'kael', price: 80, atk: 3,
    desc: 'Aço simples, bem temperado. +3 ATQ.' },
  steelSword: { name: 'Lâmina de Aço', icon: '†', user: 'kael', price: 220, atk: 6,
    desc: 'Forjada para durar mais que o ódio. +6 ATQ.' },
  dawnblade: { name: 'Gume da Aurora', icon: '✦', user: 'kael', price: 480, atk: 9, res: 3,
    desc: 'A primeira luz do amanhecer presa no fio. +9 ATQ, +3 RES.' },

  oldGreatsword: { name: 'Montante Velho', icon: '†', user: 'garrick', price: 0, atk: 0, def: 0,
    desc: 'Pesado, marcado por batalhas. Ainda digno de um cavaleiro.' },
  ironGreatsword: { name: 'Montante de Ferro', icon: '‡', user: 'garrick', price: 100, atk: 2, def: 2,
    desc: 'Um muro de aço com fio. +2 ATQ, +2 DEF.' },
  steelGreatsword: { name: 'Montante de Aço', icon: '‡', user: 'garrick', price: 240, atk: 4, def: 4,
    desc: 'Feito para proteger quem está atrás. +4 ATQ, +4 DEF.' },
  bulwark: { name: 'Baluarte de Ferro', icon: '◆', user: 'garrick', price: 500, atk: 6, def: 7,
    desc: 'A última parede entre a aurora e a escuridão. +6 ATQ, +7 DEF.' },

  apprenticeStaff: { name: 'Cajado de Aprendiz', icon: '†', user: 'mira', price: 0, mag: 0,
    desc: 'Madeira torta, mas o cristal ainda responde.' },
  runedStaff: { name: 'Cajado Rúnico', icon: '✦', user: 'mira', price: 90, mag: 3, res: 1,
    desc: 'Runas antigas canalizam melhor a magia. +3 MAG, +1 RES.' },
  crystalStaff: { name: 'Cajado de Cristal', icon: '✦', user: 'mira', price: 230, mag: 5, res: 3,
    desc: 'O cristal canta quando a magia passa. +5 MAG, +3 RES.' },
  auroraStaff: { name: 'Cajado da Aurora', icon: '✧', user: 'mira', price: 480, mag: 8, res: 5,
    desc: 'Um fio de luz do amanhecer dentro da pedra. +8 MAG, +5 RES.' },

  noviceStaff: { name: 'Cajado de Noviça', icon: '†', user: 'lyra', price: 0, mag: 0, res: 0,
    desc: 'Simples, gasto pelo uso. A fé faz o resto.' },
  pilgrimStaff: { name: 'Cajado de Peregrina', icon: '✦', user: 'lyra', price: 95, mag: 3, res: 2,
    desc: 'Carregado por estradas longas e preces silenciosas. +3 MAG, +2 RES.' },
  blessedStaff: { name: 'Cajado Abençoado', icon: '✦', user: 'lyra', price: 240, mag: 5, res: 4,
    desc: 'Cada entalhe guarda uma bênção. +5 MAG, +4 RES.' },
  dawnStaff: { name: 'Cajado do Amanhecer', icon: '✧', user: 'lyra', price: 500, mag: 8, res: 6,
    desc: 'Aurora e oração na mesma haste. +8 MAG, +6 RES.' },
};

export const DEFAULT_WEAPONS = {
  kael: 'trainingSword',
  garrick: 'oldGreatsword',
  mira: 'apprenticeStaff',
  lyra: 'noviceStaff',
};

export function weaponBonusText(w) {
  if (!w) return 'Sem arma';
  const parts = [];
  if (w.atk) parts.push(`+${w.atk} ATQ`);
  if (w.mag) parts.push(`+${w.mag} MAG`);
  if (w.def) parts.push(`+${w.def} DEF`);
  if (w.res) parts.push(`+${w.res} RES`);
  return parts.length ? parts.join(' · ') : 'Sem bônus';
}
