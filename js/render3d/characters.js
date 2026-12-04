// render3d/characters.js — chibi voxel heroes, NPCs and humanoid enemies
// The 2D cast palette is the single source of truth: every 3D model is dressed
// with the same colours as its portrait and world sprite, so the art direction
// survives the jump from sprites to real geometry.
import * as THREE from '../vendor/three.module.js';
import { HUMANS } from '../art/characters/palette.js';
import { box, cyl, sphere, group, mat, shade } from './util.js';

function limb(w, h, d, color, px, py, pz) {
  const m = box(w, h, d, color);
  m.position.set(px || 0, py || 0, pz || 0);
  return m;
}

function addHair(head, def) {
  const style = def.hairStyle || 'short';
  const hair = def.hair || '#5a3520';
  const hair2 = def.hair2 || shade(hair, -0.2);
  if (style === 'bald') {
    if (def.beard) {
      const b = box(7, 4.2, 2.6, def.beard);
      b.position.set(0, -3.7, 3.7);
      head.add(b);
    }
    return;
  }
  if (style === 'helmet') {
    const helm = box(10, 4.4, 10, def.trim || '#9aa3b5');
    helm.position.set(0, 4.2, 0);
    head.add(helm);
    const nose = box(1.4, 4.4, 2, shade(def.trim || '#9aa3b5', -0.15));
    nose.position.set(0, 1.8, 4.9);
    head.add(nose);
    if (def.plume) {
      const plume = box(2.2, 5.5, 5.5, def.plume);
      plume.position.set(0, 7.2, -1);
      head.add(plume);
    }
    return;
  }
  if (style === 'hood') {
    const hood = box(10.5, 8, 10.5, def.top2 || hair2);
    hood.position.set(0, 1.2, -0.6);
    head.add(hood);
    const rim = box(10.8, 1.3, 2.2, def.trim || hair);
    rim.position.set(0, 2.8, 4.4);
    head.add(rim);
    return;
  }
  if (style === 'long') {
    const cap = box(9.4, 3.4, 9.4, hair);
    cap.position.set(0, 4.3, 0);
    head.add(cap);
    const back = box(9, 10, 2.4, hair2);
    back.position.set(0, -1.8, -4.6);
    head.add(back);
    const sideL = box(1.8, 8, 2.4, hair);
    sideL.position.set(-4.4, -0.5, -1.6);
    head.add(sideL);
    const sideR = sideL.clone();
    sideR.position.x = 4.4;
    head.add(sideR);
    return;
  }
  if (style === 'ponytail') {
    const cap = box(9.4, 3, 9.4, hair);
    cap.position.set(0, 4.2, 0);
    head.add(cap);
    const tail = box(2.6, 8, 2.6, hair2);
    tail.position.set(0, -1, -5.4);
    tail.rotation.x = -0.25;
    head.add(tail);
    return;
  }
  if (style === 'spiky') {
    for (let i = 0; i < 5; i++) {
      const s = box(2.2, 3.8, 2.2, i % 2 ? hair : hair2);
      s.position.set((i - 2) * 2.1, 4.6, (i % 3 - 1) * 1.8);
      s.rotation.z = (i - 2) * 0.16;
      head.add(s);
    }
    return;
  }
  if (style === 'bandana') {
    const cap = box(9.2, 2.6, 9.2, hair);
    cap.position.set(0, 4, 0);
    head.add(cap);
    const band = box(9.8, 1.6, 9.8, def.trim || '#8a2a2a');
    band.position.set(0, 2.7, 0);
    head.add(band);
    const knot = box(2.2, 1.8, 2, def.trim || '#8a2a2a');
    knot.position.set(0, 2.5, -5.2);
    head.add(knot);
    return;
  }
  const cap = box(9.3, 3, 9.3, hair);
  cap.position.set(0, 4.2, 0);
  head.add(cap);
  const fringe = box(9.3, 1.5, 1.2, hair2);
  fringe.position.set(0, 3.1, 4.55);
  head.add(fringe);
  if (def.beard) {
    const b = box(6.4, 4, 2.4, def.beard);
    b.position.set(0, -3.4, 3.9);
    head.add(b);
  }
}

