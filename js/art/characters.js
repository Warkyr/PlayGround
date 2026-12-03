// art/characters.js — public character-art surface
// Implementation lives in ./characters/*. Keep this barrel stable: the rest of
// the game imports character art from here (or from art.js) only.
export { HUMANS, hexA } from './characters/palette.js';
export { poseForAnim, isBlinking, getCharSprite, drawCharacter } from './characters/sprites.js';
export { getPortrait } from './characters/portraits.js';
