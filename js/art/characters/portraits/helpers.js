// art/characters/portraits/helpers.js — portrait grid, ramps and backdrop
import { lighten, darken, mixHex, luminance, hexA } from '../palette.js';

// ---------------- Portraits ----------------
// Busts are painted on a 42x42 logical grid, then blown up with nearest
// neighbour sampling. Every art pixel therefore stays a hard, fat square, and
// the shading is baked as a three-tone ramp per material (highlight, base,
// shadow) plus ordered dithering, which gives the bust the chiselled, "3D
// render shrunk to pixels" look instead of a flat silhouette.
const PW = 42, PH = 42;
const P_INK = '#1b1013';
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

export {
  PW, PH, P_INK, HEAD_ROWS, pspan, prect, prows,
  paletteFor, paintBackdrop, paintRune,
};
