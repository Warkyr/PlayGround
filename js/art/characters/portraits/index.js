// art/characters/portraits/index.js — bust assembly and cache
import { makeCanvas } from '../../../util.js';
import { HUMANS } from '../palette.js';
import { PW, PH, paletteFor, paintBackdrop, paintRune } from './helpers.js';
import { paintBackHair, paintTorso, paintNeck } from './body.js';
import {
  paintHead, paintFace, paintHair, paintHelmet, paintHoodShell,
  paintHoodRim, paintBeard, paintCollar,
} from './head.js';

const portraitCache = new Map();
const portraitArtCache = new Map();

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

