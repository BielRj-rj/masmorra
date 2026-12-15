/** Fixed-timestep combat simulation tick: hero movement, skills, enemies, projectiles and pickups. */


import type { EquipSlot } from '@shared/types';
import { playSfx } from '../audio/sound-engine';
import { updateBossAttacks, updateIdleEnemy } from '../ai/enemy-ai';
import { updateActiveSkillEffects } from '../combat/active-skills';
import { AUTO_ABILITY_CASTERS, orbitingProjectileCount, orbitingProjectilePosition } from '../combat/auto-abilities';
import { damageEnemy, damageHero, explodeAt, killEnemy } from '../combat/damage';
import { baseEnemyLevel, pickEnemyType, spawnEnemy } from '../combat/enemy-spawning';
import { launchEnemyProjectile } from '../combat/projectiles';
import { castWithSignatureAim, signatureLookAngle } from '../combat/hero-aim';
import { findNearestEnemy, isEnemyVisible } from '../combat/targeting';
import { ORBITING_ABILITIES } from '../data/abilities';
import { bossDisplayName, RANGED_ENEMY_ATTACKS } from '../data/enemies';
import { RARITY_TIERS, CLASS_SLOT_NAMES, EQUIP_SLOTS } from '../data/items';
import { CLASS_BASE_STATS } from '../data/progression';
import { updateImpactEffects } from '../render/impact-effects';
import { view } from '../render/view';
import { openLevelUpChoice } from '../ui/level-up';
import { showBanner } from '../ui/run-hud';
import { pickSpawnPosition, startRoomWave } from '../world/dungeon-generation';
import { openExitPortal } from '../world/exit-portal';
import { isWalkable, movePlayer } from '../world/level-collision';
import { stepRunHeroMovement } from '../world/run-hero-movement';
import { tickExploration } from '../world/open-world-tick';
import { addToInventory, getClassSave, getCraftingMaterials } from './character-save';
import { clock } from './clock';
import { currentRun } from './current-run';
import { gainExperience } from './experience';
import { attackInput, pressedKeys, virtualJoystick } from './input-state';
import { createItem, rollItemRarity } from './item-factory';
import { incrementQuestCounter } from './quest-counters';
import { randomUnit } from './random';
import { spawnParticleBurst, spawnSpriteEffect } from './run-effects';
import { clearPhase } from './run-flow';
import { session } from './session';
import { getSubclassAbility } from './subclasses';
import { phasesInWorld } from './world-progress';
import { isInLimbo } from '../limbo/limbo-session';
import { clamp, distanceBetween, TAU } from '@shared/math';

/** Whether the run hero's centre cannot stand at (x, y); hoisted so the 60 Hz step allocates nothing. */
const isRunHeroBlocked = (x: number, y: number): boolean => !isWalkable(x, y, currentRun.player.r);

