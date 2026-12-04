// render3d/title.js — painted 3D title diorama behind the menu
import * as THREE from '../vendor/three.module.js';
import { createCharacter, updateCharacterRig } from './characters.js';
import { createProp } from './props.js';
import { box, cone, cyl, sphere, group, canvasTexture, hash, shade, billboard } from './util.js';

let scene, camera, root, time = 0;
let embers = null, emberData = null;
let aurora = [];
let hero = null, heroRig = null;
let built = false;

function skyTexture() {
  return canvasTexture(8, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#050816');
    grd.addColorStop(0.35, '#10203e');
    grd.addColorStop(0.58, '#3a2a48');
    grd.addColorStop(0.72, '#a24a3a');
    grd.addColorStop(0.82, '#e08a4a');
    grd.addColorStop(1, '#2a1a14');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  }, { nearest: false });
}

function starField() {
  const count = 380;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = hash(i, 1) * Math.PI * 2;
    const r = 900 + hash(i, 2) * 300;
    const y = 160 + hash(i, 3) * 700;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = Math.sin(a) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: '#ffe9c0', size: 3.2, transparent: true, opacity: 0.9, depthWrite: false, sizeAttenuation: true });
  return new THREE.Points(geo, m);
}

function auroraRibbon(i, color) {
  const w = 700 + i * 120;
  const h = 180;
  const geo = new THREE.PlaneGeometry(w, h, 24, 1);
  const pos = geo.attributes.position;
  for (let v = 0; v < pos.count; v++) {
    const x = pos.getX(v);
    pos.setY(v, pos.getY(v) + Math.sin(x * 0.01 + i) * 26);
  }
  pos.needsUpdate = true;
  const tex = canvasTexture(256, 64, (g) => {
    const grd = g.createLinearGradient(0, 0, 256, 0);
    grd.addColorStop(0, 'rgba(0,0,0,0)');
    grd.addColorStop(0.5, color);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 64);
  }, { nearest: false });
  const m = new THREE.MeshBasicMaterial({
    map: tex, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
  const meshObj = new THREE.Mesh(geo, m);
  meshObj.position.set(0, 430 + i * 55, -900 - i * 120);
  meshObj.rotation.x = -0.12;
  return meshObj;
}

function build() {
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#1a1424', 700, 2200);
  camera = new THREE.PerspectiveCamera(40, 1, 0.1, 4000);
  root = group();
  scene.add(root);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(2400, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  root.add(sky);
  root.add(starField());

  // Low moon above the ridge with a soft additive halo.
  const moonDisc = new THREE.Mesh(
    new THREE.SphereGeometry(58, 18, 12),
    new THREE.MeshBasicMaterial({ color: '#f6ecd2', fog: false }),
  );
  moonDisc.position.set(-720, 560, -1280);
  root.add(moonDisc);
  const halo = billboard(560, 560, '#ffffff', {
    map: canvasTexture(128, 128, (g, w, h) => {
      const grd = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
      grd.addColorStop(0, 'rgba(255,244,214,.85)');
      grd.addColorStop(0.28, 'rgba(255,232,180,.3)');
      grd.addColorStop(1, 'rgba(255,220,160,0)');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
    }, { nearest: false }),
    opacity: 0.55, additive: true, depthWrite: false, fog: false,
  });
  halo.position.copy(moonDisc.position);
  halo.position.z += 30;
  root.add(halo);

  aurora = [auroraRibbon(0, '#6ae8c8'), auroraRibbon(1, '#8a9aff'), auroraRibbon(2, '#e88ad8')];
  aurora.forEach((a) => root.add(a));

  root.add(new THREE.HemisphereLight(0x8a9ad0, 0x1a1410, 1.7));
  const moon = new THREE.DirectionalLight(0x9ab8ff, 2.4);
  moon.position.set(-300, 600, -500);
  root.add(moon);
  const warm = new THREE.DirectionalLight(0xff9a5a, 1.6);
  warm.position.set(420, 180, 340);
  root.add(warm);
  const heroFill = new THREE.DirectionalLight(0xffd8b0, 1.05);
  heroFill.position.set(-220, 280, 700);
  root.add(heroFill);

  // Island plateau.
  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(520, 380, 90, 9),
    new THREE.MeshStandardMaterial({ color: '#2a2420', roughness: 1, flatShading: true }),
  );
  island.position.y = -46;
  root.add(island);
  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(500, 500, 8, 9),
    new THREE.MeshStandardMaterial({ color: '#3a4a32', roughness: 1 }),
  );
  top.position.y = 0;
  root.add(top);

  // Distant mountains.
  for (let i = 0; i < 9; i++) {
    const a = -0.9 + i * 0.24;
    const r = 620 + hash(i, 4) * 160;
    const h = 220 + hash(i, 5) * 260;
    const m = cone(120 + hash(i, 6) * 90, h, i % 2 ? '#2a3448' : '#202a3c', {}, 5);
    m.position.set(Math.cos(a) * r, h / 2 - 30, Math.sin(a) * r - 240);
    m.rotation.y = hash(i, 7) * Math.PI;
    root.add(m);
    if (i % 2 === 0) {
      const cap = cone(52, h * 0.24, '#c8d4e4', {}, 5);
      cap.position.set(m.position.x, h - 30 - h * 0.12 + 3, m.position.z);
      root.add(cap);
    }
  }

  // Castle silhouette on the right.
  const castle = group(280, 0, -300);
  const stone = '#5a4a56';
  const stone2 = '#3e3240';
  for (const [x, z, w, h] of [[0, 0, 70, 170], [-80, 30, 56, 120], [80, 20, 60, 140]]) {
    const tower = box(w, h, w, stone);
    tower.position.set(x, h / 2, z);
    castle.add(tower);
    const roof = cone(w * 0.72, 60, '#4a2434', {}, 4);
    roof.position.set(x, h + 30, z);
    roof.rotation.y = Math.PI / 4;
    castle.add(roof);
  }
  const wall = box(260, 80, 24, stone2);
  wall.position.set(0, 40, 40);
  castle.add(wall);
  for (let i = 0; i < 5; i++) {
    const win = box(7, 13, 2, '#ffb060', { emissive: '#ff8a3a', emissiveIntensity: 2.4 });
    win.position.set(-70 + i * 35, 70 + (i % 2) * 30, 53);
    castle.add(win);
  }
  const banner = box(18, 54, 1.5, '#8a2a3a');
  banner.position.set(0, 118, 54);
  castle.add(banner);
  root.add(castle);

  // Foreground pine silhouettes and a cliff.
  for (let i = 0; i < 16; i++) {
    const angle = -1.1 + (i / 15) * 2.2;
    const r = 300 + hash(i, 8) * 90;
    const tree = createProp({ t: 'pine', x: 0, y: 0 }, 'night');
    tree.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r + 140);
    tree.scale.setScalar(1.4 + hash(i, 9) * 0.8);
    root.add(tree);
  }
  // Trees on the left frame the hero against the empty slope.
  for (const [x, z, s, kind] of [[-560, 150, 2.3, 'pine'], [-640, 60, 1.8, 'pine'], [-470, 60, 1.5, 'deadtree']]) {
    const tree = createProp({ t: kind, x: 0, y: 0 }, 'night');
    tree.position.set(x, 0, z);
    tree.scale.setScalar(s);
    root.add(tree);
  }

  // Hero on the cliff edge, framed in the left margin so the menu stays clear.
  hero = createCharacter('kael');
  hero.scale.setScalar(2.5);
  hero.position.set(-238, 6, 196);
  hero.rotation.y = 0.42;
  const heroShadow = new THREE.Mesh(
    new THREE.CircleGeometry(18, 16),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.3, depthWrite: false }),
  );
  heroShadow.rotation.x = -Math.PI / 2;
  heroShadow.position.y = -1.8;
  hero.add(heroShadow);
  heroRig = hero.userData.rig;
  root.add(hero);

  // A small outcrop and scattered stones anchor him to the plateau.
  const ledge = new THREE.Mesh(
    new THREE.DodecahedronGeometry(46, 0),
    new THREE.MeshStandardMaterial({ color: '#3a3430', roughness: 1, flatShading: true }),
  );
  ledge.scale.set(1.5, 0.42, 1.1);
  ledge.position.set(-238, -6, 196);
  root.add(ledge);
  const heroLight = new THREE.PointLight('#ffb060', 260, 320, 2);
  heroLight.position.set(-210, 60, 250);
  root.add(heroLight);
  for (let i = 0; i < 5; i++) {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(10 + hash(i, 31) * 14, 0),
      new THREE.MeshStandardMaterial({ color: i % 2 ? '#453c34' : '#2e2a26', roughness: 1, flatShading: true }),
    );
    rock.position.set(-360 + hash(i, 32) * 190, 4, 230 + hash(i, 33) * 90);
    rock.rotation.set(hash(i, 34) * 2, hash(i, 35) * 2, 0);
    root.add(rock);
  }

  // Embers drifting up from the valley.
  const count = 260;
  const positions = new Float32Array(count * 3);
  emberData = [];
  for (let i = 0; i < count; i++) {
    const x = (hash(i, 11) - 0.5) * 1200;
    const y = hash(i, 12) * 500;
    const z = (hash(i, 13) - 0.5) * 900 + 100;
    positions[i * 3] = x; positions[i * 3 + 1] = y; positions[i * 3 + 2] = z;
    emberData.push({ x, y, z, speed: 8 + hash(i, 14) * 22, phase: hash(i, 15) * 6.28 });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  embers = new THREE.Points(geo, new THREE.PointsMaterial({
    color: '#ffb060', size: 3, transparent: true, opacity: 0.85,
    depthWrite: false, sizeAttenuation: true, blending: THREE.AdditiveBlending,
  }));
  root.add(embers);

  built = true;
}

