// render3d/world.js — the explorable 3D world
// The handcrafted tile map becomes a real place: ground texture on a floor
// plane, carved dungeon walls, low-poly buildings and trees, and animated
// voxel versions of every character. Movement/collision still use the grid.
import * as THREE from '../vendor/three.module.js';
import { THEMES } from '../art/tiles/themes.js';
import { playerPixel, npcPresent, chestPresent } from '../game/core.js';
import { createProp, createChest } from './props.js';
import { createCharacter, updateCharacterRig } from './characters.js';
import {
  TILE, group, canvasTexture, contactShadow, mat, hash, billboard, disposeScene,
  coneGeo, sphereGeo, cylGeo, shade,
} from './util.js';

const CAM_OFFSET = new THREE.Vector3(0, 186, 236);
const LOOK_LIFT = new THREE.Vector3(0, 9, -22);

let scene, camera, root;
let built = { mapId: null, ground: null };
let player = null;
let playerPhase = 0;
let playerRot = 0;
let npcs = [];
let chests = [];
let flames = [];
let lights = [];
let smoke = [];
let waterMat = null;
let sparkles = null;
let sparkleBase = null;
let ambient = null;
let ambientData = null;
let camTarget = new THREE.Vector3();
let camStart = true;
let worldTime = 0;

const SKY = {
  village: ['#7fb4dc', '#cde2ea', '#c6d6c4'],
  forest: ['#3e6a5a', '#7aa588', '#7a9a80'],
  night: ['#080e22', '#1b2840', '#1a2438'],
  snow: ['#7a9ac0', '#d8e8f4', '#d0dce8'],
  prison: ['#140c0a', '#2a1a12', '#1e140e'],
  shrine: ['#08141a', '#143a38', '#1a2e2c'],
  temple: ['#5a7aa0', '#e8d0a8', '#c8b890'],
  castle: ['#140812', '#2a1220', '#241018'],
  interior: ['#120c08', '#241a12', '#1a120c'],
};

function skyTexture(themeName) {
  const cols = SKY[themeName] || SKY.village;
  return canvasTexture(8, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, cols[0]);
    grd.addColorStop(0.62, cols[1]);
    grd.addColorStop(1, cols[2]);
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    // A soft sun/moon band sells the painted sky without a texture download.
    const sun = g.createRadialGradient(w / 2, h * 0.58, 0, w / 2, h * 0.58, h * 0.22);
    sun.addColorStop(0, themeName === 'night' ? 'rgba(220,230,255,.55)' : 'rgba(255,240,190,.5)');
    sun.addColorStop(1, 'rgba(255,240,190,0)');
    g.fillStyle = sun; g.fillRect(0, 0, w, h);
  }, { nearest: false });
}