export function stepCombatSimulation(dt: number){clock.time+=dt;
 let mx=(pressedKeys.d||pressedKeys.arrowright?1:0)-(pressedKeys.a||pressedKeys.arrowleft?1:0),my=(pressedKeys.s||pressedKeys.arrowdown?1:0)-(pressedKeys.w||pressedKeys.arrowup?1:0);
 if(virtualJoystick.on){const dx=virtualJoystick.x-virtualJoystick.ox,dy=virtualJoystick.y-virtualJoystick.oy,d=Math.hypot(dx,dy);if(d>6){const k=Math.min(1,d/50);mx=dx/d*k;my=dy/d*k}}
 stepRunHeroMovement(currentRun.player,mx,my,dt,isRunHeroBlocked);
 currentRun.player.dashCd-=dt;updateActiveSkillEffects(dt);if(currentRun.player.dashT>0){currentRun.player.dashT-=dt;if(currentRun.dashGhosts.length<12)currentRun.dashGhosts.push({x:currentRun.player.x,y:currentRun.player.y,t:.3,d:currentRun.player.ldir!=null?currentRun.player.ldir:2});movePlayer(Math.cos(currentRun.player.dashA)*currentRun.player.spd*3.4*dt,Math.sin(currentRun.player.dashA)*currentRun.player.spd*3.4*dt);if(currentRun.particles.length<450)currentRun.particles.push({x:currentRun.player.x,y:currentRun.player.y,vx:0,vy:0,t:.25,m:.25,c:'#f5b83d',s:5})}
 currentRun.player.hp=Math.min(currentRun.player.maxHp,currentRun.player.hp+currentRun.player.regen*dt);currentRun.player.hurt-=dt;
 currentRun.player.atkT=(currentRun.player.atkT||0)-dt;const BK=getSubclassAbility(currentRun.player.cls)||CLASS_BASE_STATS[currentRun.player.cls][4];for(const k in currentRun.player.ab){if(!AUTO_ABILITY_CASTERS[k]||!currentRun.player.ab[k])continue;currentRun.player.t[k]=(currentRun.player.t[k]||0)-dt;if(k===BK&&!attackInput.on){if(currentRun.player.t[k]<0)currentRun.player.t[k]=0;continue}if(currentRun.player.t[k]<=0){currentRun.damageSource=k;const n0=currentRun.projectiles.length,z0=currentRun.hazardZones.length,m0=currentRun.delayedStrikes.length,mi0=currentRun.minions.length;const level=currentRun.player.ab[k];currentRun.player.t[k]=k===BK?castWithSignatureAim(()=>AUTO_ABILITY_CASTERS[k](level)):AUTO_ABILITY_CASTERS[k](level);if(currentRun.player.echo&&randomUnit()<.08*currentRun.player.echo)currentRun.player.t[k]*=.15;for(let i=n0;i<currentRun.projectiles.length;i++)currentRun.projectiles[i].src=k;for(let i=z0;i<currentRun.hazardZones.length;i++)currentRun.hazardZones[i].src=k;for(let i=m0;i<currentRun.delayedStrikes.length;i++)currentRun.delayedStrikes[i].src=k;for(let i=mi0;i<currentRun.minions.length;i++)currentRun.minions[i].src=k;currentRun.damageSource='';if(k===BK&&currentRun.player.t[k]>.25){const look=signatureLookAngle(600);if(look!=null){currentRun.player.lookA=look;currentRun.player.atkT=.45}}}}
 if(currentRun.player.spin>0){currentRun.player.spin-=dt;currentRun.player.spinTick-=dt;if(currentRun.player.spinTick<=0){currentRun.player.spinTick=.2;const L=currentRun.player.ab.redemoinho,Rr=(85+8*L)*currentRun.player.area;for(const e of currentRun.enemies)if(!e.dead&&distanceBetween(e,currentRun.player)<Rr+e.r)damageEnemy(e,8+4*L,3)}}
 for(const k in ORBITING_ABILITIES){if(!currentRun.player.ab[k])continue;currentRun.damageSource=k;const o=ORBITING_ABILITIES[k],L=currentRun.player.ab[k],n=orbitingProjectileCount(k);for(let i=0;i<n;i++){const[ox,oy]=orbitingProjectilePosition(k,i,n);for(const e of currentRun.enemies)if(!e.dead&&e.orbCd<=0&&Math.hypot(e.x-ox,e.y-oy)<e.r+10){damageEnemy(e,o.d(L)*(currentRun.player.evo[k]?o.ed:1),3);e.orbCd=.35}}}
 if(currentRun.player.ab.aura){currentRun.damageSource='aura';currentRun.player.auraT=(currentRun.player.auraT||0)-dt;if(currentRun.player.auraT<=0){currentRun.player.auraT=.5;const L=currentRun.player.ab.aura,ev=currentRun.player.evo.aura,Rr=(90+10*L)*currentRun.player.area*(ev?1.5:1);for(const e of currentRun.enemies)if(!e.dead&&distanceBetween(e,currentRun.player)<Rr+e.r)damageEnemy(e,(5+3*L)*(ev?2:1))}}
 for(const z of currentRun.hazardZones){currentRun.damageSource=z.src||'';z.t-=dt;if(z.k==='trap'){for(const e of currentRun.enemies)if(!e.dead&&Math.hypot(e.x-z.x,e.y-z.y)<e.r+16){for(const o of currentRun.enemies)if(!o.dead&&Math.hypot(o.x-z.x,o.y-z.y)<z.R+o.r)o.stun=1;explodeAt(z.x,z.y,z.R,z.dmg,'#d9a066');z.t=0;break}}else{z.tk-=dt;if(z.tk<=0){z.tk=z.tick;for(const e of currentRun.enemies)if(!e.dead&&Math.hypot(e.x-z.x,e.y-z.y)<z.R+e.r){if(z.k==='curse')e.slow=.6;damageEnemy(e,z.dmg)}}}}
 for(const m of currentRun.minions){currentRun.damageSource=m.src||'invocar';m.t-=dt;m.cd-=dt;const t=findNearestEnemy(m.x,m.y,360);let tx=currentRun.player.x,ty=currentRun.player.y,near=70;if(t){tx=t.x;ty=t.y;near=t.r+m.r+2}const dx=tx-m.x,dy=ty-m.y,d=Math.hypot(dx,dy)||1;if(d>near){m.x+=dx/d*150*dt;m.y+=dy/d*150*dt;m.f=dx<0?-1:1}else if(t&&m.cd<=0){damageEnemy(t,m.dmg,2);m.cd=.6}}
 currentRun.minions=currentRun.minions.filter(m=>{if(m.t<=0){spawnParticleBurst(m.x,m.y,'#9be07a',6);return false}return true});
 currentRun.hazardZones=currentRun.hazardZones.filter(z=>z.t>0);
 // spawning
 if(!isInLimbo()&&currentRun.clearTimer<=0){currentRun.spawnTimer-=dt;if(currentRun.spawnTimer<=0){currentRun.spawnTimer=Math.max(.3,.95-.05*currentRun.phase)*(session.world===2?.8:1)*(currentRun.isBossPhase?2.2:1);const b=1+Math.floor(currentRun.phase/3);const rm=currentRun.levelMap.rooms[currentRun.levelMap.cur];if(!currentRun.isExploration||rm.arenaOn)for(let i=0;i<b&&currentRun.enemies.filter(e=>!e.idle).length<Math.min(160,(currentRun.isBossPhase?8:10)+currentRun.phase*3)&&(currentRun.isBossPhase||rm.k<rm.q);i++){const[x,y]=pickSpawnPosition();spawnEnemy(pickEnemyType(),x,y,randomUnit()<.04+currentRun.phase*.006,currentRun.isExploration&&rm.arenaOn?Math.max(baseEnemyLevel()+(rm.dep||0)+1,currentRun.player.lvl-2):0);rm.k++}}}
 if(!isInLimbo()&&currentRun.isBossPhase&&!currentRun.bossSpawned){currentRun.bossTimer-=dt;if(currentRun.bossTimer<=0){currentRun.bossSpawned=true;const a=randomUnit()*TAU;const bm=currentRun.levelMap.rooms[0];currentRun.boss=spawnEnemy((session.mode==='boss'?currentRun.phase===5:currentRun.phase!==phasesInWorld())?'golem':'lich',bm.x+bm.w/2,bm.y+bm.h*.3);spawnSpriteEffect('circle',currentRun.boss.x,currentRun.boss.y,7,.9);spawnSpriteEffect('aura',currentRun.boss.x,currentRun.boss.y-30,5,.9);if(session.mode==='boss'){currentRun.boss.hp*=1.5;currentRun.boss.maxHp=currentRun.boss.hp}showBanner(bossDisplayName(currentRun.boss),currentRun.boss.type==='golem'?'Mini chefe':'Chefão');view.shake=10;playSfx('boss_warn')}}
 if(!isInLimbo()&&currentRun.isExploration&&currentRun.clearTimer<=0)tickExploration(dt);
 if(!isInLimbo()&&!currentRun.isExploration&&!currentRun.isBossPhase&&currentRun.clearTimer<=0){const m=currentRun.levelMap.rooms[currentRun.levelMap.cur];if(m.started&&!m.done&&m.k>=m.q&&!currentRun.enemies.some(e=>!e.dead)){m.done=true;for(const g of currentRun.pickups)g.pull=1;if(currentRun.levelMap.cur<currentRun.levelMap.rooms.length-1){currentRun.levelMap.cors[currentRun.levelMap.cur].open=true;showBanner('Sala limpa!','O portão abriu')}else openExitPortal()}
  const nx=currentRun.levelMap.rooms[currentRun.levelMap.cur+1];if(nx&&m.done&&currentRun.player.y<nx.y+nx.h-30)startRoomWave(currentRun.levelMap.cur+1);
  const cm=currentRun.levelMap.rooms[currentRun.levelMap.cur];if(currentRun.levelMap.cur>0&&!cm.sealed&&currentRun.player.y<cm.y+cm.h-90){cm.sealed=true;currentRun.levelMap.cors[currentRun.levelMap.cur-1].open=false}}
 if(currentRun.exitPortal){currentRun.exitPortal.t+=dt;const dpo=Math.hypot(currentRun.player.x-currentRun.exitPortal.x,currentRun.player.y-currentRun.exitPortal.y);if(currentRun.exitPortal.mineExit&&dpo>90)currentRun.exitPortal.armed=1;if(dpo<34&&(!currentRun.exitPortal.mineExit||currentRun.exitPortal.armed)){clearPhase();return}}
 // enemies
 if(currentRun.player.stackT>0)currentRun.player.stackT-=dt;else currentRun.player.stack=0;currentRun.damageLogSeconds+=dt;
 for(const e of currentRun.enemies){if(e.dead)continue;if(e.dummy){e.flash-=dt;e.orbCd-=dt;e.slow-=dt;e.stun-=dt;if(e.spT>0)e.spT-=dt;continue}if(currentRun.levelMap.open&&e.idle&&Math.abs(e.x-currentRun.player.x)+Math.abs(e.y-currentRun.player.y)>1500)continue;if(e.spT>0)e.spT-=dt;e.moving=Math.abs(e.x-(e.px||e.x))+Math.abs(e.y-(e.py||e.y))>.3;e.px=e.x;e.py=e.y;if(e.burn>0){e.burn-=dt;const bd=e.burnD*dt;currentRun.damageBySource.brasas=(currentRun.damageBySource.brasas||0)+bd;e.hp-=bd;if(randomUnit()<dt*6)currentRun.particles.length<300&&currentRun.particles.push({x:e.x+(randomUnit()-.5)*e.r,y:e.y-e.r,vx:0,vy:-40,t:.4,m:.4,c:'#ff8a3c',s:3});if(e.hp<=0){killEnemy(e);continue}}e.hitCd-=dt;e.flash-=dt;e.orbCd-=dt;e.thorn-=dt;e.slow-=dt;
  const dx=currentRun.player.x-e.x,dy=currentRun.player.y-e.y,d=Math.hypot(dx,dy)||1;
  const ox=e.x,oy=e.y;e.alert=(e.alert||0)-dt;
  if(!e.idle&&!e.boss&&e.hx!=null&&Math.hypot(e.x-e.hx,e.y-e.hy)>700&&d>260){e.idle=true;e.calm=3;e.hp=e.maxHp;e.wx=e.hx;e.wy=e.hy;e.wt=3}if(e.calm>0)e.calm-=dt;
  if(e.stun>0)e.stun-=dt;else if(e.idle&&updateIdleEnemy(e,d,dt)){}else{if(e.sv==null){e.sv=.82+randomUnit()*.36;e.fo=(randomUnit()-.5)*1.1;e.ph=randomUnit()*TAU}let ux=dx/d,uy=dy/d,sp=e.spd*(e.slow>0?.5:1)*e.sv*(e.boss?1:(.8+.38*Math.max(0,Math.sin(clock.time*2.6+e.ph))));if(!e.boss&&!RANGED_ENEMY_ATTACKS[e.type]&&d>70){const fa=e.fo*Math.min(1,(d-70)/220)+Math.sin(clock.time*1.3+e.ph)*.18,c=Math.cos(fa),s2=Math.sin(fa);[ux,uy]=[ux*c-uy*s2,ux*s2+uy*c]}if(randomUnit()<dt*.25)e.fo=(randomUnit()-.5)*1.1;
   if(e.type==='snake'){const w=Math.sin(clock.time*9+e.id)*.9,c=Math.cos(w),s=Math.sin(w);[ux,uy]=[ux*c-uy*s,ux*s+uy*c]}
   if(e.type==='bat'||e.type==='bee'){const w=Math.sin(clock.time*4+e.id)*.7,c=Math.cos(w),s=Math.sin(w);[ux,uy]=[ux*c-uy*s,ux*s+uy*c]}
   if(!e.boss&&!RANGED_ENEMY_ATTACKS[e.type]&&e.dmg>0){const reach=e.r+currentRun.player.r+14;if(e.sl==null)e.sl=(e.id*2.399)%TAU;e.ac=(e.ac==null?randomUnit()*.8:e.ac)-dt;
    if(e.wu>0){e.wu-=dt;sp=0;e.wa=e.wa+Math.atan2(Math.sin(Math.atan2(dy,dx)-e.wa),Math.cos(Math.atan2(dy,dx)-e.wa))*Math.min(1,dt*2.5);if(e.wu<=0){let da=Math.atan2(dy,dx)-e.wa;da=Math.atan2(Math.sin(da),Math.cos(da));e.kx+=Math.cos(e.wa)*170;e.ky+=Math.sin(e.wa)*170;e.sw=.2;if(d<reach+18&&Math.abs(da)<1.15)damageHero(e.dmg);else if(currentRun.damageNumbers.length<80&&d<reach+60)currentRun.damageNumbers.push({x:currentRun.player.x,y:currentRun.player.y-40,t:.6,v:'esquivou',c:0});e.ac=1.15+randomUnit()*.7}}
    else if(d<reach+4){if(e.ac<=0){e.wu=e.elite?.62:.48;e.wa=Math.atan2(dy,dx);sp=0}else{const sg=(e.id%2?1:-1);ux=-dy/d*sg;uy=dx/d*sg;sp=e.spd*.3}}
    else if(d<240){const tx=currentRun.player.x+Math.cos(e.sl)*(reach-4),ty=currentRun.player.y+Math.sin(e.sl)*(reach-4),qx=tx-e.x,qy=ty-e.y,qd=Math.hypot(qx,qy)||1;const w=Math.min(1,(240-d)/140);ux=ux*(1-w)+qx/qd*w;uy=uy*(1-w)+qy/qd*w;const nn=Math.hypot(ux,uy)||1;ux/=nn;uy/=nn;if(qd<6&&d<reach+10){sp=0}}
    if(e.sw>0)e.sw-=dt}
   e.at=(e.at||0)-dt;{const RG=RANGED_ENEMY_ATTACKS[e.type];if(RG){if(RG.turret)sp=0;else if(RG.near!=null&&d<RG.near){ux=-ux;uy=-uy}else if(d<RG.far){const sg=(e.id%2?1:-1)*(Math.sin(clock.time*.8+(e.ph||0))>0?1:-1);ux=-dy/d*sg;uy=dx/d*sg;sp*=.45}e.atk-=dt;if(e.atk<=0&&d<RG.far+160&&isEnemyVisible(e)){e.atk=RG.cd*(.85+randomUnit()*.3);const ld=currentRun.player.moving?Math.min(90,currentRun.player.spd*d/RG.sp*.6):0,a=Math.atan2(dy+Math.sin(currentRun.player.fa)*ld,dx+Math.cos(currentRun.player.fa)*ld),n=RG.n||1;for(let i=0;i<n;i++)launchEnemyProjectile(e.x,e.y-16,a+(i-(n-1)/2)*(RG.turret?.45:.22),RG.sp,RG.k==='arrow'?6:7,e.dmg,RG.k);e.at=.5}}}
   if(e.boss){updateBossAttacks(e,dt,dx,dy);if(e.wind>0||e.tele>0||e.chg>0){e.wind-=dt;sp=0}}
   e.x+=ux*sp*dt;e.y+=uy*sp*dt}
  e.x+=e.kx*dt;e.y+=e.ky*dt;e.kx*=.86;e.ky*=.86;
  if(d<e.r+currentRun.player.r&&e.dmg>0){if(e.boss&&e.hitCd<=0){damageHero(e.dmg);e.hitCd=.7}if(currentRun.player.ab.espinhos&&e.thorn<=0){currentRun.damageSource='espinhos';damageEnemy(e,(6+6*currentRun.player.ab.espinhos)*(currentRun.player.evo.espinhos?3:1));e.thorn=.4}}
  if(currentRun.isExploration||isInLimbo()){if(!isWalkable(e.x,e.y,e.r)){if(isWalkable(e.x,oy,e.r))e.y=oy;else if(isWalkable(ox,e.y,e.r))e.x=ox;else if(isWalkable(ox,oy,e.r)){e.x=ox;e.y=oy}}}else{const m=currentRun.levelMap.rooms[currentRun.levelMap.cur];e.x=clamp(e.x,m.x+e.r,m.x+m.w-e.r);e.y=clamp(e.y,m.y+e.r+6,m.y+m.h-e.r*.6)}}
 for(let i=0;i<currentRun.enemies.length;i++){const a=currentRun.enemies[i];if(a.dead||a.dummy)continue;if(currentRun.levelMap.open&&Math.abs(a.x-currentRun.player.x)+Math.abs(a.y-currentRun.player.y)>1100)continue;for(let j=i+1;j<currentRun.enemies.length;j++){const b=currentRun.enemies[j];if(b.dead||b.dummy)continue;const dx=b.x-a.x,dy=b.y-a.y,rr=a.r+b.r;if(Math.abs(dx)>rr||Math.abs(dy)>rr)continue;const d=Math.hypot(dx,dy)||.01;if(d<rr){const o=(rr-d)/2,nx=dx/d*o,ny=dy/d*o;if(a.boss){b.x+=nx*2;b.y+=ny*2}else if(b.boss){a.x-=nx*2;a.y-=ny*2}else{a.x-=nx;a.y-=ny;b.x+=nx;b.y+=ny}}}}
 currentRun.enemies=currentRun.enemies.filter(e=>!e.dead);
 // projectiles
 for(const o of currentRun.projectiles){currentRun.damageSource=o.src||'';o.age+=dt;o.life-=dt;
  if(o.k==='axe'){if(!o.back&&o.age>.45){o.back=true;o.hit.clear()}if(o.back){const a=Math.atan2(currentRun.player.y-o.y,currentRun.player.x-o.x);o.vx=Math.cos(a)*460;o.vy=Math.sin(a)*460;if(Math.hypot(currentRun.player.x-o.x,currentRun.player.y-o.y)<20)o.life=0}}
  o.x+=o.vx*dt;o.y+=o.vy*dt;if((currentRun.isExploration||isInLimbo())&&!isWalkable(o.x,o.y,0,true)){o.life=0;if(o.k!=='fire')spawnParticleBurst(o.x,o.y,'#9a8f84',3)}
  for(const e of currentRun.enemies){if(e.dead||o.hit.has(e)||o.life<=0)continue;if(Math.hypot(e.x-o.x,e.y-o.y)<e.r+o.r){if(o.k==='fire'){explodeAt(o.x,o.y,o.R,o.dmg);o.life=0;o.done=1;break}damageEnemy(e,o.dmg,o.k==='mis'?2:4);if(o.k==='mis')currentRun.impactEffects.push({k:'pop',x:o.x,y:o.y,t:.3,m:.3,rgb:'170,130,255',a:randomUnit()*6});if(o.slow)e.slow=2;if(o.poison){e.burn=3;e.burnD=o.poison}if(o.heal)currentRun.player.hp=Math.min(currentRun.player.maxHp,currentRun.player.hp+o.heal);o.hit.add(e);o.pierce--;if(o.pierce<0)o.life=0}}
  if(o.life<=0&&o.k==='fire'&&!o.done){o.done=1;explodeAt(o.x,o.y,o.R,o.dmg)}}
 currentRun.projectiles=currentRun.projectiles.filter(o=>o.life>0);
 for(const o of currentRun.enemyProjectiles){o.t-=dt;o.x+=o.vx*dt;o.y+=o.vy*dt;if((currentRun.isExploration||isInLimbo())&&!isWalkable(o.x,o.y,0,true))o.t=0;if(Math.hypot(o.x-currentRun.player.x,o.y-currentRun.player.y)<o.r+currentRun.player.r-2){damageHero(o.dmg);o.t=0}}
 currentRun.enemyProjectiles=currentRun.enemyProjectiles.filter(o=>o.t>0);
 for(const w of currentRun.telegraphs){w.t-=dt;if(w.f){w.x=w.f.x;w.y=w.f.y;if(w.f.dead)w.t=-1}if(w.t<=0&&w.t>-1){if(Math.hypot(currentRun.player.x-w.x,currentRun.player.y-w.y)<w.R+currentRun.player.r)damageHero(w.dmg);currentRun.effects.push({k:'ring',x:w.x,y:w.y,R:w.R,t:.3,m:.3,c:'#ff5a4a',fill:true});if(w.R>90){for(let i=0;i<7;i++){const an=i/7*TAU;spawnSpriteEffect('rock',w.x+Math.cos(an)*w.R*.6,w.y+Math.sin(an)*w.R*.5,2.6,.6)}spawnSpriteEffect('rock',w.x,w.y-8,3.2,.6)}else spawnSpriteEffect('rock',w.x,w.y-8,Math.min(3.4,w.R/17),.6);spawnParticleBurst(w.x,w.y,'#9a8f84',12);if(w.sh)for(let i=0;i<w.sh;i++)launchEnemyProjectile(w.x,w.y,i/w.sh*TAU+randomUnit(),190,7,9,'shard');if(w.sw)for(let i=0;i<w.sw;i++)currentRun.shockwaves.push({x:w.x,y:w.y,r:20,dl:i*.4,hit:0});view.shake=Math.min(12,view.shake+5)}}
 currentRun.telegraphs=currentRun.telegraphs.filter(w=>w.t>0);
 for(const s2 of currentRun.shockwaves){if(s2.dl>0){s2.dl-=dt;continue}s2.r+=230*dt;if(!s2.hit&&currentRun.player.dashT<=0&&Math.abs(Math.hypot(currentRun.player.x-s2.x,currentRun.player.y-s2.y)-s2.r)<16){damageHero(18);s2.hit=1}}currentRun.shockwaves=currentRun.shockwaves.filter(s2=>s2.r<620);
 for(const b of currentRun.boulders)b.t-=dt;currentRun.boulders=currentRun.boulders.filter(b=>b.t>0);
 for(const m of currentRun.delayedStrikes){m.t-=dt;if(m.t<=0){currentRun.damageSource=m.src||'';explodeAt(m.x,m.y,m.R,m.dmg,m.holy?'#fff3a0':'#ff7b2a');view.shake=Math.min(12,view.shake+3)}}
 currentRun.delayedStrikes=currentRun.delayedStrikes.filter(m=>m.t>0);
 // gems
 for(const g of currentRun.pickups){const dx=currentRun.player.x-g.x,dy=currentRun.player.y-g.y,d=Math.hypot(dx,dy);if(d<currentRun.player.magnet||g.pull){g.pull=1;const s=Math.min(d,(560)*dt);g.x+=dx/(d||1)*s;g.y+=dy/(d||1)*s}
  if(d<currentRun.player.r+8){g.got=1;if(isInLimbo()){if(g.k==='heal'){currentRun.player.hp=Math.min(currentRun.player.maxHp,currentRun.player.hp+g.v);currentRun.damageNumbers.push({x:currentRun.player.x,y:currentRun.player.y-24,t:.8,v:'+'+g.v,c:0,h:1})}continue}if(g.k==='item'){addToInventory(g.it);currentRun.damageNumbers.push({x:currentRun.player.x,y:currentRun.player.y-30,t:1.6,v:CLASS_SLOT_NAMES[session.heroClass][g.it.s as EquipSlot]+' '+RARITY_TIERS[g.it.c][0]+'!',c:1});spawnParticleBurst(currentRun.player.x,currentRun.player.y,RARITY_TIERS[g.it.c][1],14)}else if(g.k==='chest'){currentRun.luckyChests++;currentRun.coins+=15;getClassSave().coins+=15;if(randomUnit()<.4)addToInventory(createItem(EQUIP_SLOTS[randomUnit()*3|0],rollItemRarity(1)));spawnParticleBurst(currentRun.player.x,currentRun.player.y,'#f5b83d',16);playSfx('chest')}else if(g.k==='heal'){currentRun.player.hp=Math.min(currentRun.player.maxHp,currentRun.player.hp+g.v);currentRun.damageNumbers.push({x:currentRun.player.x,y:currentRun.player.y-24,t:.8,v:'+'+g.v,c:0,h:1})}else if(g.k==='ore'||g.k==='gem'){const mk=g.k as 'ore'|'gem';getCraftingMaterials()[mk]++;incrementQuestCounter(mk);currentRun.damageNumbers.push({x:currentRun.player.x,y:currentRun.player.y-30,t:.9,v:g.k==='gem'?'+1 cristal':'+1 minério',c:g.k==='gem'?1:0});playSfx('coin',{volume:.75})}else if(g.k==='xp'){gainExperience(g.v*currentRun.player.xpMul)}else{const v=Math.floor(g.v*(currentRun.player.coinMul||1)+randomUnit());currentRun.coins+=v;getClassSave().coins+=v;playSfx('coin',{volume:.7})}}}
 currentRun.pickups=currentRun.pickups.filter(g=>!g.got);
 if(currentRun.pickups.length>350)currentRun.pickups.splice(0,currentRun.pickups.length-350);

 for(const f of currentRun.effects)f.t-=dt;currentRun.effects=currentRun.effects.filter(f=>f.t>0);updateImpactEffects(dt);
 for(const q of currentRun.particles){q.t-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=.92;q.vy*=.92}currentRun.particles=currentRun.particles.filter(q=>q.t>0);
 for(const n of currentRun.damageNumbers){n.t-=dt;n.y-=30*dt}currentRun.damageNumbers=currentRun.damageNumbers.filter(n=>n.t>0);
 view.shake*=.88;
 if(currentRun.pendingLevelUps>0&&session.screen==='play')openLevelUpChoice()}
