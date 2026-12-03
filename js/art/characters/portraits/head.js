// art/characters/portraits/head.js — face, hair, helmets, hoods and beards
import { lighten, darken, mixHex } from '../palette.js';
import { PW, HEAD_ROWS, pspan, prect, prows } from './helpers.js';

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


export {
  headRowsFor, paintHead, paintFace, paintHair, paintHelmet,
  paintHoodShell, paintHoodRim, paintBeard, paintCollar,
};
