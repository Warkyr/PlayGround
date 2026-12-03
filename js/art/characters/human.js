// art/characters/human.js — full exploration sprite assembled from layers
import { materials, drawGroundShadow, drawLeg, drawArm, drawCape,
  drawTorso, drawTorsoProfile, drawSkirt, drawSkirtProfile, drawNeck } from './body.js';
import { drawHead } from './head.js';
import { drawWeapon } from './weapon.js';

function drawHuman(g, d, facing, frame) {
  const f = ((frame | 0) % 4 + 4) % 4;
  const pass = f === 2;
  const bob = pass ? 1 : 0;
  const top = 10 - bob;
  const armSwing = f === 1 ? -1 : f === 3 ? 1 : 0;
  const leftLift = f === 3 ? 1 : 0;
  const rightLift = f === 1 ? 1 : 0;
  const leftOut = f === 3 ? 1 : 0;
  const rightOut = f === 1 ? 1 : 0;
  const R = materials(d);

  drawGroundShadow(g, 10, pass);
  drawCape(g, d, R, facing, top, f);

  if (facing === 'right') {
    // Profile stance stays fixed under the hips; the feet alternate lifting,
    // exactly like the front view. Swapping the feet's x positions instead
    // produced two visually identical frames, because both legs are identical
    // except for the far-leg shading applied here.
    const backX = 6;
    const frontX = 11;
    const backLift = f === 3 ? 2 : 0;
    const frontLift = f === 1 ? 2 : 0;
    drawLeg(g, d, R, backX, 20 - bob, backLift, true);
    drawLeg(g, d, R, frontX, 20 - bob, frontLift);
    // Arms counter-swing against the legs: the raised foot has the opposite
    // arm forward, which is what makes a two-pose cycle read naturally.
    drawArm(g, d, R, 5, top + 2 + armSwing, 0, R.top.lo);
    drawTorsoProfile(g, d, R, top, 6);
    drawSkirtProfile(g, d, R, top);
    drawArm(g, d, R, 12, top + 2 - armSwing, 0, R.top.base);
    drawNeck(g, R, bob);
    drawHead(g, d, R, 'right', bob);
    drawWeapon(g, d, 'right');
    return;
  }

  // Only the stepping leg shifts outward, so the first step does not pop both
  // legs into a bow-legged stance. The planted foot stays put; the raised foot
  // clears the ground and reads as a step together with the arm swing.
  drawLeg(g, d, R, 5 - leftOut, 20 - bob, leftLift);
  drawLeg(g, d, R, 11 + rightOut, 20 - bob, rightLift);
  drawArm(g, d, R, 2, top + 1 + armSwing, 0, R.top.lo);
  drawArm(g, d, R, 15, top + 1 - armSwing, 0, R.top.lo);
  drawTorso(g, d, R, top, facing === 'up');
  drawSkirt(g, d, R, top);
  drawNeck(g, R, bob);
  drawHead(g, d, R, facing, bob);
  drawWeapon(g, d, facing);
}

export { drawHuman };
