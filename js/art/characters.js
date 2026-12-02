// art/characters.js — procedural pixel characters & portraits
import { makeCanvas, hash2 } from '../util.js';

export const HUMANS = {
  kael: { name:'Kael', skin:'#f0c090', skin2:'#d19a6a', hair:'#5a3520', hair2:'#3d2415', hairStyle:'short',
    top:'#3d5f8a', top2:'#2a4568', trim:'#e0b45e', pants:'#33313d', boots:'#1c1b24',
    cape:'#7e2f3e', cape2:'#5a2130', weapon:'sword', accent:'#e7c77b', eye:'#241610' },
  lyra: { name:'Lyra', skin:'#f4cba4', skin2:'#d6a377', hair:'#e2c07a', hair2:'#b8954f', hairStyle:'long',
    top:'#e8e1c8', top2:'#c9c0a2', trim:'#7ba36a', pants:'#6c7f5a', boots:'#4a3a2a',
    skirt:'#8aa06e', weapon:'none', accent:'#bfe3a8', eye:'#4a6b3a' },
  dorian: { name:'Dorian', skin:'#e8b98f', skin2:'#c49268', hair:'#2a2028', hair2:'#181018', hairStyle:'short',
    top:'#7a2638', top2:'#571a28', trim:'#c9a44c', pants:'#241c26', boots:'#151018',
    cape:'#3a1420', cape2:'#260b13', weapon:'sword', accent:'#e35f72', eye:'#2a1a14' },
  garrick: { name:'Garrick', skin:'#d8a87e', skin2:'#b5865c', hair:'#c9c9c9', hair2:'#9a9a9a', hairStyle:'bald',
    beard:'#c9c9c9', top:'#5c6577', top2:'#444c5c', trim:'#9aa3b5', pants:'#3a3d48', boots:'#22242c',
    cape:'#2f4a6e', cape2:'#1e3350', weapon:'sword', accent:'#a8c4e0', eye:'#3a2a1a' },
  mira: { name:'Mira', skin:'#f2c8a8', skin2:'#d3a07c', hair:'#8b6fd8', hair2:'#674dab', hairStyle:'hood',
    top:'#5a4a8e', top2:'#41336a', trim:'#c9a4e8', pants:'#3a2f52', boots:'#241c34',
    cape:'#3d2f66', cape2:'#2a1f4a', weapon:'staff', accent:'#b795e8', eye:'#5a3a7a', orb:'#b795e8' },
  villager1: { skin:'#e8b990', skin2:'#c69268', hair:'#6b4a2a', hairStyle:'short', top:'#7a6a4a', top2:'#5c4f36', trim:'#b39a6a', pants:'#4a4438', boots:'#2e2a22', weapon:'none', accent:'#c9b98a' },
  villager2: { skin:'#c68a62', skin2:'#a06a48', hair:'#2a1a12', hairStyle:'long', top:'#8a5a4a', top2:'#6a4236', trim:'#c9a07a', pants:'#3f3a44', boots:'#26222c', skirt:'#6a4a5a', weapon:'none', accent:'#d8a08a' },
  villager3: { skin:'#f2c8a8', skin2:'#d3a07c', hair:'#c9a04a', hairStyle:'ponytail', top:'#5a7a8a', top2:'#41606e', trim:'#a8c4c9', pants:'#3f4a52', boots:'#282e34', weapon:'none', accent:'#a8d8e0' },
  sena: { skin:'#e8c0a0', skin2:'#c49a78', hair:'#b8a898', hair2:'#8e7e70', hairStyle:'long', top:'#8a5a4a', top2:'#6a4236', trim:'#d8b88a', pants:'#4a3a3a', boots:'#2e2424', skirt:'#6a4a4a', weapon:'none', accent:'#d8b88a', eye:'#3a2a20' },
  nina: { skin:'#f2c8a8', skin2:'#d3a07c', hair:'#7a4a2a', hair2:'#5a341e', hairStyle:'ponytail', top:'#4a8a7a', top2:'#356a5e', trim:'#c9e8d8', pants:'#3a4a44', boots:'#242e2a', weapon:'none', accent:'#8ad8c0', eye:'#2a4a3a' },
  elder: { skin:'#d8b090', skin2:'#b58a6a', hair:'#e0e0e0', hair2:'#bdbdbd', hairStyle:'long', beard:'#e0e0e0', top:'#6a5a7a', top2:'#4e4260', trim:'#c9b98a', pants:'#3a3444', boots:'#24202c', weapon:'staff', accent:'#d8c9a0', eye:'#3a2a20' },
  merchant: { skin:'#e0a878', skin2:'#bd8252', hair:'#4a3020', hairStyle:'short', top:'#8a6a3a', top2:'#6a4e28', trim:'#e0c070', pants:'#4a3f34', boots:'#2e261e', weapon:'none', accent:'#e0c070' },
  child: { skin:'#f2c8a8', skin2:'#d3a07c', hair:'#8a5a2a', hairStyle:'spiky', top:'#6a8a5a', top2:'#4e6a42', trim:'#b8d090', pants:'#4a4438', boots:'#2e2a22', weapon:'none', accent:'#b8d090' },
  guard: { skin:'#d8a87e', skin2:'#b5865c', hair:'#3a3a44', hairStyle:'helmet', top:'#5c6470', top2:'#444c58', trim:'#a8b0bc', pants:'#3a3f48', boots:'#242830', cape:'#6a2a30', weapon:'spear', accent:'#a8b0bc', eye:'#2a2018' },
  bandit: { skin:'#c68a62', skin2:'#a06a48', hair:'#3a2418', hairStyle:'bandana', top:'#5a4030', top2:'#42301f', trim:'#8a2a2a', pants:'#3a3228', boots:'#241e18', weapon:'axe', accent:'#c05a4a', eye:'#2a1a10' },
  jailer: { skin:'#c08a62', skin2:'#9a6a48', hair:'#2a1a12', hairStyle:'bald', top:'#4a3a34', top2:'#342824', trim:'#6a5a4a', pants:'#332c28', boots:'#201a16', weapon:'club', accent:'#a06040', eye:'#2a1a10', fat:true },
  champion: { skin:'#d8a87e', skin2:'#b5865c', hair:'#2a2028', hairStyle:'helmet', top:'#5a1f2e', top2:'#3d1220', trim:'#c9a44c', pants:'#2a1e28', boots:'#181018', cape:'#7e2638', weapon:'sword', accent:'#e35f72', eye:'#2a1a14', plume:'#c92f3f' },
  darkknight: { skin:'#b08a6a', skin2:'#8a6848', hair:'#1a1420', hairStyle:'helmet', top:'#2e2a3a', top2:'#1e1a28', trim:'#7a6a8a', pants:'#242030', boots:'#16121e', cape:'#2a1e3a', weapon:'sword', accent:'#b795e8', eye:'#b795e8', plume:'#3a2a5a' },
  resistance: { skin:'#c68a62', skin2:'#a06a48', hair:'#4a3020', hairStyle:'short', top:'#4a5a3a', top2:'#36442a', trim:'#8a7a4a', pants:'#3a3a30', boots:'#24241c', cape:'#2a3324', weapon:'sword', accent:'#a8c47a' },
};

// Native SNES-era resolution: 20x28 art pixels are drawn 1:1 into the world.
// Earlier the sheet was painted at 2x and downsampled, which softened the
// silhouette and threw away most of the fine detail. Authoring at the final
// size keeps every outline hard and every colour block deliberate.
const ART_W = 20, ART_H = 28;
const SPRITE_W = ART_W, SPRITE_H = ART_H;
const cache = new Map();
const silhouetteCache = new Map();

// 16-bit RPG ink: a warm dark brown instead of neutral black. It keeps the
// sprite readable on grass, stone and snow without the harsh dead outline.
const INK = '#2a1a12';
const INK_SOFT = '#3a2418';

function px(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }

function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ar = (pa >> 16) & 255, ag = (pa >> 8) & 255, ab = pa & 255;
  const br = (pb >> 16) & 255, bg = (pb >> 8) & 255, bb = pb & 255;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}
// Highlights and shadows carry warm light rather than neutral grey. This is
// what makes a 16-bit palette feel rich instead of washed out.
const lighten = (c, t = 0.16) => mixHex(c, '#ffe0a8', t);
const darken = (c, t = 0.2) => mixHex(c, '#2a160e', t);

// Nudge every character colour toward a warm, saturated fantasy palette.
// Portrait and battle art reuse HUMANS, so the whole cast stays consistent.
function warmify(hex) {
  if (typeof hex !== 'string' || hex[0] !== '#') return hex;
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const avg = (r + g + b) / 3;
  r = avg + (r - avg) * 1.06;
  g = avg + (g - avg) * 1.03;
  b = avg + (b - avg) * 0.98;
  r = Math.max(0, Math.min(255, Math.round(r * 1.04 + 3)));
  g = Math.max(0, Math.min(255, Math.round(g * 1.01 + 1)));
  b = Math.max(0, Math.min(255, Math.round(b * 0.94)));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}
for (const def of Object.values(HUMANS)) {
  for (const key of Object.keys(def)) {
    if (typeof def[key] === 'string' && def[key][0] === '#') def[key] = warmify(def[key]);
  }
}
function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255;
}

// Hair is authored over the rounded chibi skull. Each style is built from a
// crown cap plus soft side/back masses, using bright top planes and dark
// undersides so the head reads as a volume lit from the upper left.
const CAP_ROWS = [
  [0, 6, 13], [1, 5, 14], [2, 4, 15], [3, 5, 14],
];
const CAP_FILL = [
  [0, 7, 12], [1, 6, 13], [2, 5, 14],
];
const LONG_BACK_ROWS = [
  [0, 6, 13], [1, 5, 14], [2, 4, 15], [3, 4, 15], [4, 4, 15],
  [5, 4, 15], [6, 4, 15], [7, 4, 15], [8, 5, 14], [9, 5, 14],
  [10, 5, 14], [11, 6, 13], [12, 6, 13], [13, 7, 12], [14, 7, 12],
  [15, 8, 11],
];
const SHORT_BACK_ROWS = [
  [0, 6, 13], [1, 5, 14], [2, 4, 15], [3, 4, 15], [4, 4, 15],
  [5, 5, 14], [6, 6, 13], [7, 7, 12],
];
const HOOD_BACK_ROWS = [
  [0, 6, 13], [1, 5, 14], [2, 4, 15], [3, 4, 15], [4, 4, 15],
  [5, 4, 15], [6, 4, 15], [7, 4, 15], [8, 5, 14], [9, 6, 13],
  [10, 7, 12], [11, 8, 11],
];

