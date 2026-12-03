// art/characters/hair.js — hair silhouettes for the chibi sprite sheet
import { px, lighten, darken, INK, plotRows } from './palette.js';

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

export { drawHair };
