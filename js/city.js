import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { world, envGroup, addPointLight } from './scene.js';
import { makeMat, MAT, addBox, addCyl, addSphere, addCone, addMesh, mergeStaticByMaterial } from './mesh.js';
import { canvasTexture, noiseOnCanvas, chalkTex } from './textures.js';

/* ============================================================
   CITY BACKDROP
   The restaurant owns the central block. Streets, a plaza and a
   layered skyline sit around it so the view reads as a real city
   without spending draw calls on a whole metropolis.

   The block is deliberately larger than the fully expanded
   restaurant (including the west pavilion / reflecting pool and
   the east garden wings). That keeps every deck inside the curb
   instead of spilling over the sidewalk and into the road.
   ============================================================ */
const BLOCK = { minX: -30, maxX: 30, minZ: -22, maxZ: 24, w: 60, d: 46, cz: 1 };
const ROAD_HALF = 4;
const SIDEWALK_W = 4;
const BUILD_DEPTH = 14;
const ROAD = {
  southZ: BLOCK.maxZ + ROAD_HALF,          // 28
  northZ: BLOCK.minZ - ROAD_HALF,          // -26
  eastX: BLOCK.maxX + ROAD_HALF,           // 34
  westX: BLOCK.minX - ROAD_HALF            // -34
};
ROAD.southOut = ROAD.southZ + ROAD_HALF;   // 32
ROAD.northOut = ROAD.northZ - ROAD_HALF;   // -30
ROAD.eastOut = ROAD.eastX + ROAD_HALF;     // 38
ROAD.westOut = ROAD.westX - ROAD_HALF;     // -38
const FAR_SIDEWALK = {
  southZ: ROAD.southOut + SIDEWALK_W / 2,  // 34
  northZ: ROAD.northOut - SIDEWALK_W / 2,  // -32
  eastX: ROAD.eastOut + SIDEWALK_W / 2,    // 40
  westX: ROAD.westOut - SIDEWALK_W / 2     // -40
};
const BACK_Z = ROAD.northOut - SIDEWALK_W - BUILD_DEPTH / 2; // -41
const SOUTH_Z = ROAD.southOut + SIDEWALK_W + BUILD_DEPTH / 2; // 43
const SIDE_X = ROAD.eastOut + SIDEWALK_W + 7; // 49

const cityPavingTex = canvasTexture(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#b4ab9b';
  ctx.fillRect(0, 0, w, h);
  const n = 4, s = w / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const v = 183 + ((x * 5 + y * 9) % 4) * 5;
      ctx.fillStyle = `rgb(${v},${v - 7},${v - 18})`;
      ctx.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
      ctx.fillStyle = 'rgba(255,255,255,.06)';
      ctx.fillRect(x * s + 6, y * s + 6, s - 12, 2);
    }
  }
  ctx.strokeStyle = 'rgba(86,76,62,.32)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= n; i++) {
    ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * s); ctx.lineTo(w, i * s); ctx.stroke();
  }
  noiseOnCanvas(ctx, w, h, 1600, 0.05);
}, 15, 11.5);

const CITY = {
  ground: makeMat('#758577', { roughness: 1 }),
  paving: makeMat('#ffffff', { map: cityPavingTex, roughness: 1 }),
  path: makeMat('#d9cfba', { roughness: 1 }),
  sidewalk: makeMat('#c8bfab', { roughness: 1 }),
  curb: makeMat('#e1d8c7', { roughness: 1 }),
  asphalt: makeMat('#484c4e', { roughness: 1 }),
  lane: makeMat('#e6d28c', { roughness: 0.9, emissive: '#4c3b13', emissiveIntensity: 0.3 }),
  cross: makeMat('#eae3d5', { roughness: 1 }),
  facades: ['#c9a47d', '#bb8a72', '#d4c0a2', '#9aa8a4', '#b27160', '#cbb488']
    .map((c) => makeMat(c, { roughness: 0.96 })),
  base: makeMat('#8b7765', { roughness: 1 }),
  roof: makeMat('#615a52', { roughness: 1 }),
  parapet: makeMat('#b4a590', { roughness: 0.98 }),
  winWarm: makeMat('#f2cd91', { roughness: 0.4, emissive: '#ffb45e', emissiveIntensity: 0.55 }),
  winCool: makeMat('#90aeb7', { roughness: 0.28, metalness: 0.2, emissive: '#5a7f8c', emissiveIntensity: 0.16 }),
  shop: makeMat('#7db0b7', { roughness: 0.22, metalness: 0.15, emissive: '#386a70', emissiveIntensity: 0.25 }),
  awnings: ['#8d4038', '#3f6f5e', '#a8703c', '#4c5f7a'].map((c) => makeMat(c, { roughness: 0.95 })),
  tank: makeMat('#8d8070', { roughness: 0.95 }),
  concrete: makeMat('#b1a795', { roughness: 1 }),
  dumpster: makeMat('#4d6b58', { roughness: 0.9 }),
  tire: makeMat('#242322', { roughness: 0.95 }),
  cars: ['#a94b42', '#3f6f72', '#d3c3a2', '#41536b', '#c08a3e', '#7d8a8f']
    .map((c) => makeMat(c, { roughness: 0.5, metalness: 0.28 }))
};
const CITY_OPTS = { cast: false, receive: false };

