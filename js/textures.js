import * as THREE from 'three';
import { renderer } from './scene.js';
import { rand } from './config.js';

/* ============================================================
   PROCEDURAL TEXTURES
   ============================================================ */
const textureList = [];
function canvasTexture(w, h, draw, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  textureList.push(tex);
  return tex;
}
function noiseOnCanvas(ctx, w, h, amount, alpha = 0.04) {
  for (let i = 0; i < amount; i++) {
    const v = Math.random() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${Math.random() * alpha})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
}

const floorTex = canvasTexture(512, 512, (ctx, w, h) => {
  const n = 8, s = w / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = (x + y) % 2 === 0;
    ctx.fillStyle = a ? '#e9dfcb' : '#c98668';
    ctx.fillRect(x * s, y * s, s, s);
    ctx.fillStyle = a ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.06)';
    ctx.fillRect(x * s + 2, y * s + 2, s - 4, 2);
    ctx.strokeStyle = 'rgba(70,48,34,.20)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x * s + 1, y * s + 1, s - 2, s - 2);
  }
  noiseOnCanvas(ctx, w, h, 1400, 0.06);
}, 5, 4.6);

// The facade sign is redrawn whenever the player renames the restaurant.
const SIGN_W = 1024;
const SIGN_H = 288;
const signCanvas = document.createElement('canvas');
signCanvas.width = SIGN_W;
signCanvas.height = SIGN_H;
const signTex = new THREE.CanvasTexture(signCanvas);
signTex.colorSpace = THREE.SRGBColorSpace;
signTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
textureList.push(signTex);
function drawSign(name) {
  const w = SIGN_W;
  const h = SIGN_H;
  const ctx = signCanvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#2c1d14');
  grad.addColorStop(1, '#140d08');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#c9a24a';
  ctx.lineWidth = 9;
  ctx.strokeRect(15, 15, w - 30, h - 30);
  ctx.strokeStyle = 'rgba(255,226,170,.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(31, 31, w - 62, h - 62);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255,190,90,.85)';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#ffe8b8';
  const label = String(name || 'Mini Restaurante').trim() || 'Mini Restaurante';
  const maxWidth = w * 0.82;
  let size = 118;
  do {
    ctx.font = `italic 700 ${size}px Georgia, "Times New Roman", serif`;
    if (ctx.measureText(label).width <= maxWidth || size <= 34) break;
    size -= 4;
  } while (true);
  ctx.fillText(label, w / 2, h * 0.43);
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#e7bf7a';
  ctx.font = '600 34px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('C O Z I N H A   A R T E S A N A L', w / 2, h * 0.8);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,214,150,.5)';
  ctx.lineWidth = 2;
  for (const x of [w * 0.2, w * 0.8]) {
    ctx.beginPath();
    ctx.moveTo(x - 42, h * 0.8);
    ctx.lineTo(x - 12, h * 0.8);
    ctx.moveTo(x + 12, h * 0.8);
    ctx.lineTo(x + 42, h * 0.8);
    ctx.stroke();
  }
  signTex.needsUpdate = true;
}
drawSign('Mini Restaurante');

const chalkTex = canvasTexture(320, 420, (ctx, w, h) => {
  ctx.fillStyle = '#25322c';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(245,238,220,.72)';
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = 'rgba(245,238,220,.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, w - 52, h - 52);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3ead6';
  ctx.font = 'italic 700 54px Georgia, serif';
  ctx.fillText('Menu', w / 2, 104);
  ctx.font = '600 34px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillStyle = '#e8c07a';
  ctx.fillText('do dia', w / 2, 148);
  ctx.strokeStyle = 'rgba(245,238,220,.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(60, 178); ctx.lineTo(w - 60, 178); ctx.stroke();
  ctx.fillStyle = '#dfd6c2';
  ctx.font = '500 25px "Trebuchet MS", system-ui, sans-serif';
  ['Sopa da casa', 'Massa fresca', 'Sobremesa', 'Café especial'].forEach((t, i) => {
    ctx.fillText(t, w / 2, 222 + i * 42);
  });
  ctx.fillStyle = '#e8c07a';
  ctx.font = 'italic 600 24px Georgia, serif';
  ctx.fillText('bom apetite!', w / 2, 398);
}, 1, 1);

const kitchenTex = canvasTexture(256, 256, (ctx, w, h) => {
  const n = 8, s = w / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = (x + y) % 2 === 0;
    ctx.fillStyle = a ? '#d8dcd4' : '#bcc4bd';
    ctx.fillRect(x * s, y * s, s, s);
    ctx.strokeStyle = 'rgba(70,80,74,.24)';
    ctx.strokeRect(x * s + 1, y * s + 1, s - 2, s - 2);
  }
  noiseOnCanvas(ctx, w, h, 600, 0.06);
}, 6, 1.6);

