import * as THREE from 'three';
import { MAT, makeMat, addBox, addCyl, addSphere, addMesh, HALO_MAT, mergeStaticByMaterial } from './mesh.js';
import { addPlantMesh } from './models.js';

/* ============================================================
   PROGRESSIVE EXPANSIONS
   Each stage adds a visible wing around the house:
   1. a wooden veranda, 2. a glass garden room, 3. a roof terrace,
   4. a noble hall, 5. an outdoor plaza and 6. a lakeside pavilion.
   Every wing is wider than the original room so tables keep real
   aisles between them. Geometry is built once per stage and batched
   by material so the extra space stays cheap to render.
   ============================================================ */

const woodDeck = makeMat('#9b6a43', { roughness: 0.86 });
const stoneDeck = makeMat('#b9ae9a', { roughness: 0.94 });
const marbleDeck = makeMat('#ded4c3', { roughness: 0.58 });
const pavilionStone = makeMat('#cfc5b2', { roughness: 0.86 });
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
  const slats = 12;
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
  deckFloor(g, 18.15, 5.5, 11.8, 9.9, woodDeck);
  // Edge beams and the threshold into the dining room.
  addBox(g, 11.9, 0.12, 0.18, MAT.woodDark, 18.15, 0.06, 0.55);
  addBox(g, 11.9, 0.12, 0.18, MAT.woodDark, 18.15, 0.06, 10.45);
  addBox(g, 0.18, 0.12, 10.0, MAT.woodDark, 12.15, 0.06, 5.5);
  addBox(g, 0.18, 0.12, 10.0, MAT.woodDark, 24.05, 0.06, 5.5);
  addBox(g, 0.2, 0.08, 5.8, MAT.brass, 11.95, 0.06, 4);

  pergola(g, 12.9, 23.4, 1.15, 9.85);
  railing(g, 24.02, 5.5, 9.9, Math.PI / 2);
  if (opts.gardenGap) {
    // Opening into the garden room (stage 2) at the left-hand aisle.
    railing(g, 13.95, 0.5, 3.4, 0);
    railing(g, 20.35, 0.5, 7.5, 0);
  } else {
    railing(g, 18.15, 0.5, 11.8, 0);
  }
  if (opts.verandaGap) {
    // Opening into the terrace (stage 3) at the right-hand aisle.
    railing(g, 15.95, 10.5, 7.5, 0);
    railing(g, 22.4, 10.5, 3.4, 0);
  } else {
    railing(g, 18.15, 10.5, 11.8, 0);
  }
  stringLights(g, 13.2, 1.2, 23.2, 1.2, 2.55, 12);
  stringLights(g, 13.2, 9.8, 23.2, 9.8, 2.55, 12);
  planterBox(g, 13.1, 0.95, 1.25, 0.5);
  planterBox(g, 23.15, 0.95, 1.25, 0.5);
  planterBox(g, 13.1, 10.0, 1.25, 0.5);
  planterBox(g, 23.15, 10.0, 1.25, 0.5);
  addPlantMesh(g, 12.65, 9.8, 0.9);
  addPlantMesh(g, 23.55, 9.8, 0.9);
  warmLight(g, 18.15, 2.55, 5.5, 12, 13);
}