function createScene(themeName) {
  scene = new THREE.Scene();
  const cols = SKY[themeName] || SKY.village;
  scene.fog = new THREE.Fog(cols[2], 620, 1500);
  camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 3000);
  root = new THREE.Group();
  scene.add(root);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1900, 20, 12),
    new THREE.MeshBasicMaterial({ map: skyTexture(themeName), side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  sky.position.y = 300;
  root.add(sky);

  const darkWorld = ['night', 'castle', 'prison', 'shrine'].includes(themeName);
  const hemi = new THREE.HemisphereLight(
    darkWorld ? 0x6a78a0 : 0xffe8c4,
    themeName === 'night' ? 0x181422 : 0x2e3a24,
    darkWorld ? 1.35 : 1.45,
  );
  root.add(hemi);
  const sun = new THREE.DirectionalLight(
    themeName === 'night' ? 0x9ab0ff : darkWorld ? 0xffb070 : 0xffd9a0,
    darkWorld ? 1.7 : 1.95,
  );
  sun.position.set(-380, 640, 420);
  root.add(sun);
  const fill = new THREE.DirectionalLight(0x88a0c0, 0.45);
  fill.position.set(420, 280, -380);
  root.add(fill);
  if (darkWorld) {
    // A gentle front fill keeps the hero and interactables legible in the
    // gloomier rooms without flattening the mood.
    const front = new THREE.DirectionalLight(0xffb888, 0.6);
    front.position.set(120, 300, 600);
    root.add(front);
  }
}

function apronTexture(th) {
  const tex = canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = th.grass; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1100; i++) {
      const x = hash(i, 21) * w;
      const y = hash(i, 22) * h;
      g.fillStyle = i % 5 === 0 ? th.grass2 : i % 9 === 0 ? th.grassDark : shade(th.grass, (hash(i, 23) - 0.5) * 0.1);
      g.fillRect(x, y, 2, 2);
    }
    for (let i = 0; i < 160; i++) {
      g.fillStyle = th.blade || th.grass2;
      g.fillRect(hash(i, 24) * w, hash(i, 25) * h, 1, 3);
    }
  }, { nearest: false });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function addGroundMap(st) {
  const map = st.currentMap;
  const th = THEMES[map.theme] || THEMES.village;
  const w = map.w * TILE;
  const h = map.h * TILE;

  // Ground stays pixel-perfect: the original hand-painted tile sheet is used
  // as the albedo of a real floor plane.
  const tex = new THREE.CanvasTexture(st.groundCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.96, metalness: 0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(w / 2, 0, h / 2);
  root.add(floor);

  // Outer terrain is textured grass rather than a flat colour so the edge of
  // the playable map reads as a field continuing into the distance instead of a
  // hard seam.
  const apronTex = apronTexture(th);
  apronTex.repeat.set((w + 2600) / 64, (h + 2600) / 64);
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 2600, h + 2600),
    new THREE.MeshStandardMaterial({ map: apronTex, roughness: 1 }),
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(w / 2, -0.55, h / 2);
  root.add(apron);
  // The slab sits exactly under the map footprint and just below the apron, so
  // it gives the ground thickness without its top face poking out as a dark rim
  // around the playable area.
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(w, 14, h),
    new THREE.MeshStandardMaterial({ color: th.grass, roughness: 1 }),
  );
  slab.position.set(w / 2, -7.7, h / 2);
  root.add(slab);

  addWalls(map, th);
  addWater(map, th);
  addOuterForest(map, th);

  for (const p of map.props) {
    if (p.hidden) continue;
    const model = createProp(p, map.theme);
    root.add(model);
    model.traverse((o) => {
      if (o.userData?.flame) flames.push(o.userData.flame);
      if (o.userData?.smoke) {
        o.userData.top = o.position.y + 34;
        o.userData.bottom = o.position.y;
        smoke.push(o);
      }
    });
    if (model.userData.light) lights.push(makeLight(model, model.userData.light));
    if (model.userData.portal) flames.push({ portal: true, mesh: model });
  }

  for (const c of map.chests) {
    if (!chestPresent(c)) continue;
    const model = createChest(c.x, c.y, !!st.game.chests[c.id]);
    model.position.set(c.x * TILE + 8, 0, (c.y + 1) * TILE);
    root.add(model);
    chests.push({ id: c.id, model, lid: model.userData.lidPivot, open: !!st.game.chests[c.id] });
  }

  npcs = [];
  for (const n of map.npcs) {
    if (!npcPresent(n)) continue;
    const model = createCharacter(n.sprite);
    model.position.set(n.x * TILE + 8, 0, (n.y + 1) * TILE);
    model.rotation.y = dirAngle(n.dir);
    model.add(contactShadow(7.5, 5));
    root.add(model);
    npcs.push({ npc: n, model, rig: model.userData.rig, seed: n.x * 0.7 + n.y * 0.3 });
  }

  player = createCharacter('kael');
  player.add(contactShadow(8, 5.5));
  root.add(player);
  playerPhase = 0;
  playerRot = 0;

  if (st.ambientType) addAmbient(st.ambientType, map);
}

function makeLight(model, spec) {
  const light = new THREE.PointLight(spec.color, spec.intensity ?? 16, spec.distance ?? 80, 1.6);
  light.position.set(spec.x || 0, spec.y || 20, 0);
  model.add(light);
  return { light, base: spec.intensity ?? 16, seed: Math.random() * 10 };
}

