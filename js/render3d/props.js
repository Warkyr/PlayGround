// render3d/props.js — true 3D buildings, trees, furniture and landmarks
// Footprints come from the same PROP_DEFS used by collision, so a house looks
// exactly as solid as it is. Geometry is deliberately low-poly and flat-shaded.
import * as THREE from '../vendor/three.module.js';
import { THEMES } from '../art/tiles/themes.js';
import { propSize } from '../art/props/core.js';
import {
  TILE, box, cyl, sphere, cone, group, mat, shade, contactShadow, hash, canvasTexture,
} from './util.js';

// Shingle texture shared by every roof of a given colour. Generated once and
// cached so a village of houses stays cheap while the roofs stop reading as
// flat coloured slabs.
const roofTexCache = new Map();
function roofTexture(color) {
  let tex = roofTexCache.get(color);
  if (tex) return tex;
  tex = canvasTexture(96, 96, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    const row = 12;
    for (let y = 0; y < h; y += row) {
      g.fillStyle = shade(color, -0.16);
      g.fillRect(0, y, w, 2);
      const off = ((y / row) % 2) * 12;
      for (let x = off; x < w; x += 24) {
        g.fillStyle = shade(color, -0.1);
        g.fillRect(x, y, 1.6, row);
      }
    }
    for (let i = 0; i < 46; i++) {
      g.fillStyle = shade(color, (hash(i, 7) - 0.5) * 0.14);
      g.fillRect(hash(i, 8) * w, hash(i, 9) * h, 3, 2);
    }
  }, { nearest: false });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  roofTexCache.set(color, tex);
  return tex;
}

const roofMatCache = new Map();
function roofMaterial(color) {
  let m = roofMatCache.get(color);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      map: roofTexture(color), color: '#ffffff',
      roughness: 0.9, metalness: 0, side: THREE.DoubleSide, flatShading: true,
    });
    m.userData.shared = true;
    roofMatCache.set(color, m);
  }
  return m;
}

function gableRoof(w, d, h, color) {
  const W = w / 2, D = d / 2;
  const pos = [], uv = [];
  const slope = Math.hypot(D, h) / 16;
  const add = (p, u, v) => { pos.push(p[0], p[1], p[2]); uv.push(u, v); };
  const tri = (a, b, c, ua, ub, uc) => {
    add(a, ua[0], ua[1]); add(b, ub[0], ub[1]); add(c, uc[0], uc[1]);
  };
  const A = [-W, 0, D], B = [W, 0, D], C = [W, h, 0], Dv = [-W, h, 0];
  const E = [-W, 0, -D], F = [W, 0, -D], G = [W, h, 0], H = [-W, h, 0];
  const uW = W / 16, uD = D / 16, uH = h / 16;
  // Front and back slopes: U runs across the roof, V climbs the slope.
  tri(A, B, C, [-uW, 0], [uW, 0], [uW, slope]);
  tri(A, C, Dv, [-uW, 0], [uW, slope], [-uW, slope]);
  tri(F, E, H, [uW, 0], [-uW, 0], [-uW, slope]);
  tri(F, H, G, [uW, 0], [-uW, slope], [uW, slope]);
  // Gable ends: U runs along the depth, V up the wall.
  tri(E, A, Dv, [-uD, 0], [uD, 0], [uD, uH]);
  tri(E, Dv, H, [-uD, 0], [uD, uH], [-uD, uH]);
  tri(B, F, G, [-uD, 0], [uD, 0], [uD, uH]);
  tri(B, G, C, [-uD, 0], [uD, uH], [-uD, uH]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, roofMaterial(color));
}

function flame(size = 3, color = '#ffb347') {
  const g = group();
  const outer = cone(size * 0.62, size * 2.1, color, { emissive: color, emissiveIntensity: 2.2, transparent: true, opacity: 0.9, depthWrite: false }, 5);
  const inner = cone(size * 0.32, size * 1.3, '#ffe6a0', { emissive: '#ffe6a0', emissiveIntensity: 3, transparent: true, opacity: 0.95, depthWrite: false }, 5);
  inner.position.y = -size * 0.25;
  g.add(outer, inner);
  g.userData.flame = { outer, inner, base: size };
  return g;
}

