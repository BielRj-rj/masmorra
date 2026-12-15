/** Interior rooms (tavern and player house): rendering, furniture and interactive triggers. */


import { EFFECT_FRAME_COUNTS } from '../data/assets';
import { INTERIOR_RESIDENTS } from '../data/npcs';
import { WORLD_THEMES } from '../data/story';
import { addChestKeys, getClassSave } from '../game/character-save';
import { heroDisplayName } from '../game/characters';
import { clock } from '../game/clock';
import { hasFurniture } from '../game/furniture';
import { describeReward, grantReward } from '../game/npc-quests';
import { getQuestCounter } from '../game/quest-counters';
import { persistSave } from '../game/save-storage';
import { session } from '../game/session';
import { bestPhaseReached, phasesInWorld } from '../game/world-progress';
import { drawGroundShadow, drawOutlinedLabel, drawSpeechBubble, fillRadialGlow, hexToRgb } from '../render/canvas-shapes';
import { drawHubDebugOverlay } from '../render/debug-overlay';
import { dirOfA } from '../render/glow';
import { drawTownHero } from '../render/hero-sprites';
import { nightDarkness, type ViewportCanvas } from '../render/lighting';
import { drawLpcSprite } from '../render/lpc-sprites';
import { drawEffectFrameOn, drawPropSpriteOn } from '../render/sprites';
import { flushTopLayer, topLayerQueue, type DepthSortedDraw } from '../render/top-layer';
import { view } from '../render/view';
import { openChoiceDialogue, openNpcDialogue, openStoryDialogue, openSimpleStoryDialogue } from '../ui/dialogue';
import { tryTutorialTalk } from '../game/tutorial-flow';
import { requireElement } from '../ui/dom';
import { refreshMainMenu } from '../ui/menu';
import { showTownToast } from '../ui/notifications';
import { renderTownHud } from '../ui/town-hud';
import { HUB_HERO_RADIUS, stepHubHeroMovement } from './free-movement';
import { hubLocation } from './hub-location';
import { drawBed, drawRoomFloorAndWalls, drawTavernTable } from './room-render';
import { buildInteriorRoom, getResidentQuestState, hasResidentQuestReady } from './rooms';
import { getRoomColliderSpace } from './town-colliders';
import { TOWN_DOORS } from './town-layout';
import { townCamera, townHero, townInput, type TownPendingAction } from './town-state';
import { showZoneTitle } from './zone-map';
import { TAU } from '@shared/math';

export function enterRoom(k: string){hubLocation.room=buildInteriorRoom(k);townHero.x=townHero.tx=hubLocation.room.door.x;townHero.y=townHero.ty=hubLocation.room.door.y-40;townCamera.x=townHero.x;townCamera.y=townHero.y;townInput.promptKey=null;townInput.pendingAction=null;showZoneTitle(TOWN_DOORS[k].n);renderTownHud()}

export function exitRoom(){const d=TOWN_DOORS[hubLocation.room!.k];hubLocation.room=null;townHero.x=townHero.tx=d.x;townHero.y=townHero.ty=d.y+30;townCamera.x=townHero.x;townCamera.y=townHero.y;townInput.promptKey=null;townInput.pendingAction=null;renderTownHud()}

