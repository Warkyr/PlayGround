// art/characters/head.js — chibi skull and face, front / profile / back
import { px, mixHex, darken, INK, plotRows } from './palette.js';
import { drawHair } from './hair.js';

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

// Walk cycle: 0 idle, 1 left step, 3 right step. The exploration renderer
// only uses the two step poses, alternating them once per tile. Frame 2 is

export { drawHead, drawHeadFront, drawHeadProfile, drawHeadBack };
