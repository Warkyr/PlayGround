import * as THREE from 'three';
import { MAT, makeMat, addBox, addCyl, addSphere, addMesh, mergeStaticByMaterial } from './mesh.js';
import { addPlantMesh } from './models.js';

/* ============================================================
   PROGRESSIVE EXPANSIONS
   Each stage adds a visible wing to the east side of the house:
   1. an open wooden veranda, 2. a glass garden room, 3. a roof
   terrace garden. Geometry is built once per stage and batched by
   material so the extra space stays cheap to render.
   ============================================================ */

const woodDeck = makeMat('#9b6a43', { roughness: 0.86 });
const stoneDeck = makeMat('#b9ae9a', { roughness: 0.94 });
const terracotta = makeMat('#b96a4d', { roughness: 0.9 });
const leaf = makeMat('#5f8a55', { roughness: 0.95 });

function deckFloor(g, x, z, w, d, mat, y = 0.025) {
  const floor = addMesh(g, new THREE.PlaneGeometry(w, d), mat, x, y, z, 0, { rotX: -Math.PI / 2, cast: false });
  floor.receiveShadow = true;
  return floor;
}

function railing(g, x, z, length, rotY = 0) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rotY;
  g.add(grp);
  addBox(grp, length, 0.09, 0.09, MAT.woodDark, 0, 1.05, 0);
  addBox(grp, length, 0.06, 0.06, MAT.woodDark, 0, 0.62, 0);
  const posts = Math.max(2, Math.round(length / 1.5));
  for (let i = 0; i <= posts; i++) {
    const px = -length / 2 + (length / posts) * i;
    addBox(grp, 0.09, 1.08, 0.09, MAT.woodDark, px, 0.54, 0);
  }
}

function stringLights(g, x1, z1, x2, z2, y, count = 9) {
  addBox(g, Math.abs(x2 - x1) || 0.025, 0.02, Math.abs(z2 - z1) || 0.025, MAT.metalDark,
    (x1 + x2) / 2, y, (z1 + z2) / 2, 0, { cast: false });
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = x1 + (x2 - x1) * t;
    const z = z1 + (z2 - z1) * t;
    addSphere(g, 0.055, MAT.glowWarm, x, y - 0.09, z, 6, { cast: false });
  }
}

function pergola(g, x1, x2, z1, z2, height = 2.85) {
  for (const x of [x1, x2]) for (const z of [z1, z2]) {
    addBox(g, 0.14, height, 0.14, MAT.woodDark, x, height / 2, z);
    addBox(g, 0.36, 0.12, 0.36, MAT.woodDark, x, 0.06, z);
  }
  for (const z of [z1, z2]) addBox(g, x2 - x1 + 0.3, 0.16, 0.14, MAT.woodDark, (x1 + x2) / 2, height, z);
  for (const x of [x1, x2]) addBox(g, 0.14, 0.16, z2 - z1 + 0.3, MAT.woodDark, x, height, (z1 + z2) / 2);
  const slats = 9;
  for (let i = 0; i < slats; i++) {
    const x = x1 + 0.2 + ((x2 - x1 - 0.4) / (slats - 1)) * i;
    addBox(g, 0.09, 0.1, z2 - z1 + 0.5, MAT.wood, x, height + 0.13, (z1 + z2) / 2, 0, { cast: false });
  }
}

function planterBox(g, x, z, w = 1.1, d = 0.55) {
  addBox(g, w, 0.52, d, terracotta, x, 0.26, z);
  addBox(g, w - 0.12, 0.05, d - 0.12, MAT.soil, x, 0.54, z, 0, { cast: false });
  for (let i = 0; i < 4; i++) {
    addSphere(g, 0.18 + (i % 2) * 0.05, i % 2 ? leaf : MAT.leaf2,
      x + (i - 1.5) * (w / 5), 0.72 + (i % 2) * 0.12, z + (i % 2 ? 0.08 : -0.08), 7);
  }
}

function warmLight(g, x, y, z, intensity = 9, distance = 10) {
  const l = new THREE.PointLight('#ffc98d', intensity, distance, 1.8);
  l.position.set(x, y, z);
  g.add(l);
  return l;
}

