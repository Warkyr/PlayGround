// render3d/enemies.js — low-poly monster families for the 3D battle arena
import * as THREE from '../vendor/three.module.js';
import {
  box, cyl, sphere, cone, group, mat, shade, contactShadow,
} from './util.js';
import { createCharacter, updateCharacterRig } from './characters.js';

const HUMANOIDS = new Set(['bandit', 'guard', 'jailer', 'champion', 'darkknight', 'dorian']);

function quadruped(id, accent) {
  const g = group();
  const fur = id === 'icewolf' ? '#b8d4e4' : id === 'hound' ? '#5e4452' : '#8a8a96';
  const fur2 = shade(fur, -0.22);
  const eye = id === 'icewolf' ? '#8ae6ff' : id === 'hound' ? '#ff6a7a' : '#ffd27a';
  const body = box(9, 9, 20, fur);
  body.position.y = 13;
  g.add(body);
  const back = box(7, 3, 17, fur2);
  back.position.y = 18;
  g.add(back);
  const head = box(8, 7.4, 8, fur);
  head.position.set(0, 18, 11);
  g.add(head);
  const snout = box(4.4, 3.2, 5.5, fur2);
  snout.position.set(0, 16.2, 17);
  g.add(snout);
  const nose = box(1.6, 1.2, 1.2, '#2a1a1a');
  nose.position.set(0, 16.6, 20);
  g.add(nose);
  for (const sx of [-1, 1]) {
    const ear = cone(1.8, 4.6, fur2, {}, 4);
    ear.position.set(sx * 2.6, 23.2, 10);
    g.add(ear);
    const pupil = box(1.4, 1.4, 0.8, eye, { emissive: eye, emissiveIntensity: 1.4 });
    pupil.position.set(sx * 2, 19.4, 15.1);
    g.add(pupil);
  }
  const legs = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = box(2.6, 10, 2.6, fur2);
    leg.position.set(sx * 3.2, 5, sz * 6.4);
    g.add(leg);
    legs.push(leg);
  }
  const tail = cone(2.2, 10, fur2, {}, 5);
  tail.rotation.x = -1.15;
  tail.position.set(0, 16, -11);
  g.add(tail);
  g.add(contactShadow(8, 12));
  g.userData.rig = { kind: 'quadruped', legs, head, tail, body, baseY: 0 };
  g.userData.height = 27;
  return g;
}

function golem(id, accent) {
  const g = group();
  const stone = id === 'sentinel' ? '#7a8a88' : '#9a8468';
  const stone2 = shade(stone, -0.22);
  const glow = accent || (id === 'sentinel' ? '#7fe0d0' : '#c9a44c');
  for (const sx of [-1, 1]) {
    const leg = box(6, 13, 7, stone2);
    leg.position.set(sx * 4.6, 6.5, 0);
    g.add(leg);
    const arm = box(6, 17, 7, stone);
    arm.position.set(sx * 12, 23, 0);
    arm.rotation.z = sx * 0.12;
    g.add(arm);
    const fist = box(7.4, 6, 7.4, stone2);
    fist.position.set(sx * 13, 14, 0);
    g.add(fist);
  }
  const body = box(17, 17, 11, stone);
  body.position.y = 26;
  g.add(body);
  const core = sphere(3.2, glow, { emissive: glow, emissiveIntensity: 2.4, roughness: 0.3 }, 8, 6);
  core.position.set(0, 27, 6);
  g.add(core);
  const head = box(8, 7, 8, stone2);
  head.position.y = 39;
  g.add(head);
  const eye = box(4.6, 1.8, 1, glow, { emissive: glow, emissiveIntensity: 2.2 });
  eye.position.set(0, 40, 4.4);
  g.add(eye);
  for (let i = 0; i < 4; i++) {
    const shard = new THREE.Mesh(new THREE.DodecahedronGeometry(1.8, 0), mat(i % 2 ? glow : stone2));
    shard.position.set((i - 1.5) * 4, 18 + (i % 2) * 4, 5);
    g.add(shard);
  }
  g.add(contactShadow(12, 8));
  g.userData.rig = { kind: 'golem', core, head, baseY: 0 };
  g.userData.height = 45;
  return g;
}