function tree(p, th, snowy, pine) {
  const g = group();
  const r = hash(p.x, p.y);
  const h = pine ? 40 + r * 20 : 34 + r * 16;
  const trunkH = h * (pine ? 0.34 : 0.42);
  const trunk = cyl(1.6, 2.4, trunkH, th.wood2, {}, 6);
  trunk.position.y = trunkH / 2;
  g.add(trunk);
  // Small root flare hides the hard cylinder/ground intersection.
  const root = cone(3, 3.4, shade(th.wood2, -0.12), {}, 6);
  root.position.y = 1.4;
  g.add(root);

  const leaf = snowy ? '#eef6fb' : pine ? th.grassDark : th.grass;
  const leaf2 = snowy ? '#d8e8f2' : pine ? th.grass : th.grass2;
  if (pine) {
    for (let i = 0; i < 4; i++) {
      const cr = 12.5 - i * 2.2;
      const ch = h * 0.32;
      const c = cone(cr, ch, i % 2 ? leaf2 : leaf, {}, 7);
      c.position.y = trunkH + i * h * 0.17 + ch * 0.32;
      g.add(c);
    }
    if (snowy) {
      const cap = cone(6.5, 8, '#ffffff', {}, 7);
      cap.position.y = h * 0.9;
      g.add(cap);
    }
  } else {
    const crownY = trunkH + h * 0.28;
    const crown = sphere(h * 0.25, leaf, { flatShading: true }, 8, 6);
    crown.scale.set(1.2, 0.95, 1.2);
    crown.position.y = crownY;
    g.add(crown);
    const crown2 = sphere(h * 0.17, leaf2, { flatShading: true }, 7, 5);
    crown2.position.set(h * 0.14, crownY + h * 0.12, -h * 0.05);
    g.add(crown2);
    const crown3 = sphere(h * 0.15, leaf, { flatShading: true }, 7, 5);
    crown3.position.set(-h * 0.12, crownY + h * 0.09, h * 0.06);
    g.add(crown3);
    if (snowy) {
      const cap = sphere(h * 0.19, '#ffffff', { flatShading: true }, 7, 5);
      cap.scale.set(1.1, 0.55, 1.1);
      cap.position.set(-h * 0.04, crownY + h * 0.2, 0);
      g.add(cap);
    }
  }
  g.rotation.y = r * Math.PI * 2;
  return g;
}

function house(p, th, s, opts = {}) {
  const g = group();
  const W = s.w * TILE, D = s.h * TILE;
  const wallH = opts.hut ? 24 : 32;
  const wallW = W * 0.84, wallD = D * 0.68;
  const roofC = p.v === 'blue' ? '#4a6a8a' : p.v === 'thatch' ? '#c8a050' : th.roof;
  const roofD = p.v === 'blue' ? '#324a62' : p.v === 'thatch' ? '#96702e' : th.roof2;
  const wall = box(wallW, wallH, wallD, th.plaster);
  wall.position.y = wallH / 2;
  g.add(wall);
  // Timber frame corners and belt.
  for (const sx of [-1, 1]) {
    const post = box(1.6, wallH, 1.6, th.wood2);
    post.position.set(sx * wallW / 2, wallH / 2, wallD / 2 - 0.2);
    g.add(post);
  }
  const belt = box(wallW + 0.4, 1.4, wallD + 0.4, th.wood2);
  belt.position.y = wallH * 0.52;
  g.add(belt);

  const roof = gableRoof(W * 0.94, D * 0.9, opts.hut ? 14 : 18, roofC);
  roof.position.y = wallH;
  g.add(roof);
  const ridge = box(W * 0.96, 1.6, 1.6, roofD);
  ridge.position.y = wallH + (opts.hut ? 14 : 18);
  g.add(ridge);
  // Eave fascia gives the roof a solid edge and hides the wall/roof seam.
  const eaveW = W * 0.94, eaveD = D * 0.9;
  for (const sz of [-1, 1]) {
    const fascia = box(eaveW, 1.8, 1.8, roofD);
    fascia.position.set(0, wallH + 0.2, sz * eaveD / 2);
    g.add(fascia);
  }
  for (const sx of [-1, 1]) {
    const fascia = box(1.8, 1.8, eaveD, roofD);
    fascia.position.set(sx * eaveW / 2, wallH + 0.2, 0);
    g.add(fascia);
  }

  // Door on the south face, aligned with the portal tile when enterable.
  let doorX = 0;
  if (p.enterable) {
    const doorTile = p.x + Math.floor(s.w / 2) - 1;
    doorX = ((doorTile - p.x) + 1) * TILE - W / 2;
  }
  const door = box(9, 16, 1.2, th.wood2);
  door.position.set(doorX, 8, wallD / 2 + 0.65);
  g.add(door);
  const doorTop = box(11, 1.6, 1.8, th.wood);
  doorTop.position.set(doorX, 16.6, wallD / 2 + 0.7);
  g.add(doorTop);

  const warm = th.dark || p.v === 'thatch';
  const winCol = warm ? '#ffd27a' : '#7fa6bc';
  const winOpts = warm
    ? { emissive: '#ffb347', emissiveIntensity: 1.0 }
    : { emissive: '#4a7a90', emissiveIntensity: 0.28 };
  for (const wx of [-wallW * 0.28, wallW * 0.28]) {
    // Timber frame behind the glass stops the panes looking like glowing slabs.
    const frame = box(7.6, 8.6, 0.6, th.wood2);
    frame.position.set(wx, wallH * 0.62, wallD / 2 + 0.42);
    g.add(frame);
    const win = box(6, 7, 0.8, winCol, winOpts);
    win.position.set(wx, wallH * 0.62, wallD / 2 + 0.62);
    g.add(win);
    const bar = box(6.6, 0.8, 1, th.wood2);
    bar.position.set(wx, wallH * 0.62, wallD / 2 + 0.68);
    g.add(bar);
    const mullion = box(0.7, 7, 1, th.wood2);
    mullion.position.set(wx, wallH * 0.62, wallD / 2 + 0.68);
    g.add(mullion);
  }
  // Chimney.
  if (hash(p.x, p.y) > 0.45) {
    const chim = box(5, 12, 5, th.stone2);
    chim.position.set(wallW * 0.28, wallH + 12, -wallD * 0.18);
    g.add(chim);
    const smoke = sphere(3.2, '#c8c8c8', { transparent: true, opacity: 0.18, depthWrite: false }, 6, 4);
    smoke.position.set(wallW * 0.28, wallH + 21, -wallD * 0.18);
    smoke.userData.smoke = true;
    g.add(smoke);
  }

  const sh = contactShadow(W * 0.46, D * 0.4);
  sh.position.y = 0.3;
  g.add(sh);
  return g;
}

