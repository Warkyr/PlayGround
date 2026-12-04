// art/tiles/shimmer.js — animated water highlights drawn over the world
import { hash2 } from '../../util.js';
import { THEMES } from './themes.js';

export function drawWaterShimmer(g, map, cam, time, zoom, pitch = 1) {
  const th = THEMES[map.theme] || THEMES.village;
  const x0 = Math.max(0, Math.floor(cam.x / 16));
  const y0 = Math.max(0, Math.floor(cam.y / 16));
  const x1 = Math.min(map.w - 1, Math.ceil((cam.x + cam.w) / 16));
  const y1 = Math.min(map.h - 1, Math.ceil((cam.y + cam.h) / 16));
  g.save();
  g.globalAlpha = 0.35;
  g.fillStyle = th.waterLight;
  for (let y = y0; y <= y1; y++) {
    const row = map.ground[y] || '';
    for (let x = x0; x <= x1; x++) {
      if (row[x] !== '~') continue;
      const phase = hash2(x, y) * 6.28;
      const off = Math.sin(time * 1.8 + phase) * 3;
      const wx = (x * 16 + 3 + off) * zoom - cam.x * zoom;
      const wy = ((y * 16 + 6 + Math.cos(time * 1.2 + phase) * 2) - cam.y) * zoom * pitch;
      g.fillRect(Math.round(wx), Math.round(wy), 5 * zoom, Math.max(1, Math.round(zoom * 0.7)));
    }
  }
  g.restore();
}