let citySeed = 20261202;
function cityRnd() {
  citySeed = (citySeed * 1664525 + 1013904223) % 4294967296;
  return citySeed / 4294967296;
}

function addCityFacadeWindows(parent, cx, cz, face, span, h) {
  const usable = Math.max(1.8, span - 2.8);
  const cols = Math.max(1, Math.floor(usable / 1.95));
  const gap = cols > 1 ? usable / (cols - 1) : 0;
  const startY = 4.55;
  const floors = Math.max(1, Math.floor((h - startY - 1.3) / 2.5) + 1);
  for (let f = 0; f < floors; f++) {
    const y = startY + f * 2.5;
    for (let i = 0; i < cols; i++) {
      const t = -usable / 2 + i * gap;
      const mat = cityRnd() < 0.42 ? CITY.winWarm : CITY.winCool;
      if (face === 'n') addBox(parent, 1.0, 1.32, 0.1, mat, cx + t, y, cz + 0.05, 0, CITY_OPTS);
      else if (face === 's') addBox(parent, 1.0, 1.32, 0.1, mat, cx + t, y, cz - 0.05, 0, CITY_OPTS);
      else if (face === 'e') addBox(parent, 0.1, 1.32, 1.0, mat, cx + 0.05, y, cz + t, 0, CITY_OPTS);
      else addBox(parent, 0.1, 1.32, 1.0, mat, cx - 0.05, y, cz - t, 0, CITY_OPTS);
    }
  }
}

function addCityBuilding(parent, x, z, w, d, h, face, variant) {
  const facade = CITY.facades[Math.abs(variant) % CITY.facades.length];
  addBox(parent, w, h, d, facade, x, h / 2, z, 0, CITY_OPTS);
  addBox(parent, w + 0.55, 3.7, d + 0.55, CITY.base, x, 1.85, z, 0, CITY_OPTS);
  addBox(parent, w + 0.6, 0.55, d + 0.6, CITY.parapet, x, h - 0.28, z, 0, CITY_OPTS);
  addBox(parent, w - 0.8, 0.22, d - 0.8, CITY.roof, x, h + 0.12, z, 0, CITY_OPTS);

  const awning = variant % 3 === 0;
  const aw = CITY.awnings[(variant + 1) % CITY.awnings.length];
  const sign = (face === 'n' || face === 'e') ? 1 : -1;
  if (face === 'n' || face === 's') {
    addBox(parent, w * 0.64, 1.8, 0.12, CITY.shop, x, 2.05, z + sign * (d / 2 + 0.05), 0, CITY_OPTS);
    addBox(parent, w * 0.16, 2.5, 0.14, MAT.woodDark, x + w * 0.3, 1.25, z + sign * (d / 2 + 0.08), 0, CITY_OPTS);
    if (awning) addBox(parent, w * 0.7, 0.14, 1.05, aw, x, 3.28, z + sign * (d / 2 + 0.52), 0, CITY_OPTS);
    addCityFacadeWindows(parent, x, z + sign * (d / 2), face, w, h);
  } else {
    addBox(parent, 0.12, 1.8, d * 0.64, CITY.shop, x + sign * (w / 2 + 0.05), 2.05, z, 0, CITY_OPTS);
    addBox(parent, 0.14, 2.5, d * 0.16, MAT.woodDark, x + sign * (w / 2 + 0.08), 1.25, z + d * 0.3, 0, CITY_OPTS);
    if (awning) addBox(parent, 1.05, 0.14, d * 0.7, aw, x + sign * (w / 2 + 0.52), 3.28, z, 0, CITY_OPTS);
    addCityFacadeWindows(parent, x + sign * (w / 2), z, face, d, h);
  }

  // A second facade makes the corners read as real volumes when orbiting.
  if (face === 'n' || face === 's') {
    const side = cityRnd() < 0.5 ? 'e' : 'w';
    addCityFacadeWindows(parent, x + (side === 'e' ? w / 2 : -w / 2), z, side, d, h);
  } else {
    const side = cityRnd() < 0.5 ? 'n' : 's';
    addCityFacadeWindows(parent, x, z + (side === 'n' ? d / 2 : -d / 2), side, w, h);
  }

  const roofY = h + 0.3;
  if (h > 12 && cityRnd() < 0.65) {
    const tx = x + (cityRnd() - 0.5) * Math.max(1, w - 4);
    const tz = z + (cityRnd() - 0.5) * Math.max(1, d - 4);
    addCyl(parent, 0.82, 0.82, 1.7, 8, CITY.tank, tx, roofY + 0.85, tz, CITY_OPTS);
    addCyl(parent, 0.92, 0.92, 0.12, 8, MAT.metalDark, tx, roofY + 1.75, tz, CITY_OPTS);
  }
  const units = 1 + Math.floor(cityRnd() * 2);
  for (let i = 0; i < units; i++) {
    addBox(parent, 1.2, 0.55, 1.0, CITY.concrete,
      x + (cityRnd() - 0.5) * Math.max(1, w - 3), roofY + 0.27,
      z + (cityRnd() - 0.5) * Math.max(1, d - 3), 0, CITY_OPTS);
  }
  if (h > 15 && cityRnd() < 0.55) {
    addBox(parent, 0.08, 2.4, 0.08, MAT.metalDark,
      x + (cityRnd() - 0.5) * Math.max(1, w - 3), roofY + 1.2,
      z + (cityRnd() - 0.5) * Math.max(1, d - 3), 0, CITY_OPTS);
  }
}

