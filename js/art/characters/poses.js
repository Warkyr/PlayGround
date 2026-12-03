// art/characters/poses.js — battle poses and blinking overlays
import { px, lighten, darken, hexA, INK } from './palette.js';
import { materials, drawGroundShadow, drawLeg, drawTorsoProfile } from './body.js';
import { drawHead } from './head.js';

// ---------------- Battle poses ----------------
// Attack poses are drawn only for the right-facing sheet; the left-facing
// version is produced by mirroring it, which is exactly what battle needs.
function drawRightPose(g, d, pose) {
  const R = materials(d);
  const top = 10;
  const lean = pose === 'windup' ? -1 : pose === 'strike' ? 1 : 0;

  drawGroundShadow(g, 10 + lean);
  if (R.cape) {
    const cx = lean - (pose === 'strike' ? 2 : 0);
    px(g, INK, 3 + cx, top - 1, 9, 14);
    px(g, R.cape.lo, 4 + cx, top, 7, 13);
    px(g, R.cape.base, 4 + cx, top, 5, 2);
    px(g, R.cape.hi, 4 + cx, top + 1, 1, 10);
    px(g, R.cape.deep, 10 + cx, top + 2, 1, 10);
    px(g, R.trim.base, 4 + cx, top + 11, 7, 1);
  }

  if (pose === 'strike') {
    drawLeg(g, d, R, 2, 20, 0);
    drawLeg(g, d, R, 12, 20, 0);
  } else if (pose === 'windup') {
    drawLeg(g, d, R, 5, 20, 0);
    drawLeg(g, d, R, 11, 20, 0);
  } else {
    drawLeg(g, d, R, 6, 20, 0);
    drawLeg(g, d, R, 11, 20, 0);
  }

  const bx = 6 + lean;
  // back arm tucked behind the torso
  px(g, INK, bx - 1, top + 1, 3, 8);
  px(g, R.top.lo, bx, top + 2, 2, 5);
  px(g, R.skin.base, bx, top + 7, 2, 2);

  drawTorsoProfile(g, d, R, top, bx);
  if (d.skirt) {
    px(g, INK, bx - 2, top + 8, 12, 6);
    px(g, R.skirt.base, bx - 1, top + 8, 10, 5);
    px(g, R.skirt.hi, bx - 1, top + 8, 2, 4);
    px(g, R.skirt.lo, bx + 7, top + 9, 2, 4);
  }

  g.save();
  g.translate(lean, 0);
  drawHead(g, d, R, 'right', 0);
  g.restore();
  drawPoseWeapon(g, d, pose, lean, top);
}

