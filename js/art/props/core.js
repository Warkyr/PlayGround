// art/props/core.js — prop footprints and shared drawing primitives
import { THEMES } from '../tiles.js';

export const PROP_DEFS = {
  house:   { w: 6, h: 4, solid: true, tall: true },
  hut:     { w: 4, h: 3, solid: true, tall: true },
  tower:   { w: 4, h: 5, solid: true, tall: true },
  tree:    { w: 2, h: 2, solid: true, baseOnly: true, tall: true },
  pine:    { w: 2, h: 2, solid: true, baseOnly: true, tall: true },
  deadtree:{ w: 1, h: 1, solid: true, tall: true },
  rock:    { w: 1, h: 1, solid: true },
  bush:    { w: 1, h: 1, solid: false },
  fence:   { w: 1, h: 1, solid: true },
  lamp:    { w: 1, h: 1, solid: true, tall: true },
  well:    { w: 2, h: 2, solid: true, tall: true },
  stall:   { w: 3, h: 2, solid: true, tall: true },
  crate:   { w: 1, h: 1, solid: true },
  barrel:  { w: 1, h: 1, solid: true },
  sign:    { w: 1, h: 1, solid: true, tall: true },
  grave:   { w: 1, h: 1, solid: true, tall: true },
  statue:  { w: 2, h: 2, solid: true, tall: true },
  pillar:  { w: 1, h: 2, solid: true, tall: true },
  throne:  { w: 3, h: 3, solid: true, tall: true },
  altar:   { w: 3, h: 2, solid: true, tall: true },
  campfire:{ w: 2, h: 2, solid: true, tall: true },
  banner:  { w: 1, h: 2, solid: true, tall: true },
  fountain:{ w: 3, h: 3, solid: true, tall: true },
  dummy:   { w: 1, h: 1, solid: true, tall: true },
  tent:    { w: 3, h: 2, solid: true, tall: true },
  gate:    { w: 4, h: 2, solid: true, tall: true },
  stairs:  { w: 2, h: 2, solid: false, tall: true },
  rubble:  { w: 1, h: 1, solid: true },
  crystal: { w: 1, h: 1, solid: true, tall: true },
  torch:   { w: 1, h: 1, solid: true, tall: true },
  table:   { w: 2, h: 1, solid: true },
  counter: { w: 3, h: 1, solid: true },
  bed:     { w: 2, h: 2, solid: true },
  shelf:   { w: 2, h: 1, solid: true, tall: true },
  anvil:   { w: 1, h: 1, solid: true, tall: true },
  forge:   { w: 2, h: 2, solid: true, tall: true },
  plant:   { w: 1, h: 1, solid: true, tall: true },
  door:    { w: 1, h: 1, solid: false, tall: true },
  portal:  { w: 2, h: 2, solid: false, tall: true },
  bars:    { w: 3, h: 1, solid: true, tall: true },
  treeSnow:{ w: 2, h: 2, solid: true, baseOnly: true, tall: true },
  pineSnow:{ w: 2, h: 2, solid: true, baseOnly: true, tall: true },
};

export function propSize(p) {
  const d = PROP_DEFS[p.t] || { w: 1, h: 1 };
  return { w: p.w ?? d.w, h: p.h ?? d.h };
}

export function propBaseY(p) {
  const s = propSize(p);
  return (p.y + s.h) * 16;
}

export function propSolidRect(p) {
  const s = propSize(p);
  const d = PROP_DEFS[p.t] || {};
  if (d.solid === false) return null;
  if (d.baseOnly) return { x: p.x, y: p.y + s.h - 1, w: s.w, h: 1 };
  return { x: p.x, y: p.y, w: s.w, h: s.h };
}

// Enterable buildings carve a two-tile doorway out of their solid footprint.
// Keeping the maths in one place means collision and portals always agree.
export function propDoorTile(p) {
  if (!p.enterable) return null;
  const s = propSize(p);
  return { x: p.x + Math.floor(s.w / 2) - 1, y: p.y + s.h - 1, w: 2, h: 1 };
}

function rect(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function poly(g, c, pts) {
  g.fillStyle = c; g.beginPath();
  pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.closePath(); g.fill();
}
function shadow(g, x, y, rx, ry, a = 0.32) {
  g.fillStyle = `rgba(0,0,0,${a})`;
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
}

// Dark, warm ink used on every silhouette. Stardew's readability comes from
// these crisp outlines as much as from the palette.
const INK = '#2a1a14';
function outlineRect(g, x, y, w, h, c = INK) {
  g.fillStyle = c;
  g.fillRect(x, y, w, 1); g.fillRect(x, y + h - 1, w, 1);
  g.fillRect(x, y, 1, h); g.fillRect(x + w - 1, y, 1, h);
}
function outlineEllipse(g, cx, cy, rx, ry, c = INK, lw = 1) {
  g.strokeStyle = c; g.lineWidth = lw;
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.stroke();
}
function outlinePoly(g, pts, c = INK, lw = 1) {
  g.strokeStyle = c; g.lineWidth = lw; g.beginPath();
  pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.closePath(); g.stroke();
}

// Colour helpers for the shaded, volumetric look. Stardew buildings read as
// solid objects because every surface carries a light and a dark tone instead
// of one flat fill.
function mixC(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ar = (pa >> 16) & 255, ag = (pa >> 8) & 255, ab = pa & 255;
  const br = (pb >> 16) & 255, bg = (pb >> 8) & 255, bb = pb & 255;
  const r = Math.round(ar + (br - ar) * t);
  const gg = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `#${((1 << 24) | (r << 16) | (gg << 8) | bl).toString(16).slice(1)}`;
}
const lighterC = (c, t = 0.15) => mixC(c, '#ffffff', t);
const darkerC = (c, t = 0.2) => mixC(c, '#000000', t);
const lerpN = (a, b, t) => a + (b - a) * t;

export {
  rect, poly, shadow, INK, outlineRect, outlineEllipse, outlinePoly,
  mixC, lighterC, darkerC, lerpN,
};
