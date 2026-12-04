// render3d/battle.js — cinematic 3D battle arena
// Actors are placed by un-projecting their existing screen anchors onto the
// arena floor, so the DOM command cards, 2D hit effects and HP plates keep the
// exact positions they had in the sprite renderer while the fight itself is 3D.
import * as THREE from '../vendor/three.module.js';
import { THEMES } from '../art/tiles/themes.js';
import { createCharacter, updateCharacterRig } from './characters.js';
import { createEnemyModel, updateEnemyModel } from './enemies.js';
import { createProp } from './props.js';
import {
  canvasTexture, contactShadow, hash, mat, shade, disposeScene,
  coneGeo, sphereGeo,
} from './util.js';

const CAM = { y: 162, z: 268, lookY: 32 };
const ARENA_BG = {
  village: ['#b8d8ea', '#f0d6a0', '#4f8a43'],
  forest: ['#5a8a72', '#a8c890', '#32613a'],
  night: ['#080e22', '#28304a', '#1a2430'],
  snow: ['#8aa8c8', '#e8f4ff', '#c8d8e8'],
  prison: ['#160c08', '#4a2a18', '#2a1c12'],
  shrine: ['#08161a', '#1e4a48', '#183028'],
  temple: ['#6a86aa', '#f0d8a8', '#8a7a54'],
  castle: ['#160812', '#4a1a2e', '#2a1018'],
  interior: ['#1a120c', '#3a2a1c', '#241a12'],
};

let scene, camera, root, builtKey = null;
let actors = new Map();
let hoverRing, turnMarker, castRing;
let ambient = null, ambientData = null, ambientType = 'dust';
let camShake = { x: 0, y: 0 };
let introZ = 0;
let arenaTime = 0;
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const raycaster = new THREE.Raycaster();

function skyTexture(cols) {
  return canvasTexture(8, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, cols[0]);
    grd.addColorStop(0.55, cols[1]);
    grd.addColorStop(1, cols[2]);
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  }, { nearest: false });
}