function wraith(id, accent) {
  const g = group();
  const robe = id === 'emberwraith' ? '#5a2a22' : '#2e2544';
  const robe2 = shade(robe, 0.2);
  const glow = accent || (id === 'emberwraith' ? '#ff8a4a' : '#b795e8');
  const body = cone(8.5, 25, robe, { transparent: true, opacity: 0.92 }, 7);
  body.position.y = 14;
  g.add(body);
  const shoulders = sphere(7, robe2, { flatShading: false }, 7, 5);
  shoulders.scale.set(1.15, 0.5, 1);
  shoulders.position.y = 24;
  g.add(shoulders);
  const hood = sphere(6, robe2, { flatShading: false }, 7, 5);
  hood.scale.set(1, 1.15, 1);
  hood.position.y = 29;
  g.add(hood);
  const face = sphere(3.8, '#0a0810', { flatShading: false }, 6, 4);
  face.position.set(0, 28.6, 4.8);
  g.add(face);
  for (const sx of [-1, 1]) {
    const eye = box(1.4, 1.8, 0.8, glow, { emissive: glow, emissiveIntensity: 2.6 });
    eye.position.set(sx * 1.5, 29, 7);
    g.add(eye);
    const arm = box(2.2, 9, 2.2, robe);
    arm.position.set(sx * 7, 20, 2);
    arm.rotation.z = sx * 0.5;
    g.add(arm);
  }
  const wisp = sphere(10, glow, { emissive: glow, emissiveIntensity: 2, transparent: true, opacity: 0.18, depthWrite: false }, 8, 6);
  wisp.position.y = 16;
  g.add(wisp);
  g.userData.rig = { kind: 'wraith', body, hood, wisp, baseY: 3 };
  g.userData.height = 37;
  return g;
}

function slime(accent) {
  const g = group();
  const col = accent || '#7ddba0';
  const body = sphere(10, col, { flatShading: false, roughness: 0.35 }, 10, 8);
  body.scale.set(1.1, 0.78, 1.1);
  body.position.y = 9;
  g.add(body);
  for (const sx of [-1, 1]) {
    const eye = sphere(1.9, '#0a1010', { flatShading: false }, 6, 4);
    eye.position.set(sx * 3.4, 12, 8.4);
    g.add(eye);
    const glint = sphere(0.65, '#ffffff', { flatShading: false }, 5, 3);
    glint.position.set(sx * 3.4 + 0.4, 12.5, 9.9);
    g.add(glint);
  }
  const mouth = box(3.4, 0.8, 0.8, '#0a1010');
  mouth.position.set(0, 8.6, 9.2);
  g.add(mouth);
  g.add(contactShadow(9, 5));
  g.userData.rig = { kind: 'slime', body, baseY: 0 };
  g.userData.height = 18;
  return g;
}

function arauto(accent) {
  const g = group();
  const skin = '#5a2418';
  const armor = '#2e1a18';
  const glow = accent || '#ff7a3a';
  for (const sx of [-1, 1]) {
    const leg = box(5, 12, 5, armor);
    leg.position.set(sx * 5, 6, 0);
    g.add(leg);
    const wing = box(3, 18, 14, '#4a1a1a', { side: THREE.DoubleSide });
    wing.position.set(sx * 12, 30, -4);
    wing.rotation.z = sx * 0.4;
    wing.rotation.y = sx * 0.35;
    g.add(wing);
    const horn = cone(2, 8, '#e8c0a0', {}, 5);
    horn.position.set(sx * 4.2, 49, 1);
    horn.rotation.z = sx * -0.35;
    g.add(horn);
  }
  const body = box(15, 17, 9, skin);
  body.position.y = 24;
  g.add(body);
  const armorPlate = box(16, 8, 10, armor);
  armorPlate.position.y = 25;
  g.add(armorPlate);
  const head = box(9, 8, 9, skin);
  head.position.y = 39;
  g.add(head);
  const face = box(6, 2, 1, glow, { emissive: glow, emissiveIntensity: 2.2 });
  face.position.set(0, 39, 4.8);
  g.add(face);
  for (const sx of [-1, 1]) {
    const eye = box(1.6, 2.2, 0.8, '#ffe6a0', { emissive: '#ffe6a0', emissiveIntensity: 3 });
    eye.position.set(sx * 2.2, 40.2, 5.1);
    g.add(eye);
    const arm = box(4, 16, 4, skin);
    arm.position.set(sx * 10, 26, 0);
    arm.rotation.z = sx * 0.18;
    g.add(arm);
  }
  const halo = new THREE.Mesh(new THREE.TorusGeometry(8, 0.7, 6, 18), mat(glow, { emissive: glow, emissiveIntensity: 3 }));
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 46;
  g.add(halo);
  g.add(contactShadow(12, 8));
  g.userData.rig = { kind: 'arauto', body, head, halo, baseY: 0 };
  g.userData.height = 53;
  return g;
}

