/** World map tab: stage nodes, locks and floating island canvas illustration. */


import { CLASS_NAMES } from '../data/classes';
import { STORY_CHAPTERS, WORLD_THEMES } from '../data/story';
import { loadSavedRun } from '../game/save-storage';
import { session } from '../game/session';
import { bestPhaseReached, phasesInWorld } from '../game/world-progress';
import { drawHero } from '../render/hero-sprites';
import { heroDrawers } from '../render/procedural-sprites';
import { loadedImages } from '../render/sprites';
import { view } from '../render/view';
import { bossPortrait, renderWorldMapBackground } from '../render/world-map-art';
import { getElement, requireElement } from './dom';
import { menuState } from './menu-state';
import { TAU } from '@shared/math';

export function drawFloatingIsland(t: number){const c=getElement<HTMLCanvasElement>('island');if(!c)return;const cw=Math.round(c.clientWidth*2),ch=Math.round(c.clientHeight*2);if(cw<10||ch<10)return;if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}const g=c.getContext('2d')!;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cw,ch);const SC=Math.min(cw/720,ch/720)*1.05;g.setTransform(SC,0,0,SC,cw/2-360*SC,ch/2-360*SC+Math.sin(t*1.2)*6*SC);g.imageSmoothingEnabled=false;
 // clouds
 g.fillStyle='rgba(255,255,255,.55)';for(let i=0;i<6;i++){const x=((i*170+t*12)%1000)-140,y=120+((i*97)%380);g.beginPath();g.ellipse(x,y,70,22,0,0,TAU);g.ellipse(x+40,y-12,50,20,0,0,TAU);g.fill()}
 // island body
 g.save();g.beginPath();g.ellipse(360,430,250,80,0,0,TAU);g.clip();if(loadedImages.m_grass){for(let y=340;y<520;y+=64)for(let x=100;x<620;x+=64)g.drawImage(loadedImages.m_grass,0,160,32,32,x,y,64,64)}g.restore();
 g.fillStyle='#6b4423';g.beginPath();g.moveTo(110,440);g.quadraticCurveTo(360,780,610,440);g.quadraticCurveTo(360,520,110,440);g.fill();
 g.fillStyle='#4a2e16';g.beginPath();g.moveTo(170,470);g.quadraticCurveTo(360,720,550,470);g.quadraticCurveTo(360,530,170,470);g.fill();
 for(let i=0;i<9;i++){g.fillStyle=i%2?'#7a5030':'#5a3a20';const x=150+i*48,y=470+Math.sin(i)*10;g.fillRect(x,y,26,40+((i*37)%60))}
 g.strokeStyle='#2e1c0c';g.lineWidth=6;g.beginPath();g.ellipse(360,430,250,80,0,0,Math.PI);g.stroke();
 if(loadedImages.m_tree){for(const [x,y,s2] of [[170,430,1.3],[560,440,1.3],[220,470,1.1],[510,480,1]]){g.drawImage(loadedImages.m_tree,4,101,85,91,x-85*s2/2*1.2,y-91*s2*1.2,85*s2*1.2,91*s2*1.2)}}
 if(loadedImages.m_castle){g.drawImage(loadedImages.m_castle,160,32,192,224,360-110,430-256,220,256);g.drawImage(loadedImages.m_castle,32,0,96,352,360-110-70,430-300,70,300);g.save();g.translate(360+110+70,0);g.scale(-1,1);g.drawImage(loadedImages.m_castle,32,0,96,352,0,430-300,70,300);g.restore()}
 if(session.world>1){g.globalCompositeOperation='source-atop';g.fillStyle=WORLD_THEMES[session.world][1];g.fillRect(0,0,720,720);g.globalCompositeOperation='source-over'}
 // hero in front
 const old=view.ctx;view.ctx=g;g.save();g.translate(360,500);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(0,0,34,10,0,0,TAU);g.fill();drawHero(session.heroClass,2,false,0,3.2);g.restore();view.ctx=old}

