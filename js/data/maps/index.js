// data/maps/index.js — map registry, lookup and quest targets
import {
  VILLAGE, FOREST, SHRINE, MOUNTAIN, VILLAGE_NIGHT, CASTLE,
} from './outdoor.js';
import { HOUSE_KAEL, HOUSE_ELDER, SMITHY, SHOP } from './interiors.js';
import { PRISON, TEMPLE } from './dungeons.js';

export const MAPS = {
  village: VILLAGE, forest: FOREST, shrine: SHRINE, prison: PRISON,
  mountain: MOUNTAIN, temple: TEMPLE, village_night: VILLAGE_NIGHT, castle: CASTLE,
  house_kael: HOUSE_KAEL, house_elder: HOUSE_ELDER, smithy: SMITHY, shop: SHOP,
};

export function getMap(id) { return MAPS[id]; }

// The main quest text is the stable key used by the story scripts. Keeping the
// target coordinates here lets the pause-menu map point at the next story beat
// without coupling the UI to individual script functions.
export const QUEST_TARGETS = {
  'Encontre Lyra no centro da vila.': { map: 'village', x: 16, y: 11, label: 'Lyra' },
  'Fale com Dorian, no norte da vila.': { map: 'village', x: 14, y: 7, label: 'Dorian' },
  'Investigue os uivos ao norte da vila.': { map: 'village', x: 15, y: 4, label: 'Uivos ao norte' },
  'Vá ao Santuário da Brasa, ao norte do bosque.': { map: 'forest', x: 12, y: 2, label: 'Saída norte do bosque' },
  'Entre no Santuário da Brasa.': { map: 'shrine', x: 9, y: 3, label: 'Altar da Brasa' },
  'Sobreviva ao Forte Abissal.': { map: 'prison', x: 8, y: 4, label: 'Garrick' },
  'Fale com Garrick.': { map: 'prison', x: 8, y: 4, label: 'Garrick' },
  'Saia da cela e atravesse o Forte Abissal.': { map: 'prison', x: 22, y: 15, label: 'Portão leste' },
  'Encontre o Carcereiro Groth no salão leste.': { map: 'prison', x: 17, y: 10, label: 'Carcereiro Groth' },
  'Fuja pelo portão leste do forte.': { map: 'prison', x: 22, y: 15, label: 'Portão leste' },
  'Atravesse o Pico do Amanhecer.': { map: 'mountain', x: 8, y: 12, label: 'Mira' },
  'Chegue ao topo do Pico do Amanhecer.': { map: 'mountain', x: 13, y: 2, label: 'Topo do Pico' },
  'Entre no Santuário da Aurora.': { map: 'temple', x: 9, y: 3, label: 'Altar da Aurora' },
  'Desça até Brumalva. A cidade está sob o jugo de Dorian.': { map: 'village_night', x: 14, y: 18, label: 'Brumalva ocupada' },
  'Encontre a resistência de Brumalva.': { map: 'village_night', x: 6, y: 16, label: 'Resistência' },
  'Fale com Brann, o líder da resistência.': { map: 'village_night', x: 6, y: 16, label: 'Brann' },
  'Derrote Sir Varek no centro de Brumalva.': { map: 'village_night', x: 19, y: 9, label: 'Sir Varek' },
  'Procure Lyra no centro da vila.': { map: 'village_night', x: 22, y: 8, label: 'Lyra' },
  'Vá ao Castelo de Valdoria. Enfrente Dorian.': { map: 'castle', x: 11, y: 16, label: 'Castelo de Valdoria' },
  'Abra caminho até o trono.': { map: 'castle', x: 11, y: 10, label: 'Trono' },
  'Enfrente Dorian no trono.': { map: 'castle', x: 11, y: 4, label: 'Dorian' },
};

export function getQuestTarget(quest) {
  return QUEST_TARGETS[quest] || null;
}
