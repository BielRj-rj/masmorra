/** The hero's dash: a short invulnerable burst of speed along the movement, or toward the cursor/facing when still. */


import { playSfx } from '../audio/sound-engine';
import { currentRun } from '../game/current-run';
import { session } from '../game/session';
import { chooseDashAngle } from './aim-math';
import { cursorAimAngle } from './hero-aim';

export function startHeroDash(){if(session.screen!=='play'||!currentRun.player||currentRun.player.dashCd>0)return;const hero=currentRun.player;hero.dashA=chooseDashAngle({moving:hero.moving,moveAngle:hero.fa,cursorAngle:cursorAimAngle(),facingAngle:hero.atkT>0?hero.lookA:hero.fa});currentRun.player.dashT=.18;currentRun.player.dashCd=2.5*(currentRun.player.dashMul||1);playSfx('dash')}