export function renderWorldMap(){menuState.isWorldLocked=session.world>Math.max(1,session.save.mundo||1);const r=loadSavedRun(),best=menuState.isWorldLocked?0:bestPhaseReached(session.world),cur=r&&r.cls===session.heroClass&&r.world===session.world&&(r.mode||'hist')==='hist'?r.ph:0,ST2=STORY_CHAPTERS[session.world];
 const mwE=getElement('mapwrap'),cw0=mwE&&mwE.clientWidth||360,ch0=mwE&&mwE.clientHeight||650,VH=Math.max(480,Math.round(360*ch0/cw0)),u=VH/ch0,TOP=118*u+40,BOT=VH-172*u-30;requireElement('map').setAttribute('viewBox',`0 0 360 ${VH}`);
 const NN=phasesInWorld(),COLS2=NN<=10?3:4,ROWS=Math.ceil((NN-1)/COLS2),pts:[number,number][]=[];for(let i=0;i<NN;i++){const last=i===NN-1,row=last?ROWS:Math.floor(i/COLS2),col=i%COLS2,cc=row%2?COLS2-1-col:col,y=BOT-(BOT-TOP)*row/ROWS-(!last&&COLS2===3&&cc===1?14:0),x=last?180:(COLS2===3?95+cc*85:84+cc*64);pts.push([x,y])}
 let h=`<defs><radialGradient id="gn" cx=".35" cy=".3"><stop offset="0" stop-color="#8a7058"/><stop offset="1" stop-color="#3a2a20"/></radialGradient><radialGradient id="gd" cx=".35" cy=".3"><stop offset="0" stop-color="#ffd36b"/><stop offset="1" stop-color="#a8641a"/></radialGradient><radialGradient id="gb" cx=".35" cy=".3"><stop offset="0" stop-color="#c0404c"/><stop offset="1" stop-color="#4a0f18"/></radialGradient><radialGradient id="gl" cx=".35" cy=".3"><stop offset="0" stop-color="#4a4038"/><stop offset="1" stop-color="#1e1814"/></radialGradient><radialGradient id="glow"><stop offset="0" stop-color="#f5b83d" stop-opacity=".55"/><stop offset="1" stop-color="#f5b83d" stop-opacity="0"/></radialGradient></defs>`;
 const ice=session.world===2,c1=ice?'#2a3a4c':'#2b2230',c2=ice?'#9be7ff':'#f5b83d';
 const bg=renderWorldMapBackground(session.world,VH,pts);if(bg)h+=`<image href="${bg}" x="0" y="0" width="360" height="${VH}" preserveAspectRatio="none" style="image-rendering:pixelated"/>`;else{h+=`<g fill="${c1}"><path d="M110 50h20v-30h12v16h16v-16h12v30h20v-45h14v15h12v-15h14v45h20v-30h12v16h16v-16h12v30h20v30H110z" opacity=".9"/></g>`;h+=`<polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#6b5544" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`}

 const doneN=Math.max(best,cur?cur-1:0);if(doneN>0)h+=`<polyline points="${pts.slice(0,doneN+1).map(p=>p.join(',')).join(' ')}" fill="none" stroke="${c2}" stroke-width="5" stroke-dasharray="2 10" stroke-linecap="round"/>`;
 pts.forEach(([x,y],i)=>{const n=i+1,bossN=n%5===0||n===phasesInWorld(),done=n<=best,here=!menuState.isWorldLocked&&(cur?n===cur:n===Math.min(best+1,phasesInWorld())),Rr=bossN?26:19,sel=menuState.selectedNode===n;
  const lock=menuState.isWorldLocked||n>Math.min(best+1,phasesInWorld());
  h+=`<g class="node${here?' here':''}" data-n="${n}">${here?`<circle cx="${x}" cy="${y}" r="40" fill="url(#glow)"><animate attributeName="r" values="34;46;34" dur="1.6s" repeatCount="indefinite"/></circle>`:''}<circle cx="${x}" cy="${y+5}" r="${Rr}" fill="#000" opacity=".55"/><circle cx="${x}" cy="${y}" r="${Rr}" fill="url(#${done?'gd':bossN?'gb':lock?'gl':'gn'})" stroke="${sel?'#fff':done||here?c2:'#2a1d16'}" stroke-width="${sel?4:3}"/><circle cx="${x}" cy="${y}" r="${Rr-5}" fill="none" stroke="#ffffff" stroke-opacity=".18" stroke-width="2"/>`;
  const bi=bossN&&bossPortrait(n===phasesInWorld()?'lich':'golem');
  h+=bossN?(bi?`<image href="${bi}" x="${x-26}" y="${y-30}" width="52" height="52" style="image-rendering:pixelated${lock?';opacity:.45':''}"/>`:'')+`<text x="${x}" y="${y+Rr+14}" text-anchor="middle" font-family="Lilita One" font-size="12" fill="#ff8a8a" stroke="#000" stroke-width="3" paint-order="stroke">${n===phasesInWorld()?'CHEFÃO':'MINI CHEFE'}</text>`:lock?`<path d="M${x-6} ${y-1}h12v9h-12zM${x-4} ${y-1}v-3a4 4 0 0 1 8 0v3" fill="none" stroke="#8a7a6a" stroke-width="2.4"/>`:`<text x="${x}" y="${y+6}" text-anchor="middle" font-family="Lilita One" font-size="17" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${n}</text>`;
  if(done)h+=`<path d="M${x} ${y-Rr-12}l3 6 6.5 1-4.7 4.6 1.1 6.4-5.9-3.1-5.9 3.1 1.1-6.4-4.7-4.6 6.5-1z" fill="#ffd23f" stroke="#7a4a00" stroke-width="1.2"/>`;
  h+=`</g>`});
 const hn=cur||Math.min(best+1,phasesInWorld()),[hx,hy]=pts[hn-1];
 let img='';try{const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d')!;g.setTransform(2.6,0,0,2.6,48,62);const old=view.ctx;view.ctx=g;heroDrawers[session.heroClass](1,false,0);view.ctx=old;img=c.toDataURL()}catch(e){}
 if(img&&!menuState.isWorldLocked)h+=`<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0" dur="1.1s" repeatCount="indefinite"/><ellipse cx="${hx}" cy="${hy-22}" rx="14" ry="4" fill="#000" opacity=".35"/><image href="${img}" x="${hx-30}" y="${hy-80}" width="60" height="60"/></g>`;
 if(menuState.isWorldLocked)h+=`<rect x="0" y="0" width="360" height="${VH}" fill="#0c0a2e" opacity=".45"/><g transform="translate(180,${VH/2-10})"><circle r="40" fill="#241c78" stroke="#0c0a2e" stroke-width="5"/><path d="M-14 -2h28v24h-28zM-9 -2v-8a9 9 0 0 1 18 0v8" fill="none" stroke="#ffd76b" stroke-width="5"/><text y="66" text-anchor="middle" font-family="Lilita One" font-size="17" fill="#fff" stroke="#0c0a2e" stroke-width="4" paint-order="stroke">Vença o Mundo ${session.world-1} pra liberar</text><text y="88" text-anchor="middle" font-family="Lilita One" font-size="13" fill="#ffd76b" stroke="#0c0a2e" stroke-width="3" paint-order="stroke">${phasesInWorld()} fases · inimigos muito mais fortes</text></g>`;
 requireElement('map').innerHTML=h;if(menuState.tab==='mapa'&&session.screen==='menu')setTimeout(()=>{const el=document.querySelector('.node.here')||document.querySelector('.node'),w=getElement('mapwrap');if(el&&w){const r1=el.getBoundingClientRect(),r2=w.getBoundingClientRect();w.scrollTop+=r1.top-r2.top-(78+(w.clientHeight-78-190)/2)}},60);
 const n=menuState.selectedNode||hn;requireElement('nodeinfo').innerHTML=`<b>Fase ${n}: ${ST2.n[n-1]}</b>${n===phasesInWorld()?' · chefão':n%5===0?' · mini chefe':''}<br>${ST2.l[n-1]}`;
 const cb=requireElement('cont'),playBtn=requireElement<HTMLButtonElement>('play');if(r){cb.style.display='block';const same=r.cls===session.heroClass;cb.textContent=`Continuar · ${CLASS_NAMES[r.cls as keyof typeof CLASS_NAMES]} · ${r.mode==='inf'?'Infinito · andar '+r.ph:'Mundo '+r.world+' · fase '+r.ph}`;cb.className=same?'big':'ghost';playBtn.textContent=same?'Nova partida':`Jogar de ${CLASS_NAMES[session.heroClass]} · Fase ${Math.min(menuState.selectedNode||Math.min(bestPhaseReached(session.world)+1,phasesInWorld()),phasesInWorld())}`;playBtn.className=same?'ghost':'big'}else{cb.style.display='none';playBtn.textContent=`JOGAR · Fase ${Math.min(menuState.selectedNode||Math.min(bestPhaseReached(session.world)+1,phasesInWorld()),phasesInWorld())}`;playBtn.className='big'}playBtn.disabled=menuState.isWorldLocked;if(menuState.isWorldLocked){cb.style.display='none';playBtn.textContent=`🔒 Mundo ${session.world} bloqueado`}}