function addCityLamp(parent, x, z, axis = 'z') {
  addCyl(parent, 0.08, 0.12, 4.5, 6, MAT.metalDark, x, 2.25, z, CITY_OPTS);
  if (axis === 'x') {
    addBox(parent, 1.15, 0.1, 0.1, MAT.metalDark, x + 0.55, 4.46, z, 0, CITY_OPTS);
    addBox(parent, 0.62, 0.18, 0.36, MAT.glowWarm, x + 1.12, 4.32, z, 0, CITY_OPTS);
  } else {
    addBox(parent, 0.1, 0.1, 1.15, MAT.metalDark, x, 4.46, z + 0.55, 0, CITY_OPTS);
    addBox(parent, 0.36, 0.18, 0.62, MAT.glowWarm, x, 4.32, z + 1.12, 0, CITY_OPTS);
  }
}

function addCityBench(parent, x, z, rotY = 0) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rotY;
  parent.add(grp);
  for (let i = 0; i < 3; i++) addBox(grp, 1.9, 0.09, 0.18, MAT.woodLight, 0, 0.55, -0.2 + i * 0.2, 0, CITY_OPTS);
  for (let i = 0; i < 2; i++) addBox(grp, 1.9, 0.13, 0.07, MAT.woodLight, 0, 0.8 + i * 0.17, -0.33, 0, CITY_OPTS);
  addBox(grp, 0.1, 0.55, 0.55, MAT.metalDark, -0.75, 0.28, 0, 0, CITY_OPTS);
  addBox(grp, 0.1, 0.55, 0.55, MAT.metalDark, 0.75, 0.28, 0, 0, CITY_OPTS);
}

function addCityPlanter(parent, x, z, s = 1) {
  addBox(parent, 1.5 * s, 0.7 * s, 1.5 * s, CITY.concrete, x, 0.35 * s, z, 0, CITY_OPTS);
  addBox(parent, 1.28 * s, 0.08, 1.28 * s, MAT.soil, x, 0.71 * s, z, 0, CITY_OPTS);
  addCyl(parent, 0.12 * s, 0.16 * s, 1.1 * s, 5, MAT.woodDark, x, 1.2 * s, z, CITY_OPTS);
  for (let i = 0; i < 3; i++) {
    addSphere(parent, (0.62 - i * 0.08) * s, i % 2 ? MAT.leaf1 : MAT.leaf2,
      x + (cityRnd() - 0.5) * 0.36 * s, (1.55 + i * 0.32) * s, z + (cityRnd() - 0.5) * 0.36 * s, 7, CITY_OPTS);
  }
}

function addBistroSet(parent, x, z, rot = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  parent.add(g);
  const cream = makeMat('#f0dfc2', { roughness: 0.92 });
  addCyl(g, 0.44, 0.44, 0.05, 14, MAT.marble, 0, 0.75, 0);
  addCyl(g, 0.04, 0.04, 0.72, 6, MAT.metalDark, 0, 0.37, 0);
  addCyl(g, 0.27, 0.27, 0.03, 12, MAT.metalDark, 0, 0.02, 0);
  for (const sx of [-0.86, 0.86]) {
    const c = new THREE.Group();
    c.position.set(sx, 0, 0);
    c.rotation.y = Math.PI / 2;
    g.add(c);
    addBox(c, 0.46, 0.06, 0.46, MAT.wood, 0, 0.45, 0);
    addBox(c, 0.42, 0.06, 0.42, MAT.seat, 0, 0.51, 0);
    addBox(c, 0.46, 0.52, 0.06, MAT.wood, 0, 0.72, -0.21);
    addBox(c, 0.38, 0.34, 0.05, MAT.seat, 0, 0.72, -0.17);
    for (const cx of [-0.18, 0.18]) for (const cz of [-0.18, 0.18]) {
      addBox(c, 0.05, 0.45, 0.05, MAT.woodDark, cx, 0.225, cz);
    }
  }
  addCyl(g, 0.035, 0.035, 2.55, 6, MAT.metalDark, 0, 1.27, 0);
  const canopy = addCone(g, 1.72, 0.56, 10, cream, 0, 2.6, 0);
  canopy.castShadow = true;
  addCyl(g, 1.73, 1.73, 0.1, 10, MAT.terracotta, 0, 2.35, 0);
  addCyl(g, 0.05, 0.05, 0.16, 8, MAT.gold, 0, 2.9, 0);
  mergeStaticByMaterial(g);
  return g;
}