function drawHair(g, d, facing, topY = 2) {
  const h = d.hair || '#4a3020';
  const h2 = d.hair2 || h;
  const hi = lighten(h, 0.3);
  const sh = darken(h2, 0.3);
  const o = INK;
  const style = d.hairStyle || 'short';
  const y = topY;
  const cap = (rows, col, pad = 0) => plotRows(g, rows, y, col, pad);
  const skinHi = lighten(d.skin, 0.12);

  // ---------------------------------------------------------------- back view
  if (facing === 'up') {
    if (style === 'bald') {
      px(g, d.skin2, 6, y, 8, 2);
      px(g, skinHi, 7, y, 4, 1);
      px(g, d.skin2, 5, y + 2, 10, 1);
      px(g, '#e8e8e8', 5, y + 5, 2, 2);
      px(g, '#e8e8e8', 13, y + 5, 2, 2);
      return;
    }
    if (style === 'helmet') {
      cap(SHORT_BACK_ROWS, o);
      cap(SHORT_BACK_ROWS, d.trim, 1);
      px(g, lighten(d.trim, 0.25), 7, y, 5, 1);
      px(g, '#dfe6ee', 8, y + 1, 3, 1);
      px(g, darken(d.trim, 0.3), 6, y + 6, 8, 1);
      px(g, d.trim, 4, y + 3, 1, 4);
      px(g, d.trim, 15, y + 3, 1, 4);
      if (d.plume) {
        px(g, darken(d.plume, 0.2), 9, y - 2, 3, 3);
        px(g, d.plume, 9, y - 1, 3, 2);
        px(g, lighten(d.plume, 0.25), 9, y - 1, 1, 1);
      }
      return;
    }
    if (style === 'hood') {
      const hood = d.cape || d.top2;
      cap(HOOD_BACK_ROWS, o);
      cap(HOOD_BACK_ROWS, hood, 1);
      px(g, lighten(hood, 0.24), 6, y, 2, 7);
      px(g, darken(hood, 0.34), 12, y + 1, 2, 7);
      px(g, darken(hood, 0.24), 10, y, 1, 8);
      px(g, lighten(hood, 0.14), 9, y + 3, 1, 5);
      px(g, darken(hood, 0.38), 8, y + 10, 4, 1);
      px(g, d.trim, 9, y + 11, 2, 1);
      return;
    }
    if (style === 'bandana') {
      cap(SHORT_BACK_ROWS, o);
      cap(SHORT_BACK_ROWS, h, 1);
      px(g, hi, 7, y, 3, 1);
      px(g, d.trim, 5, y + 2, 10, 2);
      px(g, lighten(d.trim, 0.22), 6, y + 2, 4, 1);
      px(g, darken(d.trim, 0.3), 5, y + 3, 10, 1);
      px(g, d.trim, 14, y + 4, 4, 3);
      px(g, darken(d.trim, 0.28), 14, y + 5, 3, 1);
      return;
    }
    if (style === 'long') {
      cap(LONG_BACK_ROWS, o);
      cap(LONG_BACK_ROWS, h, 1);
      // left rim catches the light, right side rolls into shadow
      for (let dy = 1; dy < LONG_BACK_ROWS.length; dy++) {
        const [, x0, x1] = LONG_BACK_ROWS[dy];
        px(g, hi, x0 + 1, y + dy, 1, 1);
        if (x1 - x0 > 3) px(g, sh, x1 - 1, y + dy, 1, 1);
      }
      px(g, hi, 9, y, 3, 1);
      // soft vertical locks, no hard horizontal bands
      px(g, h2, 9, y + 3, 1, 9);
      px(g, sh, 11, y + 4, 1, 9);
      px(g, hi, 8, y + 2, 1, 5);
      px(g, h2, 12, y + 8, 1, 5);
      return;
    }
    if (style === 'ponytail') {
      cap(SHORT_BACK_ROWS, o);
      cap(SHORT_BACK_ROWS, h, 1);
      px(g, hi, 7, y, 3, 1);
      px(g, sh, 12, y + 2, 2, 5);
      // tail falls behind the right shoulder
      px(g, o, 14, y + 3, 5, 10);
      px(g, h2, 15, y + 4, 3, 8);
      px(g, hi, 15, y + 4, 1, 4);
      px(g, sh, 17, y + 9, 1, 3);
      px(g, d.trim, 14, y + 2, 4, 1);
      return;
    }
    if (style === 'spiky') {
      cap(CAP_ROWS, o);
      cap(CAP_FILL, h);
      px(g, o, 4, y - 2, 3, 3); px(g, h, 5, y - 1, 1, 2);
      px(g, o, 8, y - 2, 4, 3); px(g, h, 9, y - 1, 2, 2);
      px(g, o, 13, y - 2, 3, 3); px(g, h, 14, y - 1, 1, 2);
      px(g, hi, 9, y, 2, 1);
      px(g, sh, 5, y + 3, 10, 1);
      return;
    }
    // short
    cap(SHORT_BACK_ROWS, o);
    cap(SHORT_BACK_ROWS, h, 1);
    px(g, hi, 7, y, 4, 1);
    px(g, hi, 6, y + 1, 2, 3);
    px(g, sh, 12, y + 2, 2, 5);
    px(g, h2, 8, y + 3, 1, 3);
    return;
  }

  // ---------------------------------------------------------------- profile
  if (facing === 'right') {
    if (style === 'bald') {
      px(g, d.skin2, 7, y, 6, 2);
      px(g, skinHi, 8, y, 3, 1);
      px(g, d.skin2, 6, y + 2, 7, 1);
      px(g, '#e8e8e8', 6, y + 4, 2, 2);
      return;
    }
    if (style === 'helmet') {
      cap([ [0, 9, 13], [1, 7, 13], [2, 5, 13], [3, 5, 13], [4, 6, 13] ], o);
      cap([ [0, 10, 12], [1, 8, 12], [2, 6, 12], [3, 6, 12] ], d.trim);
      px(g, lighten(d.trim, 0.25), 8, y, 4, 1);
      px(g, '#dfe6ee', 9, y + 1, 2, 1);
      px(g, darken(d.trim, 0.3), 7, y + 4, 6, 1);
      px(g, d.trim, 5, y + 3, 2, 4);
      px(g, darken(d.trim, 0.3), 5, y + 6, 2, 1);
      px(g, o, 4, y + 4, 3, 5);
      px(g, d.trim, 5, y + 4, 2, 4);
      px(g, darken(d.trim, 0.3), 5, y + 7, 2, 1);
      px(g, d.trim, 13, y + 3, 1, 3);
      px(g, '#8a94a2', 13, y + 4, 1, 2);
      if (d.plume) {
        px(g, darken(d.plume, 0.2), 8, y - 2, 3, 3);
        px(g, d.plume, 8, y - 1, 3, 2);
        px(g, lighten(d.plume, 0.25), 8, y - 1, 1, 1);
      }
      return;
    }
    if (style === 'hood') {
      const hood = d.cape || d.top2;
      cap([ [0, 8, 13], [1, 6, 13], [2, 5, 13], [3, 5, 13], [4, 5, 13] ], o);
      cap([ [0, 9, 12], [1, 7, 12], [2, 6, 12], [3, 6, 12] ], hood);
      px(g, lighten(hood, 0.16), 7, y, 2, 3);
      px(g, darken(hood, 0.28), 11, y, 2, 3);
      // back frame and front rim leave the face open
      px(g, o, 5, y + 4, 4, 9);
      px(g, hood, 6, y + 4, 2, 8);
      px(g, lighten(hood, 0.16), 6, y + 4, 1, 6);
      px(g, o, 13, y + 4, 2, 4);
      px(g, h2, 7, y + 4, 5, 1);
      px(g, hi, 8, y + 4, 2, 1);
      return;
    }
    if (style === 'bandana') {
      cap([ [0, 9, 13], [1, 7, 13], [2, 5, 13], [3, 5, 13] ], o);
      cap([ [0, 10, 12], [1, 8, 12], [2, 6, 12] ], h);
      px(g, hi, 8, y, 3, 1);
      px(g, d.trim, 5, y + 1, 9, 2);
      px(g, lighten(d.trim, 0.22), 6, y + 1, 4, 1);
      px(g, darken(d.trim, 0.3), 5, y + 2, 9, 1);
      px(g, d.trim, 3, y + 2, 4, 2);
      px(g, darken(d.trim, 0.28), 3, y + 4, 3, 1);
      px(g, o, 4, y + 3, 3, 5);
      px(g, h, 5, y + 3, 2, 4);
      px(g, hi, 5, y + 3, 1, 2);
      px(g, sh, 6, y + 5, 1, 2);
      return;
    }
    if (style === 'long') {
      cap([ [0, 9, 13], [1, 7, 13], [2, 5, 13], [3, 5, 13], [4, 5, 12] ], o);
      cap([ [0, 10, 12], [1, 8, 12], [2, 6, 12], [3, 6, 12] ], h);
      px(g, hi, 8, y, 3, 1);
      // long mass behind the head, tapering toward the shoulder
      for (let dy = 2; dy <= 12; dy++) {
        const wide = dy < 9 ? 3 : 2;
        px(g, o, 3, y + dy, wide + 1, 1);
        px(g, dy < 6 ? h : h2, 4, y + dy, wide, 1);
      }
      px(g, hi, 4, y + 3, 1, 5);
      px(g, sh, 6, y + 8, 1, 3);
      px(g, h2, 12, y + 2, 1, 3);
      return;
    }
    if (style === 'ponytail') {
      cap([ [0, 9, 13], [1, 7, 13], [2, 5, 13], [3, 5, 13] ], o);
      cap([ [0, 10, 12], [1, 8, 12], [2, 6, 12] ], h);
      px(g, hi, 8, y, 3, 1);
      for (let dy = 2; dy <= 11; dy++) {
        px(g, o, 2, y + dy, 5, 1);
        px(g, h2, 3, y + dy, 3, 1);
      }
      px(g, hi, 3, y + 3, 1, 4);
      px(g, sh, 5, y + 9, 1, 2);
      px(g, d.trim, 4, y + 2, 3, 1);
      return;
    }
    if (style === 'spiky') {
      cap([ [0, 9, 13], [1, 7, 13], [2, 5, 13], [3, 5, 13] ], o);
      cap([ [0, 10, 12], [1, 8, 12], [2, 6, 12] ], h);
      px(g, o, 4, y + 3, 3, 5);
      px(g, h, 5, y + 3, 2, 4);
      px(g, hi, 5, y + 3, 1, 2);
      px(g, o, 5, y - 2, 3, 3); px(g, h, 6, y - 1, 1, 2);
      px(g, o, 9, y - 2, 4, 3); px(g, h, 10, y - 1, 2, 2);
      px(g, o, 13, y - 2, 3, 3); px(g, h, 14, y - 1, 1, 2);
      px(g, hi, 10, y, 2, 1);
      px(g, sh, 6, y + 3, 7, 1);
      return;
    }
    // short
    cap([ [0, 9, 13], [1, 7, 13], [2, 5, 13], [3, 5, 13], [4, 6, 12] ], o);
    cap([ [0, 10, 12], [1, 8, 12], [2, 6, 12], [3, 6, 12] ], h);
    px(g, o, 4, y + 3, 3, 5);
    px(g, h, 5, y + 3, 2, 4);
    px(g, hi, 5, y + 3, 1, 2);
    px(g, sh, 6, y + 5, 1, 2);
    px(g, hi, 8, y, 3, 1);
    px(g, sh, 6, y + 3, 6, 1);
    px(g, h2, 12, y + 2, 1, 2);
    return;
  }

  // ---------------------------------------------------------------- front view
  if (style === 'bald') {
    px(g, d.skin2, 6, y, 8, 2);
    px(g, skinHi, 7, y, 4, 1);
    px(g, d.skin2, 5, y + 2, 10, 1);
    px(g, '#e8e8e8', 5, y + 5, 1, 2);
    px(g, '#e8e8e8', 14, y + 5, 1, 2);
    return;
  }
  if (style === 'helmet') {
    cap([ [0, 6, 13], [1, 5, 14], [2, 4, 15], [3, 4, 15], [4, 5, 14] ], o);
    cap([ [0, 7, 12], [1, 6, 13], [2, 5, 14], [3, 5, 14] ], d.trim);
    px(g, lighten(d.trim, 0.28), 7, y, 4, 1);
    px(g, '#dfe6ee', 8, y, 2, 1);
    px(g, darken(d.trim, 0.3), 5, y + 4, 10, 1);
    px(g, d.trim, 4, y + 4, 1, 3);
    px(g, d.trim, 15, y + 4, 1, 3);
    px(g, darken(d.trim, 0.3), 4, y + 7, 1, 1);
    px(g, darken(d.trim, 0.3), 15, y + 7, 1, 1);
    px(g, '#8a94a2', 9, y + 4, 2, 3);
    px(g, '#c9d0d8', 7, y + 1, 1, 1);
    px(g, '#c9d0d8', 12, y + 1, 1, 1);
    if (d.plume) {
      px(g, darken(d.plume, 0.2), 9, y - 2, 3, 3);
      px(g, d.plume, 9, y - 1, 3, 2);
      px(g, lighten(d.plume, 0.25), 9, y - 1, 1, 1);
    }
    return;
  }
  if (style === 'hood') {
    const hood = d.cape || d.top2;
    cap([ [0, 6, 13], [1, 5, 14], [2, 4, 15], [3, 4, 15], [4, 5, 14] ], o);
    cap([ [0, 7, 12], [1, 6, 13], [2, 5, 14], [3, 5, 14] ], hood);
    px(g, lighten(hood, 0.16), 6, y, 2, 3);
    px(g, darken(hood, 0.28), 12, y, 2, 3);
    // side frames open the face to an 8px-wide window
    for (let dy = 4; dy <= 12; dy++) {
      px(g, o, 4, y + dy, 2, 1);
      px(g, hood, 5, y + dy, 1, 1);
      px(g, o, 14, y + dy, 2, 1);
      px(g, hood, 14, y + dy, 1, 1);
    }
    px(g, lighten(hood, 0.16), 5, y + 4, 1, 7);
    px(g, darken(hood, 0.28), 14, y + 4, 1, 7);
    px(g, lighten(hood, 0.1), 6, y + 4, 1, 7);
    px(g, darken(hood, 0.22), 13, y + 4, 1, 7);
    px(g, h2, 7, y + 3, 6, 1);
    px(g, hi, 8, y + 3, 2, 1);
    return;
  }
  if (style === 'bandana') {
    cap(CAP_ROWS, o);
    cap([ [0, 7, 12], [1, 6, 13] ], h);
    px(g, hi, 7, y, 3, 1);
    px(g, d.trim, 4, y + 1, 12, 2);
    px(g, lighten(d.trim, 0.22), 5, y + 1, 5, 1);
    px(g, darken(d.trim, 0.3), 4, y + 2, 12, 1);
    px(g, d.trim, 15, y + 2, 3, 2);
    px(g, darken(d.trim, 0.28), 15, y + 4, 2, 1);
    px(g, h, 4, y + 3, 1, 3);
    px(g, h, 15, y + 3, 1, 2);
    return;
  }
  if (style === 'long') {
    cap(CAP_ROWS, o);
    cap(CAP_FILL, h);
    px(g, hi, 7, y, 3, 1);
    px(g, sh, 5, y + 3, 10, 1);
    // long side locks that taper toward the jaw
    for (let dy = 3; dy <= 13; dy++) {
      const narrow = dy >= 11 ? 1 : 0;
      px(g, o, 4 + narrow, y + dy, 3 - narrow, 1);
      px(g, h, 5 + narrow, y + dy, 2 - narrow, 1);
      px(g, o, 13, y + dy, 3 - narrow, 1);
      px(g, h2, 13, y + dy, 2 - narrow, 1);
    }
    px(g, hi, 5, y + 3, 1, 6);
    px(g, sh, 6, y + 9, 1, 3);
    px(g, sh, 13, y + 9, 2, 3);
    return;
  }
  if (style === 'ponytail') {
    cap(CAP_ROWS, o);
    cap(CAP_FILL, h);
    px(g, hi, 7, y, 3, 1);
    px(g, sh, 5, y + 3, 10, 1);
    px(g, h, 4, y + 3, 1, 3);
    px(g, h, 15, y + 3, 1, 3);
    px(g, o, 15, y + 2, 4, 8);
    px(g, h2, 16, y + 3, 2, 6);
    px(g, hi, 16, y + 3, 1, 3);
    px(g, sh, 16, y + 8, 2, 1);
    px(g, d.trim, 15, y + 3, 3, 1);
    return;
  }
  if (style === 'spiky') {
    cap(CAP_ROWS, o);
    cap(CAP_FILL, h);
    px(g, o, 4, y - 2, 3, 3); px(g, h, 5, y - 1, 1, 2);
    px(g, o, 8, y - 2, 4, 3); px(g, h, 9, y - 1, 2, 2);
    px(g, o, 13, y - 2, 3, 3); px(g, h, 14, y - 1, 1, 2);
    px(g, hi, 9, y, 1, 1);
    px(g, sh, 5, y + 3, 10, 1);
    px(g, h, 4, y + 4, 1, 2);
    px(g, h, 15, y + 4, 1, 2);
    return;
  }
  // short
  cap(CAP_ROWS, o);
  cap(CAP_FILL, h);
  px(g, hi, 7, y, 3, 1);
  px(g, hi, 6, y + 1, 2, 1);
  px(g, sh, 5, y + 3, 10, 1);
  px(g, h, 4, y + 3, 1, 3);
  px(g, h, 15, y + 3, 1, 3);
  px(g, sh, 15, y + 4, 1, 2);
}