function drawPoseWeapon(g, d, pose, lean, top) {
  const w = d.weapon;
  const o = INK;
  const steel = '#c8d0d8', steelHi = '#f0f4f8', steelSh = '#8a94a2';
  const gold = '#c9a44c', goldHi = '#e7c77b';
  const orb = d.orb || d.accent || '#e7c77b';
  const handY = top + 6;
  const hx = 12 + lean;

  if (pose === 'cast' || w === 'staff') {
    const baseX = hx + 1, baseY = handY + 4;
    let topX = baseX, topY = baseY - 12;
    if (pose === 'windup') { topX = baseX - 3; topY = baseY - 15; }
    else if (pose === 'recover') { topX = baseX + 1; topY = baseY - 9; }
    const steps = Math.max(Math.abs(topX - baseX), Math.abs(topY - baseY));
    for (let i = 0; i <= steps; i++) {
      const t = steps ? i / steps : 0;
      const x = Math.round(baseX + (topX - baseX) * t);
      const y = Math.round(baseY + (topY - baseY) * t);
      px(g, o, x - 1, y, 3, 2);
      px(g, '#6a4a2a', x, y, 2, 1);
      px(g, '#8a6a3a', x, y, 1, 1);
    }
    px(g, gold, topX - 1, topY + 1, 3, 1);
    px(g, gold, baseX - 1, baseY - 1, 3, 1);
    g.save(); g.globalCompositeOperation = 'lighter';
    g.fillStyle = hexA(orb, 0.2);
    g.beginPath(); g.arc(topX, topY - 2, 6, 0, Math.PI * 2); g.fill();
    g.restore();
    px(g, orb, topX - 2, topY - 4, 5, 5);
    px(g, lighten(orb, 0.4), topX - 1, topY - 3, 2, 2);
    px(g, '#ffffff', topX - 1, topY - 3, 1, 1);
    px(g, o, hx, handY, 3, 3);
    px(g, d.skin, hx + 1, handY + 1, 1, 2);
    return;
  }

  if (w === 'spear') {
    const sx = hx + 2;
    px(g, '#5a3a22', sx - 1, 3, 2, 22);
    px(g, '#8a6a3a', sx, 4, 1, 20);
    px(g, steel, sx - 2, 0, 4, 4);
    px(g, steelHi, sx - 1, -1, 2, 3);
    px(g, gold, sx - 2, 4, 4, 1);
    px(g, '#c05a4a', sx, 5, 2, 4);
    px(g, o, hx, handY, 3, 3);
    px(g, d.skin, hx + 1, handY + 1, 1, 2);
    return;
  }

  if (w === 'axe' || w === 'club') {
    const ax = hx + 1;
    px(g, '#5a3a22', ax, 2, 2, 20);
    if (w === 'axe') {
      px(g, steel, ax - 3, 0, 8, 6);
      px(g, steelHi, ax - 3, 0, 7, 2);
      px(g, steelSh, ax - 3, 5, 8, 1);
      px(g, gold, ax, 6, 2, 1);
    } else {
      px(g, '#7a5a3a', ax - 2, 0, 6, 7);
      px(g, '#9a7a5a', ax - 1, 1, 2, 4);
      px(g, gold, ax - 2, 7, 6, 1);
    }
    px(g, o, hx, handY, 3, 3);
    px(g, d.skin, hx + 1, handY + 1, 1, 2);
    return;
  }

  // Sword (default): the blade is in hand for every attack pose.
  let handX = hx + 2, handY2 = handY;
  let tipX, tipY;
  if (pose === 'windup') { handX = hx + 3; handY2 = top + 2; tipX = hx + 7; tipY = top - 6; }
  else if (pose === 'strike') { handX = hx + 4; handY2 = top + 5; tipX = hx + 9; tipY = top + 4; }
  else { handX = hx + 3; handY2 = top + 7; tipX = hx + 7; tipY = top + 10; }

  // Arm from shoulder to hand.
  const shoulderX = hx + 1, shoulderY = top + 2;
  const steps = Math.max(Math.abs(handX - shoulderX), Math.abs(handY2 - shoulderY));
  for (let i = 0; i <= steps; i++) {
    const t = steps ? i / steps : 0;
    const x = Math.round(shoulderX + (handX - shoulderX) * t);
    const y = Math.round(shoulderY + (handY2 - shoulderY) * t);
    px(g, o, x - 1, y, 3, 3);
    px(g, d.top, x, y, 2, 2);
  }
  px(g, o, handX - 1, handY2 - 1, 3, 3);
  px(g, d.skin, handX, handY2, 2, 2);

  // Blade.
  const bx = handX, by = handY2;
  const dx = tipX - bx, dy = tipY - by;
  const len = Math.max(1, Math.round(Math.hypot(dx, dy)));
  for (let i = 0; i <= len; i++) {
    const t = i / len;
    const x = Math.round(bx + dx * t);
    const y = Math.round(by + dy * t);
    px(g, o, x - 1, y, 3, 2);
    px(g, steel, x, y, 2, 1);
    if (i < len * 0.6) px(g, steelHi, x, y, 1, 1);
  }
  px(g, gold, bx - 2, by - 1, 5, 2);
  px(g, goldHi, bx - 1, by - 1, 2, 1);
  px(g, '#4a2e1c', bx - 2, by + 1, 2, 2);

  if (pose === 'strike') {
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7;
    g.strokeStyle = '#fff6d8'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(bx - 2, by - 2); g.lineTo(tipX + 1, tipY - 2); g.stroke();
    g.restore();
  }
}

function drawBlink(g, d, facing) {
  const lid = darken(d.skin2, 0.35);
  if (facing === 'down') {
    px(g, d.skin, 7, 7, 2, 2);
    px(g, d.skin, 11, 7, 2, 2);
    px(g, lid, 7, 8, 2, 1);
    px(g, lid, 11, 8, 2, 1);
  } else if (facing === 'right') {
    px(g, d.skin, 12, 7, 1, 2);
    px(g, lid, 12, 8, 1, 1);
  }
}

// Map a battle animation to a sprite pose. `kind` is set when the animation

export { drawRightPose, drawPoseWeapon, drawBlink };
