// data/maps/shared.js — row builders shared by every handcrafted map
import { mulberry32 } from '../../util.js';

const fill = (w, h, ch) => Array.from({ length: h }, () => Array(w).fill(ch));
const setRect = (rows, x, y, w, h, ch) => {
  for (let yy = y; yy < y + h; yy++) {
    if (!rows[yy]) continue;
    for (let xx = x; xx < x + w; xx++) if (rows[yy][xx] !== undefined) rows[yy][xx] = ch;
  }
};
const line = (rows, x1, y1, x2, y2, ch, width = 2) => {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
  for (let i = 0; i <= steps; i++) {
    const t = steps ? i / steps : 0;
    const x = Math.round(x1 + (x2 - x1) * t);
    const y = Math.round(y1 + (y2 - y1) * t);
    setRect(rows, x - Math.floor(width / 2), y - Math.floor(width / 2), width, width, ch);
  }
};
const carve = (rows, pts, width = 2, ch = 'p') => {
  for (let i = 0; i < pts.length - 1; i++) line(rows, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], ch, width);
};
const strings = (rows) => rows.map((r) => r.join(''));

// Small timber interiors: wall border, wooden floor and a two-tile doorway
// at the bottom centre that lines up with the portal back to the village.
function interiorRows(w, h) {
  const rows = fill(w, h, '#');
  setRect(rows, 1, 1, w - 2, h - 2, 'W');
  // Thicker back wall so the room reads as an interior even under the HUD.
  setRect(rows, 1, 1, w - 2, 1, '#');
  setRect(rows, Math.floor(w / 2) - 1, h - 1, 2, 1, 'W');
  return rows;
}

function scatter(rows, count, seed, w, h, ch = ',', avoid = []) {
  const rng = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const x = 1 + Math.floor(rng() * (w - 2));
    const y = 1 + Math.floor(rng() * (h - 2));
    if (rows[y][x] === '.' || rows[y][x] === 'S') rows[y][x] = ch;
  }
}

function borderTrees(map, seed, opts = {}) {
  const rng = mulberry32(seed);
  const skip = opts.skip || [];
  const isSkipped = (x, y) => skip.some(([sx, sy, sw, sh]) => x >= sx && x < sx + sw && y >= sy && y < sy + sh);
  const kinds = opts.kinds || ['tree', 'pine'];
  for (let x = 0; x < map.w; x += 2) {
    for (const y of [0, 1, map.h - 2, map.h - 1]) {
      if (isSkipped(x, y)) continue;
      if (rng() < 0.72) map.props.push({ t: kinds[Math.floor(rng() * kinds.length)], x, y: Math.min(y, map.h - 2) });
    }
  }
  for (let y = 2; y < map.h - 2; y += 2) {
    for (const x of [0, 1, map.w - 2, map.w - 1]) {
      if (isSkipped(x, y)) continue;
      if (rng() < 0.72) map.props.push({ t: kinds[Math.floor(rng() * kinds.length)], x, y });
    }
  }
}

export { fill, setRect, line, carve, strings, interiorRows, scatter, borderTrees };