function addWeapon(arm, def) {
  const w = def.weapon;
  if (!w || w === 'none') return;
  if (w === 'sword') {
    const grip = cyl(0.8, 0.8, 4.4, '#4a3220', {}, 5);
    grip.position.set(0, -7.8, 1.2);
    arm.add(grip);
    const guard = box(5.5, 0.9, 1.5, def.trim || '#e0b45e');
    guard.position.set(0, -5.4, 1.2);
    arm.add(guard);
    const blade = box(1.6, 14, 0.9, shade(def.accent || '#e7c77b', 0.28), { metalness: 0.55, roughness: 0.35 });
    blade.position.set(0, 1.8, 1.2);
    arm.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.2, 4), mat(shade(def.accent || '#e7c77b', 0.4), { metalness: 0.55, roughness: 0.35 }));
    tip.position.set(0, 10.3, 1.2);
    arm.add(tip);
    return;
  }
  if (w === 'staff') {
    const rod = cyl(0.75, 0.75, 24, '#6a4828', {}, 5);
    rod.position.set(0, 0, 1.6);
    arm.add(rod);
    const orb = sphere(2.2, def.orb || def.accent || '#b795e8', { emissive: def.orb || def.accent || '#b795e8', emissiveIntensity: 1.5, roughness: 0.3 });
    orb.position.set(0, 11.5, 1.6);
    arm.add(orb);
    return;
  }
  if (w === 'spear') {
    const rod = cyl(0.7, 0.7, 28, '#7a5a38', {}, 5);
    rod.position.set(0, 1, 1.6);
    arm.add(rod);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.5, 5, 4), mat('#c8d0dc', { metalness: 0.6, roughness: 0.3 }));
    tip.position.set(0, 16.8, 1.6);
    arm.add(tip);
    return;
  }
  if (w === 'axe') {
    const rod = cyl(0.8, 0.8, 20, '#6a4828', {}, 5);
    rod.position.set(0, -1, 1.6);
    arm.add(rod);
    const head = box(6, 5, 1.8, '#b8bcc4', { metalness: 0.45, roughness: 0.45 });
    head.position.set(2.4, 8, 1.6);
    arm.add(head);
    return;
  }
  if (w === 'club') {
    const rod = cyl(1.2, 2.4, 18, '#6a4828', {}, 6);
    rod.position.set(0, -1, 1.6);
    arm.add(rod);
    const knob = sphere(2.6, '#7a5a38');
    knob.position.set(0, 8.5, 1.6);
    arm.add(knob);
  }
}

