/** Experience gain and level-ups, plus the furthest episode reached. */


import { playSfx } from '../audio/sound-engine';
import { abilityLevelFromHeroLevel, XP_MULTIPLIER } from '../data/classes';
import { CLASS_BASE_STATS } from '../data/progression';
import { netSession } from '../net/net-session';
import { refreshAttributeBadge } from '../ui/notifications';
import { showBanner } from '../ui/run-hud';
import { getCharacterLevel, getClassSave } from './character-save';
import { currentRun } from './current-run';
import { spawnParticleBurst, spawnSpriteEffect } from './run-effects';
import { session } from './session';
import { getSubclassAbility } from './subclasses';
import { bestPhaseReached } from './world-progress';

export function gainExperience(v: number){const o=getClassSave(),L0=getCharacterLevel(session.heroClass);o.xp+=v*XP_MULTIPLIER*(typeof netSession!=='undefined'&&netSession.party.length>1?1.1:1);const L1=getCharacterLevel(session.heroClass);if(L1>L0&&currentRun.player){currentRun.player.lvl=L1;currentRun.player.dmg+=.05*(L1-L0);currentRun.player.maxHp*=1+.06*(L1-L0);currentRun.player.hp=Math.min(currentRun.player.maxHp,currentRun.player.hp+currentRun.player.maxHp*.3);const mab=getSubclassAbility(session.heroClass)||CLASS_BASE_STATS[session.heroClass][4];currentRun.player.ab[mab]=Math.max(currentRun.player.ab[mab]||1,abilityLevelFromHeroLevel(L1));showBanner('Nível '+L1+'!','+2 pontos · toque em ⭐ pra distribuir');playSfx('levelup');refreshAttributeBadge();spawnParticleBurst(currentRun.player.x,currentRun.player.y,'#ffd76b',40);currentRun.effects.push({k:'ring',x:currentRun.player.x,y:currentRun.player.y,R:120,t:.7,m:.7,c:'#ffd76b',fill:false});spawnSpriteEffect&&spawnSpriteEffect('circle',currentRun.player.x,currentRun.player.y,2.6,.6)}}

export function bestEpisodeReached(): number{let w=Math.max(1,session.save.mundo||1);return Math.max(1,(w-1)*10+bestPhaseReached(w))}