function buildFloor(themeName, th) {
  const cols = ARENA_BG[themeName] || ARENA_BG.village;
  const tex = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = th.grassDark || th.grass; g.fillRect(0, 0, w, h);
    // Mottled ground with pixel-sized speckles.
    for (let i = 0; i < 5200; i++) {
      const x = hash(i, 1) * w;
      const y = hash(i, 2) * h;
      g.fillStyle = i % 3 === 0 ? th.grass : i % 5 === 0 ? shade(th.grassDark, -0.18) : shade(th.grassDark, i % 2 ? 0.06 : -0.06);
      g.fillRect(x, y, 3, 3);
    }
    const cx = w / 2, cy = h / 2;
    const ring = g.createRadialGradient(cx, cy, w * 0.18, cx, cy, w * 0.46);
    ring.addColorStop(0, 'rgba(0,0,0,0)');
    ring.addColorStop(0.72, 'rgba(0,0,0,0)');
    ring.addColorStop(0.8, hexA(th.accent, 0.14));
    ring.addColorStop(1, 'rgba(0,0,0,.24)');
    g.fillStyle = ring; g.fillRect(0, 0, w, h);
  }, { nearest: false });
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(1900, 1900),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.94, metalness: 0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  root.add(floor);

  // Twin rings mark the fighting ground without overpowering the actors.
  for (const [r0, r1, op] of [[148, 154, 0.2], [212, 216, 0.1]]) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r0, r1, 64),
      new THREE.MeshBasicMaterial({
        color: th.accent, transparent: true, opacity: op, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.35;
    root.add(ring);
  }
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function addArenaDressing(themeName, th) {
  const forest = ['village', 'forest', 'snow', 'temple'].includes(themeName);
  const dungeon = !forest;
  if (forest) {
    // Distant treeline: instanced silhouettes fill the horizon behind the
    // hand-placed ring so the arena sits inside a forest instead of a void.
    const snowy = themeName === 'snow';
    const cones = [];
    const crowns = [];
    for (let i = 0; i < 84; i++) {
      const a = (i / 84) * Math.PI * 2 + (hash(i, 41) - 0.5) * 0.12;
      const r = 470 + hash(i, 42) * 430;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r - 110;
      const s = 1.5 + hash(i, 43) * 2.1;
      (hash(i, 44) > 0.5 ? cones : crowns).push({ x, z, s });
    }
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    if (cones.length) {
      const inst = new THREE.InstancedMesh(
        coneGeo(1, 1, 5),
        mat(snowy ? '#b8ccd8' : th.grassDark, { fog: true }),
        cones.length,
      );
      cones.forEach((p, i) => {
        const height = (54 + hash(p.x, p.z) * 46) * p.s;
        const radius = 15 * p.s;
        v.set(p.x, height * 0.5, p.z);
        sc.set(radius, height, radius);
        m4.compose(v, q, sc);
        inst.setMatrixAt(i, m4);
      });
      inst.instanceMatrix.needsUpdate = true;
      root.add(inst);
    }
    if (crowns.length) {
      const inst = new THREE.InstancedMesh(
        sphereGeo(1, 6, 4),
        mat(snowy ? '#d8e6ee' : shade(th.grassDark, -0.06), { fog: true, flatShading: false }),
        crowns.length,
      );
      crowns.forEach((p, i) => {
        const r = (17 + hash(p.x, p.z) * 10) * p.s;
        v.set(p.x, r * 0.95, p.z);
        sc.set(r, r * 0.92, r);
        m4.compose(v, q, sc);
        inst.setMatrixAt(i, m4);
      });
      inst.instanceMatrix.needsUpdate = true;
      root.add(inst);
    }

    const kinds = themeName === 'snow' ? ['pineSnow', 'treeSnow'] : ['pine', 'tree'];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + (hash(i, 3) - 0.5) * 0.2;
      const r = 300 + hash(i, 4) * 190;
      const p = createProp({ t: kinds[i % 2], x: 0, y: 0 }, themeName);
      p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 90);
      p.rotation.y = hash(i, 5) * Math.PI * 2;
      const sc2 = 1 + hash(i, 6) * 0.7;
      p.scale.setScalar(sc2);
      root.add(p);
    }
    // A few rocks and bushes break the tree ring.
    for (let i = 0; i < 14; i++) {
      const a = hash(i, 8) * Math.PI * 2;
      const r = 230 + hash(i, 9) * 170;
      const p = createProp({ t: i % 3 === 0 ? 'rock' : 'bush', x: 0, y: 0 }, themeName);
      p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 60);
      p.scale.setScalar(1 + hash(i, 10) * 0.8);
      root.add(p);
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = 290 + hash(i, 11) * 120;
      const p = createProp({ t: 'pillar', x: 0, y: 0 }, themeName);
      p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 80);
      p.rotation.y = hash(i, 12) * Math.PI;
      root.add(p);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const r = 240;
      const p = createProp({ t: 'torch', x: 0, y: 0 }, themeName);
      p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 80);
      root.add(p);
      const light = new THREE.PointLight('#ff9a4a', 26, 260, 1.8);
      light.position.set(Math.cos(a) * r, 42, Math.sin(a) * r - 80);
      root.add(light);
    }
  }
}