function addMenuBoard(parent, x, z, rot = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  parent.add(g);
  const boardMat = new THREE.MeshStandardMaterial({ map: chalkTex, roughness: 0.92, envMapIntensity: 0.25 });
  for (const side of [-1, 1]) {
    const panel = new THREE.Group();
    panel.position.set(0, 0.62, side * 0.13);
    panel.rotation.x = side * 0.16;
    g.add(panel);
    addBox(panel, 1.02, 1.28, 0.06, MAT.woodDark, 0, 0, 0);
    addMesh(panel, new THREE.PlaneGeometry(0.9, 1.14), boardMat, 0, 0, 0.04 * side, 0, {
      rotX: side < 0 ? Math.PI : 0,
      cast: false
    });
  }
  addBox(g, 1.0, 0.07, 0.3, MAT.woodDark, 0, 0.03, 0, 0, { cast: false });
  mergeStaticByMaterial(g);
  return g;
}

function addCityTree(parent, x, z, s = 1) {
  addBox(parent, 1.7 * s, 0.09, 1.7 * s, CITY.concrete, x, 0.02, z, 0, CITY_OPTS);
  addCyl(parent, 0.2 * s, 0.28 * s, 2.2 * s, 6, MAT.woodDark, x, 1.1 * s, z, CITY_OPTS);
  for (let j = 0; j < 3; j++) {
    addSphere(parent, (1.2 - j * 0.16) * s, j % 2 ? MAT.leaf2 : MAT.leaf3,
      x + (cityRnd() - 0.5) * 0.5 * s, (2.7 + j * 0.55) * s, z + (cityRnd() - 0.5) * 0.5 * s, 8, CITY_OPTS);
  }
}

let doorLampLight = null;