function addWalls(map, th) {
  const cells = [];
  const wallH = map.theme === 'interior' ? 28 : map.theme === 'prison' ? 24 : 19;
  for (let y = 0; y < map.h; y++) {
    const row = map.ground[y] || '';
    for (let x = 0; x < map.w; x++) {
      if (row[x] === '#') cells.push([x, y]);
    }
  }
  if (!cells.length) return;
  // The row nearest the camera is cut down to a curb. Otherwise it hides the
  // doorway and the hero every time the party stands at the south entrance.
  const tall = cells.filter(([, y]) => y < map.h - 2);
  const near = cells.filter(([, y]) => y >= map.h - 2);
  const m4 = new THREE.Matrix4();

  if (tall.length) {
    const geo = new THREE.BoxGeometry(TILE, wallH, TILE);
    const material = new THREE.MeshStandardMaterial({ color: th.stone, roughness: 0.95, metalness: 0 });
    const inst = new THREE.InstancedMesh(geo, material, tall.length);
    tall.forEach(([x, y], i) => {
      m4.makeTranslation(x * TILE + 8, wallH / 2, y * TILE + 8);
      inst.setMatrixAt(i, m4);
    });
    inst.instanceMatrix.needsUpdate = true;
    root.add(inst);

    // Slightly darker cap strip reads as masonry under the directional light.
    const capGeo = new THREE.BoxGeometry(TILE + 0.6, 1.6, TILE + 0.6);
    const capMat = new THREE.MeshStandardMaterial({ color: th.stone2, roughness: 0.95 });
    const caps = new THREE.InstancedMesh(capGeo, capMat, tall.length);
    tall.forEach(([x, y], i) => {
      m4.makeTranslation(x * TILE + 8, wallH + 0.6, y * TILE + 8);
      caps.setMatrixAt(i, m4);
    });
    caps.instanceMatrix.needsUpdate = true;
    root.add(caps);

    // Baseboard highlights the wall/floor seam so interiors read as rooms.
    if (map.theme === 'interior' || map.theme === 'prison') {
      const baseGeo = new THREE.BoxGeometry(TILE + 0.2, 3.2, TILE + 0.2);
      const baseMat = new THREE.MeshStandardMaterial({ color: th.wood2, roughness: 0.95 });
      const bases = new THREE.InstancedMesh(baseGeo, baseMat, tall.length);
      tall.forEach(([x, y], i) => {
        m4.makeTranslation(x * TILE + 8, 1.6, y * TILE + 8);
        bases.setMatrixAt(i, m4);
      });
      bases.instanceMatrix.needsUpdate = true;
      root.add(bases);
    }
  }

  if (near.length) {
    const geo = new THREE.BoxGeometry(TILE, 4, TILE);
    const material = new THREE.MeshStandardMaterial({ color: th.stone2, roughness: 0.95 });
    const inst = new THREE.InstancedMesh(geo, material, near.length);
    near.forEach(([x, y], i) => {
      m4.makeTranslation(x * TILE + 8, 2, y * TILE + 8);
      inst.setMatrixAt(i, m4);
    });
    inst.instanceMatrix.needsUpdate = true;
    root.add(inst);
  }
}