function drawWeapon(g, d, facing) {
  const w = d.weapon;
  if (!w || w === 'none') return;
  const orb = d.orb || d.accent || '#e7c77b';
  if (w === 'staff') {
    g.fillStyle = hexA(orb, 0.16);
    g.fillRect(12, -2, 9, 9);
    px(g, '#2a1c12', 16, 3, 2, 20);
    px(g, '#6a4a2a', 15, 4, 1, 18);
    px(g, '#8a6a3a', 17, 5, 1, 16);
    px(g, '#c9a44c', 15, 5, 3, 1);
    px(g, '#c9a44c', 15, 19, 3, 1);
    px(g, orb, 14, 0, 5, 5);
    px(g, lighten(orb, 0.4), 15, 1, 2, 2);
    px(g, '#ffffff', 15, 1, 1, 1);
    px(g, '#8a6a3a', 14, 5, 5, 1);
    return;
  }
  if (w === 'spear') {
    px(g, '#5a3a22', 16, 1, 2, 24);
    px(g, '#8a6a3a', 17, 2, 1, 22);
    px(g, '#c8d0d8', 15, -1, 4, 4);
    px(g, '#f0f4f8', 16, -2, 2, 3);
    px(g, '#c9a44c', 15, 3, 4, 1);
    px(g, '#c05a4a', 17, 4, 2, 4);
    return;
  }
  if (w === 'axe') {
    px(g, '#5a3a22', 15, 5, 2, 18);
    px(g, '#8a6a3a', 15, 5, 1, 16);
    px(g, '#9aa2ac', 12, 3, 7, 5);
    px(g, '#c8d0d8', 12, 3, 6, 2);
    px(g, '#6a727c', 12, 7, 7, 1);
    px(g, '#c9a44c', 15, 8, 2, 1);
    return;
  }
  if (w === 'club') {
    px(g, '#5a3a22', 16, 8, 3, 15);
    px(g, '#7a5a3a', 14, 4, 5, 6);
    px(g, '#9a7a5a', 15, 5, 2, 3);
    px(g, '#c9a44c', 15, 8, 4, 1);
    px(g, '#3a2416', 16, 15, 3, 1);
    return;
  }
  if (w === 'bow') {
    // A yew bow carried at the side. The limbs curve away from the body so the
    // silhouette stays readable against grass, stone and snow.
    const wood = '#4a2e1c', woodHi = '#8a6a3a';
    const limb = [
      [14, 5], [15, 6], [16, 7], [17, 8], [17, 9], [17, 10], [17, 11],
      [17, 12], [17, 13], [17, 14], [17, 15], [17, 16], [16, 17], [15, 18],
      [14, 19], [13, 20], [13, 21],
    ];
    for (const [x, y] of limb) px(g, wood, x, y, 2, 2);
    px(g, woodHi, 16, 8, 1, 3);
    px(g, woodHi, 16, 17, 1, 3);
    px(g, '#e8e0cc', 12, 7, 1, 14);
    px(g, '#c9a44c', 15, 13, 4, 2);
    px(g, '#e7c77b', 17, 13, 1, 1);
    return;
  }
  // Sword sheathed on the back, with a worn leather scabbard and gold chape.
  px(g, '#2a1a12', 4, 18, 12, 4);
  px(g, '#4a2e1c', 5, 17, 10, 2);
  px(g, '#6a4a2a', 5, 17, 10, 1);
  px(g, '#c9a44c', 3, 18, 3, 4);
  px(g, '#e7c77b', 2, 20, 2, 2);
  px(g, '#c8d0d8', 13, 15, 2, 4);
  px(g, '#f0f4f8', 13, 15, 1, 2);
  px(g, '#8a6a3a', 15, 18, 2, 2);
}

// ---------------- Shared sprite layers ----------------
// Every material is described as a four-step ramp (highlight, base, shadow,
// deep shadow). Building the sprite from ramps instead of ad-hoc colours is
// what gives the cast a consistent 16-bit, warm-lit look.
function materials(d) {
  const topBase = d.top || '#5c6577';
  const topLo = d.top2 || darken(topBase, 0.3);
  const pantsBase = d.pants || darken(topBase, 0.45);
  const bootBase = d.boots || darken(pantsBase, 0.4);
  const trimBase = d.trim || '#c9a44c';
  const hairBase = d.hair || '#4a3020';
  const hairLo = d.hair2 || darken(hairBase, 0.3);
  const capeBase = d.cape || null;
  const capeLo = capeBase ? (d.cape2 || darken(capeBase, 0.34)) : null;
  const skirtBase = d.skirt || null;
  return {
    skin: {
      base: d.skin, hi: lighten(d.skin, 0.22),
      lo: d.skin2 || darken(d.skin, 0.18),
      deep: darken(d.skin2 || d.skin, 0.34),
    },
    hair: {
      base: hairBase, hi: lighten(hairBase, 0.3),
      lo: hairLo, deep: darken(hairLo, 0.3),
    },
    top: {
      base: topBase, hi: lighten(topBase, 0.22),
      lo: topLo, deep: darken(topLo, 0.3),
    },
    pants: {
      base: pantsBase, hi: lighten(pantsBase, 0.2),
      lo: darken(pantsBase, 0.3), deep: darken(pantsBase, 0.48),
    },
    boots: {
      base: bootBase, hi: lighten(bootBase, 0.26),
      lo: darken(bootBase, 0.4), deep: darken(bootBase, 0.6),
    },
    trim: {
      base: trimBase, hi: lighten(trimBase, 0.3), lo: darken(trimBase, 0.34),
    },
    cape: capeBase ? {
      base: capeBase, hi: lighten(capeBase, 0.2),
      lo: capeLo, deep: darken(capeLo, 0.3),
    } : null,
    skirt: skirtBase ? {
      base: skirtBase, hi: lighten(skirtBase, 0.2),
      lo: darken(skirtBase, 0.28), deep: darken(skirtBase, 0.44),
    } : null,
    belt: darken(pantsBase, 0.5),
    eye: d.eye || '#241610',
  };
}

function drawGroundShadow(g, x = 10, pass = false) {
  g.fillStyle = 'rgba(0,0,0,.3)';
  g.beginPath();
  g.ellipse(x, 26, pass ? 5 : 5.8, 1.8, 0, 0, Math.PI * 2);
  g.fill();
}