function buildOutdoors() {
  const g = new THREE.Group();
  envGroup.add(g);

  // Base terrain and the central block.
  addMesh(g, new THREE.PlaneGeometry(220, 220), CITY.ground, 0, -0.06, 0, 0, { rotX: -Math.PI / 2, cast: false });
  const plaza = addMesh(g, new THREE.PlaneGeometry(BLOCK.w, BLOCK.d), CITY.paving, 0, -0.02, BLOCK.cz, 0, { rotX: -Math.PI / 2, cast: false });
  plaza.receiveShadow = true;
  const path = addMesh(g, new THREE.PlaneGeometry(5.4, 12.8), CITY.path, 0, -0.008, 18, 0, { rotX: -Math.PI / 2, cast: false });
  path.receiveShadow = true;

  // Street ring around the block: an 8 m carriageway with two lanes on every side.
  const roadY = -0.045;
  addMesh(g, new THREE.PlaneGeometry(120, ROAD_HALF * 2), CITY.asphalt, 0, roadY, ROAD.southZ, 0, { rotX: -Math.PI / 2, cast: false });
  addMesh(g, new THREE.PlaneGeometry(120, ROAD_HALF * 2), CITY.asphalt, 0, roadY, ROAD.northZ, 0, { rotX: -Math.PI / 2, cast: false });
  addMesh(g, new THREE.PlaneGeometry(ROAD_HALF * 2, BLOCK.d), CITY.asphalt, ROAD.eastX, roadY, BLOCK.cz, 0, { rotX: -Math.PI / 2, cast: false });
  addMesh(g, new THREE.PlaneGeometry(ROAD_HALF * 2, BLOCK.d), CITY.asphalt, ROAD.westX, roadY, BLOCK.cz, 0, { rotX: -Math.PI / 2, cast: false });

  // Far sidewalks in front of the background buildings.
  addMesh(g, new THREE.PlaneGeometry(120, SIDEWALK_W), CITY.sidewalk, 0, -0.012, FAR_SIDEWALK.southZ, 0, { rotX: -Math.PI / 2, cast: false });
  addMesh(g, new THREE.PlaneGeometry(120, SIDEWALK_W), CITY.sidewalk, 0, -0.012, FAR_SIDEWALK.northZ, 0, { rotX: -Math.PI / 2, cast: false });
  addMesh(g, new THREE.PlaneGeometry(SIDEWALK_W, BLOCK.d), CITY.sidewalk, FAR_SIDEWALK.eastX, -0.012, BLOCK.cz, 0, { rotX: -Math.PI / 2, cast: false });
  addMesh(g, new THREE.PlaneGeometry(SIDEWALK_W, BLOCK.d), CITY.sidewalk, FAR_SIDEWALK.westX, -0.012, BLOCK.cz, 0, { rotX: -Math.PI / 2, cast: false });

  // Curbs frame the central block and the far sidewalks.
  [
    [0, BLOCK.maxZ + 0.1, BLOCK.w + 0.4, 0], [0, BLOCK.minZ - 0.1, BLOCK.w + 0.4, 0],
    [BLOCK.maxX + 0.1, BLOCK.cz, 0, BLOCK.d + 0.4], [BLOCK.minX - 0.1, BLOCK.cz, 0, BLOCK.d + 0.4]
  ].forEach(([x, z, w, d]) => {
    addBox(g, w || 0.26, 0.13, d || 0.26, CITY.curb, x, 0.04, z, 0, CITY_OPTS);
  });
  [
    [0, ROAD.southOut - 0.1, 120, 0], [0, ROAD.northOut + 0.1, 120, 0],
    [ROAD.eastOut - 0.1, BLOCK.cz, 0, BLOCK.d], [ROAD.westOut + 0.1, BLOCK.cz, 0, BLOCK.d]
  ].forEach(([x, z, w, d]) => {
    addBox(g, w || 0.22, 0.12, d || 0.22, CITY.curb, x, 0.03, z, 0, CITY_OPTS);
  });

  // Dashed centre lines, skipping the crossings and the intersections.
  for (let x = -56; x <= 56; x += 4.4) {
    if (Math.abs(x) < 4.2 || (Math.abs(x) > 26 && Math.abs(x) < 42)) continue;
    addBox(g, 1.8, 0.03, 0.14, CITY.lane, x, -0.026, ROAD.southZ, 0, CITY_OPTS);
    addBox(g, 1.8, 0.03, 0.14, CITY.lane, x, -0.026, ROAD.northZ, 0, CITY_OPTS);
  }
  for (let z = -18; z <= 20; z += 4.4) {
    if (Math.abs(z - 16) < 4.2) continue;
    addBox(g, 0.14, 0.03, 1.8, CITY.lane, ROAD.eastX, -0.026, z, 0, CITY_OPTS);
    addBox(g, 0.14, 0.03, 1.8, CITY.lane, ROAD.westX, -0.026, z, 0, CITY_OPTS);
  }
  // Crossings in front of the restaurant and beside the plaza/pavilion gardens.
  for (let i = 0; i < 5; i++) {
    addBox(g, 0.58, 0.03, 6.7, CITY.cross, -2.2 + i * 1.1, -0.025, ROAD.southZ, 0, CITY_OPTS);
    addBox(g, 0.58, 0.03, 6.7, CITY.cross, -2.2 + i * 1.1, -0.025, ROAD.northZ, 0, CITY_OPTS);
    addBox(g, 6.7, 0.03, 0.58, CITY.cross, ROAD.eastX, -0.025, 13.8 + i * 1.1, 0, CITY_OPTS);
    addBox(g, 6.7, 0.03, 0.58, CITY.cross, ROAD.westX, -0.025, 13.8 + i * 1.1, 0, CITY_OPTS);
  }

  // Back row of the skyline, facing the restaurant.
  const backX = [-45, -32, -19, -6.5, 6.5, 19, 32, 45];
  const backW = [11, 10, 12, 11, 10, 12, 10, 11];
  const backH = [13, 17, 12, 19, 15, 17, 12, 18];
  backX.forEach((bx, i) => addCityBuilding(g, bx, BACK_Z, backW[i], BUILD_DEPTH, backH[i], 'n', i));

  // Side rows between the cross streets.
  const sideW = [10, 11, 9, 10];
  const sideZ = [-15.8, -4.1, 7.1, 17.8];
  const leftH = [12, 16, 10, 14];
  const rightH = [11, 15, 16, 12];
  sideZ.forEach((bz, i) => {
    addCityBuilding(g, -SIDE_X, bz, BUILD_DEPTH, sideW[i], leftH[i], 'e', i + 2);
    addCityBuilding(g, SIDE_X, bz, BUILD_DEPTH, sideW[i], rightH[i], 'w', i + 4);
  });

  // Low south row, only visible when the player orbits toward the street.
  const farX = [-45, -32, -19, -6.5, 6.5, 19, 32, 45];
  const farW = [11, 10, 12, 11, 11, 12, 10, 11];
  const farH = [6, 7, 5, 7, 6, 7, 5, 6];
  farX.forEach((bx, i) => addCityBuilding(g, bx, SOUTH_Z, farW[i], BUILD_DEPTH, farH[i], 's', i + 3));

  // Curb lamps around the block, kept clear of every expansion wing.
  [
    [-18, BLOCK.maxZ - 0.5], [18, BLOCK.maxZ - 0.5],
    [-18, BLOCK.minZ + 0.5], [18, BLOCK.minZ + 0.5]
  ].forEach(([x, z]) => addCityLamp(g, x, z, 'z'));
  for (const x of [BLOCK.maxX - 0.5, BLOCK.minX + 0.5]) {
    for (const z of [-14, 1, 15]) addCityLamp(g, x, z, 'z');
  }
  // Lamps along the far sidewalks in front of the skyline.
  [-44, -22, 0, 22, 44].forEach((x) => {
    addCityLamp(g, x, FAR_SIDEWALK.southZ - 0.6, 'x');
    addCityLamp(g, x, FAR_SIDEWALK.northZ + 0.6, 'x');
  });
  for (const x of [ROAD.eastOut + 0.9, ROAD.westOut - 0.9]) {
    for (const z of [-12, 12]) addCityLamp(g, x, z, 'z');
  }

  // Small corner patios in the two open pockets beside the east/west wings.
  addBistroSet(g, -26.2, -4.9, 0.2);
  addMenuBoard(g, -25.1, -7.3, 0.2);
  addCityBench(g, -25.5, -12.9, Math.PI / 2);
  addCityTree(g, -25.7, -16.4, 1.0);
  addCityTree(g, -25.7, -9.4, 0.95);
  addCityTree(g, -19.5, -7.2, 1.05);

  addBistroSet(g, 26.4, -14.2, -0.2);
  addMenuBoard(g, 24.9, -14.8, -0.25);
  addCityTree(g, 25.6, -18.6, 1.0);
  addCityTree(g, 25.6, -10.2, 0.95);
  addCityTree(g, 18.0, -12.0, 1.0);

  // Benches and planters along the south promenade, outside the plaza deck.
  addCityBench(g, -7.4, 21.55, Math.PI);
  addCityBench(g, 7.4, 21.55, Math.PI);
  addCityPlanter(g, -16.5, 21.4, 0.85);
  addCityPlanter(g, 16.5, 21.4, 0.85);

  // Street trees along the far sidewalks and beside the side roads.
  for (let x = -48; x <= 48; x += 16) {
    if (Math.abs(x) < 6) continue;
    addCityTree(g, x, FAR_SIDEWALK.southZ, 0.95);
    addCityTree(g, x, FAR_SIDEWALK.northZ, 0.95);
  }
  [-14, 0, 14].forEach((z) => {
    addCityTree(g, FAR_SIDEWALK.westX, z, 0.95);
    addCityTree(g, FAR_SIDEWALK.eastX, z, 0.95);
  });

  // Back-alley service clutter, tucked into the open pockets behind the kitchen.
  addBox(g, 2.6, 1.4, 1.35, CITY.dumpster, -14.8, 0.7, -15.8, 0, CITY_OPTS);
  addBox(g, 2.72, 0.12, 1.45, MAT.metalDark, -14.8, 1.42, -15.8, 0, CITY_OPTS);
  [[-17.4, -16.5, 0.2], [-18.2, -15.4, -0.1], [14.2, -10.9, 0.3]].forEach(([x, z, r]) => {
    addBox(g, 0.9, 0.8, 0.9, MAT.woodLight, x, 0.4, z, r, CITY_OPTS);
  });

  // Warm lanterns on the door frame. Keeping them overhead means the front
  // plaza deck never runs into a lamp post when expansion 5 is built.
  for (const x of [-2.25, 2.25]) {
    addBox(g, 0.12, 0.1, 0.34, MAT.metalDark, x, 2.55, 12.1, 0, CITY_OPTS);
    addBox(g, 0.28, 0.42, 0.28, MAT.metalDark, x, 2.55, 12.3, 0, CITY_OPTS);
    addBox(g, 0.2, 0.3, 0.2, MAT.glowWarm, x, 2.55, 12.3, 0, CITY_OPTS);
  }
  if (!doorLampLight) {
    doorLampLight = addPointLight(2.3, 2.55, 12.8, '#ffc176', 6, 7);
    doorLampLight.castShadow = false;
  }

  ensureCityLife();
}