function buildGardenRoom(g) {
  deckFloor(g, 18.15, -3.3, 11.8, 7.7, stoneDeck);
  addBox(g, 11.9, 0.12, 0.18, MAT.woodDark, 18.15, 0.06, -7.15);
  addBox(g, 0.18, 0.12, 7.8, MAT.woodDark, 24.05, 0.06, -3.3);
  addBox(g, 0.18, 0.12, 7.8, MAT.woodDark, 12.15, 0.06, -3.3);

  // Glass walls with brass frames. The south side stays open to the veranda.
  for (let i = 0; i < 9; i++) {
    addBox(g, 1.18, 2.75, 0.04, MAT.glass, 13.0 + i * 1.29, 1.45, -7.15, 0, { cast: false });
  }
  for (let i = 0; i <= 9; i++) {
    addBox(g, 0.09, 2.9, 0.09, MAT.brass, 12.36 + i * 1.286, 1.45, -7.15);
  }
  for (let i = 0; i < 6; i++) {
    addBox(g, 0.04, 2.75, 1.16, MAT.glass, 24.02, 1.45, -6.55 + i * 1.29, 0, { cast: false });
  }
  for (let i = 0; i <= 6; i++) {
    addBox(g, 0.09, 2.9, 0.09, MAT.brass, 24.02, 1.45, -7.12 + i * 1.28);
  }
  addBox(g, 11.9, 0.14, 0.16, MAT.brass, 18.15, 2.9, -7.15);
  addBox(g, 0.16, 0.14, 7.75, MAT.brass, 24.02, 2.9, -3.3);
  // A light glass roof.
  const roof = addMesh(g, new THREE.PlaneGeometry(11.6, 7.5), MAT.glass, 18.15, 3.02, -3.3, 0, {
    rotX: -Math.PI / 2, cast: false
  });
  roof.receiveShadow = false;
  for (let i = 0; i < 6; i++) addBox(g, 0.07, 0.07, 7.5, MAT.brass, 13.2 + i * 1.98, 3.04, -3.3, 0, { cast: false });

  // Back bar shelf behind the buildable bar station.
  addBox(g, 4.0, 0.1, 0.45, MAT.woodDark, 18.15, 1.35, -6.85);
  addBox(g, 4.0, 0.7, 0.08, MAT.woodDark, 18.15, 1.7, -7.02);
  for (let i = 0; i < 8; i++) {
    addCyl(g, 0.055, 0.07, 0.3, 7, makeMat(['#5b7d55', '#b06a3d', '#8c3f48'][i % 3], { roughness: 0.4 }),
      16.5 + i * 0.47, 1.55, -6.85);
  }
  for (const x of [14.4, 21.9]) {
    addCyl(g, 0.018, 0.018, 0.8, 5, MAT.metalDark, x, 2.75, -3.3);
    addCyl(g, 0.34, 0.16, 0.32, 12, makeMat('#d8b47c', { side: THREE.DoubleSide }), x, 2.25, -3.3);
    addSphere(g, 0.1, MAT.glowWarm, x, 2.18, -3.3, 7, { cast: false });
  }
  planterBox(g, 14.2, -7.55, 1.2, 0.45);
  planterBox(g, 22.1, -7.55, 1.2, 0.45);
  warmLight(g, 18.15, 2.5, -3.3, 11, 11);
}

function buildRoofGarden(g) {
  deckFloor(g, 18.15, 15.1, 11.8, 9.0, stoneDeck);
  addBox(g, 11.9, 0.12, 0.18, MAT.woodDark, 18.15, 0.06, 10.6);
  addBox(g, 11.9, 0.12, 0.18, MAT.woodDark, 18.15, 0.06, 19.6);
  addBox(g, 0.18, 0.12, 9.1, MAT.woodDark, 24.05, 0.06, 15.1);
  addBox(g, 0.18, 0.12, 9.1, MAT.woodDark, 12.15, 0.06, 15.1);
  railing(g, 24.02, 15.1, 9.0, Math.PI / 2);
  railing(g, 12.12, 15.1, 9.0, Math.PI / 2);
  railing(g, 18.15, 19.65, 11.8, 0);
  // The north side opens onto the veranda at the right-hand aisle.
  railing(g, 15.95, 10.55, 7.5, 0);
  railing(g, 22.4, 10.55, 3.4, 0);

  // Two light arches frame the garden without hiding the isometric view.
  for (const x of [13.1, 23.2]) {
    addBox(g, 0.12, 2.5, 0.12, MAT.woodDark, x, 1.25, 10.95);
    addBox(g, 0.12, 2.5, 0.12, MAT.woodDark, x, 1.25, 19.15);
    addBox(g, 0.12, 0.12, 8.2, MAT.woodDark, x, 2.5, 15.05);
    stringLights(g, x, 10.98, x, 19.12, 2.2, 9);
  }
  planterBox(g, 13.1, 10.92, 1.3, 0.5);
  planterBox(g, 23.2, 10.92, 1.3, 0.5);
  planterBox(g, 13.1, 19.22, 1.3, 0.5);
  planterBox(g, 23.2, 19.22, 1.3, 0.5);
  addPlantMesh(g, 12.65, 18.8, 1.0);
  addPlantMesh(g, 23.55, 18.8, 1.0);
  addPlantMesh(g, 12.65, 11.3, 0.9);
  addPlantMesh(g, 23.55, 11.3, 0.9);
  // Outdoor heater in the corner.
  addCyl(g, 0.16, 0.22, 2.0, 8, MAT.metalDark, 23.25, 1.0, 18.95);
  addCyl(g, 0.46, 0.22, 0.24, 12, MAT.metalDark, 23.25, 2.12, 18.95);
  addSphere(g, 0.15, MAT.glowWarm, 23.25, 2.05, 18.95, 8, { cast: false });
  warmLight(g, 18.15, 2.4, 15.1, 13, 13);
}