function drawLeg(g, d, R, x, y, lift = 0) {
  // Chibi legs are short and stubby. `lift` raises the swinging leg so the
  // boot clears the floor by a pixel, which is what sells the walk at 3x.
  const y0 = y - lift;
  px(g, INK, x, y0, 4, 7);
  px(g, R.pants.base, x + 1, y0 + 1, 2, 4);
  px(g, R.pants.hi, x + 1, y0 + 1, 1, 3);
  px(g, R.pants.lo, x + 2, y0 + 1, 1, 4);
  px(g, R.boots.base, x + 1, y0 + 5, 3, 2);
  px(g, R.boots.hi, x + 1, y0 + 5, 3, 1);
  px(g, R.boots.lo, x + 1, y0 + 6, 3, 1);
}

function drawArm(g, d, R, x, y, swing, sleeve) {
  px(g, INK, x, y + swing, 3, 9);
  px(g, sleeve, x + 1, y + 1 + swing, 2, 6);
  px(g, lighten(sleeve, 0.28), x + 1, y + 1 + swing, 2, 1);
  px(g, lighten(sleeve, 0.16), x + 1, y + 2 + swing, 1, 3);
  px(g, R.trim.base, x + 1, y + 6 + swing, 2, 1);
  px(g, R.skin.base, x + 1, y + 7 + swing, 2, 2);
  px(g, R.skin.lo, x + 2, y + 7 + swing, 1, 2);
}

function drawCape(g, d, R, facing, top, f) {
  if (!R.cape) return;
  const shift = f === 1 ? -1 : f === 3 ? 1 : 0;
  if (facing === 'up') {
    const x = 4 + shift, y = top - 1, w = 12, h = 12;
    px(g, INK, x, y, w, h);
    px(g, R.cape.lo, x + 1, y + 1, w - 2, h - 2);
    px(g, R.cape.base, x + 1, y + 1, w - 2, 2);
    px(g, R.cape.hi, x + 1, y + 2, 2, h - 4);
    px(g, R.cape.deep, x + w - 3, y + 3, 2, h - 5);
    px(g, R.trim.base, x + 1, y + h - 3, w - 2, 1);
    px(g, R.cape.deep, x + 1, y + h - 2, w - 2, 1);
  } else if (facing === 'right') {
    const x = 3 + shift, y = top - 1, w = 9, h = 13;
    px(g, INK, x, y, w, h);
    px(g, R.cape.lo, x + 1, y + 1, w - 2, h - 2);
    px(g, R.cape.base, x + 1, y + 1, 5, 2);
    px(g, R.cape.hi, x + 1, y + 2, 1, h - 4);
    px(g, R.cape.deep, x + w - 2, y + 3, 1, h - 5);
    px(g, R.trim.base, x + 1, y + h - 3, w - 2, 1);
  } else {
    const x = 3 + shift, y = top - 1, w = 14, h = 14;
    px(g, INK, x, y, w, h);
    px(g, R.cape.lo, x + 1, y + 1, w - 2, h - 2);
    px(g, R.cape.base, x + 1, y + 1, w - 2, 2);
    px(g, R.cape.hi, x + 1, y + 2, 2, h - 4);
    px(g, R.cape.deep, x + w - 3, y + 3, 2, h - 5);
    px(g, R.trim.base, x + 1, y + h - 3, w - 2, 1);
    px(g, R.cape.deep, x + 1, y + h - 2, w - 2, 1);
  }
}

function drawTorso(g, d, R, top, back = false) {
  const x = 5, w = 10, h = 10;
  px(g, INK, x - 1, top - 1, w + 2, h + 2);
  px(g, R.top.base, x, top, w, h);
  px(g, R.top.hi, x, top, 2, h);
  px(g, R.top.lo, x + w - 3, top, 3, h);
  px(g, R.top.deep, x + w - 1, top, 1, h);
  px(g, R.top.hi, x + 2, top, w - 4, 1);
  // collar / shoulder caps
  px(g, R.trim.base, x, top, 2, 2);
  px(g, R.trim.base, x + w - 2, top, 2, 2);
  if (back) {
    px(g, R.trim.base, x + 4, top + 2, 2, 4);
    px(g, R.trim.hi, x + 4, top + 2, 1, 2);
  } else {
    px(g, R.trim.base, x + 3, top + 3, 4, 2);
    px(g, R.trim.hi, x + 4, top + 3, 2, 1);
    px(g, R.trim.lo, x + 4, top + 4, 2, 1);
  }
  // belt and cloth folds
  px(g, R.belt, x, top + h - 2, w, 1);
  px(g, R.trim.base, x, top + h - 3, w, 1);
  px(g, R.trim.hi, x, top + h - 3, 4, 1);
  px(g, R.top.lo, x + 2, top + h - 5, 1, 3);
  px(g, R.top.lo, x + w - 4, top + h - 6, 1, 3);
}

function drawTorsoProfile(g, d, R, top, x = 6) {
  const w = 8, h = 10;
  px(g, INK, x - 1, top - 1, w + 2, h + 2);
  px(g, R.top.base, x, top, w, h);
  px(g, R.top.hi, x, top, 2, h);
  px(g, R.top.lo, x + w - 3, top, 3, h);
  px(g, R.top.deep, x + w - 1, top, 1, h);
  px(g, R.top.hi, x + 1, top, w - 3, 1);
  px(g, R.trim.base, x + 1, top, 2, 1);
  px(g, R.trim.base, x + w - 3, top, 2, 1);
  px(g, R.trim.base, x + 2, top + 3, 3, 2);
  px(g, R.trim.hi, x + 3, top + 3, 1, 1);
  px(g, R.belt, x, top + h - 2, w, 1);
  px(g, R.trim.base, x, top + h - 3, w, 1);
  px(g, R.trim.hi, x, top + h - 3, 3, 1);
  px(g, R.top.lo, x + 3, top + h - 6, 1, 3);
}

function drawSkirt(g, d, R, top) {
  if (!d.skirt || !R.skirt) return;
  px(g, INK, 4, top + 8, 12, 7);
  px(g, R.skirt.base, 5, top + 8, 10, 6);
  px(g, R.skirt.hi, 5, top + 8, 2, 5);
  px(g, R.skirt.lo, 12, top + 9, 2, 5);
  px(g, R.top.lo, 5, top + 12, 10, 2);
}

function drawSkirtProfile(g, d, R, top) {
  if (!d.skirt || !R.skirt) return;
  px(g, INK, 4, top + 8, 12, 6);
  px(g, R.skirt.base, 5, top + 8, 10, 5);
  px(g, R.skirt.hi, 5, top + 8, 2, 4);
  px(g, R.skirt.lo, 12, top + 9, 2, 4);
}

function drawNeck(g, R, bob) {
  px(g, INK, 8, 12 - bob, 4, 2);
  px(g, R.skin.lo, 9, 12 - bob, 2, 1);
}

// ---------------- Head: chibi 12x13 with 3/4 crown ----------------
// Rounded skull silhouettes: an octagonal cap instead of a rectangle. The
// corners cost only a few pixels and instantly read as a cute, hand-drawn
// 16-bit head rather than a placeholder block.
const SKULL_FRONT = [
  [0, 6, 13], [1, 5, 14], [2, 4, 15], [3, 4, 15], [4, 4, 15],
  [5, 4, 15], [6, 4, 15], [7, 4, 15], [8, 4, 15], [9, 4, 15],
  [10, 4, 15], [11, 5, 14], [12, 6, 13],
];
const SKULL_FRONT_SKIN = [
  [1, 6, 13], [2, 5, 14], [3, 5, 14], [4, 5, 14], [5, 5, 14],
  [6, 5, 14], [7, 5, 14], [8, 5, 14], [9, 5, 14], [10, 5, 14],
  [11, 6, 13],
];
const SKULL_PROFILE = [
  [0, 8, 13], [1, 6, 13], [2, 5, 13], [3, 5, 13], [4, 5, 13],
  [5, 5, 13], [6, 5, 13], [7, 5, 13], [8, 5, 13], [9, 5, 13],
  [10, 5, 13], [11, 6, 13], [12, 7, 12],
];
const SKULL_PROFILE_SKIN = [
  [1, 7, 12], [2, 6, 12], [3, 6, 12], [4, 6, 12], [5, 6, 12],
  [6, 6, 12], [7, 6, 12], [8, 6, 12], [9, 6, 12], [10, 6, 12],
  [11, 7, 12],
];

function plotRows(g, rows, y, color, pad = 0) {
  for (const [dy, x0, x1] of rows) {
    px(g, color, x0 - pad, y + dy, x1 - x0 + 1 + pad * 2, 1);
  }
}

function drawHeadFront(g, d, R, bob) {
  const y = 1 - bob;
  plotRows(g, SKULL_FRONT, y, INK);
  plotRows(g, SKULL_FRONT_SKIN, y, R.skin.base);
  // volume: light from the upper left, shade on the right and under the jaw
  px(g, R.skin.hi, 6, y + 1, 2, 3);
  px(g, R.skin.hi, 5, y + 2, 2, 6);
  px(g, R.skin.lo, 12, y + 2, 3, 8);
  px(g, R.skin.lo, 11, y + 10, 3, 1);
  px(g, R.skin.hi, 7, y + 11, 3, 1);
  // brows
  px(g, R.hair.lo, 7, y + 5, 2, 1);
  px(g, R.hair.lo, 11, y + 5, 2, 1);
  // large chibi eyes with a single hard glint
  px(g, R.eye, 7, y + 6, 2, 2);
  px(g, R.eye, 11, y + 6, 2, 2);
  px(g, '#fff', 7, y + 6, 1, 1);
  px(g, '#fff', 11, y + 6, 1, 1);
  px(g, R.skin.lo, 7, y + 8, 2, 1);
  px(g, R.skin.lo, 11, y + 8, 2, 1);
  // nose and mouth
  px(g, R.skin.lo, 10, y + 7, 1, 2);
  px(g, R.skin.deep, 9, y + 10, 3, 1);
  // warm cheeks
  px(g, mixHex(R.skin.base, '#c25a52', 0.16), 6, y + 8, 1, 1);
  px(g, mixHex(R.skin.base, '#c25a52', 0.16), 13, y + 8, 1, 1);
  drawHair(g, d, 'down', 2 - bob);
  if (d.beard) {
    px(g, d.beard, 6, y + 8, 8, 3);
    px(g, d.beard, 7, y + 11, 6, 1);
    px(g, darken(d.beard, 0.24), 8, y + 10, 4, 1);
  }
}

function drawHeadProfile(g, d, R, bob) {
  const y = 1 - bob;
  plotRows(g, SKULL_PROFILE, y, INK);
  plotRows(g, SKULL_PROFILE_SKIN, y, R.skin.base);
  px(g, R.skin.hi, 8, y + 1, 3, 2);
  px(g, R.skin.hi, 6, y + 2, 1, 5);
  px(g, R.skin.lo, 6, y + 7, 1, 4);
  px(g, R.skin.lo, 11, y + 2, 2, 8);
  // nose silhouette
  px(g, INK, 14, y + 6, 2, 4);
  px(g, R.skin.base, 14, y + 7, 1, 2);
  px(g, R.skin.lo, 13, y + 9, 1, 2);
  // eye and brow
  px(g, R.eye, 12, y + 6, 1, 2);
  px(g, '#fff', 12, y + 6, 1, 1);
  px(g, R.hair.lo, 11, y + 5, 2, 1);
  // mouth and jaw
  px(g, R.skin.deep, 12, y + 10, 2, 1);
  px(g, R.skin.lo, 11, y + 11, 2, 1);
  drawHair(g, d, 'right', 2 - bob);
  if (d.beard) {
    px(g, d.beard, 11, y + 9, 4, 2);
    px(g, d.beard, 13, y + 8, 2, 1);
    px(g, darken(d.beard, 0.24), 12, y + 10, 3, 1);
  }
}

