// data/characters.js — party roster, stat growth and equipment math
import { WEAPONS, DEFAULT_WEAPONS } from './items.js';

export const CHARACTERS = {
  kael: {
    name: 'Kael', role: 'Espadachim da Aurora', sprite: 'kael', accent: '#e7c77b',
    base: { hp: 120, mp: 24, atk: 16, def: 11, mag: 5, res: 7, spd: 10, lck: 6 },
    growth: { hp: 15, mp: 3, atk: 2.5, def: 1.5, mag: 0.4, res: 0.8, spd: 0.8, lck: 0.4 },
    skills: [['golpe', 1], ['grito', 3], ['investida', 5], ['lamina', 8], ['aurora', 12]],
    bio: 'Um lenhador de Brumalva que perdeu tudo — e decidiu não perder a si mesmo.',
  },
  mira: {
    name: 'Mira', role: 'Maga Errante', sprite: 'mira', accent: '#b795e8',
    base: { hp: 95, mp: 70, atk: 8, def: 8, mag: 24, res: 14, spd: 13, lck: 8 },
    growth: { hp: 8, mp: 5, atk: 0.5, def: 0.8, mag: 2.4, res: 1.2, spd: 0.8, lck: 0.5 },
    skills: [['fogo', 1], ['gelo', 1], ['cura', 1], ['barreira', 6], ['tempestade', 11]],
    bio: 'Sobrevivente da purga de magos. Esconde a dor atrás de piadas afiadas.',
  },
  garrick: {
    name: 'Garrick', role: 'Cavaleiro Caído', sprite: 'garrick', accent: '#a8c4e0',
    base: { hp: 200, mp: 30, atk: 24, def: 20, mag: 4, res: 10, spd: 7, lck: 4 },
    growth: { hp: 18, mp: 2, atk: 1.8, def: 1.8, mag: 0.2, res: 0.8, spd: 0.4, lck: 0.2 },
    skills: [['muralha', 1], ['brado', 1], ['sismico', 3], ['juramento', 6]],
    bio: 'O último cavaleiro da Velha Guarda. Encontrou um aluno no fundo do abismo.',
  },
  lyra: {
    name: 'Lyra', role: 'Sacerdotisa da Aurora', sprite: 'lyra', accent: '#bfe3a8',
    base: { hp: 130, mp: 65, atk: 10, def: 10, mag: 20, res: 16, spd: 11, lck: 9 },
    growth: { hp: 11, mp: 4, atk: 0.7, def: 1, mag: 2, res: 1.4, spd: 0.7, lck: 0.5 },
    skills: [['cura_maior', 1], ['luz', 1], ['bencao', 3], ['prece', 7], ['alvorada', 12]],
    bio: 'A voz que se calou por medo. Agora ela quer aprender a cantar de novo.',
  },
};

function ensureBaseStats(m) {
  if (Number.isFinite(m.baseAtk)) return;
  const s = statsFor(m.id, m.level || 1);
  m.baseAtk = s.atk;
  m.baseMag = s.mag;
  m.baseDef = s.def;
  m.baseRes = s.res;
}

export function applyWeapon(m) {
  ensureBaseStats(m);
  const w = WEAPONS[m.weapon];
  m.atk = m.baseAtk + (w?.atk || 0);
  m.mag = m.baseMag + (w?.mag || 0);
  m.def = m.baseDef + (w?.def || 0);
  m.res = m.baseRes + (w?.res || 0);
  return w;
}

export function equipWeapon(m, id) {
  const w = WEAPONS[id];
  if (!m || !w || w.user !== m.id) return false;
  m.weapon = id;
  applyWeapon(m);
  return true;
}

export function normalizeWeapon(m) {
  if (!m) return null;
  if (!m.weapon || !WEAPONS[m.weapon] || WEAPONS[m.weapon].user !== m.id) {
    m.weapon = DEFAULT_WEAPONS[m.id] || null;
  }
  applyWeapon(m);
  return m.weapon;
}

export function xpToNext(level) {
  return Math.round(20 * Math.pow(level, 1.35));
}

export function statsFor(id, level) {
  const c = CHARACTERS[id];
  const l = Math.max(1, level) - 1;
  const s = {};
  for (const k of ['hp', 'mp', 'atk', 'def', 'mag', 'res', 'spd', 'lck']) {
    s[k] = Math.round(c.base[k] + c.growth[k] * l);
  }
  return s;
}

export function makeMember(id, level) {
  const c = CHARACTERS[id];
  const stats = statsFor(id, level);
  const member = {
    id, name: c.name, role: c.role, sprite: c.sprite, accent: c.accent,
    level, xp: 0, hp: stats.hp, mp: stats.mp, maxHp: stats.hp, maxMp: stats.mp,
    atk: stats.atk, def: stats.def, mag: stats.mag, res: stats.res, spd: stats.spd, lck: stats.lck,
    baseAtk: stats.atk, baseDef: stats.def, baseMag: stats.mag, baseRes: stats.res,
    weapon: DEFAULT_WEAPONS[id] || null,
    skills: c.skills.filter(([, lv]) => lv <= level).map(([sid]) => sid),
    status: {}, buffs: [], defending: false,
  };
  applyWeapon(member);
  return member;
}

export function levelUpMember(m, levels = 1) {
  const gains = [];
  for (let i = 0; i < levels; i++) {
    const before = statsFor(m.id, m.level);
    m.level++;
    const after = statsFor(m.id, m.level);
    const diff = {};
    for (const k of Object.keys(after)) diff[k] = after[k] - before[k];
    m.maxHp = after.hp; m.maxMp = after.mp;
    m.baseAtk = after.atk; m.baseDef = after.def; m.baseMag = after.mag; m.baseRes = after.res;
    m.spd = after.spd; m.lck = after.lck;
    applyWeapon(m);
    m.hp = Math.min(m.maxHp, m.hp + diff.hp);
    m.mp = Math.min(m.maxMp, m.mp + diff.mp);
    const newSkills = CHARACTERS[m.id].skills.filter(([sid, lv]) => lv === m.level && !m.skills.includes(sid)).map(([sid]) => sid);
    m.skills.push(...newSkills);
    gains.push({ level: m.level, diff, newSkills });
  }
  return gains;
}