function tower(p, th, s) {
  const g = group();
  const W = s.w * TILE, D = s.h * TILE;
  const body = cyl(W * 0.36, W * 0.42, 58, th.stone, {}, 8);
  body.position.y = 29;
  g.add(body);
  const band = cyl(W * 0.4, W * 0.4, 3, th.stone2, {}, 8);
  band.position.y = 42;
  g.add(band);
  const roof = cone(W * 0.5, 24, th.roof, {}, 8);
  roof.position.y = 70;
  g.add(roof);
  const win = box(5, 8, 2, '#ffd27a', { emissive: '#ffb347', emissiveIntensity: 2 });
  win.position.set(0, 46, W * 0.33);
  g.add(win);
  g.add(contactShadow(W * 0.4, D * 0.35));
  return g;
}

function well(p, th, s) {
  const g = group();
  const r = s.w * TILE * 0.28;
  const ring = cyl(r, r, 9, th.stone, {}, 10);
  ring.position.y = 4.5;
  g.add(ring);
  const water = cyl(r * 0.78, r * 0.78, 0.8, th.water, { emissive: th.water2, emissiveIntensity: 0.5, roughness: 0.2 }, 10);
  water.position.y = 8.6;
  g.add(water);
  for (const sx of [-1, 1]) {
    const post = box(1.6, 20, 1.6, th.wood2);
    post.position.set(sx * r * 0.8, 10, 0);
    g.add(post);
  }
  const roof = gableRoof(r * 2.2, r * 1.2, 7, th.roof);
  roof.position.y = 20;
  g.add(roof);
  g.add(contactShadow(r * 1.3, r));
  return g;
}

let awningTex = null;
function getAwningTexture() {
  if (awningTex) return awningTex;
  awningTex = canvasTexture(64, 64, (g, w, h) => {
    const a = '#a83a3a', b = '#e8d8b0';
    for (let x = 0; x < w; x += 10) {
      g.fillStyle = (x / 10) % 2 ? b : a;
      g.fillRect(x, 0, 10, h);
    }
    g.fillStyle = 'rgba(0,0,0,.08)';
    g.fillRect(0, h - 9, w, 9);
  }, { nearest: false });
  awningTex.wrapS = awningTex.wrapT = THREE.RepeatWrapping;
  awningTex.repeat.set(3, 1);
  return awningTex;
}