function drawHeadBack(g, d, R, bob) {
  const y = 1 - bob;
  plotRows(g, SKULL_FRONT, y, INK);
  plotRows(g, SKULL_FRONT_SKIN, y, R.skin.base);
  px(g, R.skin.hi, 6, y + 1, 2, 3);
  px(g, R.skin.hi, 5, y + 2, 2, 4);
  px(g, R.skin.lo, 12, y + 2, 3, 8);
  px(g, R.skin.lo, 6, y + 10, 9, 1);
  px(g, R.skin.deep, 8, y + 11, 4, 1);
  drawHair(g, d, 'up', 2 - bob);
}

function drawHead(g, d, R, facing, bob = 0) {
  if (facing === 'up') drawHeadBack(g, d, R, bob);
  else if (facing === 'right') drawHeadProfile(g, d, R, bob);
  else drawHeadFront(g, d, R, bob);
}

// Two-frame walk, 0 idle / 1 left lead / 3 right lead. Frame 2 is kept as a
// neutral mid-stride for callers that still ask for a fourth pose, but the
// overworld only alternates 1 and 3, one pose per tile step, GBA style.
function drawHuman(g, d, facing, frame) {
  const f = ((frame | 0) % 4 + 4) % 4;
  const stride = f === 1 ? 1 : f === 3 ? -1 : 0;
  const walking = stride !== 0;
  // One frame rides a pixel higher. At 3x this is a 3px bob that reads as a
  // step without breaking the pixel grid or rescaling the sprite.
  const bob = f === 1 ? 1 : 0;
  const top = 10 - bob;
  const armSwing = stride;
  const R = materials(d);

  drawGroundShadow(g, 10, walking);
  drawCape(g, d, R, facing, top, f);

  if (facing === 'right') {
    // The far leg and the near leg cross under the torso; the swinging one is
    // raised 2px so its boot clearly separates from the planted foot.
    const backX = stride > 0 ? 5 : stride < 0 ? 10 : 8;
    const frontX = stride > 0 ? 12 : stride < 0 ? 6 : 9;
    drawLeg(g, d, R, backX, 20, stride > 0 ? 2 : 0);
    drawLeg(g, d, R, frontX, 20, stride < 0 ? 2 : 0);
    drawArm(g, d, R, 5, top + 2 - armSwing, 0, R.top.lo);
    drawTorsoProfile(g, d, R, top, 6);
    drawSkirtProfile(g, d, R, top);
    drawArm(g, d, R, 12, top + 2 + armSwing, 0, R.top.base);
    drawNeck(g, R, bob);
    drawHead(g, d, R, 'right', bob);
    drawWeapon(g, d, 'right');
    return;
  }

  // Front/back views: the lifted foot tucks inward and up, giving the legs a
  // clear alternating arc instead of a rigid two-pixel shuffle.
  const leftX = stride > 0 ? 4 : stride < 0 ? 6 : 5;
  const rightX = stride < 0 ? 12 : stride > 0 ? 10 : 11;
  drawLeg(g, d, R, leftX, 20, stride < 0 ? 2 : 0);
  drawLeg(g, d, R, rightX, 20, stride > 0 ? 2 : 0);
  drawArm(g, d, R, 2, top + 1 - armSwing, 0, R.top.lo);
  drawArm(g, d, R, 15, top + 1 + armSwing, 0, R.top.lo);
  drawTorso(g, d, R, top, facing === 'up');
  drawSkirt(g, d, R, top);
  drawNeck(g, R, bob);
  drawHead(g, d, R, facing, bob);
  drawWeapon(g, d, facing);
}

// ---------------- Battle poses ----------------
// Attack poses are drawn only for the right-facing sheet; the left-facing
// version is produced by mirroring it, which is exactly what battle needs.
function drawRightPose(g, d, pose) {
  const R = materials(d);
  const top = 10;
  const lean = pose === 'windup' ? -1 : pose === 'strike' ? 1 : 0;

  drawGroundShadow(g, 10 + lean);
  if (R.cape) {
    const cx = lean - (pose === 'strike' ? 2 : 0);
    px(g, INK, 3 + cx, top - 1, 9, 14);
    px(g, R.cape.lo, 4 + cx, top, 7, 13);
    px(g, R.cape.base, 4 + cx, top, 5, 2);
    px(g, R.cape.hi, 4 + cx, top + 1, 1, 10);
    px(g, R.cape.deep, 10 + cx, top + 2, 1, 10);
    px(g, R.trim.base, 4 + cx, top + 11, 7, 1);
  }

  if (pose === 'strike') {
    drawLeg(g, d, R, 2, 20, 0);
    drawLeg(g, d, R, 12, 20, 0);
  } else if (pose === 'windup') {
    drawLeg(g, d, R, 5, 20, 0);
    drawLeg(g, d, R, 11, 20, 0);
  } else {
    drawLeg(g, d, R, 6, 20, 0);
    drawLeg(g, d, R, 11, 20, 0);
  }

  const bx = 6 + lean;
  // back arm tucked behind the torso
  px(g, INK, bx - 1, top + 1, 3, 8);
  px(g, R.top.lo, bx, top + 2, 2, 5);
  px(g, R.skin.base, bx, top + 7, 2, 2);

  drawTorsoProfile(g, d, R, top, bx);
  if (d.skirt) {
    px(g, INK, bx - 2, top + 8, 12, 6);
    px(g, R.skirt.base, bx - 1, top + 8, 10, 5);
    px(g, R.skirt.hi, bx - 1, top + 8, 2, 4);
    px(g, R.skirt.lo, bx + 7, top + 9, 2, 4);
  }

  g.save();
  g.translate(lean, 0);
  drawHead(g, d, R, 'right', 0);
  g.restore();
  drawPoseWeapon(g, d, pose, lean, top);
}

function drawPoseWeapon(g, d, pose, lean, top) {
  const w = d.weapon;
  const o = INK;
  const steel = '#c8d0d8', steelHi = '#f0f4f8', steelSh = '#8a94a2';
  const gold = '#c9a44c', goldHi = '#e7c77b';
  const orb = d.orb || d.accent || '#e7c77b';
  const handY = top + 6;
  const hx = 12 + lean;

  if (pose === 'cast' || w === 'staff') {
    const baseX = hx + 1, baseY = handY + 4;
    let topX = baseX, topY = baseY - 12;
    if (pose === 'windup') { topX = baseX - 3; topY = baseY - 15; }
    else if (pose === 'recover') { topX = baseX + 1; topY = baseY - 9; }
    const steps = Math.max(Math.abs(topX - baseX), Math.abs(topY - baseY));
    for (let i = 0; i <= steps; i++) {
      const t = steps ? i / steps : 0;
      const x = Math.round(baseX + (topX - baseX) * t);
      const y = Math.round(baseY + (topY - baseY) * t);
      px(g, o, x - 1, y, 3, 2);
      px(g, '#6a4a2a', x, y, 2, 1);
      px(g, '#8a6a3a', x, y, 1, 1);
    }
    px(g, gold, topX - 1, topY + 1, 3, 1);
    px(g, gold, baseX - 1, baseY - 1, 3, 1);
    g.save(); g.globalCompositeOperation = 'lighter';
    g.fillStyle = hexA(orb, 0.2);
    g.beginPath(); g.arc(topX, topY - 2, 6, 0, Math.PI * 2); g.fill();
    g.restore();
    px(g, orb, topX - 2, topY - 4, 5, 5);
    px(g, lighten(orb, 0.4), topX - 1, topY - 3, 2, 2);
    px(g, '#ffffff', topX - 1, topY - 3, 1, 1);
    px(g, o, hx, handY, 3, 3);
    px(g, d.skin, hx + 1, handY + 1, 1, 2);
    return;
  }

  if (w === 'spear') {
    const sx = hx + 2;
    px(g, '#5a3a22', sx - 1, 3, 2, 22);
    px(g, '#8a6a3a', sx, 4, 1, 20);
    px(g, steel, sx - 2, 0, 4, 4);
    px(g, steelHi, sx - 1, -1, 2, 3);
    px(g, gold, sx - 2, 4, 4, 1);
    px(g, '#c05a4a', sx, 5, 2, 4);
    px(g, o, hx, handY, 3, 3);
    px(g, d.skin, hx + 1, handY + 1, 1, 2);
    return;
  }

  if (w === 'bow') {
    const wood = '#4a2e1c', woodHi = '#8a6a3a';
    const bx = hx + 4;
    const by = handY;
    // Front arm reaches forward; the bow sits just beyond the hand.
    px(g, o, hx - 1, handY - 1, 6, 3);
    px(g, d.top, hx - 1, handY - 1, 2, 2);
    px(g, d.skin, hx + 1, handY, 3, 2);
    for (let i = -9; i <= 9; i++) {
      const curve = Math.round(2 - Math.abs(i) * 0.16);
      px(g, wood, bx + curve, by + i, 2, 1);
    }
    px(g, woodHi, bx + 1, by - 7, 1, 3);
    px(g, woodHi, bx + 1, by + 5, 1, 3);
    const pull = pose === 'windup' ? -3 : 0;
    px(g, '#e8e0cc', bx - 4 + pull, by - 8, 1, 17);
    px(g, gold, bx + 1, by - 1, 3, 2);
    const tip = pose === 'strike' ? 18 : 17;
    px(g, steel, bx - 7, by, tip - (bx - 7), 1);
    px(g, steelHi, tip, by - 1, 1, 3);
    px(g, '#5a3a22', bx - 7, by + 1, 3, 1);
    px(g, o, hx, handY, 3, 3);
    return;
  }

  if (w === 'axe' || w === 'club') {
    const ax = hx + 1;
    px(g, '#5a3a22', ax, 2, 2, 20);
    if (w === 'axe') {
      px(g, steel, ax - 3, 0, 8, 6);
      px(g, steelHi, ax - 3, 0, 7, 2);
      px(g, steelSh, ax - 3, 5, 8, 1);
      px(g, gold, ax, 6, 2, 1);
    } else {
      px(g, '#7a5a3a', ax - 2, 0, 6, 7);
      px(g, '#9a7a5a', ax - 1, 1, 2, 4);
      px(g, gold, ax - 2, 7, 6, 1);
    }
    px(g, o, hx, handY, 3, 3);
    px(g, d.skin, hx + 1, handY + 1, 1, 2);
    return;
  }

  // Sword (default): the blade is in hand for every attack pose.
  let handX = hx + 2, handY2 = handY;
  let tipX, tipY;
  if (pose === 'windup') { handX = hx + 3; handY2 = top + 2; tipX = hx + 7; tipY = top - 6; }
  else if (pose === 'strike') { handX = hx + 4; handY2 = top + 5; tipX = hx + 9; tipY = top + 4; }
  else { handX = hx + 3; handY2 = top + 7; tipX = hx + 7; tipY = top + 10; }

  // Arm from shoulder to hand.
  const shoulderX = hx + 1, shoulderY = top + 2;
  const steps = Math.max(Math.abs(handX - shoulderX), Math.abs(handY2 - shoulderY));
  for (let i = 0; i <= steps; i++) {
    const t = steps ? i / steps : 0;
    const x = Math.round(shoulderX + (handX - shoulderX) * t);
    const y = Math.round(shoulderY + (handY2 - shoulderY) * t);
    px(g, o, x - 1, y, 3, 3);
    px(g, d.top, x, y, 2, 2);
  }
  px(g, o, handX - 1, handY2 - 1, 3, 3);
  px(g, d.skin, handX, handY2, 2, 2);

  // Blade.
  const bx = handX, by = handY2;
  const dx = tipX - bx, dy = tipY - by;
  const len = Math.max(1, Math.round(Math.hypot(dx, dy)));
  for (let i = 0; i <= len; i++) {
    const t = i / len;
    const x = Math.round(bx + dx * t);
    const y = Math.round(by + dy * t);
    px(g, o, x - 1, y, 3, 2);
    px(g, steel, x, y, 2, 1);
    if (i < len * 0.6) px(g, steelHi, x, y, 1, 1);
  }
  px(g, gold, bx - 2, by - 1, 5, 2);
  px(g, goldHi, bx - 1, by - 1, 2, 1);
  px(g, '#4a2e1c', bx - 2, by + 1, 2, 2);

  if (pose === 'strike') {
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7;
    g.strokeStyle = '#fff6d8'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(bx - 2, by - 2); g.lineTo(tipX + 1, tipY - 2); g.stroke();
    g.restore();
  }
}

