// art/characters/portraits/body.js — back hair, torso and neck layers
import { lighten, darken, mixHex } from '../palette.js';
import { prect, prows, pspan } from './helpers.js';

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


export { paintBackHair, paintTorso, paintNeck };