function stall(p, th, s) {
  const g = group();
  const W = s.w * TILE, D = s.h * TILE;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const post = box(1.4, 18, 1.4, th.wood2);
    post.position.set(sx * W * 0.36, 9, sz * D * 0.3);
    g.add(post);
  }
  const awningMat = new THREE.MeshStandardMaterial({
    map: getAwningTexture(), roughness: 0.95, side: THREE.DoubleSide,
  });
  const awning = new THREE.Mesh(new THREE.BoxGeometry(W * 0.92, 1.1, D * 0.8), awningMat);
  awning.position.y = 18;
  awning.rotation.x = -0.06;
  g.add(awning);
  // Scalloped valance along the front edge.
  for (let i = 0; i < 7; i++) {
    const fx = -W * 0.46 + i * (W * 0.92 / 6);
    const v = box((W * 0.92 / 7) * 0.94, 3.4, 0.8, i % 2 ? '#e8d8b0' : '#a83a3a');
    v.position.set(fx, 15.6, D * 0.4);
    g.add(v);
  }
  const counter = box(W * 0.82, 6, D * 0.36, th.wood);
  counter.position.set(0, 4, D * 0.2);
  g.add(counter);
  const goods = box(W * 0.5, 2.2, D * 0.2, '#e8c070', { emissive: '#c89a50', emissiveIntensity: 0.35 });
  goods.position.set(0, 7.4, D * 0.2);
  g.add(goods);
  g.add(contactShadow(W * 0.5, D * 0.35));
  return g;
}

function statue(p, th, s) {
  const g = group();
  const base = box(s.w * TILE * 0.7, 8, s.h * TILE * 0.6, th.stone2);
  base.position.y = 4;
  g.add(base);
  const body = cyl(5, 6, 24, th.stone, {}, 6);
  body.position.y = 20;
  g.add(body);
  const head = sphere(4.4, th.stone, {}, 7, 5);
  head.position.y = 34;
  g.add(head);
  const arm = box(3, 16, 3, th.stone);
  arm.position.set(6, 25, 0);
  arm.rotation.z = -0.45;
  g.add(arm);
  const blade = box(1.6, 18, 1.6, '#d8dce4', { metalness: 0.5, roughness: 0.3 });
  blade.position.set(11, 35, 0);
  blade.rotation.z = -0.2;
  g.add(blade);
  g.add(contactShadow(s.w * TILE * 0.36, s.h * TILE * 0.3));
  return g;
}

function pillar(th, h = 42) {
  const g = group();
  const base = box(12, 4, 12, th.stone2);
  base.position.y = 2;
  g.add(base);
  const shaft = cyl(4.2, 4.6, h, th.stone, {}, 8);
  shaft.position.y = h / 2 + 4;
  g.add(shaft);
  const cap = box(11, 3, 11, th.stone2);
  cap.position.y = h + 5;
  g.add(cap);
  return g;
}

function campfire(p, th, s) {
  const g = group();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const stone = sphere(2.2, th.stone2, {}, 5, 4);
    stone.position.set(Math.cos(a) * 10, 1.8, Math.sin(a) * 10);
    g.add(stone);
  }
  for (let i = 0; i < 4; i++) {
    const log = cyl(1.3, 1.3, 14, th.wood2, {}, 5);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (i / 4) * Math.PI;
    log.position.y = 2;
    g.add(log);
  }
  const f = flame(3.5);
  f.position.y = 5;
  g.add(f);
  g.add(contactShadow(14));
  return g;
}

function fountain(p, th, s) {
  const g = group();
  const r = s.w * TILE * 0.3;
  const basin = cyl(r, r, 8, th.stone, {}, 12);
  basin.position.y = 4;
  g.add(basin);
  const water = cyl(r * 0.85, r * 0.85, 1, th.water, { emissive: th.waterLight, emissiveIntensity: 0.8, roughness: 0.1 }, 12);
  water.position.y = 8.4;
  g.add(water);
  const stem = cyl(2.4, 3.2, 12, th.stone2, {}, 8);
  stem.position.y = 14;
  g.add(stem);
  const bowl = cyl(6, 4, 3, th.stone, {}, 10);
  bowl.position.y = 20;
  g.add(bowl);
  const spray = cone(2.4, 9, th.waterLight, { emissive: th.waterLight, emissiveIntensity: 1.4, transparent: true, opacity: 0.65, depthWrite: false }, 6);
  spray.position.y = 26;
  g.add(spray);
  g.userData.fountain = true;
  g.add(contactShadow(r * 1.2, r * 1.1));
  return g;
}