/* ============================================================
   LIVING CITY
   Lightweight ambient life rendered with a handful of instanced
   meshes: six cars circulating the ring road and a few
   pedestrians strolling the pavement around the block. All of the
   animation runs on matrices, so the extra cost stays at a few
   draw calls and no per-frame allocations.
   ============================================================ */
const CAR_LOOPS = {
  // Clockwise inner lane and counter-clockwise outer lane.
  inner: { cx: 0, cz: BLOCK.cz, hx: ROAD.eastX - 2, hz: 26 - BLOCK.cz, r: 3.2, dir: 1 },
  outer: { cx: 0, cz: BLOCK.cz, hx: ROAD.eastX + 2, hz: ROAD.southZ + 2 - BLOCK.cz, r: 3.2, dir: -1 }
};
const WALK_LOOP = { cx: 0, cz: BLOCK.cz, hx: 28.8, hz: 21.8, r: 2.6, dir: 1 };

function makeLoop(loop) {
  const { hx, hz, r } = loop;
  loop.len = 4 * ((hx - r) + (hz - r)) + 2 * Math.PI * r;
  return loop;
}
makeLoop(CAR_LOOPS.inner);
makeLoop(CAR_LOOPS.outer);
makeLoop(WALK_LOOP);

function sampleRoundedRect(loop, dist, out) {
  const { cx, cz, hx, hz, r, len } = loop;
  let d = ((dist % len) + len) % len;
  const lx = 2 * (hx - r);
  const lz = 2 * (hz - r);
  const arc = Math.PI * r / 2;
  if (d < lx) {
    out.x = cx + hx - r - d; out.z = cz + hz; out.dx = -1; out.dz = 0; return out;
  }
  d -= lx;
  if (d < arc) {
    const a = Math.PI / 2 + d / r;
    const ox = cx - hx + r, oz = cz + hz - r;
    out.x = ox + Math.cos(a) * r; out.z = oz + Math.sin(a) * r;
    out.dx = -Math.sin(a); out.dz = Math.cos(a); return out;
  }
  d -= arc;
  if (d < lz) {
    out.x = cx - hx; out.z = cz + hz - r - d; out.dx = 0; out.dz = -1; return out;
  }
  d -= lz;
  if (d < arc) {
    const a = Math.PI + d / r;
    const ox = cx - hx + r, oz = cz - hz + r;
    out.x = ox + Math.cos(a) * r; out.z = oz + Math.sin(a) * r;
    out.dx = -Math.sin(a); out.dz = Math.cos(a); return out;
  }
  d -= arc;
  if (d < lx) {
    out.x = cx - hx + r + d; out.z = cz - hz; out.dx = 1; out.dz = 0; return out;
  }
  d -= lx;
  if (d < arc) {
    const a = 3 * Math.PI / 2 + d / r;
    const ox = cx + hx - r, oz = cz - hz + r;
    out.x = ox + Math.cos(a) * r; out.z = oz + Math.sin(a) * r;
    out.dx = -Math.sin(a); out.dz = Math.cos(a); return out;
  }
  d -= arc;
  if (d < lz) {
    out.x = cx + hx; out.z = cz - hz + r + d; out.dx = 0; out.dz = 1; return out;
  }
  d -= lz;
  const a = d / r;
  const ox = cx + hx - r, oz = cz + hz - r;
  out.x = ox + Math.cos(a) * r; out.z = oz + Math.sin(a) * r;
  out.dx = -Math.sin(a); out.dz = Math.cos(a);
  return out;
}