export function createEnemyModel(id, accent = '#c9a44c') {
  if (HUMANOIDS.has(id)) {
    const root = createCharacter(id);
    root.userData.height = 29.5;
    root.userData.rig.kind = 'humanoid';
    return root;
  }
  switch (id) {
    case 'wolf': case 'icewolf': case 'hound':
      return quadruped(id, accent);
    case 'golem': case 'sentinel':
      return golem(id, accent);
    case 'wraith': case 'emberwraith':
      return wraith(id, accent);
    case 'arauto':
      return arauto(accent);
    case 'slime':
      return slime(accent);
    default:
      return quadruped('wolf', accent);
  }
}

export function updateEnemyModel(root, opts = {}) {
  const rig = root?.userData?.rig;
  if (!rig) return;
  const { time = 0, anim = null, dead = false, idleSeed = 0 } = opts;
  const t = anim ? Math.min(1, Math.max(0, anim.t / (anim.dur || 0.4))) : 0;
  const p = Math.sin(t * Math.PI);

  if (rig.kind === 'humanoid') {
    updateCharacterRig(rig, { time, anim, dead, idleSeed, battle: true });
    if (anim?.kind === 'attack') root.rotation.x = 0.08 * p;
    return;
  }

  root.rotation.x = 0;
  if (rig.kind === 'quadruped') {
    root.position.y = Math.sin(time * 2 + idleSeed) * 0.3;
    rig.head.rotation.x = anim?.kind === 'attack' ? -0.5 * p : 0;
    rig.tail.rotation.z = Math.sin(time * 3 + idleSeed) * 0.22;
    for (let i = 0; i < rig.legs.length; i++) {
      rig.legs[i].rotation.x = anim?.kind === 'attack'
        ? (i < 2 ? -0.8 : 0.5) * p
        : Math.sin(time * 1.4 + i) * 0.04;
    }
    if (anim?.kind === 'attack') root.position.z = p * 3;
  } else if (rig.kind === 'golem') {
    root.position.y = Math.sin(time * 1.2 + idleSeed) * 0.25;
    rig.core.material.emissiveIntensity = 1.8 + Math.sin(time * 3) * 0.6;
    if (anim?.kind === 'attack') root.rotation.x = 0.12 * p;
    rig.head.rotation.z = Math.sin(time * 0.8) * 0.04;
  } else if (rig.kind === 'wraith') {
    root.position.y = 2 + Math.sin(time * 1.7 + idleSeed) * 1.2;
    rig.body.rotation.z = Math.sin(time * 1.1 + idleSeed) * 0.05;
    rig.wisp.material.opacity = 0.12 + Math.sin(time * 2.2) * 0.05;
    if (anim?.kind === 'attack') root.position.z = p * 4;
  } else if (rig.kind === 'slime') {
    const bounce = Math.max(0, Math.sin(time * 2.2 + idleSeed));
    rig.body.scale.y = 0.78 + bounce * 0.12;
    rig.body.scale.x = 1.1 - bounce * 0.05;
    rig.body.position.y = 9 + bounce * 2;
    if (anim?.kind === 'attack') root.position.z = p * 3;
  } else if (rig.kind === 'arauto') {
    root.position.y = Math.sin(time * 1.5 + idleSeed) * 0.4;
    rig.halo.rotation.z = time * 0.9;
    rig.head.rotation.y = Math.sin(time * 0.9) * 0.08;
    if (anim?.kind === 'attack') root.position.z = p * 5;
  }

  if (dead) {
    root.rotation.z = -1.25;
    root.position.y = -3;
  }
}