function buildNobleHall(g) {
  // Interior dining hall on the west side, reached through the doorway cut
  // into the base room's left wall. The far walls are full height; the side
  // facing the camera stays low so the isometric view is never blocked.
  deckFloor(g, -18.15, 3.925, 11.8, 13.05, woodDeck);
  addBox(g, 11.9, 0.12, 0.18, MAT.woodDark, -18.15, 0.06, -2.6);
  addBox(g, 11.9, 0.12, 0.18, MAT.woodDark, -18.15, 0.06, 10.45);
  addBox(g, 0.18, 0.12, 13.15, MAT.woodDark, -24.05, 0.06, 3.925);
  addBox(g, 0.18, 0.12, 13.15, MAT.woodDark, -12.25, 0.06, 3.925);

  // North and west walls with wainscoting.
  addBox(g, 11.9, 3.1, 0.34, MAT.wallWarm, -18.15, 1.55, -2.6, 0, { cast: false });
  addBox(g, 11.9, 1.0, 0.1, MAT.woodDark, -18.15, 0.5, -2.41, 0, { cast: false });
  addBox(g, 11.9, 0.1, 0.14, MAT.trim, -18.15, 1.05, -2.39, 0, { cast: false });
  addBox(g, 0.34, 3.1, 13.2, MAT.wallWarm, -24.05, 1.55, 3.925, 0, { cast: false });
  addBox(g, 0.1, 1.0, 13.0, MAT.woodDark, -23.86, 0.5, 3.925, 0, { cast: false });
  addBox(g, 0.14, 0.1, 13.0, MAT.trim, -23.84, 1.05, 3.925, 0, { cast: false });
  addBox(g, 0.14, 0.12, 13.0, MAT.trim, -23.84, 3.0, 3.925, 0, { cast: false });

  // Tall windows with brass frames on the far wall.
  for (const z of [0.9, 7.0]) {
    addBox(g, 0.05, 1.7, 2.4, MAT.window, -23.84, 1.95, z, 0, { cast: false });
    addBox(g, 0.1, 1.86, 0.14, MAT.trim, -23.8, 1.95, z - 1.3);
    addBox(g, 0.1, 1.86, 0.14, MAT.trim, -23.8, 1.95, z + 1.3);
    addBox(g, 0.1, 0.14, 2.66, MAT.trim, -23.8, 2.85, z);
    addBox(g, 0.1, 0.14, 2.66, MAT.trim, -23.8, 1.05, z);
  }

  // Low south half-wall keeps the hall open to the camera.
  addBox(g, 11.6, 1.05, 0.3, MAT.wallWarm, -18.15, 0.52, 10.45, 0, { cast: false });
  addBox(g, 11.7, 0.12, 0.5, MAT.woodDark, -18.15, 1.1, 10.44, 0, { cast: false });
  addBox(g, 11.4, 0.07, 0.18, MAT.brass, -18.15, 1.16, 10.43, 0, { cast: false });

  // Framed art and sconces along the walls.
  addBox(g, 2.2, 1.6, 0.08, MAT.woodDark, -18.15, 2.25, -2.39);
  addBox(g, 1.95, 1.38, 0.06, makeMat('#d8c9a8', { roughness: 0.9 }), -18.15, 2.25, -2.34, 0, { cast: false });
  for (const z of [-0.8, 4.4, 8.4]) {
    addBox(g, 0.18, 0.3, 0.1, MAT.brass, -23.82, 2.3, z, 0, { cast: false });
    addSphere(g, 0.08, MAT.glowWarm, -23.76, 2.3, z, 6, { cast: false });
  }

  // Two crystal chandeliers and warm light for the noble hall.
  for (const z of [1.5, 6.5]) {
    addCyl(g, 0.02, 0.02, 0.9, 5, MAT.metalDark, -18.15, 3.0, z);
    addCyl(g, 0.5, 0.2, 0.16, 12, MAT.brass, -18.15, 2.55, z);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addSphere(g, 0.07, MAT.glowWarm, -18.15 + Math.cos(a) * 0.42, 2.42, z + Math.sin(a) * 0.42, 6, { cast: false });
    }
  }
  warmLight(g, -18.15, 2.5, 3.925, 14, 14);
}