function placedBox(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (rx || ry || rz) {
    geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  }
  geo.translate(x, y, z);
  return geo;
}

function placedCylinder(rt, rb, h, seg, x, y, z, rx = 0, ry = 0, rz = 0) {
  const geo = new THREE.CylinderGeometry(rt, rb, h, seg);
  if (rx || ry || rz) {
    geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  }
  geo.translate(x, y, z);
  return geo;
}

function mergeParts(parts) {
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  return merged;
}

const CITY_LIFE = {
  group: null,
  time: 0,
  cars: [],
  carMeshes: [],
  walkers: [],
  walkerMeshes: [],
  dummy: new THREE.Object3D(),
  pose: { x: 0, z: 0, dx: 0, dz: 0 }
};

const CAR_DEFS = [
  { loop: 'inner', offset: 0.02, speed: 6.4, color: 0 },
  { loop: 'inner', offset: 0.27, speed: 5.4, color: 2 },
  { loop: 'inner', offset: 0.52, speed: 6.8, color: 3 },
  { loop: 'inner', offset: 0.78, speed: 5.0, color: 4 },
  { loop: 'outer', offset: 0.14, speed: 5.8, color: 1 },
  { loop: 'outer', offset: 0.63, speed: 6.6, color: 5 }
];

const WALKER_DEFS = [
  { dir: 1, offset: 0.03, speed: 1.35, color: '#d65d4a', skin: '#e6b58f', hair: '#3a2417' },
  { dir: -1, offset: 0.17, speed: 1.22, color: '#3f7f8c', skin: '#c58e66', hair: '#1c1613' },
  { dir: 1, offset: 0.30, speed: 1.50, color: '#d9a441', skin: '#efc7a4', hair: '#8a5a32' },
  { dir: -1, offset: 0.44, speed: 1.12, color: '#6c7d9c', skin: '#9a6a48', hair: '#2a1d16' },
  { dir: 1, offset: 0.58, speed: 1.28, color: '#e6d5b8', skin: '#e6b58f', hair: '#bfa06a' },
  { dir: -1, offset: 0.71, speed: 1.42, color: '#8a5a87', skin: '#c58e66', hair: '#3a2417' },
  { dir: 1, offset: 0.84, speed: 1.18, color: '#5a8b63', skin: '#efc7a4', hair: '#1c1613' },
  { dir: -1, offset: 0.95, speed: 1.30, color: '#c47a4a', skin: '#9a6a48', hair: '#8a5a32' }
];

function buildTraffic() {
  const bodyGeo = mergeParts([
    placedBox(3.5, 0.56, 1.62, 0, 0.61, 0),
    placedBox(1.5, 0.12, 1.24, -0.15, 1.42, 0)
  ]);
  const glassGeo = placedBox(1.78, 0.52, 1.38, -0.15, 1.12, 0);
  const darkGeo = mergeParts([
    placedBox(0.14, 0.24, 1.66, 1.76, 0.46, 0),
    placedBox(0.14, 0.24, 1.66, -1.76, 0.46, 0),
    placedCylinder(0.33, 0.33, 0.22, 8, 1.12, 0.34, 0.8, Math.PI / 2),
    placedCylinder(0.33, 0.33, 0.22, 8, 1.12, 0.34, -0.8, Math.PI / 2),
    placedCylinder(0.33, 0.33, 0.22, 8, -1.12, 0.34, 0.8, Math.PI / 2),
    placedCylinder(0.33, 0.33, 0.22, 8, -1.12, 0.34, -0.8, Math.PI / 2)
  ]);
  const headGeo = mergeParts([
    placedBox(0.06, 0.15, 0.3, 1.77, 0.72, 0.5),
    placedBox(0.06, 0.15, 0.3, 1.77, 0.72, -0.5)
  ]);
  const tailGeo = mergeParts([
    placedBox(0.06, 0.13, 0.3, -1.77, 0.72, 0.5),
    placedBox(0.06, 0.13, 0.3, -1.77, 0.72, -0.5)
  ]);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 0.46, metalness: 0.26, flatShading: true, envMapIntensity: 0.25
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: '#25272a', roughness: 0.7, metalness: 0.22, flatShading: true
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#6f93a3', roughness: 0.24, metalness: 0.32, flatShading: true
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: '#fff1c9', emissive: '#ffd28a', emissiveIntensity: 1.1, roughness: 0.4, flatShading: true
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#d84535', emissive: '#c82b20', emissiveIntensity: 0.85, roughness: 0.45, flatShading: true
  });

  CITY_LIFE.cars = CAR_DEFS.map((def) => ({ ...def, loop: CAR_LOOPS[def.loop] }));
  const count = CITY_LIFE.cars.length;
  const specs = [
    { geo: bodyGeo, mat: bodyMat, colors: true },
    { geo: darkGeo, mat: darkMat },
    { geo: glassGeo, mat: glassMat },
    { geo: headGeo, mat: headMat },
    { geo: tailGeo, mat: tailMat }
  ];
  for (const spec of specs) {
    const mesh = new THREE.InstancedMesh(spec.geo, spec.mat, count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    mesh.name = 'city-cars';
    if (spec.colors) {
      const color = new THREE.Color();
      CITY_LIFE.cars.forEach((car, i) => {
        color.set(CITY.cars[car.color % CITY.cars.length].color);
        mesh.setColorAt(i, color);
      });
      mesh.instanceColor.needsUpdate = true;
    }
    CITY_LIFE.group.add(mesh);
    CITY_LIFE.carMeshes.push(mesh);
  }
}

