/** Painted backgrounds for the world map and cached boss portraits. */


import { WORLD_BOSSES } from '../data/enemies';
import { WORLD_THEMES } from '../data/story';
import { mulberry32 } from '../game/random';
import { session } from '../game/session';
import { ensureSpriteLoaded } from './lpc-sprites';
import { loadedImages } from './sprites';

export const worldMapBackgrounds: Record<string, string> = {};

export function renderWorldMapBackground(w: number, VH: number, P: [number, number][]): string | null {VH=VH||650;const H2=VH*2,key=w+'_'+VH+'_'+P.length;if(worldMapBackgrounds[key])return worldMapBackgrounds[key];if(!loadedImages.m_grass||!loadedImages.m_castle)return null;const c=document.createElement('canvas');c.width=720;c.height=H2;const g=c.getContext('2d')!;g.imageSmoothingEnabled=false;const rr=mulberry32(w*7919+3);
 for(let y=0;y<H2;y+=64)for(let x=0;x<720;x+=64){g.drawImage(loadedImages.m_grass,0,160,32,32,x,y,64,64)}
 for(let i=0;i<H2/50;i++){const x=rr()*720,y=rr()*H2;g.drawImage(loadedImages.m_grass,0,64,96,96,x-60,y-60,120,120)}
 const pts: [number, number][]=P.map(q=>[q[0]*2,q[1]*2]);const LP=pts[pts.length-1],CY=Math.max(120,LP[1]-60);pts.push([LP[0]*.5+210,CY+40],[420,CY]);
 const pc=document.createElement('canvas');pc.width=pc.height=64;const pg=pc.getContext('2d')!;pg.imageSmoothingEnabled=false;pg.drawImage(loadedImages.m_dirt,32,160,32,32,0,0,64,64);const pat=g.createPattern(pc,'repeat')!;
 g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(pts[0][0],H2+40);for(const q of pts)g.lineTo(q[0],q[1]);g.strokeStyle='rgba(60,38,18,.75)';g.lineWidth=58;g.stroke();g.strokeStyle=pat;g.lineWidth=46;g.stroke();
 const FL=[[6,3,19,24],[136,7,16,16],[162,37,29,24],[38,39,20,15],[7,40,18,16],[13,98,18,16],[95,104,19,24],[9,72,15,14],[1,112,18,16]],near=(x: number, y: number, d: number)=>pts.some(q=>Math.hypot(q[0]-x,q[1]-y)<d);
 for(let i=0;i<H2/16;i++){const x=rr()*720,y=CY+rr()*(H2-CY);if(near(x,y,40))continue;const q=FL[rr()*FL.length|0];g.drawImage(loadedImages.m_flowers,q[0],q[1],q[2],q[3],x,y,q[2]*2,q[3]*2)}
 if(loadedImages.m_rock)for(let i=0;i<H2/120;i++){const x=rr()*720,y=CY+rr()*(H2-CY);if(near(x,y,60))continue;g.drawImage(loadedImages.m_rock,0,0,40,32,x,y,80,64)}
 const PP: [number, number][]=[];for(let i=0;i<pts.length-1;i++)for(let k=0;k<1;k+=.1)PP.push([pts[i][0]+(pts[i+1][0]-pts[i][0])*k,pts[i][1]+(pts[i+1][1]-pts[i][1])*k]);const nearP=(x: number, y: number, d: number)=>PP.some(q=>Math.abs(q[0]-x)<d&&q[1]>y-d*.6&&q[1]<y+170);
 const trees: [number, number, boolean][]=[];for(let i=0;i<H2/18;i++){const x=rr()*720,y=rr()*(H2+150);if(nearP(x,y,110)||x>140&&x<700&&y<CY+40)continue;trees.push([x,y,rr()<.7])}trees.sort((a,b)=>a[1]-b[1]);
 for(const [x,y,pine] of trees){g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(x,y,40,14,0,0,7);g.fill();if(pine)g.drawImage(loadedImages.m_tree,4,101,85,91,x-85,y-170,170,182);else g.drawImage(loadedImages.m_tree,1,0,94,80,x-94,y-150,188,160)}
 // castle
 const cx=420,by=CY;g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(cx,by,260,26,0,0,7);g.fill();
 g.drawImage(loadedImages.m_castle,160,32,192,224,cx-192,by-448,384,448);
 g.drawImage(loadedImages.m_castle,32,0,96,352,cx-192-150,by-500,150,500);g.save();g.translate(cx+192+150,0);g.scale(-1,1);g.drawImage(loadedImages.m_castle,32,0,96,352,0,by-500,150,500);g.restore();
 if(w>1){g.globalCompositeOperation='color';g.fillStyle=WORLD_THEMES[w][2];g.globalAlpha=.7;g.fillRect(0,0,720,H2);g.globalAlpha=1;g.globalCompositeOperation='source-over';if(w===2||w===8){g.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<220;i++){const x=rr()*720,y=rr()*H2,r=1+rr()*2.5;g.fillRect(x,y,r*2,r*2)}}if(w===5){for(let i=0;i<60;i++){g.fillStyle=`rgba(255,${120+rr()*80|0},40,.8)`;g.fillRect(rr()*720,rr()*H2,3,3)}}}
 const vg=g.createRadialGradient(360,H2/2,H2*.25,360,H2/2,H2*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=vg;g.fillRect(0,0,720,H2);
 return worldMapBackgrounds[key]=c.toDataURL()}

export const bossPortraits: Record<string, string> = {};

export function bossPortrait(k: string): string | null {const b=WORLD_BOSSES[session.world];if(b)k=k==='lich'?b.fin:b.mini;if(bossPortraits[k])return bossPortraits[k];const im=loadedImages[k+'_walk'];if(!im){ensureSpriteLoaded(k);return null}const F=im.height/4,c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d')!;g.imageSmoothingEnabled=false;g.drawImage(im,0,F*2,F,F,0,0,64,64);return bossPortraits[k]=c.toDataURL()}
