import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { $ } from './config.js';

/* ============================================================
   RENDERER / SCENE / CAMERA
   ============================================================ */
const container = $('#scene');
const deviceDpr = window.devicePixelRatio || 1;
const renderer = new THREE.WebGLRenderer({
  antialias: deviceDpr < 1.5,
  alpha: false,
  powerPreference: 'high-performance'
});
// Cap the backing store: retina screens gain little above 1.5x but pay a lot in fill rate.
renderer.setPixelRatio(Math.min(deviceDpr, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#cdd4cc');
const baseFog = new THREE.Fog('#d9d4c5', 54, 145);
scene.fog = baseFog;
// Keep the fog behind the restaurant instead of washing it out. Portrait
// cameras sit farther back, so the thresholds follow the camera distance.
function updateFogForDistance(dist) {
  baseFog.near = Math.max(48, dist + 18);
  baseFog.far = baseFog.near + 100;
}

// A proper gradient sky with a soft sun glow instead of a flat fill. It is a
// single unlit draw call, so the extra atmosphere costs almost nothing.
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  fog: false,
  uniforms: {
    topColor: { value: new THREE.Color('#7ba6c7') },
    midColor: { value: new THREE.Color('#c4d3d2') },
    bottomColor: { value: new THREE.Color('#e4d5bd') },
    sunDir: { value: new THREE.Vector3(10, 22, 13).normalize() },
    sunColor: { value: new THREE.Color('#ffd7a0') }
  },
  vertexShader: /* glsl */`
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */`
    uniform vec3 topColor;
    uniform vec3 midColor;
    uniform vec3 bottomColor;
    uniform vec3 sunColor;
    uniform vec3 sunDir;
    varying vec3 vDir;
    void main() {
      float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
      vec3 col = mix(bottomColor, midColor, smoothstep(0.02, 0.26, h));
      col = mix(col, topColor, smoothstep(0.26, 0.72, h));
      float sun = max(dot(vDir, normalize(sunDir)), 0.0);
      col += sunColor * pow(sun, 26.0) * 0.6;
      col += sunColor * pow(sun, 5.0) * 0.07;
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(170, 32, 16), skyMat);
sky.frustumCulled = false;
sky.renderOrder = -1000;
scene.add(sky);

// Soft image-based lighting gives the brass, glass and marble believable
// micro-reflections. It is generated once and reused by every material.
const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnv = new RoomEnvironment();
const envRT = pmrem.fromScene(roomEnv, 0.04);
const environmentTexture = envRT.texture;
// The PMREM bake is attached only to the shiny materials (brass, glass,
// marble...). Using it as a scene-wide environment makes every wall and floor
// pay for a reflection lookup that is invisible there.
scene.environment = null;
roomEnv.dispose();
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 200);
const CAM_VIEW = { yaw: 0.45, pitch: 0.54, dist: 45, x: 0, y: 0.4, z: 3.6 };
function cameraFitDist() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const boost = Math.max(0, CAM_VIEW.dist - 45);
  if (aspect >= 1.5) return CAM_VIEW.dist;
  if (aspect >= 1.1) return 52 + boost * 1.35;
  // Portrait screens need extra pull-back so the east wing is not cropped.
  return 68 + boost * 2.3;
}
const camRig = {
  target: new THREE.Vector3(CAM_VIEW.x, CAM_VIEW.y, CAM_VIEW.z),
  goal: new THREE.Vector3(CAM_VIEW.x, CAM_VIEW.y, CAM_VIEW.z),
  yaw: CAM_VIEW.yaw,
  goalYaw: CAM_VIEW.yaw,
  pitch: CAM_VIEW.pitch,
  goalPitch: CAM_VIEW.pitch,
  dist: CAM_VIEW.dist,
  goalDist: CAM_VIEW.dist,
  minDist: 13,
  maxDist: 140,
  orbit: 0
};
function placeCamera() {
  const h = Math.cos(camRig.pitch) * camRig.dist;
  camera.position.set(
    camRig.target.x + Math.sin(camRig.yaw) * h,
    camRig.target.y + Math.sin(camRig.pitch) * camRig.dist,
    camRig.target.z + Math.cos(camRig.yaw) * h
  );
  camera.lookAt(camRig.target);
  updateFogForDistance(camRig.dist);
}
function resetCameraView(instant = false) {
  camRig.goalYaw = CAM_VIEW.yaw;
  camRig.goalPitch = CAM_VIEW.pitch;
  camRig.goalDist = cameraFitDist();
  camRig.goal.set(CAM_VIEW.x, CAM_VIEW.y, CAM_VIEW.z);
  if (instant) {
    camRig.yaw = camRig.goalYaw;
    camRig.pitch = camRig.goalPitch;
    camRig.dist = camRig.goalDist;
    camRig.target.copy(camRig.goal);
    placeCamera();
  }
}
placeCamera();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  resetCameraView(false);
});

