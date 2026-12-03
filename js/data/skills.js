// data/skills.js — character/enemy techniques and status effects
export const SKILLS = {
  // Kael
  golpe: { name: 'Golpe Poderoso', cost: 6, target: 'enemy', kind: 'phys', power: 1.85, element: 'none',
    desc: 'Um corte brutal que rasga armaduras.', fx: 'slash', sfx: 'hit' },
  grito: { name: 'Grito de Guerra', cost: 8, target: 'allAllies', kind: 'buff', buff: { stat: 'atk', mult: 1.3, turns: 3 },
    desc: 'Aumenta o ATQ de todos os aliados por 3 turnos.', fx: 'buff', sfx: 'buff' },
  investida: { name: 'Investida', cost: 9, target: 'enemy', kind: 'phys', power: 1.4, element: 'none',
    status: { id: 'stun', chance: 0.32, turns: 1 }, desc: 'Avança como um touro. Pode atordoar.', fx: 'slash', sfx: 'hit' },
  lamina: { name: 'Lâmina da Aurora', cost: 14, target: 'enemy', kind: 'phys', power: 2.15, element: 'holy',
    healSelf: 0.18, desc: 'Corte banhado em luz sagrada. Recupera parte do dano como HP.', fx: 'holy', sfx: 'holy' },
  aurora: { name: 'Julgamento da Aurora', cost: 26, target: 'allEnemies', kind: 'phys', power: 1.45, element: 'holy',
    desc: 'Uma onda de luz pura atinge todos os inimigos.', fx: 'holyAll', sfx: 'holy' },

  // Mira
  fogo: { name: 'Bola de Fogo', cost: 8, target: 'enemy', kind: 'mag', power: 1.75, element: 'fire',
    status: { id: 'burn', chance: 0.3, turns: 3 }, desc: 'Lança uma esfera flamejante. Pode queimar.', fx: 'fire', sfx: 'fire' },
  gelo: { name: 'Lança de Gelo', cost: 8, target: 'enemy', kind: 'mag', power: 1.6, element: 'ice',
    status: { id: 'stun', chance: 0.22, turns: 1 }, desc: 'Uma agulha glacial. Pode congelar o alvo.', fx: 'ice', sfx: 'ice' },
  cura: { name: 'Cura', cost: 7, target: 'ally', kind: 'heal', heal: 55, healMag: 2.2,
    desc: 'Restaura HP de um aliado.', fx: 'heal', sfx: 'heal' },
  barreira: { name: 'Barreira Arcana', cost: 10, target: 'allAllies', kind: 'buff', buff: { stat: 'def', mult: 1.4, turns: 3 },
    desc: 'Aumenta a DEF de todos os aliados por 3 turnos.', fx: 'shield', sfx: 'buff' },
  tempestade: { name: 'Tempestade Glacial', cost: 20, target: 'allEnemies', kind: 'mag', power: 1.35, element: 'ice',
    desc: 'Uma tempestade de gelo atinge todos os inimigos.', fx: 'iceAll', sfx: 'ice' },

  // Garrick
  muralha: { name: 'Muralha de Aço', cost: 8, target: 'allAllies', kind: 'buff', buff: { stat: 'def', mult: 1.5, turns: 3 },
    desc: 'Ergue a guarda. DEF de todos os aliados aumenta.', fx: 'shield', sfx: 'buff' },
  sismico: { name: 'Golpe Sísmico', cost: 14, target: 'allEnemies', kind: 'phys', power: 1.2, element: 'none',
    desc: 'Racha o chão sob todos os inimigos.', fx: 'quake', sfx: 'hit' },
  brado: { name: 'Brado do Guardião', cost: 8, target: 'allAllies', kind: 'buff', buff: { stat: 'atk', mult: 1.35, turns: 3 },
    desc: 'Um brado que inflama o ATQ dos aliados.', fx: 'buff', sfx: 'buff' },
  juramento: { name: 'Juramento de Ferro', cost: 12, target: 'self', kind: 'buff', buff: { stat: 'def', mult: 1.6, turns: 4 },
    regen: 0.12, desc: 'Garrick se protege e regenera HP por 4 turnos.', fx: 'shield', sfx: 'buff' },

  // Lyra
  cura_maior: { name: 'Cura Maior', cost: 12, target: 'ally', kind: 'heal', heal: 100, healMag: 2.6,
    desc: 'Uma prece que restaura muito HP.', fx: 'heal', sfx: 'heal' },
  bencao: { name: 'Bênção da Aurora', cost: 24, target: 'deadAlly', kind: 'revive', revive: 0.5,
    desc: 'Traz um aliado caído de volta com metade do HP.', fx: 'holy', sfx: 'holy' },
  luz: { name: 'Luz Purificadora', cost: 10, target: 'enemy', kind: 'mag', power: 1.9, element: 'holy',
    desc: 'Uma lança de luz sagrada.', fx: 'holy', sfx: 'holy' },
  prece: { name: 'Prece de Cura', cost: 14, target: 'allAllies', kind: 'buff', buff: { stat: 'regen', mult: 0.1, turns: 3 },
    desc: 'Todos os aliados regeneram HP por 3 turnos.', fx: 'heal', sfx: 'heal' },
  alvorada: { name: 'Alvorada', cost: 28, target: 'allAllies', kind: 'healAll', heal: 85, healMag: 1.7, cleanse: true,
    desc: 'Luz do amanhecer cura e purifica todos os aliados.', fx: 'holyAll', sfx: 'holy' },

  // Enemies
  mordida: { name: 'Mordida', cost: 0, target: 'enemy', kind: 'phys', power: 1.15, element: 'none', fx: 'slash', sfx: 'hit' },
  uivo: { name: 'Uivo Sanguinário', cost: 0, target: 'allAllies', kind: 'buff', buff: { stat: 'atk', mult: 1.25, turns: 3 }, fx: 'buff', sfx: 'buff' },
  presa_gelada: { name: 'Presa Congelante', cost: 0, target: 'enemy', kind: 'phys', power: 1.3, element: 'ice', status: { id: 'stun', chance: 0.25, turns: 1 }, fx: 'ice', sfx: 'ice' },
  rocha_punho: { name: 'Punho de Rocha', cost: 0, target: 'enemy', kind: 'phys', power: 1.35, element: 'none', fx: 'quake', sfx: 'hit' },
  terremoto: { name: 'Terremoto', cost: 0, target: 'allEnemies', kind: 'phys', power: 0.95, element: 'none', fx: 'quake', sfx: 'hit' },
  lanca: { name: 'Estocada', cost: 0, target: 'enemy', kind: 'phys', power: 1.15, element: 'none', status: { id: 'stun', chance: 0.18, turns: 1 }, fx: 'slash', sfx: 'hit' },
  clavao: { name: 'Clavão', cost: 0, target: 'enemy', kind: 'phys', power: 1.55, element: 'none', fx: 'slash', sfx: 'crit' },
  brasa: { name: 'Sopro de Brasa', cost: 0, target: 'allEnemies', kind: 'mag', power: 1.25, element: 'fire', status: { id: 'burn', chance: 0.35, turns: 3 }, fx: 'fireAll', sfx: 'fire' },
  golpe_sombrio: { name: 'Golpe Sombrio', cost: 0, target: 'enemy', kind: 'phys', power: 1.45, element: 'dark', drain: 0.3, fx: 'dark', sfx: 'dark' },
  lamento: { name: 'Lamento', cost: 0, target: 'allEnemies', kind: 'debuff', buff: { stat: 'atk', mult: 0.72, turns: 3 }, fx: 'debuff', sfx: 'debuff' },
  brasa_vento: { name: 'Vendaval de Brasas', cost: 0, target: 'allEnemies', kind: 'mag', power: 1.45, element: 'fire', status: { id: 'burn', chance: 0.4, turns: 3 }, fx: 'fireAll', sfx: 'fire' },
  rend: { name: 'Rasgo da Alma', cost: 0, target: 'enemy', kind: 'phys', power: 1.75, element: 'dark', fx: 'dark', sfx: 'dark' },
  regen_brasas: { name: 'Chamas Restauradoras', cost: 0, target: 'self', kind: 'heal', heal: 110, fx: 'fire', sfx: 'fire' },
  sentinela_quake: { name: 'Ira de Pedra', cost: 0, target: 'allEnemies', kind: 'phys', power: 1.1, element: 'none', fx: 'quake', sfx: 'hit' },
  golpe_arauto: { name: 'Garra do Arauto', cost: 0, target: 'enemy', kind: 'phys', power: 1.6, element: 'dark', drain: 0.2, fx: 'dark', sfx: 'dark' },
  inferno: { name: 'Inferno', cost: 0, target: 'allEnemies', kind: 'mag', power: 1.55, element: 'fire', status: { id: 'burn', chance: 0.5, turns: 3 }, fx: 'fireAll', sfx: 'fire' },
};

export const STATUS_INFO = {
  poison: { name: 'Veneno', icon: '☠', color: '#8ae08a' },
  burn: { name: 'Queimadura', icon: '✹', color: '#ff9a4a' },
  stun: { name: 'Atordoado', icon: '✶', color: '#ffd27a' },
  regen: { name: 'Regeneração', icon: '✚', color: '#7ddba0' },
  atkUp: { name: 'ATQ+', icon: '▲', color: '#ffb84a' },
  defUp: { name: 'DEF+', icon: '◆', color: '#8ac8ff' },
  atkDown: { name: 'ATQ-', icon: '▼', color: '#c08a8a' },
};
