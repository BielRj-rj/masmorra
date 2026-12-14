/** Other online players drawn in the town, with labels and chat bubbles. */


import { netSession } from '../net/net-session';
import { drawGroundShadow } from './canvas-shapes';
import { drawLpcSprite } from './lpc-sprites';
import { drawNonOverlappingLabel, topLayerQueue, type DepthSortedDraw } from './top-layer';
import { view } from './view';

export function queueRemotePlayersInTown(O: DepthSortedDraw[], g: CanvasRenderingContext2D){if(!netSession.ws)return;const now=performance.now()/1000;for(const u in netSession.P){const q=netSession.P[u];if(u===netSession.user||q.wh!=='town'||!q.c)continue;const k=.18;const x=q.lx=q.lx==null?q.x:q.lx+(q.x-q.lx)*k,y=q.ly=q.ly==null?q.y:q.ly+(q.y-q.ly)*k,mv=q.m||Math.hypot(q.x-x,q.y-y)>2;
 O.push([y,()=>{drawGroundShadow(g,x,y,15,6);g.save();g.translate(x,y);const o=view.ctx;view.ctx=g;try{drawLpcSprite(q.c!,(q.d??0)|0,false,mv?1+((now*11)|0)%8:0,1)}catch(e){}view.ctx=o;g.restore();
  const inP=netSession.party.includes(u),lab=(q.tag?`[${q.tag}] `:'')+q.n+' · Nv '+q.l;topLayerQueue.push(()=>{const ly=drawNonOverlappingLabel(g,x,y-64,lab,inP?'#7dffb0':'#9ad5ff',10);const b=netSession.bub[u];if(b&&performance.now()-b.t<6000){g.font='600 11px Fredoka,sans-serif';const w=Math.min(200,g.measureText(b.m).width+16);g.fillStyle='#fffbe8';g.strokeStyle='#0c0a2e';g.lineWidth=2;g.beginPath();g.roundRect?g.roundRect(x-w/2,ly-40,w,24,8):g.rect(x-w/2,ly-40,w,24);g.fill();g.stroke();g.fillStyle='#2a1606';g.textAlign='center';g.fillText(b.m.length>30?b.m.slice(0,29)+'…':b.m,x,ly-24)}})}])}}