function drawBlink(g, d, facing) {
  const lid = darken(d.skin2, 0.35);
  if (facing === 'down') {
    px(g, d.skin, 7, 7, 2, 2);
    px(g, d.skin, 11, 7, 2, 2);
    px(g, lid, 7, 8, 2, 1);
    px(g, lid, 11, 8, 2, 1);
  } else if (facing === 'right') {
    px(g, d.skin, 12, 7, 1, 2);
    px(g, lid, 12, 8, 1, 1);
  }
}

// Map a battle animation to a sprite pose. `kind` is set when the animation
// starts ('attack' or 'cast').
export function poseForAnim(anim) {
  if (!anim) return null;
  if (anim.kind === 'cast') return 'cast';
  const t = anim.t / anim.dur;
  if (t < 0.3) return 'windup';
  if (t < 0.68) return 'strike';
  return 'recover';
}

// Deterministic blink so each character keeps its own rhythm.
export function isBlinking(time, seed = 0) {
  return ((time + seed * 1.37) % 3.8) < 0.12;
}

function flipCanvas(src) {
  const { c, g } = makeCanvas(src.width, src.height);
  g.translate(src.width, 0); g.scale(-1, 1);
  g.drawImage(src, 0, 0);
  return c;
}

export function getCharSprite(id, facing = 'down', frame = 0, pose = null, blink = false, weaponType = null) {
  const def = HUMANS[id];
  if (!def) return getCharSprite('villager1', facing, frame, pose, blink, weaponType);
  // Class weapons override the character sheet's default prop (Kael with a
  // bow or staff, for example) without duplicating the whole sprite.
  const art = weaponType ? { ...def, weapon: weaponType } : def;
  const key = `${id}|${facing}|${frame}|${pose || ''}|${blink ? 1 : 0}|${weaponType || ''}`;
  if (cache.has(key)) return cache.get(key);
  const { c, g } = makeCanvas(SPRITE_W, SPRITE_H);
  g.imageSmoothingEnabled = false;
  const paint = (ctx, face) => {
    if (pose && face === 'right') drawRightPose(ctx, art, pose);
    else if (pose) drawHuman(ctx, art, face, 0);
    else drawHuman(ctx, art, face, frame);
    if (blink) drawBlink(ctx, def, face);
  };
  if (facing === 'left') {
    const { c: rc, g: rg } = makeCanvas(SPRITE_W, SPRITE_H);
    paint(rg, 'right');
    const flipped = flipCanvas(rc);
    g.drawImage(flipped, 0, 0);
  } else {
    paint(g, facing);
  }
  cache.set(key, c);
  return c;
}

function getSilhouette(id, facing, frame, pose = null, blink = false, weaponType = null) {
  const key = `${id}|${facing}|${frame}|${pose || ''}|${blink ? 1 : 0}|${weaponType || ''}`;
  if (silhouetteCache.has(key)) return silhouetteCache.get(key);
  const src = getCharSprite(id, facing, frame, pose, blink, weaponType);
  const { c, g } = makeCanvas(SPRITE_W, SPRITE_H);
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = '#fff';
  g.fillRect(0, 0, SPRITE_W, SPRITE_H);
  silhouetteCache.set(key, c);
  return c;
}

// Draw character with feet anchored at (x,y). Optional pose/blink select
// battle-specific sheets; scaleX/scaleY/rot squash the sprite around its feet.
export function drawCharacter(g, id, x, y, facing = 'down', frame = 0, scale = 3, opts = {}) {
  const spr = opts.flash
    ? getSilhouette(id, facing, frame, opts.pose, opts.blink, opts.weapon)
    : getCharSprite(id, facing, frame, opts.pose, opts.blink, opts.weapon);
  const w = ART_W * scale, h = ART_H * scale;
  const dx = Math.round(x - w / 2), dy = Math.round(y - h);
  const transformed = opts.scaleX != null || opts.scaleY != null || opts.rot;
  if (transformed) {
    g.save();
    g.translate(x, y);
    if (opts.rot) g.rotate(opts.rot);
    g.scale(opts.scaleX ?? 1, opts.scaleY ?? 1);
    g.translate(-x, -y);
  }
  if (opts.alpha != null) g.globalAlpha = opts.alpha;
  g.drawImage(spr, dx, dy, w, h);
  if (opts.flash) {
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = (opts.alpha ?? 1) * 0.6;
    g.drawImage(spr, dx, dy, w, h);
    g.globalCompositeOperation = 'source-over';
  }
  g.globalAlpha = 1;
  if (transformed) g.restore();
}

// ---------------- Portraits ----------------
// Busts are painted on a 42x42 logical grid, then blown up with nearest
// neighbour sampling. Every art pixel therefore stays a hard, fat square, and
// the shading is baked as a three-tone ramp per material (highlight, base,
// shadow) plus ordered dithering, which gives the bust the chiselled, "3D
// render shrunk to pixels" look instead of a flat silhouette.
const PW = 42, PH = 42;
const P_INK = '#1b1013';
const portraitCache = new Map();
const portraitArtCache = new Map();

function pspan(g, y, x0, x1, col) {
  if (x1 < x0) return;
  g.fillStyle = col;
  g.fillRect(x0, y, x1 - x0 + 1, 1);
}
function prect(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); }
function prows(g, rows, col, pad = 0) {
  for (const [y, x0, x1] of rows) pspan(g, y, x0 - pad, x1 + pad, col);
}

const HEAD_ROWS = [
  [4, 19, 23], [5, 17, 25], [6, 16, 26], [7, 15, 27], [8, 14, 28],
  [9, 13, 29], [10, 13, 29], [11, 12, 30], [12, 12, 30], [13, 12, 30],
  [14, 12, 30], [15, 12, 30], [16, 12, 30], [17, 12, 30], [18, 12, 30],
  [19, 13, 29], [20, 13, 29], [21, 13, 29], [22, 14, 28], [23, 14, 28],
  [24, 15, 27], [25, 16, 26], [26, 17, 25], [27, 18, 24],
];

function paletteFor(def) {
  const skin = def.skin || '#e8b98f';
  const skin2 = def.skin2 || darken(skin, 0.16);
  const hair = def.hair || '#4a3020';
  const top = def.top || '#5c6577';
  const top2 = def.top2 || darken(top, 0.26);
  const trim = def.trim || '#c9a44c';
  const cape = def.cape || darken(top, 0.34);
  const beard = def.beard || hair;
  return {
    skin, skin2,
    skinHi: lighten(skin, 0.24),
    skinSh: mixHex(skin2, '#3a1712', 0.46),
    hair,
    hair2: def.hair2 || darken(hair, 0.34),
    hairHi: lighten(hair, luminance(hair) > 0.62 ? 0.11 : 0.26),
    top, top2,
    topHi: lighten(top, 0.18),
    trim, trimHi: lighten(trim, 0.3), trimSh: darken(trim, 0.34),
    cape, cape2: def.cape2 || darken(cape, 0.32),
    accent: def.accent || '#e7c77b',
    eye: def.eye || '#2a1a14',
    beard, beardHi: lighten(beard, 0.24), beard2: darken(beard, 0.34),
    steel: '#aab4c4', steelHi: '#e2eaf4', steelSh: '#5e6878',
    ink: P_INK,
    hairStyle: def.hairStyle || 'short',
  };
}

// Dithered, pixel-plotted backdrop: a warm pool of light behind the head and
// a crisp rune ring, no gradients (gradients would smear the chunky pixels).
function paintBackdrop(g, P) {
  const accent = P.accent;
  for (let y = 0; y < PH; y++) {
    for (let x = 0; x < PW; x++) {
      const dx = (x - 21) / 20.5, dy = (y - 18) / 20.5;
      const d = Math.sqrt(dx * dx + dy * dy);
      let col;
      if (d < 0.30) col = mixHex('#3c3550', accent, 0.17);
      else if (d < 0.58) col = mixHex('#26203a', accent, 0.07);
      else if (d < 0.86) col = '#171328';
      else col = '#0c0a18';
      if (((x + y) & 1) === 0) col = lighten(col, 0.05);
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    }
  }
  for (let y = 0; y < 31; y++) {
    for (let x = 0; x < PW; x++) {
      const d = Math.hypot(x - 21, y - 19.5);
      if (Math.abs(d - 17) < 0.55) {
        g.fillStyle = hexA(accent, 0.2);
        g.fillRect(x, y, 1, 1);
      }
    }
  }
  // four sparks on the ring, mirrored for symmetry
  for (const [x, y] of [[21, 2], [3, 19], [39, 19]]) {
    g.fillStyle = hexA(accent, 0.45);
    g.fillRect(x, y, 1, 1);
  }
}

function paintRune(g, P) {
  const a = P.accent;
  const rows = [1, 3, 5, 7, 9, 7, 5, 3, 1];
  rows.forEach((w, i) => {
    const y = 14 + i, half = (w - 1) >> 1;
    pspan(g, y, 21 - half, 21 + half, darken(a, 0.55));
  });
  rows.forEach((w, i) => {
    const y = 15 + i, half = Math.max(0, ((w - 2) >> 1));
    pspan(g, y, 21 - half, 21 + half, i < 4 ? lighten(a, 0.12) : a);
  });
  pspan(g, 18, 19, 23, lighten(a, 0.5));
  pspan(g, 19, 20, 22, lighten(a, 0.28));
  pspan(g, 20, 21, 21, darken(a, 0.2));
}

// Long hair that sits behind the shoulders/head.
function paintBackHair(g, def, P) {
  const style = def.hairStyle || 'short';
  if (style !== 'long' && style !== 'ponytail') return;
  const rows = style === 'long'
    ? [[8, 12, 29], [9, 10, 31], [10, 9, 32], [11, 8, 33], [12, 7, 34],
       [13, 7, 34], [14, 6, 35], [15, 6, 35], [16, 6, 35], [17, 6, 35],
       [18, 6, 35], [19, 6, 35], [20, 6, 35], [21, 6, 35], [22, 6, 35],
       [23, 6, 35], [24, 6, 35], [25, 7, 34], [26, 7, 34], [27, 8, 33],
       [28, 8, 32], [29, 9, 31]]
    : [[9, 30, 33], [10, 31, 34], [11, 32, 35], [12, 32, 36], [13, 33, 36],
       [14, 33, 37], [15, 33, 37], [16, 33, 37], [17, 34, 37], [18, 34, 37],
       [19, 34, 37], [20, 34, 37], [21, 34, 37], [22, 33, 36], [23, 33, 36],
       [24, 33, 35], [25, 32, 35], [26, 32, 34], [27, 31, 33]];
  prows(g, rows, darken(P.hair2, 0.18));
  for (const [y, x0, x1] of rows) {
    pspan(g, y, x0, x0 + 1, P.hair2);
    pspan(g, y, x1 - 1, x1, darken(P.hair2, 0.35));
  }
}

