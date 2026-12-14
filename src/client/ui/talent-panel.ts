/** Talent tree panel and its generated icons. */


import { pixelate } from '../data/items';
import { TALENT_TREE_COLORS, TALENT_TREES } from '../data/progression';
import { getClassSave } from '../game/character-save';
import { session } from '../game/session';
import { talentPointsInBranch, unspentTalentPoints } from '../game/talents';
import { getElement, requireElement } from './dom';

export const talentIconCache: Record<string, string> = {};

export function talentIcon(k: string): string {if(talentIconCache[k])return talentIconCache[k];const cv=document.createElement('canvas');cv.width=cv.height=32;const g=cv.getContext('2d')!;
 const C=(x: number, y: number, r: number, f: string)=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()},R=(x: number, y: number, w: number, h: number, f: string)=>{g.fillStyle=f;g.fillRect(x,y,w,h)},P=(pts: [number, number][], f: string)=>{g.fillStyle=f;g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fill()},E=(x: number, y: number, rx: number, ry: number, f: string)=>{g.fillStyle=f;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()};
 const sw=(rot: number, col: string)=>{g.save();g.translate(16,16);g.rotate(rot);P([[-2,-13],[0,-16],[2,-13],[2,4],[-2,4]],col);R(-6,4,12,2.5,'#8a5a32');R(-1.3,6.5,2.6,6,'#5a3a22');g.restore()};
 switch(k){
  case'furia':sw(-.75,'#d8dde6');sw(.75,'#d8dde6');C(16,16,3,'#ff4a3a');break;
  case'precisao':C(16,16,12,'#e8e0d0');C(16,16,9,'#c0303a');C(16,16,6,'#e8e0d0');C(16,16,3,'#c0303a');P([[16,16],[29,3],[27,8],[30,10]],'#8a5a32');P([[27,2],[31,1],[30,5]],'#4aa6ff');break;
  case'rapidez':R(8,3,16,3,'#8a5a32');R(8,26,16,3,'#8a5a32');P([[10,6],[22,6],[16,16]],'#bfe8ff');P([[10,26],[22,26],[16,16]],'#bfe8ff');P([[13,8],[19,8],[16,12]],'#ffd76b');P([[11,25],[21,25],[16,20]],'#ffd76b');break;
  case'maestria':P([[16,2],[20,11],[30,12],[22,19],[25,29],[16,24],[7,29],[10,19],[2,12],[12,11]],'#ffd76b');C(16,16,4,'#ff6a2a');break;
  case'vigor':C(11,12,7,'#e5484d');C(21,12,7,'#e5484d');P([[4.5,14],[27.5,14],[16,28]],'#e5484d');C(9,10,2.5,'#ffb3b3');break;
  case'couraca':P([[6,4],[26,4],[26,17],[16,29],[6,17]],'#a9c4dc');P([[9,7],[23,7],[23,16],[16,25],[9,16]],'#2f5fa8');R(15,7,2,18,'#ffd76b');R(9,13,14,2,'#ffd76b');break;
  case'recup':R(13,3,6,5,'#8a5a32');R(12,8,8,3,'#e8e0d0');C(16,20,9,'#e8e0d0');C(16,21,7,'#e5484d');C(13,18,2,'#ffb3b3');break;
  case'segunda':P([[16,2],[22,10],[28,8],[24,18],[28,24],[16,30],[4,24],[8,18],[4,8],[10,10]],'#ff8a2a');P([[16,8],[20,14],[16,26],[12,14]],'#ffd76b');C(16,16,2.5,'#fff6c0');break;
  case'agil':P([[8,4],[16,4],[16,18],[27,22],[27,28],[8,28]],'#8a5a32');R(8,24,19,4,'#4a2a14');P([[3,10],[9,8],[9,12]],'#e8e0d0');P([[2,16],[8,14],[8,18]],'#e8e0d0');R(9,8,6,2,'#ffd76b');break;
  case'ganancia':for(let i=0;i<4;i++)E(13,25-i*4,9,3.5,'#e3ad3c');E(13,13,9,3.5,'#ffe08a');E(23,24,6,6,'#e3ad3c');C(23,24,3.5,'#ffe08a');break;
  case'saber':P([[4,7],[16,9],[28,7],[28,26],[16,28],[4,26]],'#f4efe6');R(15,9,2,19,'#c8c0a8');for(let i=0;i<4;i++){R(7,12+i*3,6,1,'#8a8070');R(19,12+i*3,6,1,'#8a8070')}P([[22,2],[27,2],[27,10],[24.5,8],[22,10]],'#4aa6ff');break;
  case'escolha':P([[6,12],[10,4],[22,4],[26,12],[16,29]],'#c070ff');P([[10,4],[16,12],[22,4]],'#e6ccff');P([[6,12],[26,12],[16,29]],'#8a3ad0');P([[12,12],[20,12],[16,24]],'#b07cff');break;
  default:C(16,16,10,'#ffd76b')}
 pixelate(cv);return talentIconCache[k]=cv.toDataURL()}

export function renderTalentPanel(){const o=getClassSave(),t=o.tal=o.tal||{},pts=unspentTalentPoints(session.heroClass);requireElement('talpts').textContent=`${pts} ponto${pts===1?'':'s'} livre${pts===1?'':'s'}`;
 requireElement('tal').innerHTML=`<p class="desc" style="margin-top:0">Ganha 1 ponto por nível geral. Cada nó abre depois de gastar 3 pontos no anterior da mesma coluna.</p><div class="tb">${TALENT_TREES.map(([bn,ns],bi)=>`<div class="br" style="--tc:${TALENT_TREE_COLORS[bi]}"><b class="brh">${bn}</b>${ns.map((n,i)=>{const r=t[n[0]]||0,open=talentPointsInBranch(session.heroClass,bi,i)>=i*3,can=open&&r<n[3]&&pts>0;return`${i?`<i class="tlink ${open?'on':''}"></i>`:''}<button class="tn2 ${r?'on':''} ${r>=n[3]?'max':''} ${can?'can':''}" data-t="${n[0]}" ${!open||(!can&&!r)?'disabled':''}><span class="tico"><img src="${talentIcon(n[0])}" alt="" draggable="false">${!open?'<em>🔒</em>':''}</span><b>${n[1]}</b><small>${n[2]}</small><span class="pips">${Array.from({length:n[3]},(_,k)=>`<u class="${k<r?'f':''}"></u>`).join('')}</span></button>`}).join('')}</div>`).join('')}</div><div style="margin-top:8px;text-align:right"><button class="eqb" id="talreset">Refazer talentos (grátis)</button></div>`}
