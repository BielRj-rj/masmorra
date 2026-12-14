/** The hero's dash: a short invulnerable burst of speed. */


import { playSfx } from '../audio/sound-engine';
import { currentRun } from '../game/current-run';
import { session } from '../game/session';

export function startHeroDash(){if(session.screen!=='play'||!currentRun.player||currentRun.player.dashCd>0)return;currentRun.player.dashA=currentRun.player.moving?currentRun.player.fa:(currentRun.player.face<0?Math.PI:0);currentRun.player.dashT=.18;currentRun.player.dashCd=2.5*(currentRun.player.dashMul||1);playSfx('dash')}