function gate(p, th, s) {
  const g = group();
  const W = s.w * TILE;
  for (const sx of [-1, 1]) {
    const post = box(5, 34, 5, th.stone2);
    post.position.set(sx * W * 0.32, 17, 0);
    g.add(post);
    const cap = box(7, 3, 7, th.stone);
    cap.position.set(sx * W * 0.32, 35, 0);
    g.add(cap);
  }
  const lintel = box(W * 0.76, 5, 5, th.stone);
  lintel.position.y = 33;
  g.add(lintel);
  const banner = box(2, 14, 0.8, th.roof);
  banner.position.set(0, 24, 2.8);
  g.add(banner);
  g.add(contactShadow(W * 0.4, 9));
  return g;
}

function genericBlock(p, th, s, opts = {}) {
  const g = group();
  const W = s.w * TILE, D = s.h * TILE;
  const h = opts.h ?? 10;
  const m = box(W * (opts.wf ?? 0.82), h, D * (opts.df ?? 0.8), opts.color || th.wood);
  m.position.y = h / 2;
  g.add(m);
  if (opts.trim) {
    const t = box(W * 0.86, 1.4, D * 0.84, opts.trim);
    t.position.y = h - 1.2;
    g.add(t);
  }
  if (opts.top) {
    const t = box(W * 0.9, 1.6, D * 0.86, opts.top);
    t.position.y = h + 0.5;
    g.add(t);
  }
  g.add(contactShadow(W * 0.36, D * 0.3));
  return g;
}

export function createChest(x, y, open) {
  const g = group();
  const base = box(13, 7, 10, '#6e4728');
  base.position.y = 3.5;
  g.add(base);
  const trim = box(13.6, 1.4, 10.6, '#e7c77b', { metalness: 0.4, roughness: 0.4 });
  trim.position.y = 5.2;
  g.add(trim);
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 7, -4.6);
  const lid = box(13, 4.4, 10, '#8a5a32');
  lid.position.set(0, 2.2, 4.6);
  lidPivot.add(lid);
  const lidTrim = box(13.6, 1.4, 10.6, '#ffd27a', { emissive: '#ffb347', emissiveIntensity: 0.8, metalness: 0.4, roughness: 0.4 });
  lidTrim.position.set(0, 3.1, 4.6);
  lidPivot.add(lidTrim);
  if (open) lidPivot.rotation.x = -1.15;
  g.add(lidPivot);
  g.userData.lidPivot = lidPivot;
  g.add(contactShadow(8, 6));
  return g;
}