function addAmbient(type) {
  ambientType = type;
  const count = type === 'snow' ? 320 : 180;
  const positions = new Float32Array(count * 3);
  ambientData = [];
  for (let i = 0; i < count; i++) {
    const x = (hash(i, 21) - 0.5) * 1100;
    const y = hash(i, 22) * 440;
    const z = (hash(i, 23) - 0.5) * 900 - 80;
    positions[i * 3] = x; positions[i * 3 + 1] = y; positions[i * 3 + 2] = z;
    ambientData.push({ x, y, z, speed: 12 + hash(i, 24) * 28, phase: hash(i, 25) * 6.28 });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const conf = type === 'snow'
    ? { color: '#e8f4ff', size: 2.6, opacity: 0.85, additive: false }
    : type === 'embers'
      ? { color: '#ff9a4a', size: 2.4, opacity: 0.9, additive: true }
      : { color: '#c8d0e0', size: 1.5, opacity: 0.35, additive: false };
  const m = new THREE.PointsMaterial({
    color: conf.color, size: conf.size, transparent: true, opacity: conf.opacity,
    depthWrite: false, sizeAttenuation: true,
    blending: conf.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  ambient = new THREE.Points(geo, m);
  ambient.userData.type = type;
  root.add(ambient);
}

function build(st) {
  const themeName = st.bg || 'forest';
  const th = THEMES[themeName] || THEMES.forest;
  const cols = ARENA_BG[themeName] || ARENA_BG.forest;
  if (scene) disposeScene(scene);
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(cols[2], 620, 1650);
  camera = new THREE.PerspectiveCamera(43, 1, 0.1, 3000);
  root = new THREE.Group();
  scene.add(root);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(2000, 20, 12),
    new THREE.MeshBasicMaterial({ map: skyTexture(cols), side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  sky.position.y = 350;
  root.add(sky);

  const darkTheme = ['night', 'castle', 'prison', 'shrine'].includes(themeName);
  root.add(new THREE.HemisphereLight(
    darkTheme ? 0x7a86b0 : 0xffe8c4,
    0x2a3020,
    darkTheme ? 1.7 : 1.5,
  ));
  const sun = new THREE.DirectionalLight(
    darkTheme ? 0xbcc8ff : 0xffdca8,
    darkTheme ? 1.9 : 2.0,
  );
  sun.position.set(-320, 640, 340);
  root.add(sun);
  const rim = new THREE.DirectionalLight(0x88a8d0, darkTheme ? 0.95 : 0.7);
  rim.position.set(380, 260, -300);
  root.add(rim);
  if (darkTheme) {
    // Dark arenas get a warm front fill so the fighters read against the
    // shadowed floor instead of dissolving into it.
    const fill = new THREE.DirectionalLight(0xffb27a, 1.15);
    fill.position.set(120, 300, 640);
    root.add(fill);
  }

  buildFloor(themeName, th);
  addArenaDressing(themeName, th);
  addAmbient(st.ambient || 'dust');

  hoverRing = new THREE.Mesh(
    new THREE.RingGeometry(18, 23, 40),
    new THREE.MeshBasicMaterial({
      color: '#ffe6a3', transparent: true, opacity: 0.85, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  hoverRing.rotation.x = -Math.PI / 2;
  hoverRing.position.y = 0.5;
  hoverRing.visible = false;
  root.add(hoverRing);

  castRing = new THREE.Mesh(
    new THREE.RingGeometry(14, 19, 32),
    new THREE.MeshBasicMaterial({
      color: '#8ad8ff', transparent: true, opacity: 0.7, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  castRing.rotation.x = -Math.PI / 2;
  castRing.position.y = 0.5;
  castRing.visible = false;
  root.add(castRing);

  // Turn marker: a floating chevron pointing down at the active actor, which
  // reads as "acting now" far better than a spinning gem.
  turnMarker = new THREE.Group();
  const mkMat = new THREE.MeshBasicMaterial({
    color: '#ffd98a', transparent: true, opacity: 0.95, depthWrite: false,
  });
  const mkGeo = new THREE.BoxGeometry(9, 2.4, 2.4);
  const barL = new THREE.Mesh(mkGeo, mkMat);
  barL.position.x = -3.5; barL.rotation.z = -0.62;
  const barR = new THREE.Mesh(mkGeo, mkMat);
  barR.position.x = 3.5; barR.rotation.z = 0.62;
  turnMarker.add(barL, barR);
  turnMarker.visible = false;
  root.add(turnMarker);

  actors = new Map();
  builtKey = `${themeName}|${st.enemies.map((e) => e.id).join(',')}|${st.allies.map((m) => m.sprite).join(',')}`;
  introZ = 60;
}

function screenToGround(sx, sy, w, h) {
  const ndc = new THREE.Vector2((sx / w) * 2 - 1, -(sy / h) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const p = new THREE.Vector3();
  raycaster.ray.intersectPlane(floorPlane, p);
  return p || new THREE.Vector3(0, 0, 0);
}

function makeActorModel(actor) {
  const model = actor.isEnemy
    ? createEnemyModel(actor.id, actor.accent)
    : createCharacter(actor.sprite);
  const natural = model.userData.height || 28;
  const targetH = actor.isEnemy
    ? Math.max(22, Math.min(76, (actor.drawH || 160) * 0.32))
    : 46;
  const scale = targetH / natural;
  model.scale.setScalar(scale);
  model.add(contactShadow(9 / scale * 0.9, 6.2 / scale));
  model.userData.rig.kind = model.userData.rig.kind || 'humanoid';
  root.add(model);
  return {
    model, rig: model.userData.rig, natural, scale, targetH,
    deadAt: null, baseScale: scale,
  };
}

function updateBattleScene(st, dt) {
  const w = st.w || window.innerWidth;
  const h = st.h || window.innerHeight;
  if (camera.aspect !== w / h) { camera.aspect = w / h; camera.updateProjectionMatrix(); }

  const shake = st.fx?.offset ? st.fx.offset() : { x: 0, y: 0 };
  const intro = Math.max(0, Math.min(1, st.introT / 0.6));
  const z = CAM.z + intro * 90;
  camera.position.set(shake.x * 0.08, CAM.y, z);
  camera.lookAt(0, CAM.lookY, -20);
  camera.updateMatrixWorld();

  // Width of world visible at the actor lines; used only for subtle framing.
  const all = [...st.enemies, ...st.allies];
  const alive = all.filter((a) => a.hp > 0 || a.isEnemy);
  for (const actor of alive) {
    let entry = actors.get(actor);
    if (!entry) {
      entry = makeActorModel(actor);
      actors.set(actor, entry);
    }
    const sx = actor.isEnemy ? actor.x : actor.bx;
    const sy = actor.isEnemy ? actor.y : actor.by;
    if (sx == null || sy == null) continue;
    const p = screenToGround(sx, sy, w, h);
    entry.model.position.x += (p.x - entry.model.position.x) * Math.min(1, dt * 20);
    entry.model.position.z += (p.z - entry.model.position.z) * Math.min(1, dt * 20);

    const bob = Math.sin(st.time * 2 + (actor.bobPhase || 0)) * 0.35;
    // Three-quarter stance: fighters still face each other, but the extra yaw
    // turns their faces toward the camera so expressions and weapons read.
    const face = actor.isEnemy ? -Math.PI / 2 + 0.42 : Math.PI / 2 - 0.42;
    entry.model.rotation.y = face;

    if (actor.isEnemy) {
      updateEnemyModel(entry.model, {
        time: st.time, anim: actor.anim, dead: actor.hp <= 0,
        idleSeed: actor.bobPhase || 0,
      });
      let dx = 0;
      if (actor.anim) {
        const pr = Math.sin(Math.min(1, actor.anim.t / actor.anim.dur) * Math.PI);
        dx = ((actor.anim.dx || -34) * 0.22) * pr;
      }
      if (actor.recoil) {
        const pr = Math.sin(Math.min(1, actor.recoil.t / actor.recoil.dur) * Math.PI);
        dx += actor.recoil.dir * actor.recoil.mag * pr * 0.22;
      }
      entry.model.position.x = p.x + dx;
      entry.model.position.y = bob;
      if (actor.hp <= 0) {
        entry.deadAt = entry.deadAt ?? st.time;
        const deadT = st.time - entry.deadAt;
        entry.model.rotation.z = Math.min(1.3, deadT * 2.2);
        entry.model.position.y = -Math.min(5, deadT * 3);
        if (deadT > 2.6) entry.model.visible = false;
      } else {
        entry.model.visible = true;
        entry.model.rotation.z = 0;
      }
    } else {
      updateCharacterRig(entry.rig, {
        time: st.time, anim: actor.anim, dead: actor.hp <= 0,
        celebrate: st.victoryT > 0 ? actor.celebrate : null,
        idleSeed: (actor.id || '').length,
        battle: true,
      });
      let dx = 0;
      if (actor.anim) {
        const pr = Math.sin(Math.min(1, actor.anim.t / actor.anim.dur) * Math.PI);
        dx = ((actor.anim.dx || 34) * 0.22) * pr;
      }
      if (actor.recoil) {
        const pr = Math.sin(Math.min(1, actor.recoil.t / actor.recoil.dur) * Math.PI);
        dx += actor.recoil.dir * actor.recoil.mag * pr * 0.2;
      }
      entry.model.position.x = p.x + dx;
      entry.model.position.y = bob;
      if (actor.hp <= 0) {
        entry.model.visible = true;
        entry.rig.visual.rotation.z = -1.35;
        entry.model.position.y = -2;
      }
    }

    // Project the top of the 3D model back to screen space so HP plates and
    // name tags sit on the actual body instead of the old sprite rectangle.
    if (actor.hp > 0) {
      const top = new THREE.Vector3(
        entry.model.position.x,
        entry.model.position.y + entry.targetH,
        entry.model.position.z,
      ).project(camera);
      actor.screenTopY = (-top.y * 0.5 + 0.5) * h;
      actor.screenCenterX = (top.x * 0.5 + 0.5) * w;
    } else {
      actor.screenTopY = null;
      actor.screenCenterX = null;
    }
  }

  // Target ring under the currently hovered actor.
  const hover = st.hoverTarget;
  if (hover) {
    const e = actors.get(hover);
    const sx = hover.isEnemy ? hover.x : hover.bx;
    const sy = hover.isEnemy ? hover.y : hover.by;
    if (e && sx != null && sy != null) {
      const p = screenToGround(sx, sy, w, h);
      hoverRing.visible = true;
      hoverRing.position.set(p.x, 0.6, p.z);
      const pulse = 1 + Math.sin(st.time * 6) * 0.12;
      hoverRing.scale.setScalar(pulse);
    } else hoverRing.visible = false;
  } else hoverRing.visible = false;

  // Casting ring under any caster.
  let caster = null;
  for (const a of all) if (a.anim?.kind === 'cast' && a.hp > 0) caster = a;
  if (caster) {
    const e = actors.get(caster);
    const sx = caster.isEnemy ? caster.x : caster.bx;
    const sy = caster.isEnemy ? caster.y : caster.by;
    if (e && sx != null && sy != null) {
      const p = screenToGround(sx, sy, w, h);
      castRing.visible = true;
      castRing.position.set(p.x, 0.55, p.z);
      const pr = Math.min(1, caster.anim.t / caster.anim.dur);
      castRing.scale.setScalar(1 + pr * 2.8);
      castRing.material.opacity = 0.8 * (1 - pr * 0.55);
    } else castRing.visible = false;
  } else castRing.visible = false;

  // Turn marker floats above the active actor.
  const current = st.current;
  if (current && current.hp > 0 && actors.get(current)) {
    const e = actors.get(current);
    turnMarker.visible = true;
    const base = e.model.position;
    const topY = e.targetH + 15 + Math.sin(st.time * 4) * 3;
    turnMarker.position.set(base.x, topY, base.z);
    const pulse = 0.85 + Math.sin(st.time * 4) * 0.12;
    turnMarker.scale.setScalar(pulse);
    turnMarker.rotation.y = 0;
  } else turnMarker.visible = false;

  if (ambient && ambientData) {
    const type = ambient.userData.type;
    const pos = ambient.geometry.attributes.position;
    for (let i = 0; i < ambientData.length; i++) {
      const a = ambientData[i];
      if (type === 'snow') {
        a.y -= a.speed * dt;
        a.x += Math.sin(arenaTime * 0.8 + a.phase) * dt * 4;
        if (a.y < 0) { a.y = 440; a.x = (hash(i, 21) - 0.5) * 1100; }
      } else if (type === 'embers') {
        a.y += a.speed * dt;
        a.x += Math.sin(arenaTime * 1.6 + a.phase) * dt * 5;
        if (a.y > 450) { a.y = 0; a.x = (hash(i, 21) - 0.5) * 1100; }
      } else {
        a.x += Math.sin(arenaTime * 0.4 + a.phase) * dt * 2;
        a.y += Math.cos(arenaTime * 0.3 + a.phase) * dt * 2;
      }
      pos.array[i * 3] = a.x;
      pos.array[i * 3 + 1] = a.y;
      pos.array[i * 3 + 2] = a.z;
    }
    pos.needsUpdate = true;
  }

  arenaTime += dt;
}

export function resizeBattle(w, h) {
  if (camera) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
}

export function renderBattle3D(renderer, st, dt) {
  if (!st) return;
  const key = `${st.bg}|${st.enemies.map((e) => e.id).join(',')}|${st.allies.map((m) => m.sprite).join(',')}`;
  if (builtKey !== key || !scene) build(st);
  updateBattleScene(st, dt);
  renderer.render(scene, camera);
}

export function clearBattle3D() {
  if (scene) {
    disposeScene(scene);
    scene = null; camera = null; root = null; actors = new Map(); builtKey = null;
  }
}