export function createCharacter(spriteId = 'kael') {
  const def = HUMANS[spriteId] || HUMANS.villager1;
  const root = group();
  const visual = group();
  root.add(visual);

  const skin = def.skin || '#f0c090';
  const top = def.top || '#7a6a4a';
  const top2 = def.top2 || shade(top, -0.2);
  const pants = def.pants || '#3a3a44';
  const boots = def.boots || '#222';
  const trim = def.trim || '#c9a44c';

  // Legs pivot at the hip; the mesh hangs below the pivot so a rotation reads
  // as a real step instead of a sliding block.
  const legL = new THREE.Group();
  legL.position.set(-2.5, 9.2, 0);
  const legMeshL = limb(3.4, 9.2, 3.6, pants, 0, -4.5, 0);
  const bootL = limb(3.8, 2.2, 4.6, boots, 0, -9.1, 0.5);
  legL.add(legMeshL, bootL);
  visual.add(legL);
  const legR = legL.clone();
  legR.position.x = 2.5;
  legR.children[1].position.x = 0;
  visual.add(legR);

  // Skirt / coat tail keeps the silhouette of robed characters readable.
  if (def.skirt) {
    const skirt = limb(9.6, 5.4, 7.4, def.skirt, 0, 9.8, 0);
    visual.add(skirt);
  }

  const torso = limb(9, 10, 5.8, top, 0, 15, 0);
  visual.add(torso);
  const chest = limb(6.6, 5, 1, top2, 0, 16.2, 3.05);
  visual.add(chest);
  const belt = limb(9.2, 1.5, 6.1, trim, 0, 10.6, 0);
  visual.add(belt);

  if (def.cape) {
    const cape = limb(8.4, 13, 1.1, def.cape, 0, 13.5, -3.5);
    cape.rotation.x = 0.08;
    visual.add(cape);
  }

  const armL = new THREE.Group();
  armL.position.set(-5.6, 18.8, 0);
  armL.add(limb(2.8, 9, 2.8, top2, 0, -4, 0));
  armL.add(limb(2.6, 2, 2.6, skin, 0, -8.6, 0));
  visual.add(armL);
  const armR = new THREE.Group();
  armR.position.set(5.6, 18.8, 0);
  armR.add(limb(2.8, 9, 2.8, top2, 0, -4, 0));
  armR.add(limb(2.6, 2, 2.6, skin, 0, -8.6, 0));
  addWeapon(armR, def);
  visual.add(armR);

  const head = new THREE.Group();
  head.position.set(0, 23.4, 0);
  head.add(limb(8.4, 8.4, 8.4, skin, 0, 0, 0));
  // Small, gem-like eyes keep the chibi face expressive without turning into
  // a blindfold at gameplay distance.
  head.add(limb(1.5, 1.7, 0.7, def.eye || '#241610', -1.9, 0.7, 4.25));
  head.add(limb(1.5, 1.7, 0.7, def.eye || '#241610', 1.9, 0.7, 4.25));
  head.add(limb(1.9, 2, 1.1, skin, 0, -0.3, 4.35));
  head.add(limb(2.2, 0.55, 0.6, shade(skin, -0.28), 0, -2, 4.28));
  addHair(head, def);
  visual.add(head);

  // Chibi proportions: the head is deliberately oversized against the body.
  const rig = { root, visual, legL, legR, armL, armR, head, weapon: armR, phase: 0 };
  root.userData.rig = rig;
  root.userData.character = spriteId;
  return root;
}

export function characterHeight() { return 29.5; }

// Drive the rig from gameplay data. All motion is intentionally small and
// quantised; the 3D version keeps the same restrained cadence as the sprites.
export function updateCharacterRig(rig, opts = {}) {
  if (!rig) return;
  const {
    time = 0, moving = false, walkPhase = 0, anim = null,
    dead = false, celebrate = null, idleSeed = 0, battle = false,
  } = opts;

  const step = moving ? Math.sin(walkPhase) * 0.62 : 0;
  rig.legL.rotation.x = step;
  rig.legR.rotation.x = -step;
  rig.armL.rotation.x = -step * 0.55;
  rig.armR.rotation.x = step * 0.55;
  rig.armL.rotation.z = 0;
  rig.armR.rotation.z = 0;
  rig.visual.rotation.z = 0;
  rig.visual.rotation.x = 0;
  rig.visual.position.y = moving ? Math.abs(Math.sin(walkPhase)) * 0.5 : Math.sin(time * 2.1 + idleSeed) * 0.35;
  rig.head.rotation.y = moving ? Math.sin(walkPhase * 0.5) * 0.05 : 0;

  if (anim) {
    const t = Math.min(1, Math.max(0, anim.t / (anim.dur || 0.4)));
    const p = Math.sin(t * Math.PI);
    if (anim.kind === 'attack') {
      rig.visual.rotation.x = p * 0.18;
      rig.armR.rotation.x = -1.7 * p;
      rig.armR.rotation.z = -0.4 * p;
      rig.armL.rotation.x = 0.7 * p;
    } else if (anim.kind === 'cast') {
      rig.armL.rotation.x = -1.9 * p;
      rig.armR.rotation.x = -1.9 * p;
      rig.armL.rotation.z = 0.25 * p;
      rig.armR.rotation.z = -0.25 * p;
      rig.visual.position.y += p * 1.6;
    }
  }

  if (celebrate != null) {
    const hop = Math.max(0, Math.sin(time * 7 + celebrate * 7));
    rig.visual.position.y += hop * 4;
    rig.armL.rotation.z = 0.5 + hop * 0.9;
    rig.armR.rotation.z = -0.5 - hop * 0.9;
  }

  if (dead) {
    rig.visual.rotation.z = -1.35;
    rig.visual.position.y = -2.5;
  }

  if (battle) rig.visual.position.y += 0.2;
}