export function drawRoom(_t: number, c: ViewportCanvas, dt: number){const R=hubLocation.room!,dpr=Math.min(2,devicePixelRatio||1),cw=c.width,ch=c.height;
 const roomSpace = getRoomColliderSpace(R);
 stepHubHeroMovement(dt, roomSpace, 140);
 let near: TownPendingAction | null=null,bd=1e9;for(const n of R.npc){const d=Math.hypot(townHero.x-n.x,townHero.y-n.y);if(d<70&&d<bd){bd=d;near={k:'rn',id:n.id}}}if(Math.hypot(townHero.x-R.door.x,townHero.y-R.door.y)<50)near={k:'out'};if(R.k==='casa'){if(Math.hypot(townHero.x-90,townHero.y-230)<70)near={k:'bed'};if(townHero.y<200&&townHero.x>150&&townHero.x<300)near={k:'tro'}}
 const key=near?near.k+(near.id||''):'';if(key!==townInput.promptKey){townInput.promptKey=key;const b=requireElement('tprompt');if(!near)b.hidden=true;else{b.hidden=false;b.textContent=near.k==='rn'?`💬 Falar com ${INTERIOR_RESIDENTS[near.id!].n}`:near.k==='out'?'🚪 Sair':near.k==='bed'?(nightDarkness()>.2?'🛏 Dormir até de manhã':'🛏 Cochilar até a noite'):'🏆 Ver troféus';b.dataset.k=JSON.stringify(near)}}
 if(townInput.pendingAction&&!townHero.mv&&near&&JSON.stringify(near)===JSON.stringify(townInput.pendingAction)){const q=townInput.pendingAction;townInput.pendingAction=null;runRoomAction(q)}else if(townInput.pendingAction&&!townHero.mv&&Math.hypot(townHero.x-townHero.tx,townHero.y-townHero.ty)<4)townInput.pendingAction=null;
 const Zm=Math.min(cw/(R.W+20),ch/(R.H+60)),ox=(cw-R.W*Zm)/2,oy=Math.max(10*dpr,(ch-R.H*Zm)/2-30*dpr);c._v={Z:Zm,camX:(cw/2-ox)/Zm,camY:(ch/2-oy)/Zm,vw:cw/Zm,vh:ch/Zm,dpr};
 const g=c.getContext('2d')!;g.setTransform(1,0,0,1,0,0);g.fillStyle='#0c0a1a';g.fillRect(0,0,cw,ch);g.setTransform(Zm,0,0,Zm,ox,oy);g.imageSmoothingEnabled=false;drawRoomFloorAndWalls(g,R);
 const O: DepthSortedDraw[]=[];
 if(R.k==='taverna'){O.push([190,()=>{g.fillStyle='#5a3a22';g.fillRect(60,150,320,40);g.fillStyle='#7a5232';g.fillRect(56,146,328,10);for(let i=0;i<5;i++){g.fillStyle='#e8b04a';g.fillRect(90+i*60,136,7,10)}}]);O.push([96,()=>{drawPropSpriteOn(g,'shelf',220,96,1.4);drawPropSpriteOn(g,'barrels',50,150,.9);drawPropSpriteOn(g,'barrels',390,150,.9)}]);
  for(const tb of R.tables)O.push([tb[1],()=>drawTavernTable(g,tb[0],tb[1])]);
  for(const st of R.sit)O.push([st.y,()=>{drawGroundShadow(g,st.x,st.y,14,5);g.save();g.translate(st.x,st.y);const o=view.ctx;view.ctx=g;drawLpcSprite(st.spr,st.dir,false,0,1);view.ctx=o;g.restore();topLayerQueue.push(()=>{drawOutlinedLabel(g,st.x,st.y-58,st.n,'#9ad5ff',9);if((clock.time%9)<3)drawSpeechBubble(g,st.x,st.y-64,['Esse Golem...','Saúde!','Bora pro Mundo 2?'][(clock.time/9|0)%3])})}])}
 else if(R.k==='ferraria')queueForgeInterior(g,O);
 else{ // casa do herói
  queueHouseInterior(g,O)}
 const N2=R.npc.map((n: { id: string; x: number; y: number; dir: number })=>({...n,...INTERIOR_RESIDENTS[n.id]}));for(const n of N2)O.push([n.y,()=>{drawGroundShadow(g,n.x,n.y,15,6);g.save();g.translate(n.x,n.y);const o=view.ctx;view.ctx=g;drawLpcSprite(n.spr,Math.hypot(townHero.x-n.x,townHero.y-n.y)<110?dirOfA(Math.atan2(townHero.y-n.y,townHero.x-n.x)):n.dir,false,0,1);view.ctx=o;g.restore();drawOutlinedLabel(g,n.x,n.y-60,n.n,'#fff',10);if(hasResidentQuestReady(n.id)){g.fillStyle='#ffd76b';g.strokeStyle='#0c0a2e';g.lineWidth=3;g.font='900 22px Fredoka,sans-serif';g.textAlign='center';const b=Math.sin(clock.time*5)*3;g.strokeText('!',n.x,n.y-70+b);g.fillText('!',n.x,n.y-70+b)}}]);
 O.push([townHero.y,()=>drawTownHero(g,townHero.x,townHero.y,townHero.dir,townHero.mv,townHero.wt)]);O.sort((a,b)=>a[0]-b[0]);for(const o of O)o&&o[1]&&o[1]();g.save();g.globalAlpha=.38;drawTownHero(g,townHero.x,townHero.y,townHero.dir,townHero.mv,townHero.wt);g.restore();flushTopLayer();drawHubDebugOverlay(g,roomSpace,HUB_HERO_RADIUS);
 if(R.k==='taverna'){const fx=340;g.fillStyle='#4a4652';g.fillRect(fx-34,30,68,66);g.fillStyle='#120e18';g.fillRect(fx-22,56,44,40);drawEffectFrameOn(g,'fire',((clock.time*10)|0)%(EFFECT_FRAME_COUNTS.fire||4),fx,86,1);g.save();g.globalCompositeOperation='lighter';fillRadialGlow(g,fx,80,110,'255,150,50',.32+Math.sin(clock.time*9)*.05);for(const tb of R.tables)fillRadialGlow(g,tb[0],tb[1]-30,50,'255,200,110',.2);g.restore()}
 g.setTransform(1,0,0,1,0,0);const vg=g.createRadialGradient(cw/2,ch/2,Math.min(cw,ch)*.3,cw/2,ch/2,Math.max(cw,ch)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(5,4,20,.55)');g.fillStyle=vg;g.fillRect(0,0,cw,ch)}

export function runRoomAction(q: TownPendingAction){if(q.k==='out'){exitRoom();return}if(q.k==='bed'){const night=nightDarkness()>.2;window.__hour=night?9:22;session.save.tod=window.__hour;session.save.todU=Date.now()+2*3600e3;persistSave();showZoneTitle(night?'☀ Bom dia!':'🌙 Boa noite...');townInput.promptKey=null;return}if(q.k==='tro'){const n=[1,2,3,4,5,6,7,8,9,10].filter(w=>bestPhaseReached(w)>=phasesInWorld(w)).length;showTownToast(n?`🏆 ${n} chefe${n>1?'s':''} final${n>1?'is':''} derrotado${n>1?'s':''}`:'🏆 Nenhum troféu ainda. Derrote o chefe final de um mundo!');return}
 if(q.id==='ferreiro'){if(!tryTutorialTalk('ferreiro'))openNpcDialogue('ferreiro');return}
 const N=INTERIOR_RESIDENTS[q.id!],cq=getResidentQuestState();
 if(q.id==='tonho'){if(!cq.farm){openChoiceDialogue(N,['Ô herói! Ajuda um velho...','Os monstros invadiram minha fazenda e comeram toda a colheita de abóbora.','Se você derrotar 60 monstros por aí, eles vão pensar duas vezes antes de voltar. Mas eu sou pobre... o que você diz?'],[['🤝 Ajudo de graça',()=>{cq.farm={s:'on',b:getQuestCounter('kill'),free:1};persistSave();showTownToast('📜 Missão: derrote 60 monstros (por bondade)')}],['💰 Só por 200 moedas adiantado',()=>{cq.farm={s:'on',b:getQuestCounter('kill'),free:0};getClassSave().coins+=200;persistSave();refreshMainMenu();showTownToast('📜 Missão: derrote 60 monstros (+200 moedas)')}]]);return}
  if(cq.farm.s==='on'){const v=getQuestCounter('kill')-cq.farm.b;if(v>=60){cq.farm.s='done';const r=cq.farm.free?{c:300,k:[0,1,0]}:{c:100};session.save.repB=session.save.repB||{};if(cq.farm.free){session.save.repB.rei=(session.save.repB.rei||0)+1;session.save.repCap=(session.save.repCap||0)+1}grantReward(r);openStoryDialogue(N,cq.farm.free?['Você salvou minha fazenda... e não cobrou nada!','Toma, é a chave que meu avô guardava. E vou contar pro Rei e pro Capitão o que você fez.']:['Tá feito? Bom trabalho.','Toma o resto do pagamento. Negócio é negócio.'],()=>showTownToast('Recompensa: '+describeReward(r)));return}openSimpleStoryDialogue(N,[`Ainda faltam ${60-v} monstros, herói. Força!`]);return}
  openSimpleStoryDialogue(N,['Graças a você, as abóboras voltaram a crescer!']);return}
 if(q.id==='rosa'){if(cq.farm&&cq.farm.s==='done'&&!cq.chest){openChoiceDialogue(N,['Psiu... chega mais perto.','O Seu Tonho achou um baú trancado na fazenda depois que você espantou os monstros. Tem um símbolo do Rei Lich nele.','Você pode abrir agora... ou entregar pro Rei Aldric. Ele ia gostar.'],[['🗝 Abrir agora',()=>{cq.chest='open';const luck=Math.random()<.6;if(luck){addChestKeys(2,1);showTownToast('✨ Dentro tinha 1 chave épica!')}else{getClassSave().coins=Math.max(0,getClassSave().coins-100);showTownToast('💀 Era uma armadilha! Você perdeu 100 moedas')}persistSave();refreshMainMenu()}],['👑 Entregar ao Rei',()=>{cq.chest='king';session.save.repB=session.save.repB||{};session.save.repB.rei=(session.save.repB.rei||0)+2;grantReward({c:250});showTownToast('👑 O Rei ficou grato: +250 moedas e mais amizade')}]]);return}
  openSimpleStoryDialogue(N,[N.hi[Math.random()*N.hi.length|0]]);return}
 if(q.id==='bardo'){if(!cq.song){openChoiceDialogue(N,['Ei, herói! Que tal eu compor uma canção sobre você?','Por 100 moedas, toda a taverna vai saber seu nome. Fama atrai amigos... e desconto.'],[['🎵 Pagar 100 moedas',()=>{if(getClassSave().coins<100){showTownToast('Moedas insuficientes');return}getClassSave().coins-=100;cq.song=1;session.save.repB=session.save.repB||{};for(const k of['mercador','ferreiro','arena'])session.save.repB[k]=(session.save.repB[k]||0)+1;persistSave();refreshMainMenu();showZoneTitle('♪ A Balada de '+heroDisplayName()+' ♪');showTownToast('💖 +1 amizade com Zara, Borin e Gruk')}],['Agora não',()=>{}]]);return}
  openSimpleStoryDialogue(N,[`♪ ${heroDisplayName()}, ${heroDisplayName()}, matou monstro sem parar... ♪`]);return}}

export function queueHouseInterior(g: CanvasRenderingContext2D, O: DepthSortedDraw[]){
 if(hasFurniture('tapete'))O.push([0,()=>{const x=210,y=340;g.fillStyle='#7a1f2a';g.fillRect(x-100,y-60,200,120);g.fillStyle='#ffd76b';g.strokeStyle='#ffd76b';g.lineWidth=3;g.strokeRect(x-92,y-52,184,104);g.fillStyle='#2a3a7a';g.beginPath();g.moveTo(x,y-40);g.lineTo(x+60,y);g.lineTo(x,y+40);g.lineTo(x-60,y);g.fill();g.fillStyle='#c0303a';g.beginPath();g.moveTo(x,y-20);g.lineTo(x+28,y);g.lineTo(x,y+20);g.lineTo(x-28,y);g.fill();for(let k=0;k<12;k++){g.fillStyle='#e8d8a0';g.fillRect(x-100+k*17,y+60,3,6);g.fillRect(x-100+k*17,y-66,3,6)}}]);
 if(hasFurniture('quadro'))O.push([1,()=>{g.fillStyle='#8a5a1a';g.fillRect(186,14,48,40);g.fillStyle='#ffd76b';g.fillRect(189,17,42,34);g.fillStyle='#3b6fb0';g.fillRect(192,20,36,28);g.save();g.translate(210,46);const o=view.ctx;view.ctx=g;drawLpcSprite(session.heroClass,2,false,0,.45);view.ctx=o;g.restore()}]);
 if(hasFurniture('lareira'))O.push([96,()=>{const x=355;g.fillStyle='#6d6a73';g.fillRect(x-40,20,80,80);g.fillStyle='#8a8792';g.fillRect(x-46,16,92,8);g.fillStyle='#57525e';for(let k=0;k<4;k++)g.fillRect(x-40,32+k*16,80,2);g.fillStyle='#120e18';g.beginPath();g.arc(x,74,22,Math.PI,0);g.lineTo(x+22,100);g.lineTo(x-22,100);g.fill();drawEffectFrameOn(g,'fire',((clock.time*10)|0)%(EFFECT_FRAME_COUNTS.fire||4),x,96,1);g.save();g.globalCompositeOperation='lighter';fillRadialGlow(g,x,90,120,'255,140,40',.28+Math.sin(clock.time*9)*.05);g.restore()}]);
 if(hasFurniture('estante'))O.push([100,()=>drawPropSpriteOn(g,'shelf',90,100,.9)]);
 if(hasFurniture('lustre'))O.push([999,()=>{const x=210,y=210;g.fillStyle='#3a2a20';g.fillRect(x-1,96,2,y-96-8);g.fillStyle='#8a6a2a';g.fillRect(x-26,y-8,52,4);for(let k=0;k<5;k++){const cx=x-22+k*11;g.fillStyle='#f4efe6';g.fillRect(cx-1,y-16,3,8);g.fillStyle='#ffb347';g.fillRect(cx-1,y-20+Math.sin(clock.time*9+k),3,4)}g.save();g.globalCompositeOperation='lighter';fillRadialGlow(g,x,y-14,110,'255,200,110',.22);g.restore()}]);
 O.push([215,()=>drawBed(g,32,112,hasFurniture('cama2'))]);
 // troféus
 O.push([170,()=>{g.fillStyle='#6a4428';g.fillRect(150,156,150,10);g.fillStyle='#8a5a32';g.fillRect(146,152,158,5);for(let w=1;w<=5;w++){const x=162+(w-1)*31,y=150,ok=bestPhaseReached(w)>=phasesInWorld(w);if(ok){g.fillStyle='#ffd76b';g.fillRect(x-7,y-4,14,4);g.fillRect(x-2,y-10,4,6);g.fillStyle=WORLD_THEMES[w][3];g.beginPath();g.arc(x,y-18,9,0,TAU);g.fill();g.fillStyle='#0c0a2e';g.fillRect(x-4,y-21,3,3);g.fillRect(x+1,y-21,3,3);g.save();g.globalCompositeOperation='lighter';fillRadialGlow(g,x,y-18,22,hexToRgb(WORLD_THEMES[w][3]),.4);g.restore()}else{g.fillStyle='#4a3a2a';g.fillRect(x-7,y-4,14,4);drawOutlinedLabel(g,x,y-10,'?','#777',12)}}drawOutlinedLabel(g,225,128,'TROFÉUS','#ffd76b',10)}]);
 if(hasFurniture('armadura'))O.push([250,()=>{const x=380,y=250;drawGroundShadow(g,x,y,14,4);g.fillStyle='#5a3a22';g.fillRect(x-2,y-60,4,60);g.fillRect(x-12,y-2,24,4);g.fillStyle='#b8bcc8';g.fillRect(x-12,y-50,24,24);g.fillStyle='#8a8e9a';g.fillRect(x-12,y-30,24,4);g.fillStyle='#c9ccd6';g.beginPath();g.arc(x,y-58,9,Math.PI,0);g.fill();g.fillRect(x-9,y-58,18,8);g.fillStyle='#0c0a2e';g.fillRect(x-6,y-55,12,2);g.fillStyle='#c0303a';g.fillRect(x-1,y-72,3,8)}]);
 if(hasFurniture('mesa'))O.push([392,()=>{drawGroundShadow(g,300,392,40,8);drawPropSpriteOn(g,'table',300,394,1.1);drawPropSpriteOn(g,'chair',256,396,.9);drawPropSpriteOn(g,'chair',344,396,.9);g.fillStyle='#e8b04a';g.fillRect(296,362,8,8)}]);
 if(hasFurniture('bau'))O.push([300,()=>{drawPropSpriteOn(g,'chesto',70,300,1.3);g.save();g.globalCompositeOperation='lighter';fillRadialGlow(g,70,284,30,'255,210,80',.3+Math.sin(clock.time*3)*.1);g.restore()}]);
 if(hasFurniture('planta'))for(const p of[[30,500],[392,500],[30,250]])O.push([p[1],()=>{const x=p[0],y=p[1];drawGroundShadow(g,x,y,12,4);g.fillStyle='#a8602f';g.fillRect(x-9,y-14,18,14);g.fillStyle='#8a4a22';g.fillRect(x-10,y-16,20,4);for(let k=0;k<7;k++){const a=-Math.PI/2+(k-3)*.4+Math.sin(clock.time*1.5+k)*.05;g.fillStyle=k%2?'#3f8a4a':'#2f6a3a';g.beginPath();g.ellipse(x+Math.cos(a)*12,y-18+Math.sin(a)*14,4,9,a+Math.PI/2,0,TAU);g.fill()}}]);
 if(!Object.keys(session.save.furn||{}).length)O.push([480,()=>drawOutlinedLabel(g,210,470,'Compre móveis com a Zara (aba Casa)','#cfc8ff',9)])}

/** Borin's forge: furnace with live fire, anvil in front of him, weapon rack and barrels. */
function queueForgeInterior(g: CanvasRenderingContext2D, O: DepthSortedDraw[]){
 O.push([190,()=>{const fx=360;g.fillStyle='#4a4652';g.fillRect(fx-60,60,120,130);g.fillStyle='#3a3640';for(let y=66;y<186;y+=16)for(let x=fx-56+(y/16%2)*10;x<fx+56;x+=22)g.fillRect(x,y,18,2);g.fillStyle='#120e18';g.fillRect(fx-36,112,72,70);drawEffectFrameOn(g,'fire',((clock.time*10)|0)%(EFFECT_FRAME_COUNTS.fire||4),fx,176,1.3);g.save();g.globalCompositeOperation='lighter';fillRadialGlow(g,fx,160,170,'255,130,40',.38+Math.sin(clock.time*9)*.06);g.restore()}]);
 O.push([170,()=>{g.fillStyle='#5a3a22';g.fillRect(36,110,90,12);g.fillRect(36,150,90,12);g.fillStyle='#3a2414';g.fillRect(40,100,8,72);g.fillRect(114,100,8,72);g.fillStyle='#c9ccd6';for(let i=0;i<4;i++){g.fillRect(52+i*16,84,4,30);g.fillRect(48+i*16,110,12,3)}}]);
 O.push([150,()=>{drawPropSpriteOn(g,'barrels',60,190,.9)}]);
 O.push([272,()=>{g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(220,272,48,9,0,0,TAU);g.fill();g.fillStyle='#3d3f48';g.fillRect(196,250,48,20);g.fillStyle='#5a5d6a';g.fillRect(178,240,86,14);g.fillRect(256,244,18,6);g.fillStyle='#7a7e8c';g.fillRect(180,240,82,3)}]);
}