function buildPlaza(g, opts = {}) {
  // Open-air plaza in front of the house, reached through the entrance. The
  // centre corridor stays clear so customers can walk straight to the door.
  deckFloor(g, 0, 16.2, 23.5, 8.0, stoneDeck);
  addBox(g, 23.6, 0.12, 0.18, MAT.woodDark, 0, 0.06, 12.2);
  addBox(g, 23.6, 0.12, 0.18, MAT.woodDark, 0, 0.06, 20.2);
  addBox(g, 0.18, 0.12, 8.1, MAT.woodDark, -11.75, 0.06, 16.2);
  addBox(g, 0.18, 0.12, 8.1, MAT.woodDark, 11.75, 0.06, 16.2);

  // South railing leaves a central opening for the street path.
  railing(g, -6.91, 20.16, 9.62, 0);
  railing(g, 6.91, 20.16, 9.62, 0);
  railing(g, 11.72, 16.2, 8.0, Math.PI / 2);
  if (opts.westGate) {
    // Opening on the west side towards the lakeside pavilion (stage 6).
    railing(g, -11.72, 13.3, 2.2, Math.PI / 2);
    railing(g, -11.72, 18.9, 2.6, Math.PI / 2);
  } else {
    railing(g, -11.72, 16.2, 8.0, Math.PI / 2);
  }

  // String lights across the plaza and a pair of lamp posts by the entrance.
  stringLights(g, -11.2, 13.15, 11.2, 13.15, 2.7, 13);
  stringLights(g, -11.2, 19.25, 11.2, 19.25, 2.7, 13);
  for (const x of [-3.2, 3.2]) {
    addCyl(g, 0.08, 0.1, 2.4, 8, MAT.metalDark, x, 1.2, 12.65);
    addCyl(g, 0.26, 0.16, 0.34, 10, MAT.brass, x, 2.5, 12.65);
    addSphere(g, 0.12, MAT.glowWarm, x, 2.48, 12.65, 7, { cast: false });
    const halo = new THREE.Sprite(HALO_MAT);
    halo.position.set(x, 2.48, 12.65); halo.scale.set(1.4, 1.4, 1);
    g.add(halo);
  }

  // Planters frame the south corners without closing the view.
  planterBox(g, -10.95, 19.82, 1.1, 0.45);
  planterBox(g, 10.95, 19.82, 1.1, 0.45);
  addPlantMesh(g, -10.45, 19.25, 0.9);
  addPlantMesh(g, 10.45, 19.25, 0.9);
  // A stone medallion marks the centre of the plaza.
  const medallion = addMesh(g, new THREE.CircleGeometry(2.3, 28),
    makeMat('#c9bda6', { roughness: 0.95 }), 0, 0.03, 16.0, 0, { rotX: -Math.PI / 2, cast: false });
  medallion.receiveShadow = true;
  warmLight(g, 0, 2.6, 16.0, 14, 16);
}

function goldenPergola(g, x1, x2, z1, z2, height = 2.65) {
  for (const x of [x1, x2]) for (const z of [z1, z2]) {
    addBox(g, 0.14, height, 0.14, MAT.gold, x, height / 2, z);
    addBox(g, 0.32, 0.1, 0.32, pavilionStone, x, 0.05, z);
  }
  for (const z of [z1, z2]) addBox(g, x2 - x1 + 0.34, 0.16, 0.14, MAT.gold, (x1 + x2) / 2, height, z);
  for (const x of [x1, x2]) addBox(g, 0.14, 0.16, z2 - z1 + 0.34, MAT.gold, x, height, (z1 + z2) / 2);
  const slats = 8;
  for (let i = 0; i < slats; i++) {
    const z = z1 + 0.2 + ((z2 - z1 - 0.4) / (slats - 1)) * i;
    addBox(g, x2 - x1 + 0.5, 0.1, 0.09, MAT.gold, (x1 + x2) / 2, height + 0.13, z, 0, { cast: false });
  }
  const lx = (x1 + x2) / 2;
  for (const z of [z1 + 0.85, z2 - 0.85]) {
    addCyl(g, 0.016, 0.016, 0.55, 5, MAT.metalDark, lx, height - 0.36, z);
    addSphere(g, 0.12, MAT.glowWarm, lx, height - 0.66, z, 8, { cast: false });
  }
}