let water = null;
function addWater(map, th) {  const cells = [];
  for (let y = 0; y < map.h; y++) {
    const row = map.ground[y] || '';
    for (let x = 0; x < map.w; x++) {
      if (row[x] === '~' || row[x] === 'i') cells.push([x, y]);
    }
  }
  if (!cells.length) return;
  waterMat = new THREE.MeshStandardMaterial({
    color: th.water, emissive: th.water2, emissiveIntensity: 0.28,
    transparent: true, opacity: 0.5, roughness: 0.15, metalness: 0.35,
    depthWrite: false, side: THREE.DoubleSide,
  });
  const geo = new THREE.PlaneGeometry(TILE - 0.6, TILE - 0.6);
  water = new THREE.InstancedMesh(geo, waterMat, cells.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  const scale = new THREE.Vector3(1, 1, 1);
  cells.forEach(([x, y], i) => {
    m4.compose(new THREE.Vector3(x * TILE + 8, 0.16, y * TILE + 8), q, scale);
    water.setMatrixAt(i, m4);
  });
  water.instanceMatrix.needsUpdate = true;
  root.add(water);

  sparkleBase = [];
  const positions = new Float32Array(cells.length * 9);
  for (let i = 0; i < cells.length * 3; i++) {
    const [x, y] = cells[i % cells.length];
    const px = x * TILE + 4 + hash(i, 1) * 8;
    const pz = y * TILE + 4 + hash(i, 2) * 8;
    sparkleBase.push({ x: px, z: pz, phase: hash(i, 3) * Math.PI * 2 });
    positions[i * 3] = px; positions[i * 3 + 1] = 0.5; positions[i * 3 + 2] = pz;
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const sm = new THREE.PointsMaterial({
    color: th.waterLight, size: 1.7, transparent: true, opacity: 0.8,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  });
  sparkles = new THREE.Points(sg, sm);
  root.add(sparkles);
}

function addOuterForest(map, th) {
  // A ring of low-detail trees just beyond the playable bounds hides the bare
  // terrain apron at the map edges and frames the view with a real horizon.
  if (!['village', 'forest', 'snow', 'night'].includes(map.theme)) return;
  const w = map.w * TILE, h = map.h * TILE;
  const snowy = map.theme === 'snow';
  const pines = [], crowns = [];
  const add = (x, z) => {
    const s = 0.8 + hash(x * 0.37, z * 0.53) * 0.9;
    (hash(x, z) > 0.45 ? pines : crowns).push({ x, z, s });
  };
  for (let x = -34; x < w + 34; x += 24) {
    // North edge only: the south edge sits behind the camera at the spawn.
    add(x + (hash(x, 1) - 0.5) * 14, -20 - hash(x, 2) * 62);
    add(x + (hash(x, 3) - 0.5) * 14, -14 - hash(x, 4) * 44);
  }
  for (let z = 8; z < h - 8; z += 24) {
    add(-20 - hash(z, 5) * 62, z + (hash(z, 6) - 0.5) * 14);
    add(w + 20 + hash(z, 7) * 62, z + (hash(z, 8) - 0.5) * 14);
  }
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();

  if (pines.length) {
    const geo = coneGeo(1, 1, 6);
    const meshP = new THREE.InstancedMesh(geo, mat(snowy ? '#c8d8e0' : '#3d6a3a', { fog: true }), pines.length);
    pines.forEach((p, i) => {
      const height = (46 + hash(p.x, p.z) * 34) * p.s;
      const radius = 13 * p.s;
      v.set(p.x, height * 0.5, p.z);
      sc.set(radius, height, radius);
      m4.compose(v, q, sc);
      meshP.setMatrixAt(i, m4);
    });
    meshP.instanceMatrix.needsUpdate = true;
    root.add(meshP);
  }
  if (crowns.length) {
    const geo = sphereGeo(1, 6, 4);
    const meshC = new THREE.InstancedMesh(geo, mat(snowy ? '#e6f0f6' : th.grassDark, { fog: true, flatShading: false }), crowns.length);
    crowns.forEach((p, i) => {
      const r = (15 + hash(p.x, p.z) * 9) * p.s;
      v.set(p.x, r * 0.9, p.z);
      sc.set(r, r * 0.92, r);
      m4.compose(v, q, sc);
      meshC.setMatrixAt(i, m4);
    });
    meshC.instanceMatrix.needsUpdate = true;
    root.add(meshC);
  }
}

function addAmbient(type, map) {
  const count = type === 'snow' ? 420 : 260;
  const positions = new Float32Array(count * 3);
  ambientData = [];
  const w = map.w * TILE;
  const h = map.h * TILE;
  for (let i = 0; i < count; i++) {
    const x = hash(i, 11) * (w + 200) - 100;
    const z = hash(i, 12) * (h + 200) - 100;
    const y = hash(i, 13) * 210 + 6;
    positions[i * 3] = x; positions[i * 3 + 1] = y; positions[i * 3 + 2] = z;
    ambientData.push({ x, y, z, speed: 8 + hash(i, 14) * 18, phase: hash(i, 15) * 6.28 });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const conf = {
    snow: { color: '#eaf6ff', size: 2.1, additive: false, opacity: 0.8 },
    embers: { color: '#ffae5a', size: 2.3, additive: true, opacity: 0.9 },
    fireflies: { color: '#c8ffb0', size: 2.2, additive: true, opacity: 0.85 },
    leaves: { color: '#c8b46a', size: 2.1, additive: false, opacity: 0.7 },
    dust: { color: '#e8dcc0', size: 1.3, additive: false, opacity: 0.35 },
  }[type] || { color: '#e8dcc0', size: 1.3, additive: false, opacity: 0.35 };
  const material = new THREE.PointsMaterial({
    color: conf.color, size: conf.size, transparent: true, opacity: conf.opacity,
    depthWrite: false, sizeAttenuation: true,
    blending: conf.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  ambient = new THREE.Points(geo, material);
  ambient.userData.type = type;
  root.add(ambient);
}

function dirAngle(dir) {
  return dir === 'up' ? Math.PI : dir === 'left' ? -Math.PI / 2 : dir === 'right' ? Math.PI / 2 : 0;
}

function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

function updateWorld(st, dt) {
  const map = st.currentMap;
  const pp = playerPixel();
  if (player) {
    const targetX = pp.x;
    const targetZ = pp.y;
    player.position.x += (targetX - player.position.x) * Math.min(1, dt * 28);
    player.position.z += (targetZ - player.position.z) * Math.min(1, dt * 28);
    const moving = st.player.moving || st.player.walkHold > 0;
    playerPhase += dt * (moving ? 13 : 0);
    if (!moving) playerPhase += dt * 1.2;
    playerRot = lerpAngle(playerRot, dirAngle(st.player.dir), Math.min(1, dt * 18));
    player.rotation.y = playerRot;
    updateCharacterRig(player.userData.rig, {
      time: worldTime, moving, walkPhase: playerPhase, idleSeed: 1.7,
    });
  }

  for (const entry of npcs) {
    const { npc, model, rig, seed } = entry;
    const tx = npc.x * TILE + 8;
    const tz = (npc.y + 1) * TILE;
    model.position.x += (tx - model.position.x) * Math.min(1, dt * 10);
    model.position.z += (tz - model.position.z) * Math.min(1, dt * 10);
    model.rotation.y = lerpAngle(model.rotation.y, dirAngle(npc.dir), Math.min(1, dt * 6));
    updateCharacterRig(rig, { time: worldTime, moving: false, idleSeed: seed });
  }

  for (const c of chests) {
    const isOpen = !!st.game.chests[c.id];
    if (isOpen !== c.open) {
      c.open = isOpen;
      c.lid.rotation.x = isOpen ? -1.15 : 0;
    }
  }

  for (const f of flames) {
    if (f.portal) {
      f.mesh.rotation.y = worldTime * 0.5;
      continue;
    }
    f.outer.scale.y = 0.85 + Math.sin(worldTime * 9 + f.base) * 0.15;
    f.inner.scale.y = 0.9 + Math.sin(worldTime * 12 + f.base * 2) * 0.2;
    f.outer.rotation.y = worldTime * 2;
  }
  for (const l of lights) {
    l.light.intensity = l.base * (0.82 + Math.sin(worldTime * 7 + l.seed) * 0.18);
  }
  for (const s of smoke) {
    s.position.y += dt * 1.5;
    if (s.position.y > s.userData.top) s.position.y = s.userData.bottom;
  }

  if (waterMat) {
    waterMat.opacity = 0.44 + Math.sin(worldTime * 1.4) * 0.05;
    waterMat.emissiveIntensity = 0.24 + Math.sin(worldTime * 2.1) * 0.08;
  }
  if (sparkles && sparkleBase) {
    const pos = sparkles.geometry.attributes.position;
    for (let i = 0; i < sparkleBase.length; i++) {
      const b = sparkleBase[i];
      pos.array[i * 3] = b.x + Math.sin(worldTime * 1.1 + b.phase) * 1.3;
      pos.array[i * 3 + 1] = 0.55 + Math.sin(worldTime * 2.2 + b.phase) * 0.4;
      pos.array[i * 3 + 2] = b.z + Math.cos(worldTime * 0.9 + b.phase) * 1.1;
    }
    pos.needsUpdate = true;
  }

  if (ambient && ambientData) {
    const type = ambient.userData.type;
    const pos = ambient.geometry.attributes.position;
    const w = map.w * TILE;
    const h = map.h * TILE;
    for (let i = 0; i < ambientData.length; i++) {
      const a = ambientData[i];
      if (type === 'snow') {
        a.y -= a.speed * dt;
        a.x += Math.sin(worldTime * 0.7 + a.phase) * dt * 4;
        if (a.y < 0) { a.y = 210; a.x = hash(i, 11) * (w + 200) - 100; }
      } else if (type === 'embers') {
        a.y += a.speed * dt;
        a.x += Math.sin(worldTime * 1.4 + a.phase) * dt * 5;
        if (a.y > 215) { a.y = 0; a.x = hash(i, 11) * (w + 200) - 100; }
      } else if (type === 'fireflies') {
        a.x += Math.sin(worldTime * 0.5 + a.phase) * dt * 6;
        a.y += Math.cos(worldTime * 0.4 + a.phase * 2) * dt * 4;
        a.z += Math.cos(worldTime * 0.45 + a.phase) * dt * 5;
      } else if (type === 'leaves') {
        a.x += dt * (7 + Math.sin(a.phase) * 3);
        a.y -= dt * 5;
        a.z += Math.sin(worldTime + a.phase) * dt * 4;
        if (a.x > w + 120) a.x = -120;
        if (a.y < 0) a.y = 200;
      } else {
        a.x += Math.sin(worldTime * 0.3 + a.phase) * dt * 2;
        a.y += Math.cos(worldTime * 0.25 + a.phase) * dt * 2;
      }
      pos.array[i * 3] = a.x;
      pos.array[i * 3 + 1] = a.y;
      pos.array[i * 3 + 2] = a.z;
    }
    pos.needsUpdate = true;
  }

  if (camera) {
    // Follow the hero smoothly. The clamp is deliberately loose: the textured
    // apron and outer forest already fill the space beyond the map, so letting
    // the camera travel a little past the boundary keeps the hero framed in the
    // lower third instead of being clipped at the south edge.
    const w = map.w * TILE;
    const h = map.h * TILE;
    const padX = 48;
    const padZ = 48;
    let tx = pp.x;
    let tz = pp.y - 12;
    tx = w <= padX * 2 ? w / 2 : Math.max(-padX, Math.min(w + padX, tx));
    tz = h <= padZ * 2 ? h / 2 : Math.max(-padZ, Math.min(h + padZ, tz));
    if (camStart) { camTarget.set(tx, 0, tz); camStart = false; }
    else camTarget.lerp(new THREE.Vector3(tx, 0, tz), Math.min(1, dt * 6));
    const angle = 0.0028;
    const bob = Math.sin(worldTime * 0.5) * 1.5;
    camera.position.set(
      camTarget.x + CAM_OFFSET.x,
      camTarget.y + CAM_OFFSET.y + bob,
      camTarget.z + CAM_OFFSET.z,
    );
    camera.lookAt(camTarget.x + LOOK_LIFT.x, camTarget.y + LOOK_LIFT.y, camTarget.z + LOOK_LIFT.z);
    camera.rotation.z += Math.sin(worldTime * 0.2) * angle;
  }

  worldTime += dt;
}

export function worldDebug() {
  if (!camera || !player) return null;
  const p = new THREE.Vector3(player.position.x, player.position.y + 10, player.position.z).project(camera);
  return {
    cam: camera.position.toArray(), target: camTarget.toArray(),
    player: player.position.toArray(),
    screen: [(p.x * 0.5 + 0.5) * window.innerWidth, (-p.y * 0.5 + 0.5) * window.innerHeight],
  };
}

export function resizeWorld(w, h) {
  if (camera) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
}

export function renderWorld3D(renderer, st) {
  const map = st.currentMap;
  if (!map || !st.groundCanvas) return;
  if (built.mapId !== map.id || built.ground !== st.groundCanvas) {
    built = { mapId: map.id, ground: st.groundCanvas };
    // A fresh scene per map keeps sky, fog and lights in sync with the theme.
    if (scene) disposeScene(scene);
    createScene(map.theme);
    player = null; npcs = []; chests = []; flames = []; lights = []; smoke = [];
    waterMat = null; sparkles = null; sparkleBase = null; ambient = null; ambientData = null;
    camStart = true;
    addGroundMap(st);
  }
  const aspect = renderer.domElement.width / Math.max(1, renderer.domElement.height);
  if (camera.aspect !== aspect) { camera.aspect = aspect; camera.updateProjectionMatrix(); }
  updateWorld(st, st.frameDt || 0.016);
  renderer.render(scene, camera);
}
