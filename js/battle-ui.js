// battle-ui.js — public battle-UI surface
// Setup/HUD in ./battle-ui/setup.js, menus in ./battle-ui/menus.js, canvas
// rendering in ./battle-ui/frame.js and shared DOM helpers in ./shared.js.
export {
  setupBattleUI, teardownBattleUI, logMsg, layoutBattle, syncHUD,
  statusPips, battleActorPos, elementColor,
} from './battle-ui/setup.js';
export { commandMenu, skillMenu, itemMenu, targetMenu } from './battle-ui/menus.js';
export { drawBattleFrame } from './battle-ui/frame.js';
