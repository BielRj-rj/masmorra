/** Opens the portal out of a level once its boss falls. */


import { currentRun } from '../game/current-run';
import { showBanner } from '../ui/run-hud';

export function openExitPortal(){if(currentRun.levelMap.open){currentRun.levelMap.bossDown=true;currentRun.clearTimer=1;currentRun.exitPortal={x:currentRun.levelMap.bossC.x,y:currentRun.levelMap.bossC.y-40,t:0};showBanner('Rei Lich derrotado!','Entre no portal para voltar');for(const g of currentRun.pickups)g.pull=1;return}currentRun.clearTimer=1;const m=currentRun.levelMap.rooms[currentRun.isExploration?currentRun.levelMap.exit:currentRun.levelMap.rooms.length-1];currentRun.exitPortal={x:m.x+m.w/2,y:m.y+m.h*.3,t:0};showBanner('Fase limpa!','Entre no portal');for(const g of currentRun.pickups)g.pull=1}
