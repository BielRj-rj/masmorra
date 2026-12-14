/** Dungeon modes tab: mode cards and their painted banners. */


import { DUNGEON_MODES } from '../data/progression';
import { refreshDungeonKeys } from '../game/dungeon-keys';
import { session } from '../game/session';
import { drawLpcSprite } from '../render/lpc-sprites';
import { drawGolem } from '../render/procedural-sprites';
import { drawPropSprite, loadedImages } from '../render/sprites';
import { view } from '../render/view';
import { getElement, requireElement } from './dom';
import { TAU } from '@shared/math';

export function renderGameModesPanel(){const k=refreshDungeonKeys(),left=k.n<3?Math.ceil((2*3600e3-(Date.now()-k.t))/60000):0;requireElement('keytimer').textContent=`Você tem ${k.n}. `+(k.n<3?`Próxima em ${Math.floor(left/60)}h${String(left%60).padStart(2,'0')}.`:'Cheio.');const bi=((session.save.inf||{})[session.heroClass]||0);
 const TH: Record<string, [from: string, to: string, accent: string, label: string]>={boss:['#5a1a22','#1a0a0c','#e5484d','Chefe'],gold:['#5a4210','#1a1206','#f5b83d','Ouro'],inf:['#1e2a5a','#0a0c1a','#7a9bff','Infinito']};
 requireElement('modes').innerHTML=DUNGEON_MODES.map(m=>{const th=TH[m[0]];return`<div class="mode2" style="--a:${th[0]};--b:${th[1]};--c:${th[2]}"><canvas width="360" height="200" data-mc="${m[0]}"></canvas><div class="mtag">${th[3]}</div><div class="mbody"><b>${m[1]}</b><p>${m[2]}${m[0]==='inf'&&bi?` <span class="rec">Recorde: andar ${bi}</span>`:''}</p><div class="row">${m[0]==='boss'?`<button class="mbtn" data-m="boss" data-b="5" ${k.n<1?'disabled':''}><span>Golem</span><small><img class="pxk" src="lpc/ui_key.png" alt="chave">×1</small></button><button class="mbtn" data-m="boss" data-b="10" ${k.n<1?'disabled':''}><span>Rei Lich</span><small><img class="pxk" src="lpc/ui_key.png" alt="chave">×1</small></button>`:`<button class="mbtn" data-m="${m[0]}" ${m[3]&&k.n<1?'disabled':''}>${m[3]?`<span>Entrar</span><small><img class="pxk" src="lpc/ui_key.png" alt="chave">×1</small>`:'<span>Entrar</span><small>grátis</small>'}</button>`}</div></div></div>`}).join('');
 drawGameModeBanners(0)}

export function drawGameModeBanners(t: number){for(const c of document.querySelectorAll<HTMLCanvasElement>('#modes canvas')){const g=c.getContext('2d')!,m=c.dataset.mc;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,360,200);g.imageSmoothingEnabled=false;
  if(loadedImages.floor){for(let y=0;y<200;y+=64)for(let x=0;x<360;x+=64)g.drawImage(loadedImages.floor,5*32,5*32,32,32,x,y,64,64);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(0,0,360,200)}
  const gl=g.createRadialGradient(250,150,10,250,150,170);gl.addColorStop(0,m==='boss'?'rgba(229,72,77,.6)':m==='gold'?'rgba(245,184,61,.6)':'rgba(120,150,255,.6)');gl.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gl;g.fillRect(0,0,360,200);
  const old=view.ctx;view.ctx=g;
  if(m==='boss'){g.setTransform(1,0,0,1,215,176);if(!drawLpcSprite('golem',2,false,0,2.3))drawGolem({r:26,id:0});g.setTransform(1,0,0,1,310,170);drawLpcSprite('lich',2,false,0,2)}
  else if(m==='gold'){if(loadedImages.props){for(let i=0;i<4;i++){g.setTransform(1,0,0,1,170+i*45,186-(i%2)*10);drawPropSprite('chest',0,0,2.6)}}g.fillStyle='#f5b83d';for(let i=0;i<24;i++){g.setTransform(1,0,0,1,0,0);const x=150+((i*53)%190),y=150+((i*29)%45);g.beginPath();g.arc(x,y,7,0,TAU);g.fill();g.fillStyle='#ffe08a';g.beginPath();g.arc(x-2,y-2,2.5,0,TAU);g.fill();g.fillStyle='#f5b83d'}g.setTransform(1,0,0,1,290,170);drawLpcSprite('garq',3,false,0,1.8)}
  else{g.setTransform(1,0,0,1,0,0);for(let i=0;i<3;i++){g.strokeStyle=['#5ad1ff','#b08cff','#e6f7ff'][i];g.lineWidth=8-i*2;g.beginPath();g.ellipse(255,110,70-i*16,95-i*20,0,0,TAU);g.stroke()}g.fillStyle='rgba(90,209,255,.25)';g.beginPath();g.ellipse(255,110,70,95,0,0,TAU);g.fill();g.setTransform(1,0,0,1,170,186);drawLpcSprite('esq',3,false,0,1.7);g.setTransform(1,0,0,1,330,186);drawLpcSprite('skmago',1,false,0,1.7)}
  view.ctx=old;g.setTransform(1,0,0,1,0,0);const sh=g.createLinearGradient(0,0,200,0);sh.addColorStop(0,'rgba(0,0,0,.85)');sh.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=sh;g.fillRect(0,0,200,200)}}