function buildVeranda(g, opts = {}) {
  deckFloor(g, 16.1, 5, 7.8, 8.8, woodDeck);
  // Edge beams and the threshold into the dining room.
  addBox(g, 7.9, 0.12, 0.18, MAT.woodDark, 16.1, 0.06, 0.55);
  addBox(g, 7.9, 0.12, 0.18, MAT.woodDark, 16.1, 0.06, 9.45);
  addBox(g, 0.18, 0.12, 8.9, MAT.woodDark, 12.15, 0.06, 5);
  addBox(g, 0.18, 0.12, 8.9, MAT.woodDark, 20.05, 0.06, 5);
  addBox(g, 0.2, 0.08, 5.8, MAT.brass, 11.95, 0.06, 4);

  pergola(g, 12.8, 19.6, 1.1, 8.9);
  railing(g, 20.02, 5, 8.9, Math.PI / 2);
  railing(g, 16.4, 0.5, 7.3, 0);
  if (opts.verandaGap) {
    // Leave a gap on the south railing: the third expansion's terrace joins here.
    railing(g, 13.55, 9.5, 1.6, 0);
    railing(g, 19.35, 9.5, 1.4, 0);
  } else {
    railing(g, 16.4, 9.5, 7.3, 0);
  }
  stringLights(g, 13.0, 1.25, 19.4, 1.25, 2.55, 8);
  stringLights(g, 13.0, 8.75, 19.4, 8.75, 2.55, 8);
  planterBox(g, 13.0, 0.95, 1.25, 0.5);
  planterBox(g, 19.2, 0.95, 1.25, 0.5);
  planterBox(g, 13.0, 9.0, 1.25, 0.5);
  planterBox(g, 19.2, 9.0, 1.25, 0.5);
  addPlantMesh(g, 12.65, 8.85, 0.9);
  addPlantMesh(g, 19.5, 8.85, 0.9);
  warmLight(g, 16.2, 2.55, 5, 11, 11);
}

function buildGardenRoom(g) {
  deckFloor(g, 16.1, -3.1, 7.8, 7.3, stoneDeck);
  addBox(g, 7.9, 0.12, 0.18, MAT.woodDark, 16.1, 0.06, -6.75);
  addBox(g, 0.18, 0.12, 7.3, MAT.woodDark, 20.05, 0.06, -3.1);
  addBox(g, 0.18, 0.12, 7.3, MAT.woodDark, 12.15, 0.06, -3.1);

  // Glass walls with brass frames. The south side stays open to the veranda.
  for (let i = 0; i < 5; i++) {
    addBox(g, 0.04, 2.75, 1.18, MAT.glass, 19.95, 1.45, -6.1 + i * 1.34, 0, { cast: false });
    addBox(g, 0.09, 2.9, 0.09, MAT.brass, 19.95, 1.45, -6.7 + i * 1.34);
  }
  for (let i = 0; i < 6; i++) {
    addBox(g, 1.18, 2.75, 0.04, MAT.glass, 13.2 + i * 1.3, 1.45, -6.75, 0, { cast: false });
    addBox(g, 0.09, 2.9, 0.09, MAT.brass, 12.6 + i * 1.3, 1.45, -6.75);
  }
  addBox(g, 7.9, 0.14, 0.16, MAT.brass, 16.1, 2.9, -6.75);
  addBox(g, 0.16, 0.14, 7.3, MAT.brass, 19.95, 2.9, -3.1);
  // A light glass roof.
  const roof = addMesh(g, new THREE.PlaneGeometry(7.6, 7.0), MAT.glass, 16.1, 3.02, -3.1, 0, {
    rotX: -Math.PI / 2, cast: false
  });
  roof.receiveShadow = false;
  for (let i = 0; i < 5; i++) addBox(g, 0.07, 0.07, 7.0, MAT.brass, 13.0 + i * 1.55, 3.04, -3.1, 0, { cast: false });

  // Back bar shelf behind the buildable bar station.
  addBox(g, 3.4, 0.1, 0.45, MAT.woodDark, 18.1, 1.35, -6.45);
  addBox(g, 3.4, 0.7, 0.08, MAT.woodDark, 18.1, 1.7, -6.62);
  for (let i = 0; i < 7; i++) {
    addCyl(g, 0.055, 0.07, 0.3, 7, makeMat(['#5b7d55', '#b06a3d', '#8c3f48'][i % 3], { roughness: 0.4 }),
      16.8 + i * 0.43, 1.55, -6.45);
  }
  for (const x of [14.4, 17.8]) {
    addCyl(g, 0.018, 0.018, 0.8, 5, MAT.metalDark, x, 2.75, -3.1);
    addCyl(g, 0.34, 0.16, 0.32, 12, makeMat('#d8b47c', { side: THREE.DoubleSide }), x, 2.25, -3.1);
    addSphere(g, 0.1, MAT.glowWarm, x, 2.18, -3.1, 7, { cast: false });
  }
  planterBox(g, 12.8, -6.35, 1.1, 0.45);
  planterBox(g, 19.3, -6.35, 1.1, 0.45);
  addPlantMesh(g, 19.35, -0.1, 0.85);
  warmLight(g, 16.0, 2.5, -3.1, 10, 10);
}