function buildWalkers() {
  const bodyGeo = mergeParts([
    placedBox(0.42, 0.62, 0.26, 0, 0.98, 0),
    placedBox(0.12, 0.46, 0.14, 0.28, 1.02, 0),
    placedBox(0.12, 0.46, 0.14, -0.28, 1.02, 0),
    placedBox(0.16, 0.62, 0.16, 0.105, 0.31, 0),
    placedBox(0.16, 0.62, 0.16, -0.105, 0.31, 0)
  ]);
  const headGeo = new THREE.SphereGeometry(0.155, 8, 6);
  headGeo.translate(0, 1.44, 0);
  const hairGeo = placedBox(0.3, 0.1, 0.3, 0, 1.56, 0);

  const whiteMat = new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 0.9, metalness: 0.0, flatShading: true
  });
  CITY_LIFE.walkers = WALKER_DEFS.map((def) => ({ ...def, loop: WALK_LOOP }));
  const count = CITY_LIFE.walkers.length;
  const specs = [
    { geo: bodyGeo, key: 'color' },
    { geo: headGeo, key: 'skin' },
    { geo: hairGeo, key: 'hair' }
  ];
  for (const spec of specs) {
    const mesh = new THREE.InstancedMesh(spec.geo, whiteMat, count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    mesh.name = 'city-walkers';
    const color = new THREE.Color();
    CITY_LIFE.walkers.forEach((walker, i) => {
      color.set(walker[spec.key]);
      mesh.setColorAt(i, color);
    });
    mesh.instanceColor.needsUpdate = true;
    CITY_LIFE.group.add(mesh);
    CITY_LIFE.walkerMeshes.push(mesh);
  }
}

function ensureCityLife() {
  if (CITY_LIFE.group) return;
  CITY_LIFE.group = new THREE.Group();
  CITY_LIFE.group.name = 'city-life';
  world.add(CITY_LIFE.group);
  buildTraffic();
  buildWalkers();
  updateCityLife(0);
}

function updateCityLife(dt) {
  if (!CITY_LIFE.group) return;
  CITY_LIFE.time += dt;
  const t = CITY_LIFE.time;
  const dummy = CITY_LIFE.dummy;
  const pose = CITY_LIFE.pose;

  for (let i = 0; i < CITY_LIFE.cars.length; i++) {
    const car = CITY_LIFE.cars[i];
    const loop = car.loop;
    const s = (car.offset * loop.len + car.speed * t) % loop.len;
    sampleRoundedRect(loop, loop.dir > 0 ? s : -s, pose);
    const dx = pose.dx * loop.dir;
    const dz = pose.dz * loop.dir;
    dummy.position.set(pose.x, -0.02, pose.z);
    dummy.rotation.set(0, Math.atan2(-dz, dx), 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    for (const mesh of CITY_LIFE.carMeshes) mesh.setMatrixAt(i, dummy.matrix);
  }
  for (const mesh of CITY_LIFE.carMeshes) mesh.instanceMatrix.needsUpdate = true;

  for (let i = 0; i < CITY_LIFE.walkers.length; i++) {
    const walker = CITY_LIFE.walkers[i];
    const loop = walker.loop;
    const s = (walker.offset * loop.len + walker.speed * t) % loop.len;
    sampleRoundedRect(loop, walker.dir > 0 ? s : -s, pose);
    const dx = pose.dx * walker.dir;
    const dz = pose.dz * walker.dir;
    const bob = Math.abs(Math.sin(t * walker.speed * 4.6 + walker.offset * 18)) * 0.035;
    dummy.position.set(pose.x, -0.018 + bob, pose.z);
    dummy.rotation.set(0, Math.atan2(dx, dz), 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    for (const mesh of CITY_LIFE.walkerMeshes) mesh.setMatrixAt(i, dummy.matrix);
  }
  for (const mesh of CITY_LIFE.walkerMeshes) mesh.instanceMatrix.needsUpdate = true;
}

export { buildOutdoors, ensureCityLife, updateCityLife };