const woodTex = canvasTexture(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#9a6238'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {
    ctx.strokeStyle = `rgba(${60 + Math.random() * 40},${32 + Math.random() * 22},${14 + Math.random() * 14},${0.10 + Math.random() * 0.22})`;
    ctx.lineWidth = 0.5 + Math.random() * 2.5;
    const x = Math.random() * w;
    ctx.beginPath(); ctx.moveTo(x, 0);
    for (let y = 0; y <= h; y += 16) ctx.lineTo(x + Math.sin(y * 0.03 + i) * 4, y);
    ctx.stroke();
  }
  noiseOnCanvas(ctx, w, h, 500, 0.05);
}, 1, 1);

const darkWoodTex = canvasTexture(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#5e3b24'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 80; i++) {
    ctx.strokeStyle = `rgba(${20 + Math.random() * 30},${12 + Math.random() * 18},${6 + Math.random() * 10},${0.12 + Math.random() * 0.26})`;
    ctx.lineWidth = 0.5 + Math.random() * 2;
    const x = Math.random() * w;
    ctx.beginPath(); ctx.moveTo(x, 0);
    for (let y = 0; y <= h; y += 14) ctx.lineTo(x + Math.sin(y * 0.035 + i * 1.7) * 3, y);
    ctx.stroke();
  }
}, 1, 1);

const marbleTex = canvasTexture(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#e9e2d5'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    ctx.strokeStyle = `rgba(110,98,84,${0.05 + Math.random() * 0.13})`;
    ctx.lineWidth = 0.5 + Math.random() * 1.6;
    ctx.beginPath();
    let x = Math.random() * w, y = Math.random() * h;
    ctx.moveTo(x, y);
    for (let j = 0; j < 5; j++) { x += rand(-50, 60); y += rand(-40, 40); ctx.lineTo(x, y); }
    ctx.stroke();
  }
  noiseOnCanvas(ctx, w, h, 500, 0.035);
}, 1, 1);

const menuBoardTex = canvasTexture(512, 384, (ctx, w, h) => {
  ctx.fillStyle = '#24332c'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 6; ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4e8c8';
  ctx.font = 'bold 38px Georgia';
  ctx.fillText('MENU DO DIA', w / 2, 66);
  ctx.strokeStyle = 'rgba(244,232,200,.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(110, 82); ctx.lineTo(w - 110, 82); ctx.stroke();
  ctx.textAlign = 'left'; ctx.font = '26px Georgia';
  const items = [['Burger da casa', '$18'], ['Pizza margherita', '$21'], ['Salada fresca', '$15'], ['Bolo de cenoura', '$13'], ['Café coado', '$9']];
  items.forEach((it, i) => {
    const y = 128 + i * 44;
    ctx.fillStyle = '#e9dcc0'; ctx.fillText(it[0], 64, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#f5b942'; ctx.fillText(it[1], w - 64, y); ctx.textAlign = 'left';
  });
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(244,232,200,.55)'; ctx.font = 'italic 18px Georgia';
  ctx.fillText('feito com carinho ♥', w / 2, h - 34);
});

const artTexA = canvasTexture(256, 320, (ctx, w, h) => {
  ctx.fillStyle = '#f3e5cb'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#d27a55'; ctx.beginPath(); ctx.arc(120, 130, 66, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2f6f6a'; ctx.beginPath(); ctx.arc(160, 190, 48, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e9b44c'; ctx.fillRect(50, 220, 150, 22);
  ctx.strokeStyle = '#5c4532'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(40, 80); ctx.lineTo(210, 60); ctx.stroke();
});
const artTexB = canvasTexture(320, 256, (ctx, w, h) => {
  ctx.fillStyle = '#e8ddc6'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#7a8f6d'; ctx.lineWidth = 12;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.arc(80 + i * 40, 128 + Math.sin(i) * 32, 34, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#c98668'; ctx.fillRect(40, 190, 240, 12);
});


/* Anisotropic filtering is one of the cheapest quality knobs to turn: quality
   mode uses 8x for crisp grazing angles, performance mode keeps just enough
   to avoid shimmering on the floor. */
function applyTextureQuality(mode) {
  const max = renderer.capabilities.getMaxAnisotropy();
  const anisotropy = mode === 'performance' ? Math.min(2, max) : Math.min(8, max);
  for (const tex of textureList) {
    tex.anisotropy = anisotropy;
    tex.needsUpdate = true;
  }
}

export {
  canvasTexture, noiseOnCanvas, floorTex, kitchenTex, woodTex, darkWoodTex, marbleTex,
  menuBoardTex, artTexA, artTexB, signTex, drawSign, chalkTex, applyTextureQuality
};
