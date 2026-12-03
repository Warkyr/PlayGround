// art/characters/palette.js — cast palette, shared ramps and colour helpers
// The whole cast is defined once here. Sprites, portraits, enemies and the
// battle UI all derive their ramps from these base colours, so a single edit
// keeps every depiction of a character consistent.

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
export const ART_W = 20, ART_H = 28;
export const SPRITE_W = ART_W, SPRITE_H = ART_H;

// 16-bit RPG ink: a warm dark brown instead of neutral black. It keeps the
// sprite readable on grass, stone and snow without the harsh dead outline.
export const INK = '#2a1a12';
export const INK_SOFT = '#3a2418';

export function px(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }

export function mixHex(a, b, t) {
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
export const lighten = (c, t = 0.16) => mixHex(c, '#ffe0a8', t);
export const darken = (c, t = 0.2) => mixHex(c, '#2a160e', t);

// Nudge every character colour toward a warm, saturated fantasy palette.
// Portrait and battle art reuse HUMANS, so the whole cast stays consistent.
export function warmify(hex) {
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
export function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255;
}

export function plotRows(g, rows, y, color, pad = 0) {
  for (const [dy, x0, x1] of rows) {
    px(g, color, x0 - pad, y + dy, x1 - x0 + 1 + pad * 2, 1);
  }
}

// Alpha helper shared by effects, weapons and portrait glows.
export function hexA(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