export function resizeTitle(w, h) {
  if (camera) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
}

export function renderTitle3D(renderer, dt = 0.016) {
  if (!built) build();
  time += dt;
  const w = renderer.domElement.width;
  const h = renderer.domElement.height;
  if (camera.aspect !== w / h) { camera.aspect = w / h; camera.updateProjectionMatrix(); }

  const orbit = Math.sin(time * 0.08) * 0.16;
  camera.position.set(Math.sin(orbit) * 230, 196 + Math.sin(time * 0.11) * 10, 700 + Math.cos(orbit) * 20);
  camera.lookAt(0, 120, -140);

  aurora.forEach((a, i) => {
    a.material.opacity = 0.11 + Math.sin(time * 0.4 + i * 1.7) * 0.05;
    a.position.y = 430 + i * 55 + Math.sin(time * 0.25 + i) * 12;
  });
  if (heroRig) updateCharacterRig(heroRig, { time, moving: false, idleSeed: 2.4 });

  if (embers && emberData) {
    const pos = embers.geometry.attributes.position;
    for (let i = 0; i < emberData.length; i++) {
      const e = emberData[i];
      e.y += e.speed * dt;
      e.x += Math.sin(time * 0.7 + e.phase) * dt * 6;
      if (e.y > 540) { e.y = 0; e.x = (hash(i, 11) - 0.5) * 1200; }
      pos.array[i * 3] = e.x;
      pos.array[i * 3 + 1] = e.y;
      pos.array[i * 3 + 2] = e.z;
    }
    pos.needsUpdate = true;
  }

  renderer.render(scene, camera);
}