function paintTorso(g, def, P) {
  const { top, top2, topHi, cape, cape2, ink, accent } = P;
  if (def.cape) {
    const capeRows = [
      [28, 14, 28], [29, 12, 30], [30, 10, 32], [31, 9, 33],
      [32, 8, 34], [33, 7, 35], [34, 6, 36], [35, 5, 37],
      [36, 4, 38], [37, 3, 39], [38, 3, 39], [39, 2, 40],
      [40, 2, 40], [41, 2, 40],
    ];
    prows(g, capeRows, ink, 1);
    prows(g, capeRows, cape);
    for (const [y, x0, x1] of capeRows) {
      pspan(g, y, x1 - 2, x1, cape2);
      pspan(g, y, x0, x0, lighten(cape, 0.13));
    }
  }
  const body = [
    [29, 16, 26], [30, 13, 29], [31, 11, 31], [32, 10, 32], [33, 9, 33],
    [34, 8, 34], [35, 7, 35], [36, 7, 35], [37, 6, 36], [38, 6, 36],
    [39, 5, 37], [40, 5, 37], [41, 4, 38],
  ];
  prows(g, body, ink, 1);
  prows(g, body, top);
  for (const [y, x0, x1] of body) {
    pspan(g, y, x1 - 3, x1, top2);
    pspan(g, y, x1, x1, darken(top2, 0.32));
    if (y < 41) pspan(g, y, x0, x0 + 1, topHi);
    pspan(g, y, x1, x1, mixHex(top2, '#dfe8ff', 0.3)); // cool rim on the dark side
  }
  // cloth folds
  pspan(g, 36, 14, 14, top2); pspan(g, 37, 14, 14, top2);
  pspan(g, 38, 28, 28, top2); pspan(g, 39, 28, 28, top2);
  pspan(g, 40, 19, 19, top2);
}

function paintNeck(g, P) {
  prect(g, 17, 23, 9, 10, P.ink);
  prect(g, 18, 24, 7, 9, P.skin2);
  prect(g, 19, 24, 4, 9, P.skin);
  prect(g, 18, 24, 1, 9, P.skinHi);
  prect(g, 18, 25, 7, 2, P.skinSh);
  prect(g, 23, 25, 2, 7, P.skin2);
}

const MALE_FACE = new Set([
  'kael', 'dorian', 'garrick', 'guard', 'champion', 'darkknight',
  'resistance', 'elder', 'merchant', 'jailer', 'bandit',
]);

// Broader cheekbones and a squarer jaw for the men; the women keep the
// tapered oval. Symmetric widening keeps the face centred on x=21.
function headRowsFor(id) {
  if (!MALE_FACE.has(id)) return HEAD_ROWS;
  return HEAD_ROWS.map(([y, x0, x1]) => {
    if (y >= 9 && y <= 21) return [y, x0 - 1, x1 + 1];
    if (y >= 22 && y <= 25) return [y, x0 - 1, x1 + 1];
    return [y, x0, x1];
  });
}

function paintHead(g, id, P, showEars = true) {
  const rows = headRowsFor(id);
  prows(g, rows, P.ink, 1);
  prows(g, rows, P.skin);
  for (const [y, x0, x1] of rows) {
    if (y >= 7 && y <= 23) pspan(g, y, x1 - 3, x1, P.skin2);
    if (y >= 8 && y <= 22) pspan(g, y, x1 - 1, x1, P.skinSh);
    if (y >= 8 && y <= 20) pspan(g, y, x0, x0 + 2, P.skinHi);
    if (y >= 10 && y <= 20 && ((y & 1) === 0)) pspan(g, y, x1 - 4, x1 - 4, P.skin2);
  }
  // jaw + chin plane: shade the far side, leave the chin catching light
  pspan(g, 22, 23, 28, P.skin2);
  pspan(g, 23, 23, 28, P.skin2);
  pspan(g, 24, 24, 27, P.skin2);
  pspan(g, 25, 25, 27, P.skinSh);
  pspan(g, 23, 19, 22, P.skinHi);
  pspan(g, 24, 20, 22, P.skinHi);
  // forehead catching the key light (a tight scalp shine when bald)
  const style = P.hairStyle;
  if (style === 'bald' || style === 'helmet') {
    pspan(g, 6, 17, 22, P.skinHi);
    pspan(g, 7, 16, 20, P.skinHi);
    pspan(g, 8, 16, 18, P.skinHi);
  } else {
    pspan(g, 8, 17, 24, P.skinHi);
    pspan(g, 9, 15, 26, P.skinHi);
    pspan(g, 10, 15, 20, P.skinHi);
  }
  // cheek warmth
  pspan(g, 20, 14, 15, mixHex(P.skin, '#c25a52', 0.22));
  pspan(g, 20, 27, 28, mixHex(P.skin, '#b85048', 0.26));
  // ears sit just outside the cheekbones of whichever skull we used
  if (showEars) {
    const r13 = rows.find(([y]) => y === 13) || [13, 12, 30];
    const lx = r13[1] - 3, rx = r13[2] + 1;
    prect(g, lx, 14, 3, 5, P.ink);
    prect(g, lx + 1, 14, 2, 5, P.skin2);
    prect(g, lx + 1, 15, 1, 2, P.skinSh);
    prect(g, rx, 14, 3, 5, P.ink);
    prect(g, rx, 14, 2, 5, P.skin2);
    prect(g, rx, 15, 1, 2, P.skinSh);
  }
}

// Small per-character face traits keep the shared head sculpt from reading
// as one clone army: brow weight and mouth shape do most of the work.
const FACE_TRAITS = {
  kael:       { brow: 2, mouth: 'firm' },
  lyra:       { brow: 1, mouth: 'soft' },
  dorian:     { brow: 2, mouth: 'smirk' },
  garrick:    { brow: 2, mouth: 'firm', age: true },
  mira:       { brow: 1, mouth: 'soft' },
  elder:      { brow: 1, mouth: 'soft', age: true },
  champion:   { brow: 2, mouth: 'firm' },
  darkknight: { brow: 2, mouth: 'firm' },
  sena:       { brow: 1, mouth: 'soft' },
  nina:       { brow: 1, mouth: 'soft' },
  guard:      { brow: 2, mouth: 'firm' },
  resistance: { brow: 2, mouth: 'firm' },
};

function paintFace(g, id, P) {
  const t = FACE_TRAITS[id] || { brow: 1, mouth: 'firm' };
  const eye = P.eye;
  // brows: the outer end lifts, the inner end drops toward the nose
  pspan(g, 11, 13, 17, P.hair2);
  pspan(g, 12, 16, 18, P.hair2);
  if (t.brow > 1) pspan(g, 11, 12, 16, P.hair2);
  pspan(g, 11, 25, 29, P.hair2);
  pspan(g, 12, 23, 25, P.hair2);
  if (t.brow > 1) pspan(g, 11, 26, 30, P.hair2);
  // eye sockets
  pspan(g, 12, 13, 18, P.skinSh);
  pspan(g, 12, 23, 28, P.skinSh);
  // eyes: lash line, sclera, iris, single hard specular
  for (const ex of [14, 24]) {
    pspan(g, 13, ex, ex + 3, darken(eye, 0.2));
    prect(g, ex, 14, 4, 2, '#efe6d8');
    prect(g, ex + 1, 14, 2, 2, eye);
    prect(g, ex + 1, 14, 1, 1, lighten(eye, 0.55));
    pspan(g, 16, ex, ex + 3, P.skin2);
  }
  // nose: bright ridge, shadowed flank, nostril dents
  pspan(g, 16, 20, 20, P.skinHi);
  pspan(g, 17, 20, 20, P.skinHi);
  pspan(g, 18, 21, 21, P.skin2);
  pspan(g, 18, 19, 22, P.skinHi);
  pspan(g, 19, 20, 21, P.skin);
  pspan(g, 19, 19, 19, P.skinSh);
  pspan(g, 19, 22, 22, P.skinSh);
  // mouth: one dark lip line plus a single lit pixel under the lower lip
  const lip = mixHex(P.skin2, '#48191a', 0.5);
  pspan(g, 21, 19, 23, lip);
  pspan(g, 21, 18, 18, P.skin2);
  pspan(g, 21, 24, 24, P.skin2);
  pspan(g, 22, 20, 22, lighten(P.skin2, 0.16));
  if (t.mouth === 'soft') {
    pspan(g, 20, 18, 18, P.skin2);
    pspan(g, 20, 24, 24, P.skin2);
    pspan(g, 22, 19, 19, P.skin2);
  } else if (t.mouth === 'smirk') {
    pspan(g, 20, 24, 24, P.skin2);
    pspan(g, 21, 24, 24, lip);
  }
  // chin highlight
  pspan(g, 24, 20, 22, P.skinHi);
  // age lines around the eyes and nose
  if (t.age) {
    pspan(g, 17, 13, 14, P.skin2);
    pspan(g, 17, 28, 29, P.skin2);
    pspan(g, 12, 12, 13, P.skin2);
    pspan(g, 12, 28, 29, P.skin2);
  }
}