const world = new THREE.Group();
scene.add(world);
const envGroup = new THREE.Group();
world.add(envGroup);


/* ============================================================
   LIGHTS
   ============================================================ */
const hemi = new THREE.HemisphereLight('#d9e8f3', '#7d5f45', 0.86);
scene.add(hemi);
const ambient = new THREE.AmbientLight('#ffe8c9', 0.13);
scene.add(ambient);

const sun = new THREE.DirectionalLight('#ffe0b4', 2.4);
sun.position.set(10, 22, 13);
sun.castShadow = true;
// Small screens get a cheaper shadow map; the visual difference is minimal at that size.
const shadowRes = Math.min(window.innerWidth, window.innerHeight) < 720 ? 1024 : 2048;
sun.shadow.mapSize.set(shadowRes, shadowRes);
sun.shadow.camera.left = -22;
sun.shadow.camera.right = 22;
sun.shadow.camera.top = 22;
sun.shadow.camera.bottom = -22;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 60;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.02;
scene.add(sun);
const sunTarget = new THREE.Object3D();
sunTarget.position.set(0, 0, 0);
scene.add(sunTarget);
sun.target = sunTarget;

// Cool bounce from the street side lifts the shaded faces without flattening
// the warm key light. It casts no shadows, so it is cheap.
const fill = new THREE.DirectionalLight('#b9d2e8', 0.28);
fill.position.set(-12, 9, -10);
scene.add(fill);

const pointLights = [];
function addPointLight(x, y, z, color, intensity, distance) {
  const l = new THREE.PointLight(color, intensity, distance, 1.8);
  l.position.set(x, y, z);
  scene.add(l);
  pointLights.push(l);
  return l;
}
addPointLight(-6.5, 2.5, 4.5, '#ffbd73', 15, 12);
addPointLight(6.5, 2.5, 4.5, '#ffbd73', 15, 12);
addPointLight(0, 2.7, -6.2, '#ffe0b3', 12, 10);
addPointLight(0, 2.3, 9.5, '#ffc98d', 10, 9);

/* Two explicit visual profiles. "quality" turns every expensive feature on
   (image-based reflections on shiny materials, all point lights, sky gradient,
   fog and soft 2048/1024 shadows); "performance" strips the scene down to one
   directional light and no shadows/reflections so the fragment shader stays
   cheap. */
function applySceneQuality(mode) {
  const performance = mode === 'performance';
  // Reflections live on the materials that actually show them (see
  // applyEnvironmentReflections); the global slot always stays empty.
  scene.environment = null;
  sky.visible = !performance;
  scene.fog = performance ? null : baseFog;
  for (const light of pointLights) light.visible = !performance;
  fill.visible = !performance;
  // Compensate the removed interior lights with a slightly brighter ambient
  // so the performance profile is still readable, just flatter.
  hemi.intensity = performance ? 0.98 : 0.86;
  ambient.intensity = performance ? 0.26 : 0.13;
  renderer.shadowMap.enabled = !performance;
  sun.castShadow = !performance;
  if (sun.shadow.map) {
    sun.shadow.map.dispose();
    sun.shadow.map = null;
  }
  if (!performance) {
    const limit = renderer.capabilities.maxTextureSize || 2048;
    const res = Math.min(limit, Math.min(window.innerWidth, window.innerHeight) < 720 ? 1024 : 2048);
    sun.shadow.mapSize.set(res, res);
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  renderer.shadowMap.needsUpdate = !performance;
  renderer.toneMappingExposure = performance ? 1 : 1.02;
}

export {
  renderer, scene, camera, CAM_VIEW, cameraFitDist, camRig, placeCamera, resetCameraView,
  world, envGroup, hemi, ambient, sun, sunTarget, shadowRes, addPointLight, applySceneQuality,
  environmentTexture
};