function buildRoofGarden(g) {
  deckFloor(g, 16.1, 13.4, 7.8, 7.7, stoneDeck);
  addBox(g, 7.9, 0.12, 0.18, MAT.woodDark, 16.1, 0.06, 9.5);
  addBox(g, 7.9, 0.12, 0.18, MAT.woodDark, 16.1, 0.06, 17.3);
  addBox(g, 0.18, 0.12, 7.8, MAT.woodDark, 20.05, 0.06, 13.4);
  addBox(g, 0.18, 0.12, 7.8, MAT.woodDark, 12.15, 0.06, 13.4);
  railing(g, 20.02, 13.4, 7.8, Math.PI / 2);
  railing(g, 16.4, 17.35, 7.3, 0);
  // The north side opens onto the veranda stairs, matching its railing gap.
  railing(g, 13.55, 9.45, 1.6, 0);
  railing(g, 19.35, 9.45, 1.4, 0);

  // Two light arches frame the garden without hiding the isometric view.
  for (const x of [13.0, 19.2]) {
    addBox(g, 0.12, 2.5, 0.12, MAT.woodDark, x, 1.25, 10.2);
    addBox(g, 0.12, 2.5, 0.12, MAT.woodDark, x, 1.25, 16.7);
    addBox(g, 0.12, 0.12, 6.6, MAT.woodDark, x, 2.5, 13.45);
    stringLights(g, x, 10.35, x, 16.55, 2.2, 6);
  }
  planterBox(g, 13.0, 10.0, 1.3, 0.5);
  planterBox(g, 19.2, 10.0, 1.3, 0.5);
  planterBox(g, 13.0, 17.0, 1.3, 0.5);
  planterBox(g, 19.2, 17.0, 1.3, 0.5);
  addPlantMesh(g, 12.6, 16.7, 1.0);
  addPlantMesh(g, 19.55, 16.7, 1.0);
  addPlantMesh(g, 12.6, 10.3, 0.9);
  addPlantMesh(g, 19.55, 10.3, 0.9);
  // Outdoor heater in the corner.
  addCyl(g, 0.16, 0.22, 2.0, 8, MAT.metalDark, 19.1, 1.0, 16.7);
  addCyl(g, 0.46, 0.22, 0.24, 12, MAT.metalDark, 19.1, 2.12, 16.7);
  addSphere(g, 0.15, MAT.glowWarm, 19.1, 2.05, 16.7, 8, { cast: false });
  warmLight(g, 16.1, 2.4, 13.4, 12, 12);
}

const BUILDERS = [buildVeranda, buildGardenRoom, buildRoofGarden];

export function buildExpansionStage(stage, parent, opts = {}) {
  const builder = BUILDERS[stage - 1];
  if (!builder) return null;
  const g = new THREE.Group();
  g.name = 'expansion-' + stage;
  builder(g, opts);
  mergeStaticByMaterial(g);
  parent.add(g);
  return g;
}

export function disposeExpansionGroup(group) {
  if (!group) return;
  group.traverse((o) => {
    if (o.isMesh) {
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    }
  });
  group.clear();
}