function buildLakePavilion(g) {
  // Final west-south wing: a marble pavilion under a golden glass canopy,
  // connected to the plaza through a wide arch. A dedicated water-garden bay
  // on the far west holds the reflecting pool under a golden pergola, while
  // the table rows keep clear aisles to the arch and to every chair.
  deckFloor(g, -19.9, 16.2, 15.3, 8.0, marbleDeck);
  // Stone threshold bridging the narrow gap between plaza and pavilion.
  deckFloor(g, -11.85, 16.0, 1.4, 3.2, pavilionStone, 0.03);
  addBox(g, 15.4, 0.12, 0.18, MAT.woodDark, -19.9, 0.06, 12.2);
  addBox(g, 15.4, 0.12, 0.18, MAT.woodDark, -19.9, 0.06, 20.2);
  addBox(g, 0.18, 0.12, 8.1, MAT.woodDark, -27.55, 0.06, 16.2);
  addBox(g, 0.18, 0.12, 8.1, MAT.woodDark, -12.25, 0.06, 16.2);

  // Low railings on three sides, with the eastern arch opening onto the plaza.
  railing(g, -19.9, 12.15, 15.3, 0);
  railing(g, -19.9, 20.24, 15.3, 0);
  railing(g, -27.58, 16.2, 8.0, Math.PI / 2);
  railing(g, -12.23, 13.3, 2.2, Math.PI / 2);
  railing(g, -12.23, 18.9, 2.6, Math.PI / 2);

  // Brass posts and beams carry a light glass canopy over the table rows.
  const posts = [];
  for (const x of [-23.75, -18.15, -12.55]) for (const z of [12.55, 19.85]) posts.push([x, z]);
  for (const [x, z] of posts) {
    addBox(g, 0.18, 2.95, 0.18, MAT.brass, x, 1.475, z);
    addBox(g, 0.36, 0.12, 0.36, pavilionStone, x, 0.06, z);
  }
  for (const z of [12.55, 19.85]) addBox(g, 11.5, 0.16, 0.16, MAT.brass, -18.15, 2.95, z);
  for (const x of [-23.75, -18.15, -12.55]) addBox(g, 0.16, 0.16, 7.5, MAT.brass, x, 2.95, 16.2);
  const roof = addMesh(g, new THREE.PlaneGeometry(11.4, 7.5), MAT.glass, -18.15, 3.06, 16.2, 0, {
    rotX: -Math.PI / 2, cast: false
  });
  roof.receiveShadow = false;
  for (const x of [-21.0, -15.3]) addBox(g, 0.07, 0.07, 7.5, MAT.brass, x, 3.08, 16.2, 0, { cast: false });

  // Tall golden pergola walks along the west rail behind the reflecting pool,
  // framing the water garden without covering the pool from the camera.
  goldenPergola(g, -27.38, -26.72, 13.1, 19.3, 2.85);

  // Hanging lanterns and warm glow under the canopy.
  for (const x of [-20.6, -15.7]) for (const z of [13.7, 18.7]) {
    addCyl(g, 0.016, 0.016, 0.7, 5, MAT.metalDark, x, 2.62, z);
    addSphere(g, 0.16, MAT.glowWarm, x, 2.24, z, 8, { cast: false });
    addCyl(g, 0.2, 0.12, 0.1, 10, MAT.brass, x, 2.42, z);
  }
  stringLights(g, -27.0, 12.9, -13.2, 12.9, 2.72, 16);
  stringLights(g, -27.0, 19.5, -13.2, 19.5, 2.72, 16);

  // Arch framing the doorway to the plaza.
  for (const z of [14.35, 17.65]) addBox(g, 0.16, 2.35, 0.16, MAT.brass, -12.28, 1.175, z);
  addBox(g, 0.18, 0.16, 3.6, MAT.brass, -12.28, 2.36, 16.0);
  const halo = new THREE.Sprite(HALO_MAT);
  halo.position.set(-12.28, 2.45, 16.0); halo.scale.set(1.8, 1.8, 1);
  g.add(halo);

  warmLight(g, -18.15, 2.55, 16.2, 16, 16);
  warmLight(g, -25.5, 2.25, 16.2, 10, 9);
}
const BUILDERS = [buildVeranda, buildGardenRoom, buildRoofGarden, buildNobleHall, buildPlaza, buildLakePavilion];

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
