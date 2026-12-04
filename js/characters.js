import * as THREE from 'three';
import { MAT, makeMat, addBox, addCyl, addSphere, addCone, mergeCharacterGroup } from './mesh.js';
import { pick, SHIRT_COLORS, PANTS_COLORS, SKIN_COLORS, HAIR_COLORS, UNIFORM_BY_ID } from './config.js';

let activeUniform = 'default';
function setActiveUniform(id) { activeUniform = id || 'default'; }

function makeCharacter(kind, opts = {}) {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const skin = makeMat(opts.skin || pick(SKIN_COLORS), { roughness: 0.9 });
  const baseShirt = opts.shirt || pick(SHIRT_COLORS);
  const basePants = opts.pants || pick(PANTS_COLORS);
  const baseApron = opts.apron || (kind === 'player' ? '#2f3833' : (kind === 'staff' ? '#3a3f3b' : '#6b4a36'));
  const uniform = (kind === 'player' || kind === 'staff') && activeUniform !== 'default'
    ? UNIFORM_BY_ID[activeUniform] : null;
  const shirt = makeMat(uniform ? uniform.shirt : baseShirt, { roughness: 0.94 });
  const pants = makeMat(uniform ? uniform.pants : basePants, { roughness: 0.95 });
  const hair = makeMat(opts.hair || pick(HAIR_COLORS), { roughness: 0.98 });
  const apron = makeMat(uniform ? uniform.apron : baseApron, { roughness: 0.95 });
  const shoe = MAT.shoe;

  const leftLeg = new THREE.Group(); leftLeg.position.set(-0.135, 0.68, 0); body.add(leftLeg);
  addCyl(leftLeg, 0.085, 0.075, 0.58, 6, pants, 0, -0.29, 0);
  addBox(leftLeg, 0.17, 0.09, 0.27, shoe, 0, -0.61, 0.05);
  const rightLeg = new THREE.Group(); rightLeg.position.set(0.135, 0.68, 0); body.add(rightLeg);
  addCyl(rightLeg, 0.085, 0.075, 0.58, 6, pants, 0, -0.29, 0);
  addBox(rightLeg, 0.17, 0.09, 0.27, shoe, 0, -0.61, 0.05);

  addCyl(body, 0.27, 0.32, 0.64, 9, shirt, 0, 1.01, 0);
  addCyl(body, 0.32, 0.32, 0.07, 9, apron, 0, 0.72, 0);
  addSphere(body, 0.26, shirt, 0, 1.33, 0, 9).scale.set(1.06, 0.45, 1.06);

  if (kind === 'player' || kind === 'staff') {
    addBox(body, 0.44, 0.5, 0.04, apron, 0, 0.96, 0.275, 0, { cast: false });
    addBox(body, 0.44, 0.06, 0.05, apron, 0, 1.22, 0.275, 0, { cast: false });
  }
  if (kind === 'player') {
    // Chef double-breasted jacket detail
    for (let i = 0; i < 3; i++) addSphere(body, 0.022, MAT.cream, 0.1, 1.2 - i * 0.14, 0.3, 5, { cast: false });
    addBox(body, 0.16, 0.08, 0.06, makeMat('#b23b32'), 0, 1.35, 0.24, 0, { cast: false });
  }
  if (opts.dress) {
    // Flared skirt for an evening dress, kept in the shirt material so the
    // silhouette stays coherent with the character's outfit.
    addCyl(body, 0.3, 0.52, 0.62, 10, shirt, 0, 0.6, 0);
    addCyl(body, 0.52, 0.54, 0.045, 10, makeMat(opts.dressTrim || '#2b2b33'), 0, 0.3, 0, { cast: false });
  }
  if (opts.suit) {
    // Crisp shirt front, tie and lapels give the food critic a tailored look.
    addBox(body, 0.18, 0.48, 0.035, makeMat(opts.shirtFront || '#f3ead8'), 0, 1.05, 0.292, 0, { cast: false });
    addBox(body, 0.055, 0.28, 0.04, makeMat(opts.tie || '#5a1f24'), 0, 1.08, 0.31, 0, { cast: false });
    addBox(body, 0.06, 0.44, 0.035, makeMat(opts.lapel || '#20232b'), -0.13, 1.08, 0.292, 0.2, { cast: false });
    addBox(body, 0.06, 0.44, 0.035, makeMat(opts.lapel || '#20232b'), 0.13, 1.08, 0.292, -0.2, { cast: false });
  }
  if (kind === 'staff' && opts.role === 'waiter') {
    addBox(body, 0.09, 0.07, 0.05, makeMat('#1f2320'), 0, 1.34, 0.27, 0, { cast: false });
    addBox(body, 0.1, 0.09, 0.05, makeMat('#e9dcc5'), 0, 1.34, 0.3, 0.78, { cast: false });
    addBox(body, 0.1, 0.09, 0.05, makeMat('#e9dcc5'), 0, 1.34, 0.3, -0.78, { cast: false });
  }
  if (kind === 'staff' && opts.role === 'cook') {
    addCyl(body, 0.23, 0.24, 0.13, 10, MAT.white, 0, 1.8, 0);
    addSphere(body, 0.2, MAT.white, 0, 1.9, 0, 8).scale.set(1, 0.35, 1);
  }

  const leftArm = new THREE.Group(); leftArm.position.set(-0.335, 1.27, 0); body.add(leftArm);
  addCyl(leftArm, 0.075, 0.07, 0.5, 6, shirt, 0, -0.25, 0);
  addSphere(leftArm, 0.078, skin, 0, -0.53, 0, 6);
  const rightArm = new THREE.Group(); rightArm.position.set(0.335, 1.27, 0); body.add(rightArm);
  addCyl(rightArm, 0.075, 0.07, 0.5, 6, shirt, 0, -0.25, 0);
  addSphere(rightArm, 0.078, skin, 0, -0.53, 0, 6);

  if (kind === 'staff' && opts.role === 'waiter') {
    const tray = new THREE.Group();
    tray.position.set(-0.02, -0.56, 0.15);
    tray.rotation.x = Math.PI / 2;
    leftArm.add(tray);
    addCyl(tray, 0.25, 0.25, 0.025, 14, MAT.metal, 0, 0, 0);
    addCyl(tray, 0.05, 0.05, 0.04, 8, MAT.metalDark, 0, 0.03, 0);
  }

  addCyl(body, 0.1, 0.1, 0.12, 7, skin, 0, 1.4, 0);
  const head = new THREE.Group(); head.position.set(0, 1.61, 0); body.add(head);
  addSphere(head, 0.27, skin, 0, 0, 0, 10).scale.set(1, 1.04, 1);
  addSphere(head, 0.055, skin, -0.265, -0.01, 0, 6).scale.set(0.7, 1, 1);
  addSphere(head, 0.055, skin, 0.265, -0.01, 0, 6).scale.set(0.7, 1, 1);
  // Eyes
  for (const ex of [-0.092, 0.092]) {
    addSphere(head, 0.047, MAT.white, ex, 0.03, 0.235, 7, { cast: false });
    addSphere(head, 0.024, makeMat('#1d1712'), ex, 0.03, 0.274, 6, { cast: false });
    addBox(head, 0.07, 0.016, 0.02, hair, ex, 0.115, 0.24, 0, { cast: false });
  }
  addCone(head, 0.035, 0.08, 6, skin, 0, -0.03, 0.275);
  addBox(head, 0.09, 0.018, 0.02, makeMat(opts.lipColor || '#8f4c42'), 0, -0.12, 0.248, 0, { cast: false });

  // Hair / hats
  const hairStyle = opts.hairStyle || (kind === 'player' ? 'chef' : (kind === 'staff' ? 'staff' : pick(['short', 'short', 'bun', 'long', 'cap', 'curly'])));
  if (kind === 'player') {
    addCyl(head, 0.225, 0.235, 0.17, 10, MAT.white, 0, 0.3, 0);
    addSphere(head, 0.19, MAT.white, -0.08, 0.44, 0.02, 8).scale.set(1, 0.8, 1);
    addSphere(head, 0.18, MAT.white, 0.08, 0.47, -0.02, 8).scale.set(1, 0.85, 1);
    addSphere(head, 0.15, MAT.white, 0, 0.51, 0.06, 8).scale.set(1, 0.8, 1);
  } else if (kind === 'staff' && opts.role === 'cook') {
    addCyl(head, 0.235, 0.245, 0.14, 10, MAT.white, 0, 0.24, 0);
  } else if (hairStyle === 'short') {
    addSphere(head, 0.28, hair, 0, 0.09, -0.02, 9).scale.set(1.02, 0.62, 1.02);
    addBox(head, 0.3, 0.08, 0.1, hair, 0, 0.12, 0.2, 0, { cast: false });
  } else if (hairStyle === 'bun') {
    addSphere(head, 0.28, hair, 0, 0.08, -0.02, 9).scale.set(1.02, 0.58, 1.02);
    addSphere(head, 0.14, hair, 0, 0.24, -0.2, 7);
  } else if (hairStyle === 'long') {
    addSphere(head, 0.285, hair, 0, 0.07, -0.03, 9).scale.set(1.04, 0.6, 1.04);
    addBox(head, 0.09, 0.42, 0.22, hair, -0.22, -0.12, -0.06, 0, { cast: false });
    addBox(head, 0.09, 0.42, 0.22, hair, 0.22, -0.12, -0.06, 0, { cast: false });
  } else if (hairStyle === 'cap') {
    addCyl(head, 0.275, 0.285, 0.12, 10, makeMat(opts.capColor || '#b04a3e'), 0, 0.19, 0);
    addBox(head, 0.28, 0.035, 0.2, makeMat(opts.capColor || '#b04a3e'), 0, 0.16, 0.26, 0, { cast: false });
  } else {
    for (let i = 0; i < 6; i++) {
      addSphere(head, 0.1, hair, Math.cos(i / 6 * Math.PI * 2) * 0.18, 0.16, Math.sin(i / 6 * Math.PI * 2) * 0.12, 6);
    }
    addSphere(head, 0.25, hair, 0, 0.1, -0.04, 8).scale.set(1.0, 0.5, 1.0);
  }

  // Tag clothing meshes so uniforms can be swapped later without rebuilding
  // the character: 1 = shirt, 2 = pants, 3 = apron.
  g.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material === shirt) o.userData.part = 1;
    else if (o.material === pants) o.userData.part = 2;
    else if (o.material === apron) o.userData.part = 3;
  });
  g.userData.outfit = { shirt: baseShirt, pants: basePants, apron: baseApron };

  // Collapse each animated group into one vertex-coloured mesh.
  mergeCharacterGroup(leftLeg);
  mergeCharacterGroup(rightLeg);
  mergeCharacterGroup(leftArm);
  mergeCharacterGroup(rightArm);
  mergeCharacterGroup(body, [leftArm, rightArm, leftLeg, rightLeg]);
  g.scale.setScalar(opts.scale || 1);
  // The blob shadow handles grounding; skipping the shadow pass for every
  // little limb, eye and button saves a large number of draw calls.
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.receiveShadow = true;
    }
  });
  g.userData.anim = { body, head, leftArm, rightArm, leftLeg, rightLeg };
  return g;
}

// Recolour the baked vertex colours for the three uniform parts.
function applyUniformToModel(model, uniformId = activeUniform) {
  const base = model?.userData?.outfit;
  if (!base) return;
  const uniform = uniformId !== 'default' ? UNIFORM_BY_ID[uniformId] : null;
  const palette = {
    1: new THREE.Color(uniform ? uniform.shirt : base.shirt),
    2: new THREE.Color(uniform ? uniform.pants : base.pants),
    3: new THREE.Color(uniform ? uniform.apron : base.apron)
  };
  model.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const part = o.geometry.getAttribute('part');
    const color = o.geometry.getAttribute('color');
    if (!part || !color) return;
    for (let i = 0; i < part.count; i++) {
      const c = palette[part.getX(i)];
      if (!c) continue;
      color.setXYZ(i, c.r, c.g, c.b);
    }
    color.needsUpdate = true;
  });
}

export { makeCharacter, setActiveUniform, applyUniformToModel };
