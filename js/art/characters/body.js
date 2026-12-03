// art/characters/body.js — shared torso, limbs, cape and shadow layers
import { px, lighten, darken, INK } from './palette.js';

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

function drawLeg(g, d, R, x, y, lift, far = false) {
  // Chibi legs are short and stubby. `lift` raises the whole leg for a step
  // (positive = up), so the planted foot stays on the y=26 ground line while
  // the stepping foot clears it instead of sinking past the sprite edge.
  // In profile the far leg uses a darker ramp; without it the two lateral
  // walk poses read as the exact same frame, since the legs are identical.
  const pants = far ? darken(R.pants.base, 0.18) : R.pants.base;
  const pantsHi = far ? R.pants.base : R.pants.hi;
  const pantsLo = far ? darken(R.pants.base, 0.32) : R.pants.lo;
  const boots = far ? darken(R.boots.base, 0.18) : R.boots.base;
  const bootsHi = far ? R.boots.base : R.boots.hi;
  const bootsLo = far ? darken(R.boots.base, 0.3) : R.boots.lo;
  const yy = y - lift;
  px(g, INK, x, yy, 4, 7);
  px(g, pants, x + 1, yy + 1, 2, 4);
  px(g, pantsHi, x + 1, yy + 1, 1, 3);
  px(g, pantsLo, x + 2, yy + 1, 1, 4);
  px(g, boots, x + 1, yy + 5, 3, 2);
  px(g, bootsHi, x + 1, yy + 5, 3, 1);
  px(g, bootsLo, x + 1, yy + 6, 3, 1);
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

export {
  materials, drawGroundShadow, drawLeg, drawArm, drawCape,
  drawTorso, drawTorsoProfile, drawSkirt, drawSkirtProfile, drawNeck,
};