export function createProp(p, themeName = 'village') {
  const th = THEMES[themeName] || THEMES.village;
  const s = propSize(p);
  const snowy = themeName === 'snow';
  const g = group(p.x * TILE + s.w * TILE / 2, 0, p.y * TILE + s.h * TILE / 2);
  let part;
  switch (p.t) {
    case 'house': part = house(p, th, s); break;
    case 'hut': part = house(p, th, s, { hut: true }); break;
    case 'tower': part = tower(p, th, s); break;
    case 'tree': part = tree(p, th, snowy, false); break;
    case 'pine': part = tree(p, th, snowy, true); break;
    case 'treeSnow': part = tree(p, th, true, false); break;
    case 'pineSnow': part = tree(p, th, true, true); break;
    case 'deadtree': {
      part = group();
      const trunk = cyl(1.2, 2, 26, '#4a3c30', {}, 5);
      trunk.position.y = 13;
      part.add(trunk);
      for (let i = 0; i < 4; i++) {
        const br = cyl(0.4, 0.9, 10, '#4a3c30', {}, 4);
        br.position.set((i % 2 ? 1 : -1) * 4, 18 + i * 3, (i - 1.5) * 2);
        br.rotation.z = (i % 2 ? -1 : 1) * (0.7 + i * 0.1);
        part.add(br);
      }
      break;
    }
    case 'rock': {
      part = group();
      const r = 5 + hash(p.x, p.y) * 4;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mat(snowy ? '#cfd8de' : th.stone2));
      rock.position.y = r * 0.55;
      rock.scale.set(1.2, 0.8, 1);
      rock.rotation.set(hash(p.x, 1) * 2, hash(1, p.y) * 2, 0);
      part.add(rock);
      part.add(contactShadow(r * 1.1, r * 0.8));
      break;
    }
    case 'bush': {
      part = group();
      const col = snowy ? '#dfeaf0' : th.grassDark;
      for (let i = 0; i < 3; i++) {
        const b = sphere(4 - i * 0.4, col, { flatShading: false }, 6, 4);
        b.position.set((i - 1) * 3.5, 3 + i * 0.6, (i % 2) * 2);
        part.add(b);
      }
      break;
    }
    case 'fence': {
      part = group();
      const post = box(2.4, 14, 2.4, th.wood2);
      post.position.y = 7;
      part.add(post);
      for (const y of [6, 11]) {
        const rail = box(TILE * 1.7, 1.4, 1.4, th.wood);
        rail.position.set(TILE * 0.85, y, 0);
        part.add(rail);
      }
      break;
    }
    case 'lamp': {
      part = group();
      const post = cyl(0.8, 1.2, 26, th.wood2, {}, 6);
      post.position.y = 13;
      part.add(post);
      const arm = box(6, 1, 1, th.wood2);
      arm.position.set(2.5, 26, 0);
      part.add(arm);
      // Proper little lantern: glowing glass box held by four dark corner
      // posts, with a cap and base plate. Reads as a lamp, not a floating cube.
      const lx = 6, ly = 24.4;
      const glass = box(3.4, 4.4, 3.4, '#ffe0a0', { emissive: '#ffb347', emissiveIntensity: 1.5 });
      glass.position.set(lx, ly, 0);
      part.add(glass);
      for (const cx of [-1, 1]) for (const cz of [-1, 1]) {
        const bar = box(0.6, 5, 0.6, '#2a1e14');
        bar.position.set(lx + cx * 1.9, ly, cz * 1.9);
        part.add(bar);
      }
      const cap = cone(3.2, 2.2, '#2a1e14', {}, 4);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(lx, ly + 3.4, 0);
      part.add(cap);
      const foot = box(4.6, 1, 4.6, '#2a1e14');
      foot.position.set(lx, ly - 2.7, 0);
      part.add(foot);
      part.userData.light = { color: '#ffb060', intensity: 16, distance: 80, y: 24, x: 6 };
      break;
    }
    case 'well': part = well(p, th, s); break;
    case 'stall': part = stall(p, th, s); break;
    case 'crate': part = genericBlock(p, th, s, { h: 13, color: th.wood, wf: 0.78, df: 0.78, trim: th.wood2 }); break;
    case 'barrel': {
      part = group();
      const b = cyl(5, 5, 13, th.wood, {}, 8);
      b.position.y = 6.5;
      part.add(b);
      for (const y of [4, 9]) {
        const band = cyl(5.4, 5.4, 1, '#6a6a70', {}, 8);
        band.position.y = y;
        part.add(band);
      }
      part.add(contactShadow(7, 5));
      break;
    }
    case 'sign': {
      part = group();
      const post = box(2, 12, 2, th.wood2);
      post.position.y = 6;
      part.add(post);
      const board = box(13, 8, 1.2, th.wood);
      board.position.y = 14;
      part.add(board);
      const paper = box(11, 6, 1.4, '#c89a60');
      paper.position.y = 14;
      part.add(paper);
      break;
    }
    case 'grave': {
      part = group();
      const stone = box(9, 14, 3, '#6e747c');
      stone.position.y = 7;
      part.add(stone);
      const top = cyl(4.5, 4.5, 3, '#7a8088', {}, 8);
      top.rotation.x = Math.PI / 2;
      top.position.y = 14;
      part.add(top);
      break;
    }
    case 'statue': part = statue(p, th, s); break;
    case 'pillar': {
      part = group();
      const pl = pillar(th);
      part.add(pl);
      break;
    }
    case 'throne': {
      part = group();
      const base = box(s.w * TILE * 0.7, 8, s.h * TILE * 0.6, th.stone2);
      base.position.y = 4;
      part.add(base);
      const seat = box(s.w * TILE * 0.58, 10, s.h * TILE * 0.45, th.wood2);
      seat.position.y = 12;
      part.add(seat);
      const back = box(s.w * TILE * 0.62, 24, 3, th.wood2);
      back.position.set(0, 24, -s.h * TILE * 0.24);
      part.add(back);
      const gold = box(s.w * TILE * 0.64, 2, 3.4, '#e7c77b', { metalness: 0.5, roughness: 0.35 });
      gold.position.set(0, 35, -s.h * TILE * 0.24);
      part.add(gold);
      part.add(contactShadow(s.w * TILE * 0.36, s.h * TILE * 0.3));
      break;
    }
    case 'altar': {
      part = group();
      const base = box(s.w * TILE * 0.72, 9, s.h * TILE * 0.6, th.stone2);
      base.position.y = 4.5;
      part.add(base);
      const top = box(s.w * TILE * 0.8, 3, s.h * TILE * 0.68, th.stone);
      top.position.y = 10;
      part.add(top);
      const fire = flame(2.6, th.accent || '#ffd27a');
      fire.position.set(0, 13, 0);
      part.add(fire);
      part.userData.altar = true;
      break;
    }
    case 'campfire': part = campfire(p, th, s); break;
    case 'banner': {
      part = group();
      const pole = cyl(0.7, 0.9, 34, th.wood2, {}, 5);
      pole.position.y = 17;
      part.add(pole);
      const cloth = box(12, 20, 1, th.roof);
      cloth.position.set(5, 23, 0);
      part.add(cloth);
      const emblem = sphere(3, '#e7c77b', { emissive: '#e7c77b', emissiveIntensity: 0.4 }, 6, 4);
      emblem.scale.z = 0.1;
      emblem.position.set(5, 23, 0.7);
      part.add(emblem);
      break;
    }
    case 'fountain': part = fountain(p, th, s); break;
    case 'dummy': {
      part = group();
      const base = box(9, 2, 9, th.wood2);
      base.position.y = 1;
      part.add(base);
      const post = box(2.2, 18, 2.2, th.wood2);
      post.position.y = 9;
      part.add(post);
      const body = box(9, 13, 6, '#c8a860');
      body.position.y = 18;
      part.add(body);
      // Rope belts make the straw body read as a training dummy.
      for (const yy of [13, 18, 23]) {
        const belt = box(9.6, 1.1, 6.6, '#8a6a3a');
        belt.position.y = yy;
        part.add(belt);
      }
      const head = sphere(4.4, '#d8bc78', {}, 6, 4);
      head.position.y = 28;
      part.add(head);
      // Crossed eyes and a stitched mouth.
      for (const sx of [-1, 1]) {
        const eye = box(1.6, 1.6, 0.6, '#3a2a1a');
        eye.position.set(sx * 1.6, 28.4, 4.1);
        part.add(eye);
      }
      const mouth = box(3, 0.7, 0.6, '#3a2a1a');
      mouth.position.set(0, 26.4, 4.2);
      part.add(mouth);
      const arms = box(20, 2.2, 2.2, th.wood2);
      arms.position.y = 21;
      part.add(arms);
      for (const sx of [-1, 1]) {
        const tuft = cone(2.2, 3.4, '#d8bc78', {}, 5);
        tuft.rotation.z = sx * Math.PI / 2;
        tuft.position.set(sx * 10, 21, 0);
        part.add(tuft);
      }
      break;
    }
    case 'tent': {
      part = group();
      const cloth = cone(s.w * TILE * 0.46, 24, '#8a6a4a', {}, 4);
      cloth.position.y = 12;
      cloth.rotation.y = Math.PI / 4;
      part.add(cloth);
      const flap = box(6, 12, 0.8, '#e0c090');
      flap.position.set(0, 6, s.h * TILE * 0.24);
      part.add(flap);
      break;
    }
    case 'gate': part = gate(p, th, s); break;
    case 'stairs': {
      part = group();
      for (let i = 0; i < 4; i++) {
        const st = box(s.w * TILE * 0.8, 3, 4, th.stone);
        st.position.set(0, i * 3 + 1.5, i * 4 - 6);
        part.add(st);
      }
      break;
    }
    case 'rubble': {
      part = group();
      for (let i = 0; i < 5; i++) {
        const r = new THREE.Mesh(new THREE.DodecahedronGeometry(2 + hash(i, p.x) * 2, 0), mat(th.stone2));
        r.position.set((hash(i, 1) - 0.5) * 10, 1.4, (hash(i, 2) - 0.5) * 10);
        part.add(r);
      }
      break;
    }
    case 'crystal': {
      part = group();
      const c = new THREE.Mesh(
        new THREE.OctahedronGeometry(6, 0),
        mat(th.accent || '#8ae8d8', {
          emissive: th.accent || '#8ae8d8', emissiveIntensity: 0.55,
          transparent: true, opacity: 0.92, roughness: 0.25, metalness: 0.15,
        }),
      );
      c.position.y = 8;
      part.add(c);
      part.userData.crystal = true;
      break;
    }
    case 'torch': {
      part = group();
      const post = cyl(0.8, 1.1, 22, th.wood2, {}, 5);
      post.position.y = 11;
      part.add(post);
      const bowl = cyl(3, 2, 2, '#5a4a3a', {}, 6);
      bowl.position.y = 23;
      part.add(bowl);
      const f = flame(2.2);
      f.position.y = 26;
      part.add(f);
      part.userData.light = { color: '#ff9a4a', intensity: 22, distance: 85, y: 26 };
      break;
    }
    case 'table': {
      part = group();
      const top = box(s.w * TILE * 0.8, 2.4, s.h * TILE * 0.7, th.wood);
      top.position.y = 13;
      part.add(top);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const leg = box(1.8, 12, 1.8, th.wood2);
        leg.position.set(sx * s.w * TILE * 0.32, 6, sz * s.h * TILE * 0.26);
        part.add(leg);
      }
      break;
    }
    case 'counter': {
      part = genericBlock(p, th, s, { h: 14, color: th.wood, wf: 0.9, df: 0.9, top: th.wood2 });
      break;
    }
    case 'bed': {
      part = group();
      const base = box(s.w * TILE * 0.72, 8, s.h * TILE * 0.72, th.wood2);
      base.position.y = 4;
      part.add(base);
      const quilt = box(s.w * TILE * 0.68, 3, s.h * TILE * 0.68, '#8a4a5a');
      quilt.position.y = 9;
      part.add(quilt);
      const pillow = box(s.w * TILE * 0.5, 4, s.h * TILE * 0.2, '#e8e0d0');
      pillow.position.set(0, 11, -s.h * TILE * 0.24);
      part.add(pillow);
      break;
    }
    case 'shelf': {
      part = group();
      const body = box(s.w * TILE * 0.8, 34, s.h * TILE * 0.5, th.wood2);
      body.position.y = 17;
      part.add(body);
      for (let i = 0; i < 3; i++) {
        const shelf = box(s.w * TILE * 0.72, 1.4, s.h * TILE * 0.44, th.wood);
        shelf.position.y = 9 + i * 9;
        part.add(shelf);
        const book = box(3, 6, 4, ['#9a3a3a', '#3a6a9a', '#7a9a3a'][i], {});
        book.position.set(-s.w * TILE * 0.2 + i * 6, 13 + i * 9, 0);
        part.add(book);
      }
      break;
    }
    case 'anvil': {
      part = group();
      const base = box(7, 8, 5, '#4a4440');
      base.position.y = 4;
      part.add(base);
      const top = box(12, 4, 6, '#5a5450');
      top.position.y = 10;
      part.add(top);
      const horn = cone(2.4, 5, '#5a5450', {}, 5);
      horn.rotation.z = -Math.PI / 2;
      horn.position.set(8, 10, 0);
      part.add(horn);
      break;
    }
    case 'forge': {
      part = group();
      const base = box(s.w * TILE * 0.8, 16, s.h * TILE * 0.72, th.stone2);
      base.position.y = 8;
      part.add(base);
      const fire = box(10, 5, 10, '#ff9a4a', { emissive: '#ff7a2a', emissiveIntensity: 2.4 });
      fire.position.y = 16;
      part.add(fire);
      const chimney = box(6, 18, 6, th.stone);
      chimney.position.set(s.w * TILE * 0.28, 24, 0);
      part.add(chimney);
      part.userData.light = { color: '#ff7a3a', intensity: 26, distance: 110, y: 18 };
      break;
    }
    case 'plant': {
      part = group();
      const pot = cyl(4, 3, 6, '#8a5038', {}, 6);
      pot.position.y = 3;
      part.add(pot);
      for (let i = 0; i < 3; i++) {
        const leaf = cone(1.8, 10, th.grass, {}, 4);
        leaf.position.set((i - 1) * 2, 10, 0);
        leaf.rotation.z = (i - 1) * 0.4;
        part.add(leaf);
      }
      break;
    }
    case 'door': {
      part = group();
      const d = box(14, 20, 2, th.wood2);
      d.position.y = 10;
      part.add(d);
      break;
    }
    case 'portal': {
      part = group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(12, 2.2, 8, 20), mat(th.accent || '#b795e8', { emissive: th.accent || '#b795e8', emissiveIntensity: 2.4 }));
      ring.position.y = 16;
      part.add(ring);
      const veil = new THREE.Mesh(new THREE.CircleGeometry(11, 20), mat(th.accent || '#b795e8', { emissive: th.accent || '#b795e8', emissiveIntensity: 1.2, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }));
      veil.position.y = 16;
      part.add(veil);
      part.userData.portal = true;
      break;
    }
    case 'bars': {
      part = group();
      for (let i = 0; i < 6; i++) {
        const bar = cyl(0.7, 0.7, 24, '#6a707a', { metalness: 0.5, roughness: 0.4 }, 5);
        bar.position.set(-s.w * TILE * 0.35 + i * (s.w * TILE * 0.14), 12, 0);
        part.add(bar);
      }
      const top = box(s.w * TILE * 0.8, 2, 2, '#6a707a', { metalness: 0.5, roughness: 0.4 });
      top.position.y = 24;
      part.add(top);
      break;
    }
    default:
      part = genericBlock(p, th, s, { h: 12 });
  }
  g.add(part);
  return g;
}
