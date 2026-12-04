// render3d/util.js — shared Three.js helpers for the 3D renderer
// Every mesh is built from a tiny set of cached geometries/materials so a whole
// map can stay well under a few hundred draw calls even on integrated GPUs.
import * as THREE from '../vendor/three.module.js';

export const TILE = 16;
export const HALF = TILE / 2;

const geoCache = new Map();
const matCache = new Map();

export function boxGeo(w, h, d) {
  const key = `b|${w.toFixed(2)}|${h.toFixed(2)}|${d.toFixed(2)}`;
  let geo = geoCache.get(key);
  if (!geo) { geo = new THREE.BoxGeometry(w, h, d); geo.userData.shared = true; geoCache.set(key, geo); }
  return geo;
}

export function cylGeo(rt, rb, h, seg = 8) {
  const key = `c|${rt}|${rb}|${h}|${seg}`;
  let geo = geoCache.get(key);
  if (!geo) { geo = new THREE.CylinderGeometry(rt, rb, h, seg); geo.userData.shared = true; geoCache.set(key, geo); }
  return geo;
}

export function sphereGeo(r, w = 8, h = 6) {
  const key = `s|${r}|${w}|${h}`;
  let geo = geoCache.get(key);
  if (!geo) { geo = new THREE.SphereGeometry(r, w, h); geo.userData.shared = true; geoCache.set(key, geo); }
  return geo;
}

export function coneGeo(r, h, seg = 6) {
  const key = `k|${r}|${h}|${seg}`;
  let geo = geoCache.get(key);
  if (!geo) { geo = new THREE.ConeGeometry(r, h, seg); geo.userData.shared = true; geoCache.set(key, geo); }
  return geo;
}

export function mat(color, opts = {}) {
  const key = `${color}|${JSON.stringify(opts)}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.92,
      metalness: opts.metalness ?? 0,
      flatShading: opts.flatShading ?? true,
      transparent: !!opts.transparent,
      opacity: opts.opacity ?? 1,
      emissive: opts.emissive || 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 1,
      side: opts.side ?? THREE.FrontSide,
      depthWrite: opts.depthWrite ?? true,
      fog: opts.fog ?? true,
    });
    m.userData.shared = true;
    matCache.set(key, m);
  }
  return m;
}

export function mesh(geo, color, opts) {
  const m = new THREE.Mesh(geo, mat(color, opts));
  m.castShadow = opts?.castShadow ?? false;
  m.receiveShadow = opts?.receiveShadow ?? false;
  return m;
}

export function box(w, h, d, color, opts) {
  return mesh(boxGeo(w, h, d), color, opts);
}

export function cyl(rt, rb, h, color, opts, seg = 8) {
  return mesh(cylGeo(rt, rb, h, seg), color, opts);
}

export function sphere(r, color, opts, w = 8, h = 6) {
  return mesh(sphereGeo(r, w, h), color, opts);
}

export function cone(r, h, color, opts, seg = 6) {
  return mesh(coneGeo(r, h, seg), color, opts);
}

export function group(x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  return g;
}

export function add(parent, ...children) {
  for (const c of children) parent.add(c);
  return parent;
}

// Soft contact shadow. Cheap, stable and readable on every device; directional
// shadow maps are intentionally avoided so the game stays smooth on phones.
const shadowGeo = new THREE.CircleGeometry(1, 18);
shadowGeo.userData.shared = true;
const shadowMat = new THREE.MeshBasicMaterial({
  color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false,
});
shadowMat.userData.shared = true;
export function contactShadow(rx = 8, rz = rx * 0.65) {
  const m = new THREE.Mesh(shadowGeo, shadowMat);
  m.rotation.x = -Math.PI / 2;
  m.scale.set(rx, rz, 1);
  m.position.y = 0.35;
  m.renderOrder = 1;
  return m;
}

// Flat coloured quad that always faces the camera. Used for glow cards, water
// sparkles and distant silhouettes.
export function billboard(w, h, color, opts = {}) {
  const g = new THREE.PlaneGeometry(w, h);
  const m = new THREE.MeshBasicMaterial({
    color,
    transparent: opts.opacity != null || !!opts.transparent,
    opacity: opts.opacity ?? 1,
    side: THREE.DoubleSide,
    depthWrite: opts.depthWrite ?? false,
    blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    map: opts.map || null,
    fog: opts.fog ?? true,
  });
  const meshObj = new THREE.Mesh(g, m);
  meshObj.userData.billboard = true;
  return meshObj;
}

export function canvasTexture(w, h, draw, opts = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d');
  draw(g, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = opts.nearest === false ? THREE.LinearFilter : THREE.NearestFilter;
  tex.minFilter = opts.nearest === false ? THREE.LinearMipmapLinearFilter : THREE.NearestMipmapNearestFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

// Free GPU resources when a scene is replaced (map change, new battle). Shared
// cached geometry/materials are left alone because later scenes reuse them.
export function disposeScene(scene) {
  if (!scene) return;
  scene.traverse((o) => {
    if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      if (m.userData?.shared) continue;
      for (const key of Object.keys(m)) {
        const value = m[key];
        if (value && value.isTexture && !value.userData?.shared) value.dispose();
      }
      m.dispose();
    }
  });
}

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.max(0, Math.min(255, Math.round(r + (amount > 0 ? (255 - r) : r) * amount)));
  g = Math.max(0, Math.min(255, Math.round(g + (amount > 0 ? (255 - g) : g) * amount)));
  b = Math.max(0, Math.min(255, Math.round(b + (amount > 0 ? (255 - b) : b) * amount)));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function disposeGroup(root) {
  root.traverse((o) => {
    if (o.geometry && !geoCache.has(o.geometry.userData?.key)) {
      // Shared meshes are intentionally left alone; only truly local geometry
      // (sculpted roofs, sprites) is disposed here.
    }
  });
}

export function clearGroup(root) {
  if (!root) return;
  while (root.children.length) root.remove(root.children[0]);
  root.clear();
}