function paintHair(g, def, P) {
  const style = def.hairStyle || 'short';
  if (style === 'bald' || style === 'helmet' || style === 'hood') return;
  const { hair, hair2, hairHi, ink } = P;

  let cap;
  if (style === 'spiky') {
    cap = [[1, 18, 24], [2, 16, 26], [3, 14, 28], [4, 12, 30], [5, 11, 31], [6, 11, 31], [7, 10, 32], [8, 10, 32]];
  } else if (style === 'ponytail') {
    cap = [[2, 18, 24], [3, 16, 26], [4, 14, 28], [5, 13, 29], [6, 12, 30], [7, 12, 30], [8, 12, 30]];
  } else if (style === 'bandana') {
    cap = [[2, 18, 24], [3, 16, 26], [4, 14, 28], [5, 13, 29], [6, 12, 30], [7, 12, 30]];
  } else {
    cap = [[2, 18, 24], [3, 16, 26], [4, 14, 28], [5, 13, 29], [6, 12, 30], [7, 11, 31], [8, 11, 31]];
  }

  prows(g, cap, ink, 1);
  prows(g, cap, hair);
  for (const [y, x0, x1] of cap) {
    pspan(g, y, x1 - 2, x1, hair2);
    pspan(g, y, x1, x1, mixHex(hair2, '#dbe6ff', 0.34));
    pspan(g, y, x0, x0, hairHi);
  }
  // rounded highlight cap on the upper-left of the skull
  pspan(g, 3, 16, 21, hairHi);
  pspan(g, 4, 14, 19, hairHi);
  pspan(g, 5, 13, 16, hairHi);
  pspan(g, 6, 12, 14, hairHi);

  // temple locks frame the face and soften the bowl-cap silhouette
  if (style !== 'bandana') {
    pspan(g, 9, 10, 12, hair2);
    pspan(g, 10, 10, 11, hair2);
    pspan(g, 11, 10, 10, hair2);
    pspan(g, 12, 9, 10, hair);
    pspan(g, 13, 9, 10, hair);
    pspan(g, 9, 29, 31, hair2);
    pspan(g, 10, 30, 31, hair2);
    pspan(g, 11, 31, 31, hair2);
    pspan(g, 12, 31, 32, hair);
    pspan(g, 13, 31, 32, hair);
  }

  // jagged fringe over the forehead
  const fringe = style === 'bandana'
    ? [[9, 12, 19], [9, 22, 29]]
    : [[9, 13, 19], [9, 22, 28], [10, 14, 17], [10, 23, 26], [11, 15, 16], [11, 24, 25]];
  prows(g, fringe, ink, 0);
  prows(g, fringe, hair);
  for (const [y, x0, x1] of fringe) pspan(g, y, x1, x1, hair2);

  if (style === 'spiky') {
    for (const [x, y, h] of [[13, 1, 2], [17, 0, 3], [21, 0, 2], [25, 0, 3], [29, 1, 2]]) {
      prect(g, x, y, 2, h + 1, hair2);
      prect(g, x, y, 1, h, hair);
    }
  }

  if (style === 'bandana') {
    const band = [[7, 11, 31], [8, 11, 31], [9, 12, 30]];
    prows(g, band, ink, 0);
    prows(g, band, P.trim);
    pspan(g, 7, 12, 30, P.trimHi);
    pspan(g, 9, 12, 30, P.trimSh);
    // knot and trailing tails on the right
    prect(g, 31, 7, 4, 4, ink);
    prect(g, 31, 7, 3, 3, P.trim);
    prect(g, 31, 7, 2, 1, P.trimHi);
    prect(g, 33, 10, 3, 4, ink);
    prect(g, 33, 10, 2, 3, P.trimSh);
    prect(g, 35, 13, 2, 4, ink);
    prect(g, 35, 13, 1, 3, P.trimSh);
  }

  if (style === 'ponytail') {
    const tie = [[8, 31, 35], [9, 32, 35]];
    prows(g, tie, P.trimSh);
    pspan(g, 8, 32, 34, P.trimHi);
  }

  if (style === 'long') {
    const locks = [
      [9, 9, 12], [10, 8, 12], [11, 8, 12], [12, 7, 11], [13, 7, 11],
      [14, 7, 11], [15, 7, 11], [16, 7, 11], [17, 7, 11], [18, 8, 11],
      [19, 8, 11], [20, 9, 11], [21, 9, 11], [22, 10, 11],
      [9, 29, 32], [10, 29, 33], [11, 29, 33], [12, 30, 34], [13, 30, 34],
      [14, 30, 34], [15, 30, 34], [16, 30, 34], [17, 30, 34], [18, 30, 33],
      [19, 30, 33], [20, 30, 32], [21, 30, 32], [22, 30, 31],
    ];
    prows(g, locks, ink, 1);
    prows(g, locks, hair);
    for (const [y, x0, x1] of locks) {
      pspan(g, y, x1, x1, mixHex(hair2, '#dbe6ff', 0.3));
      pspan(g, y, x0, x0, hairHi);
    }
  }
}

function paintHelmet(g, def, P) {
  if (def.hairStyle !== 'helmet') return;
  const { steel, steelHi, steelSh, trim, ink } = P;
  const dome = [[2, 17, 25], [3, 14, 28], [4, 12, 30], [5, 11, 31], [6, 10, 32], [7, 10, 32], [8, 10, 32], [9, 10, 32], [10, 10, 32]];
  prows(g, dome, ink, 1);
  prows(g, dome, steelSh);
  for (const [y, x0, x1] of dome) pspan(g, y, x0 + 1, x1 - 2, steel);
  pspan(g, 3, 16, 23, steelHi);
  pspan(g, 4, 14, 19, steelHi);
  pspan(g, 5, 12, 15, steelHi);
  // brow band and nose guard
  pspan(g, 10, 10, 32, trim);
  pspan(g, 11, 10, 32, darken(trim, 0.36));
  prect(g, 19, 10, 5, 9, ink);
  prect(g, 20, 10, 3, 8, steel);
  prect(g, 20, 10, 1, 6, steelHi);
  prect(g, 22, 10, 1, 8, steelSh);
  // rivets
  prect(g, 13, 7, 1, 1, steelHi);
  prect(g, 29, 7, 1, 1, steelHi);
  prect(g, 15, 8, 1, 1, steelSh);
  prect(g, 27, 8, 1, 1, steelSh);
  if (def.plume) {
    const plume = def.plume;
    prect(g, 20, 0, 3, 3, darken(plume, 0.4));
    prect(g, 20, 0, 2, 2, plume);
    prect(g, 19, 1, 1, 2, plume);
    prect(g, 21, 0, 1, 1, lighten(plume, 0.4));
  }
}

function paintHoodShell(g, def, P) {
  if (def.hairStyle !== 'hood') return;
  const { cape, cape2, ink } = P;
  const shell = [
    [1, 19, 23], [2, 16, 26], [3, 13, 29], [4, 11, 31], [5, 9, 33],
    [6, 8, 34], [7, 8, 34], [8, 8, 34], [9, 8, 34], [10, 8, 34],
    [11, 8, 34], [12, 8, 34], [13, 8, 34], [14, 8, 34], [15, 8, 34],
    [16, 8, 34], [17, 8, 34], [18, 8, 34], [19, 8, 34], [20, 8, 34],
    [21, 8, 34], [22, 8, 34], [23, 9, 33], [24, 10, 32], [25, 11, 31],
    [26, 12, 30],
  ];
  prows(g, shell, ink, 1);
  prows(g, shell, cape);
  for (const [y, x0, x1] of shell) {
    pspan(g, y, x1 - 3, x1, cape2);
    if (y > 3) pspan(g, y, x0, x0 + 1, lighten(cape, 0.14));
  }
}

function paintHoodRim(g, def, P) {
  if (def.hairStyle !== 'hood') return;
  const { trim, trimHi, trimSh } = P;
  pspan(g, 3, 16, 26, trim);
  pspan(g, 2, 19, 23, trimSh);
  for (let y = 4; y <= 22; y++) pspan(g, y, 11, 11, trimSh);
  for (let y = 4; y <= 22; y++) pspan(g, y, 31, 31, trimSh);
  pspan(g, 3, 19, 23, trimHi);
}

function paintBeard(g, id, def, P) {
  if (!def.beard) return;
  const { beard, beardHi, beard2 } = P;
  // sideburns hug the cheeks, then the mass wraps the jaw and leaves the
  // mouth and chin line readable instead of pasting a white slab on the face.
  const bald = def.hairStyle === 'bald';
  const side = bald ? 16 : id === 'elder' ? 18 : 14;
  // A full beard grows down the cheek line and wraps the jaw, leaving the
  // eyes, nose and mouth visible.
  const mass = [
    [side, 11, 14], [side + 1, 11, 15], [side + 2, 11, 16], [side + 3, 11, 17],
    [20, 11, 18], [21, 11, 17],
    [side, 27, 31], [side + 1, 26, 31], [side + 2, 25, 31], [side + 3, 24, 31],
    [20, 24, 30], [21, 24, 29],
    [22, 13, 29], [23, 13, 29], [24, 14, 28], [25, 15, 27],
    [26, 16, 26], [27, 17, 25],
  ];
  prows(g, mass, darken(beard, 0.45), 1);
  prows(g, mass, beard);
  for (const [y, x0, x1] of mass) {
    pspan(g, y, x1 - 1, x1, beard2);
    pspan(g, y, x1, x1, mixHex(beard2, '#dbe6ff', 0.24));
    pspan(g, y, x0, x0, beardHi);
  }
  // moustache sits above the lip
  pspan(g, 20, 17, 25, darken(beard, 0.45));
  pspan(g, 20, 17, 25, beard);
  pspan(g, 20, 17, 20, beardHi);
  pspan(g, 20, 24, 25, beard2);
  // mouth stays visible under the moustache
  pspan(g, 21, 19, 23, mixHex(P.skinSh, '#2a0b08', 0.6));
  pspan(g, 21, 18, 18, mixHex(P.skinSh, '#2a0b08', 0.4));
  pspan(g, 21, 24, 24, mixHex(P.skinSh, '#2a0b08', 0.4));
  pspan(g, 22, 20, 22, mixHex(P.skin, '#b8544c', 0.42));
  // a couple of strand notches at the bottom
  pspan(g, 27, 19, 20, beard2);
  pspan(g, 27, 22, 23, beard2);
}

function paintCollar(g, def, P) {
  const { trim, trimHi, trimSh, top2, ink, steel, steelHi, steelSh } = P;
  if (def.hairStyle === 'helmet') {
    // gorget + pauldrons
    pspan(g, 30, 12, 30, steelSh);
    pspan(g, 31, 12, 30, steel);
    pspan(g, 32, 13, 29, steelSh);
    pspan(g, 31, 14, 27, steelHi);
    pspan(g, 33, 13, 29, trimSh);
    const pads = [[32, 5, 12], [33, 4, 13], [34, 4, 13], [35, 5, 12]];
    prows(g, pads, ink, 1);
    prows(g, pads, steelSh);
    for (const [y, x0, x1] of pads) pspan(g, y, x0 + 1, x1 - 1, steel);
    pspan(g, 32, 6, 10, steelHi);
    const padsR = pads.map(([y, x0, x1]) => [y, PW - 1 - x1, PW - 1 - x0]);
    prows(g, padsR, ink, 1);
    prows(g, padsR, steelSh);
    for (const [y, x0, x1] of padsR) pspan(g, y, x0 + 1, x1 - 1, steel);
    pspan(g, 32, 31, 35, steelHi);
  } else {
    pspan(g, 30, 14, 28, trimSh);
    pspan(g, 31, 14, 28, trim);
    pspan(g, 32, 15, 27, trimSh);
    pspan(g, 31, 16, 19, trimHi);
    // V opening with an undershirt wedge
    pspan(g, 32, 20, 22, top2);
    pspan(g, 33, 20, 22, top2);
    prect(g, 20, 33, 2, 2, P.accent);
  }
}

function buildPortraitArt(id) {
  if (portraitArtCache.has(id)) return portraitArtCache.get(id);
  const { c, g } = makeCanvas(PW, PH);
  g.imageSmoothingEnabled = false;
  const def = HUMANS[id];
  const P = paletteFor(def || { accent: '#e7c77b' });
  paintBackdrop(g, P);
  if (def) {
    paintBackHair(g, def, P);
    paintTorso(g, def, P);
    paintNeck(g, P);
    paintHoodShell(g, def, P);
    paintHead(g, id, P, def.hairStyle !== 'helmet' && def.hairStyle !== 'hood');
    paintHelmet(g, def, P);
    paintFace(g, id, P);
    paintHair(g, def, P);
    paintBeard(g, id, def, P);
    paintHoodRim(g, def, P);
    paintCollar(g, def, P);
  } else {
    paintRune(g, P);
  }
  portraitArtCache.set(id, c);
  return c;
}

export function getPortrait(id, size = 84) {
  const key = `${id}|${size}`;
  if (portraitCache.has(key)) return portraitCache.get(key);
  const art = buildPortraitArt(id);
  const { c, g } = makeCanvas(size, size);
  g.imageSmoothingEnabled = false;
  if (size < 72) {
    // Small UI faces: crop tight on the head so the thumbnail still reads.
    const sx = 7, sy = 0, sw = 28, sh = 28;
    g.drawImage(art, sx, sy, sw, sh, 0, 0, size, size);
  } else {
    g.drawImage(art, 0, 0, PW, PH, 0, 0, size, size);
  }
  portraitCache.set(key, c);
  return c;
}

export function hexA(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
