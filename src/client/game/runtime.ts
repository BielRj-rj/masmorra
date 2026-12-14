// @ts-nocheck
/*
 * Transitional monolith extracted from original jogo/index.html during Phase 1.
 * Phase 2 progressively extracts subsystems (rendering, map/town, combat, AI, UI, net)
 * into strictly typed TypeScript modules under src/client/.
 */
export function startGame(): void {
{
const $=i=>document.getElementById(i);
const cv=$('cv'),ctx=cv.getContext('2d');
let X=ctx;
const PRD={barrels:[0,0,80,63],barrel:[82,0,30,40],bucket:[114,0,23,26],bucketw:[139,0,23,26],shelf:[164,0,159,71],cab1:[325,0,30,58],cab2:[357,0,30,58],cab3:[389,0,30,58],table:[421,0,66,48],vase:[489,0,30,38],bowl:[521,0,24,22],chair:[547,0,28,33],hay:[577,0,59,80],rockbig:[638,0,40,32],rocks:[680,0,29,22],rockpile:[711,0,34,34],rocks2:[747,0,32,23],chest:[781,0,32,32],chesto:[815,0,32,32]};
function drawProp(n,x,y,s){const im=LI.props,d=PRD[n];if(!im||!d)return;X.imageSmoothingEnabled=false;X.drawImage(im,d[0],d[1],d[2],d[3],x-d[2]*s/2,y-d[3]*s,d[2]*s,d[3]*s)}
const GLC={};function glowTex(rgb){if(GLC[rgb])return GLC[rgb];const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,`rgba(${rgb},1)`);gr.addColorStop(.35,`rgba(${rgb},.45)`);gr.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=gr;g.fillRect(0,0,64,64);return GLC[rgb]=c}
function glow(x,y,r,rgb,a){const t=glowTex(rgb);const o=X.globalAlpha,op=X.globalCompositeOperation;X.globalCompositeOperation='lighter';X.globalAlpha=o*(a==null?1:a);X.drawImage(t,x-r,y-r,r*2,r*2);X.globalAlpha=o;X.globalCompositeOperation=op}
function sparkle(x,y,r,rgb,n,seed){for(let i=0;i<n;i++){const q=(T*1.3+i*.37+seed)%1,a=i*2.4+seed,rr=r*(.2+((i*53)%10)/12);glow(x+Math.cos(a)*rr,y+Math.sin(a)*rr*.55-q*30,4+(1-q)*4,rgb,1-q)}}
const FXN={kunai:1,bigshuri:2,shurm:2,flam:5,flamg:5,ice:10,rock:14,thunder:8,plant:8,aura:4,circle:6,shield:6,spark:5,spirit:5,bigball:4,bigballp:4,ball:4,ballp:4,ballg:4,bally:4,icespike:9,plantspike:4,rockp:4,slashc:4,circslash:4,psp:7,fire:4};
function fxd(n,fr,x,y,s,a,al){const im=LI['fx_'+n];if(!im)return false;const N=FXN[n],w=im.width/N,h=im.height;fr=Math.max(0,Math.min(N-1,fr|0));X.save();X.translate(x,y);if(a)X.rotate(a);if(al!=null)X.globalAlpha=al;X.imageSmoothingEnabled=false;X.drawImage(im,fr*w,0,w,h,-w/2*s,-h/2*s,w*s,h*s);X.restore();return true}
function sfx(n,x,y,s,t,a){if(FX.length<260)FX.push({k:'spr',n,x,y,s,a:a||0,t,m:t})}
const LPCN=['guerreiro','mago','arqueiro','assassino','necromante','curandeiro','esq','arq','ogro','golem','lich','minion','skmago','garq'],LI={};let lpcReady=false;
{const all=[...LPCN.flatMap(k=>[k+'_walk',k+'_atk']),'bat','floor','walls','lights','c_slime','c_snake','c_eyeball','c_bee','c_ghost','c_man_eater_flower','props',...['esq','arq','garq','skmago','ogro','golem','lich'].flatMap(k=>[k+'_walk_wh',k+'_atk_wh']),...['c_slime','c_snake','c_eyeball','c_bee','c_ghost','c_man_eater_flower','bat'].map(k=>k+'_wh'),'items','m_grass','m_dirt','m_tree','m_castle','m_flowers','m_rock','npc_ferreiro_walk','npc_mercador_walk','npc_rei_walk','npc_guarda_walk','npc_sabio_walk','npc_orc_walk','npc_kiro_walk','npc_marceneiro_walk','npc_brok_walk','npc_rosa_walk','npc_tonho_walk','npc_bardo_walk',...Object.keys(FXN).map(k=>'fx_'+k)];let n=0;window.__ldT=all.length;for(const k of all){const im=new Image();im.onload=()=>{LI[k]=im;if(++n===all.length){lpcReady=true;try{makeLPCFloor()}catch(e){console.error(e)};try{if(st==='menu')buildMenu()}catch(e){}}};let tr=0;im.onerror=()=>{if(tr<4){tr++;setTimeout(()=>{im.src='lpc/'+k+'.png?r='+tr},400*tr);return}console.error('lpc '+k);if(++n===all.length){lpcReady=true;try{makeLPCFloor()}catch(e){}}};im.src='lpc/'+k+'.png'}}
const EQI={};function eqImg(k){if(EQI[k]!==undefined)return EQI[k]||null;EQI[k]=0;const im=new Image();im.onload=()=>{EQI[k]=im;if(st==='menu')try{buildMenu()}catch(e){}};let tr=0;im.onerror=()=>{if(tr<3){tr++;setTimeout(()=>{im.src='lpc/eq/'+k+'.png?r='+tr},500*tr);return}EQI[k]=false};im.src='lpc/eq/'+k+'.png';return null}
function heroTiers(c){try{const o=CS(c),t=sl=>{const it=o.inv.find(i=>i.u===o.eq[sl]);return it?it.c:0};return[t('armadura'),t('arma'),t('amuleto')]}catch(e){return[0,0,0]}}
function drawSheet(im,dir,atk,prog,sc){const F=im.height/4,n=im.width/F,fr=atk?Math.max(0,Math.min(n-1,prog*n|0)):prog,off=(F-64)/2;X.drawImage(im,fr*F,dir*F,F,F,-F/2*sc,-(off+61)*sc,F*sc,F*sc)}
const HIMG={};function handImg(c,col){const k=c+'|'+col;if(HIMG[k]!==undefined)return HIMG[k];HIMG[k]=null;const im=new Image();im.onload=()=>{HIMG[k]=im};im.src=itemImg(c,'arma',col);return null}
function heroWeapon(c){try{const o=CS(c),it=o.inv.find(i=>i.u===o.eq.arma);return it?it:null}catch(e){return null}}
function drawHand(c,it,dir,atk,prog,sc){const im=handImg(c,it.c);if(!im)return;const fr=atk?0:(prog|0),sw=atk?0:Math.sin(fr/8*TAU)*1.6;const P=[[10,-23],[-5,-21],[-11,-21],[5,-21]][dir];let x=P[0]+(dir===1||dir===3?sw:0),y=P[1]+(dir===0||dir===2?Math.abs(sw)*.5:0),rot=dir===1?-.2:dir===3?.2:-.35;if(atk){const k=Math.sin(Math.min(1,prog)*Math.PI);y-=6*k;rot+=(dir===1?-1:1)*k*.9}const kind=(IKIND[c]||{}).arma?IKIND[c].arma[it.c]:'';const S2=(/bow|xbow|pistol|blunder/.test(kind)?20:22)*sc;X.save();X.translate(x*sc,y*sc);if(dir===1)X.scale(-1,1);X.rotate(rot);X.imageSmoothingEnabled=false;X.drawImage(im,-S2/2,-S2/2,S2,S2);X.restore()}
function drawHero(c,dir,atk,prog,sc){const[ta,tw,tm]=heroTiers(c),an=atk?'atk':'walk';if(tm>0){X.save();X.globalAlpha=.35+Math.sin(T*4)*.1;X.fillStyle=COLS[tm][1];X.beginPath();X.ellipse(0,0,16*sc,6*sc,0,0,TAU);X.fill();X.restore()}
 {const wit=heroWeapon(c);if(wit){const A=eqImg(`${c}_${an}_a${ta}`);if(A){X.imageSmoothingEnabled=false;if(dir===0)drawHand(c,wit,dir,atk,prog,sc);drawSheet(A,dir,atk,prog,sc);if(dir!==0)drawHand(c,wit,dir,atk,prog,sc);return true}}}
 if(!ta&&!tw)return drawLPC(c,dir,atk,prog,sc);const A=eqImg(`${c}_${an}_a${ta}`),WB=eqImg(`${c}_${an}_wb${tw}`),WF=eqImg(`${c}_${an}_wf${tw}`);if(!A)return drawLPC(c,dir,atk,prog,sc);X.imageSmoothingEnabled=false;if(WB)drawSheet(WB,dir,atk,prog,sc);drawSheet(A,dir,atk,prog,sc);if(WF)drawSheet(WF,dir,atk,prog,sc);return true}
function dirOfA(a){const c=Math.cos(a),s=Math.sin(a);return Math.abs(c)>Math.abs(s)?(c<0?1:3):(s<0?0:2)}
let FLW=false;function drawLPC(k,dir,atk,prog,sc){const im=LI[k+(atk?'_atk':'_walk')+(FLW?'_wh':'')];if(!im)return false;const F=im.height/4,n=im.width/F,fr=atk?Math.max(0,Math.min(n-1,prog*n|0)):prog,off=(F-64)/2;X.imageSmoothingEnabled=false;X.drawImage(im,fr*F,dir*F,F,F,-F/2*sc,-(off+61)*sc,F*sc,F*sc);return true}
function makeLPCFloor(){for(let w=1;w<=10;w++){const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d');g.imageSmoothingEnabled=false;const r=rng(w*7);for(let y=0;y<6;y++)for(let x=0;x<6;x++){const v=r()*3|0;g.drawImage(LI.floor,(5+v)*32,5*32,32,32,x*32,y*32,32,32)}
 g.globalCompositeOperation='source-atop';g.fillStyle=WTH[w][1];g.fillRect(0,0,192,192);FLOOR[w]=ctx.createPattern(c,'repeat')}}
const MAP=2400;
let W=0,H=0,DPR=1,Z=1,vig=null;
function resize(){W=innerWidth;H=innerHeight;DPR=Math.min(2,devicePixelRatio||1);cv.width=W*DPR|0;cv.height=H*DPR|0;cv.style.width=W+'px';cv.style.height=H+'px';Z=Math.max(.8,Math.min(1.4,Math.min(W,H)/420));vig=null}
addEventListener('resize',resize);addEventListener('resize',()=>{if(st==='menu'&&tab==='mapa')setTimeout(buildMap,60)});resize();

/* ---------- save ---------- */
let S={coins:0,up:{vida:0,dano:0,vel:0,ima:0},mundo:1};
try{const s=JSON.parse(localStorage.getItem('masmorra.v1'));if(s){S=Object.assign(S,s);S.up=Object.assign({vida:0,dano:0,vel:0,ima:0},s.up)}}catch(e){}
const NAMES={mago:'Mago',guerreiro:'Guerreiro',assassino:'Assassino',arqueiro:'Arqueiro',curandeiro:'Curandeiro',necromante:'Necromante'};
if(!S.cl){S.cl={mago:{coins:S.coins||0,up:Object.assign({},S.up)}}}
function CS(c){c=c||cls;if(!S.cl[c])S.cl[c]={coins:0,up:{vida:0,dano:0,vel:0,ima:0}};const o=S.cl[c];o.inv=o.inv||[];o.eq=o.eq||{arma:null,armadura:null,amuleto:null};o.xp=o.xp||0;return o}
const xpFor=L=>Math.round(40*Math.pow(Math.max(0,L-1),2.3));const charLvl=c=>{const x=CS(c).xp||0;let L=1;while(L<99&&xpFor(L+1)<=x)L++;return L};
const ATR=[['dan','Dano','⚔',e=>`+${e.toFixed(1)}% de dano`],['vid','Vida','❤',e=>`+${(e*1.2).toFixed(1)}% de vida`],['def','Defesa','🛡',e=>`-${(e*.25).toFixed(1)}% de dano recebido`],['cri','Chance de crítico','🎯',e=>`+${(e*.25).toFixed(1)}% de chance`],['crd','Dano crítico','💥',e=>`+${(e*1.5).toFixed(0)}% no crítico`],['vat','Vel. de ataque','⚡',e=>`+${(e*.6).toFixed(1)}% mais rápido`],['vmo','Vel. de movimento','👟',e=>`+${(e*.4).toFixed(1)}% mais rápido`],['reg','Regeneração','✚',e=>`+${(e*.05).toFixed(2)} de vida/s`]];
const atEff=n=>n*100/(n+100);const ATP={dan:'+1% de dano',vid:'+1,2% de vida',def:'-0,25% de dano recebido',cri:'+0,25% de chance',crd:'+1,5% no crítico',vat:'+0,6% mais rápido',vmo:'+0,4% mais rápido',reg:'+0,05 de vida/s'};
function atFx(A){const e=k=>atEff(A[k]||0);return{dmg:e('dan')*.01,hp:e('vid')*.012,arm:e('def')*.0025,crit:e('cri')*.0025,crm:e('crd')*.015,as:e('vat')*.006,ms:e('vmo')*.004,reg:e('reg')*.05}}
function atO(c){const o=CS(c);o.at2=o.at2||{};for(const r of ATR)o.at2[r[0]]=o.at2[r[0]]||0;return o.at2}
function atPts(c){const a=atO(c);let u=0;for(const r of ATR)u+=a[r[0]];return Math.max(0,(charLvl(c)-1)*2-u)}
const XPK=1;
function gainXP(v){const o=CS(),L0=charLvl(cls);o.xp+=v*XPK*(typeof NET!=='undefined'&&NET.party.length>1?1.1:1);const L1=charLvl(cls);if(L1>L0&&p){p.lvl=L1;p.dmg+=.05*(L1-L0);p.maxHp*=1+.06*(L1-L0);p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.3);const mab=subAb(cls)||BASE[cls][4];p.ab[mab]=Math.max(p.ab[mab]||1,abLvOf(L1));banner('Nível '+L1+'!','+2 pontos · toque em ⭐ pra distribuir');atBadge();burst(p.x,p.y,'#ffd76b',40);FX.push({k:'ring',x:p.x,y:p.y,R:120,t:.7,m:.7,c:'#ffd76b',fill:false});sfx&&sfx('circle',p.x,p.y,2.6,.6)}}
const abLvOf=L=>Math.min(5,1+Math.floor((L-1)/4));
const COLS=[['Comum','#b8b0a4'],['Rara','#4fb3ff'],['Épica','#b07cff'],['Lendária','#ffb703'],['Mítica','#ff5a5a']],CMUL=[1,1.6,2.4,3.5,5];
const INAME={mago:{arma:'Cajado',armadura:'Manto',amuleto:'Orbe'},guerreiro:{arma:'Espada',armadura:'Armadura',amuleto:'Medalhão'},assassino:{arma:'Adagas',armadura:'Capa sombria',amuleto:'Anel'},arqueiro:{arma:'Arco',armadura:'Gibão',amuleto:'Aljava'},curandeiro:{arma:'Cetro',armadura:'Túnica',amuleto:'Relicário'},necromante:{arma:'Foice',armadura:'Mortalha',amuleto:'Crânio'}};
const SETN={mago:'do Arquimago',guerreiro:'do Rei',assassino:'da Sombra',arqueiro:'do Falcão',curandeiro:'da Luz',necromante:'da Cripta'};
const ISTAT={dmg:['Dano',1,.06],hp:['Vida',0,12],spd:['Velocidade',1,.03],crit:['Crítico',1,.025],cd:['Recarga',1,.03],area:['Área',1,.04]},PRIM={arma:'dmg',armadura:'hp',amuleto:'crit'},SLOTS=['arma','armadura','amuleto'];
function mkItem(slot,col,set){const st={[PRIM[slot]]:1.5},sec=Object.keys(ISTAT).filter(k=>k!==PRIM[slot]),n=1+(R()<.4?1:0);for(let i=0;i<n;i++){const k=sec[R()*sec.length|0];st[k]=(st[k]||0)+.5+R()*.7}return{lv:ILV||1,u:(Date.now()%1e8).toString(36)+R().toString(36).slice(2,7),s:slot,c:col,p:0,st,set:set!=null?set:R()<.25,cl:typeof cls!=='undefined'?cls:undefined}}
let ILV=1;const ival=(it,k)=>ISTAT[k][2]*it.st[k]*CMUL[it.c]*(1+.15*it.p)*(1+.05*((it.lv||1)-1));
const RNAME=[' do Recruta',' do Veterano',' do Campeão',' dos Antigos',' do Caos'];
/* ===== itens: tipos por classe e raridade + ícones em pixel art ===== */
const ITYPE={
 mago:{arma:['Varinha','Cajado','Cajado de Cristal','Cetro Arcano','Báculo Estelar'],armadura:['Túnica de Aprendiz','Manto','Manto Rúnico','Vestes Arcanas','Manto Celestial'],amuleto:['Pingente','Orbe','Grimório','Cristal Flutuante','Olho do Cosmos']},
 guerreiro:{arma:['Espada Curta','Espada Longa','Machado de Batalha','Martelo de Guerra','Montante Rúnico'],armadura:['Gibão de Couro','Cota de Malha','Armadura de Placas','Armadura Real','Armadura do Dragão'],amuleto:['Broquel','Escudo Redondo','Escudo de Torre','Escudo Real','Égide Dourada']},
 assassino:{arma:['Adaga','Kunais','Garras','Katana','Lâminas Gêmeas'],armadura:['Capuz de Couro','Capa Sombria','Couro Noturno','Manto da Sombra','Véu do Vazio'],amuleto:['Anel de Ferro','Anel de Prata','Anel de Rubi','Anel Sombrio','Anel do Eclipse']},
 arqueiro:{arma:['Arco Curto','Arco Longo','Besta','Pistola de Pederneira','Bacamarte Dourado'],armadura:['Colete de Couro','Gibão','Couro de Caçador','Cota do Patrulheiro','Manto do Falcão'],amuleto:['Aljava','Aljava Reforçada','Bolsa de Virotes','Cartucheira','Cartucheira Dourada']},
 curandeiro:{arma:['Maça','Cetro','Martelo Sagrado','Báculo da Luz','Cetro Solar'],armadura:['Túnica','Hábito','Túnica Sagrada','Armadura de Templário','Vestes Divinas'],amuleto:['Rosário','Relicário','Livro de Orações','Cálice Sagrado','Auréola']},
 necromante:{arma:['Foice Pequena','Foice','Cajado de Osso','Foice Ceifadora','Foice do Lich'],armadura:['Mortalha','Manto de Ossos','Manto da Cripta','Couraça Óssea','Mortalha do Lich'],amuleto:['Crânio','Lanterna de Almas','Tomo Proibido','Filactéria','Coroa de Ossos']}};
const IKIND={
 mago:{arma:['wand','staff','cstaff','scepter','starstaff'],armadura:['robe','robe','robe','robe','robe'],amuleto:['pendant','orb','tome','crystal','eye']},
 guerreiro:{arma:['ssword','lsword','axe','hammer','gsword'],armadura:['leather','chain','plate','plate','plate'],amuleto:['buckler','rshield','tshield','rshield','aegis']},
 assassino:{arma:['dagger','kunai','claws','katana','twin'],armadura:['hood','cloak','leather','cloak','cloak'],amuleto:['ring','ring','ring','ring','ring']},
 arqueiro:{arma:['sbow','lbow','xbow','pistol','blunder'],armadura:['leather','leather','leather','chain','cloak'],amuleto:['quiver','quiver','bag','bandolier','bandolier']},
 curandeiro:{arma:['mace','hscepter','hhammer','lstaff','sunscepter'],armadura:['robe','robe','robe','plate','robe'],amuleto:['rosary','reliq','pbook','chalice','halo']},
 necromante:{arma:['sickle','scythe','bstaff','scythe','lscythe'],armadura:['robe','bone','robe','bone','bone'],amuleto:['skull','lantern','tome','phyl','bcrown']}};
// cores por raridade: metal, metal claro, gema, tecido do tier
const IMET=[['#8d939c','#b7bdc6'],['#a9c4dc','#e1eef9'],['#b49ad8','#e6dcff'],['#e3ad3c','#ffe08a'],['#e2524f','#ffb3a6']];
const IGEM=['#7ec8ff','#4aa6ff','#c070ff','#ff9a2a','#ff3050'];
const ICLOTH={mago:['#5a4ab0','#3a6ad0','#6a3ab8','#2a2a7a','#1a1446'],guerreiro:['#8a5a32','#7a7a8a','#9aa0aa','#d4a52a','#b0302a'],assassino:['#4a3a30','#3a3446','#2a2a3a','#2a1a3a','#140a24'],arqueiro:['#7a5a32','#4a7a3a','#3a6a2a','#5a5a4a','#2f6a4a'],curandeiro:['#e8e0d0','#d8c8a0','#f4f0e8','#c9ccd6','#fff6d8'],necromante:['#3a3a3a','#4a4a3a','#2a3a2a','#3a2a3a','#1a1a1a']};
const IWOOD=['#7a5030','#8a5a32','#6a3a2a','#4a2a1a','#2a1a2a'];
function pixelate(cv){const g=cv.getContext('2d'),W=cv.width,H=cv.height,d=g.getImageData(0,0,W,H),a=d.data,o=new Uint8ClampedArray(a.length),op=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&a[(y*W+x)*4+3]>110;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(op(x,y)){let r=a[i],gg=a[i+1],b=a[i+2];const al=a[i+3]/255;r=r/al;gg=gg/al;b=b/al;let k=1;if(!op(x,y-1)||!op(x-1,y))k=1.28;else if(!op(x,y+1)||!op(x+1,y))k=.68;o[i]=Math.min(255,r*k);o[i+1]=Math.min(255,gg*k);o[i+2]=Math.min(255,b*k);o[i+3]=255}else if(op(x-1,y)||op(x+1,y)||op(x,y-1)||op(x,y+1)){o[i]=26;o[i+1]=14;o[i+2]=38;o[i+3]=255}}
 d.data.set(o);g.putImageData(d,0,0);return cv}
const ICACHE={};
function itemImg(c,sl,col){const k=c+'|'+sl+'|'+col;if(ICACHE[k])return ICACHE[k];const cv=document.createElement('canvas');cv.width=cv.height=32;const g=cv.getContext('2d');
 const kind=(IKIND[c]||IKIND.mago)[sl][col]||'orb',[M,M2]=IMET[col],G=IGEM[col],CL=(ICLOTH[c]||ICLOTH.mago)[col],W=IWOOD[col];
 const R=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)},C=(x,y,r,f)=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()},E=(x,y,rx,ry,f)=>{g.fillStyle=f;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()},
 P=(pts,f)=>{g.fillStyle=f;g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fill()},L=(x1,y1,x2,y2,w,f)=>{g.strokeStyle=f;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()},
 A=(x,y,r,a0,a1,w,f)=>{g.strokeStyle=f;g.lineWidth=w;g.beginPath();g.arc(x,y,r,a0,a1);g.stroke()},diag=fn=>{g.save();g.translate(16,16);g.rotate(Math.PI/4);fn();g.restore()},gem=(x,y,r)=>{C(x,y,r,G);C(x-r*.35,y-r*.35,r*.4,'#ffffff')};
 g.lineCap='butt';
 switch(kind){
  // ---- armas
  case'wand':diag(()=>{R(-1.5,-6,3,19,W);R(-2.5,10,5,3,M);gem(0,-8,3)});break;
  case'staff':diag(()=>{R(-1.5,-10,3,25,W);A(0,-11,4,Math.PI*.9,Math.PI*2.1,2.5,W);gem(0,-11,2.6);R(-2.5,1,5,2,M)});break;
  case'cstaff':diag(()=>{R(-1.5,-7,3,22,W);P([[0,-16],[4,-10],[0,-4],[-4,-10]],G);P([[0,-16],[1.5,-10],[0,-5],[-1,-10]],'#ffffffaa');R(-3,-5,6,2,M);R(-3,4,6,2,M)});break;
  case'scepter':diag(()=>{R(-1.5,-6,3,21,M);C(0,-9,5.5,M);C(0,-9,3.2,G);R(-4,-4,8,2.5,M2);R(-2.5,12,5,3,M2)});break;
  case'starstaff':diag(()=>{R(-1.5,-6,3,21,'#2a2a5a');A(0,-10,6,0,Math.PI*2,2,M);P([[0,-17],[1.8,-12],[7,-11],[2.8,-8],[4,-3],[0,-6],[-4,-3],[-2.8,-8],[-7,-11],[-1.8,-12]],M2);C(0,-10,2,G)});break;
  case'ssword':diag(()=>{P([[-2.5,-9],[0,-14],[2.5,-9],[2.5,5],[-2.5,5]],M);R(-.5,-11,1,15,M2);R(-6,5,12,2.5,W);R(-1.5,7,3,6,'#5a3a22');C(0,14,2,M)});break;
  case'lsword':diag(()=>{P([[-2.5,-11],[0,-16],[2.5,-11],[2.5,5],[-2.5,5]],M);R(-.5,-13,1,17,M2);P([[-7,4],[7,4],[5,7],[-5,7]],M2);gem(0,5.5,1.6);R(-1.5,7,3,7,'#4a2a1a');C(0,15,2.2,M2)});break;
  case'axe':diag(()=>{R(-1.5,-12,3,27,W);P([[1,-12],[9,-16],[11,-8],[9,0],[1,-4]],M);P([[8,-15],[10,-8],[8,-1]],M2);P([[-1,-11],[-6,-13],[-6,-5],[-1,-6]],M);R(-2.5,12,5,2,M)});break;
  case'hammer':diag(()=>{R(-1.5,-8,3,23,W);R(-8,-15,16,9,M);R(-8,-15,16,2.5,M2);R(-9,-12,2,3,M2);R(7,-12,2,3,M2);gem(0,-10.5,2);R(-2.5,10,5,2,M)});break;
  case'gsword':diag(()=>{P([[-3.5,-11],[0,-17],[3.5,-11],[3.5,4],[-3.5,4]],M);R(-.7,-14,1.4,17,G);P([[-9,3],[9,3],[7,7],[-7,7]],M2);P([[-9,3],[-11,0],[-8,4]],M2);P([[9,3],[11,0],[8,4]],M2);gem(0,5,2);R(-1.5,7,3,7,'#3a1a1a');C(0,15,2.4,M2)});break;
  case'dagger':diag(()=>{P([[-2,-4],[0,-12],[2,-4],[2,4],[-2,4]],M);R(-.4,-9,.8,12,M2);R(-5,4,10,2,W);R(-1.2,6,2.4,6,'#3a2a1a');C(0,13,1.6,M)});break;
  case'kunai':for(const[dx,dy,r]of[[-5,2,.5],[5,-2,.9]]){g.save();g.translate(16+dx,16+dy);g.rotate(r);P([[-2.5,-3],[0,-12],[2.5,-3],[1,3],[-1,3]],M);R(-.4,-9,.8,9,M2);R(-1,3,2,6,'#2a2a2a');A(0,11,2,0,Math.PI*2,1.2,M);g.restore()}break;
  case'claws':R(9,18,14,8,'#3a2a3a');R(9,17,14,2,M);for(let k=0;k<3;k++){P([[11+k*4.5,17],[13+k*4.5,17],[9+k*5,3+k],[8.5+k*5,4+k]],M);L(10+k*4.6,15,9+k*5,6+k,.8,M2)}break;
  case'katana':diag(()=>{g.save();g.rotate(.06);P([[-1.6,-15],[1.8,-11],[1.8,6],[-1.6,6]],M);R(.6,-12,.8,17,M2);E(0,6.5,4.5,1.6,M2);R(-1.5,8,3,8,'#2a1a3a');for(let k=0;k<3;k++)R(-1.5,9+k*2.5,3,1,G);g.restore()});break;
  case'twin':for(const s of[-1,1]){g.save();g.translate(16,16);g.rotate(s*Math.PI/4);P([[-2,-4],[0,-14],[2,-4],[2,5],[-2,5]],M);R(-.4,-11,.8,14,G);R(-5,5,10,2,M2);R(-1.2,7,2.4,6,'#2a1a2a');g.restore()}break;
  case'sbow':A(10,16,11,-1.1,1.1,3,W);L(14.8,6,14.8,26,1,'#e8e0d0');L(4,16,26,16,1.5,W);P([[26,16],[22,13.5],[22,18.5]],M);R(4,14.5,3,3,'#c0303a');break;
  case'lbow':A(8,16,14,-1.15,1.15,3.2,W);L(13,3.5,13,28.5,1,'#e8e0d0');R(19,13,3,6,M);L(3,16,28,16,1.5,W);P([[29,16],[25,13],[25,19]],M2);R(3,14.5,3,3,'#3a8a4a');break;
  case'xbow':R(6,14,22,4,W);R(20,12,9,8,W);A(10,16,9,-1.3,1.3,3,M);L(12,8,12,24,1,'#e8e0d0');R(6,15,18,1.5,M2);P([[4,16],[8,14],[8,18]],M2);R(24,20,4,6,'#4a2a1a');break;
  case'pistol':R(4,10,20,5,M);R(4,10,20,1.5,M2);R(2,9.5,3,6,M2);P([[16,14],[24,14],[27,26],[21,27]],W);R(15,15,4,4,M);A(17,18,3,0,Math.PI,1.2,M);R(22,7,3,4,M);gem(22,17,1.4);break;
  case'blunder':P([[2,8],[8,10],[8,15],[2,17]],M2);R(6,10,18,5,M);R(6,10,18,1.5,M2);P([[18,14],[26,13],[29,24],[22,26]],W);R(17,15,4,4,M2);for(let k=0;k<3;k++)R(9+k*4,10,1,5,'#8a5a1a');gem(24,19,1.6);break;
  case'mace':diag(()=>{R(-1.5,-6,3,21,W);C(0,-10,6,M);for(let k=0;k<6;k++){const a=k/6*Math.PI*2;P([[Math.cos(a)*5,-10+Math.sin(a)*5],[Math.cos(a+.25)*9,-10+Math.sin(a+.25)*9],[Math.cos(a+.5)*5,-10+Math.sin(a+.5)*5]],M2)}R(-2.5,12,5,3,M)});break;
  case'hscepter':diag(()=>{R(-1.5,-5,3,20,M2);R(-1.5,-16,3,12,M);R(-6,-12,12,3,M);gem(0,-10.5,2);R(-3,12,6,2.5,M)});break;
  case'hhammer':diag(()=>{R(-1.5,-8,3,23,'#f4efe6');R(-8,-15,16,9,M);R(-2,-15,4,9,M2);R(-8,-11.5,16,2,M2);gem(0,-10.5,1.8);R(-2.5,10,5,2,M)});break;
  case'lstaff':diag(()=>{R(-1.5,-6,3,21,'#f4efe6');A(0,-11,5.5,0,Math.PI*2,2.5,M);P([[0,-18],[1.5,-11],[0,-4],[-1.5,-11]],M2);P([[-7,-11],[0,-12.5],[7,-11],[0,-9.5]],M2);C(0,-11,2,'#fff6c0')});break;
  case'sunscepter':diag(()=>{R(-1.5,-5,3,20,M);for(let k=0;k<8;k++){const a=k/8*Math.PI*2;P([[Math.cos(a-.2)*5,-11+Math.sin(a-.2)*5],[Math.cos(a)*10,-11+Math.sin(a)*10],[Math.cos(a+.2)*5,-11+Math.sin(a+.2)*5]],M2)}C(0,-11,5,M);C(0,-11,3,G);R(-3,11,6,3,M2)});break;
  case'sickle':diag(()=>{R(-1.5,-4,3,19,W);A(4,-6,7,Math.PI*.95,Math.PI*1.9,3.2,M);A(4,-6,7,Math.PI*1.1,Math.PI*1.7,1,M2)});break;
  case'scythe':diag(()=>{R(-1.5,-15,3,30,W);P([[0,-15],[13,-12],[16,-6],[9,-10],[1,-11]],M);L(3,-13.5,13,-11.5,1,M2);R(-3,-4,6,2,M)});break;
  case'bstaff':diag(()=>{R(-1.5,-6,3,21,'#e8e0d0');for(let k=0;k<4;k++)R(-2.5,-2+k*5,5,1.5,'#c8c0b0');C(0,-10,5,'#e8e0d0');R(-3,-11,2.2,2.2,'#1a0f26');R(.8,-11,2.2,2.2,'#1a0f26');R(-1,-7,2,1.5,'#1a0f26');C(-1.9,-9.9,.8,G);C(1.9,-9.9,.8,G)});break;
  case'lscythe':diag(()=>{R(-1.5,-15,3,30,'#2a1a2a');P([[0,-15],[15,-13],[18,-5],[10,-10],[1,-10]],M);L(3,-13.5,15,-12,1,G);C(0,-15,3,'#e8e0d0');R(-1.6,-16,1.2,1.2,'#1a0f26');R(.4,-16,1.2,1.2,'#1a0f26');gem(0,-6,1.8)});break;
  // ---- armaduras
  case'robe':P([[9,6],[23,6],[27,29],[5,29]],CL);P([[12,6],[20,6],[16,14]],M2);R(7,15,18,3,M);gem(16,16.5,1.6);for(let k=0;k<col;k++)R(6+k*0,26-k*0,20,1.5,M2);P([[9,6],[5,13],[7,15],[11,9]],CL);P([[23,6],[27,13],[25,15],[21,9]],CL);if(col>=2){R(15,18,2,11,M2)}break;
  case'leather':P([[9,6],[23,6],[24,26],[8,26]],CL);P([[9,6],[4,10],[6,16],[10,11]],CL);P([[23,6],[28,10],[26,16],[22,11]],CL);R(15.5,6,1,20,'#2a1a10');for(let k=0;k<4;k++)R(13,9+k*4,6,1,'#2a1a10');R(8,19,16,3,'#4a2a14');R(14.5,19,3,3,M);if(col>=3){R(4,9,5,3,M);R(23,9,5,3,M)}break;
  case'chain':P([[9,6],[23,6],[25,27],[7,27]],M);for(let y=8;y<27;y+=3)for(let x=8+(y%2);x<25;x+=3)R(x,y,1.5,1.5,'#4a4e58');P([[9,6],[3,10],[5,17],[10,11]],M2);P([[23,6],[29,10],[27,17],[22,11]],M2);R(7,18,18,3,'#5a3a22');R(14.5,18,3,3,M2);if(col>=3)R(13,8,6,6,CL);break;
  case'plate':P([[9,7],[23,7],[24,26],[8,26]],M);P([[10,7],[22,7],[16,13]],M2);R(15.3,13,1.4,13,M2);P([[3,7],[11,5],[11,13],[4,14]],M2);P([[29,7],[21,5],[21,13],[28,14]],M2);R(8,19,16,3,CL);gem(16,20.5,1.8);if(col>=3){P([[16,9],[19,12],[16,15],[13,12]],CL)}if(col>=4){P([[3,7],[1,2],[7,5]],M2);P([[29,7],[31,2],[25,5]],M2)}break;
  case'cloak':P([[10,5],[22,5],[28,30],[4,30]],CL);P([[10,5],[22,5],[20,14],[12,14]],'#0a0614');C(16,6,6,CL);E(16,9,3.5,3,'#0a0614');C(14.5,9,.8,G);C(17.5,9,.8,G);R(9,14,14,2,M);for(let k=0;k<col;k++)L(8+k*4,30,10+k*3,18,1,M);break;
  case'hood':P([[16,3],[27,13],[26,28],[6,28],[5,13]],CL);E(16,15,6,7,'#0a0614');C(13.5,15,1,G);C(18.5,15,1,G);R(6,24,20,2,M);break;
  case'bone':P([[9,6],[23,6],[25,28],[7,28]],CL);for(let k=0;k<4;k++){A(16,11+k*4,7,Math.PI*.15,Math.PI*.85,1.6,'#e8e0d0')}R(15,8,2,18,'#e8e0d0');C(5,9,4,'#e8e0d0');C(27,9,4,'#e8e0d0');R(4,8,2,2,'#1a0f26');R(26,8,2,2,'#1a0f26');gem(16,8,1.6);break;
  // ---- acessórios / mão secundária
  case'pendant':A(16,8,8,Math.PI*.1,Math.PI*.9,1.2,M2);A(16,8,8,Math.PI*1.1,Math.PI*1.9,1.2,M2);P([[16,12],[21,18],[16,26],[11,18]],M);gem(16,19,3);break;
  case'orb':E(16,27,8,3,M);P([[10,27],[22,27],[19,22],[13,22]],M2);C(16,14,9,G);C(13,11,3,'#ffffffbb');C(19,17,1.5,'#ffffff88');break;
  case'tome':P([[6,6],[24,4],[26,26],[8,28]],CL);P([[8,8],[22,6],[24,24],[10,26]],'#f4efe6');P([[9,9],[21,7],[23,23],[11,25]],CL);R(14,12,6,6,M);gem(17,15,2);R(25,8,2,16,M2);break;
  case'crystal':P([[16,2],[22,12],[16,26],[10,12]],G);P([[16,2],[18,12],[16,24],[14,12]],'#ffffff88');for(const[x,y]of[[6,8],[26,10],[8,22],[24,22]])P([[x,y-3],[x+2,y],[x,y+3],[x-2,y]],M2);E(16,29,7,2,'#00000055');break;
  case'eye':P([[2,16],[16,6],[30,16],[16,26]],M2);C(16,16,7,'#f4efe6');C(16,16,5,G);C(16,16,2.4,'#1a0f26');C(14.5,14.5,1.2,'#ffffff');for(let k=0;k<8;k++){const a=k/8*Math.PI*2;R(16+Math.cos(a)*13-1,16+Math.sin(a)*11-1,2,2,M)}break;
  case'buckler':C(16,16,11,W);C(16,16,11-3,M);C(16,16,3.5,M2);for(let k=0;k<4;k++){const a=k/4*Math.PI*2+.8;C(16+Math.cos(a)*9.5,16+Math.sin(a)*9.5,1.2,M2)}break;
  case'rshield':C(16,16,13,M);C(16,16,10.5,CL);R(14.5,4,3,24,M2);R(4,14.5,24,3,M2);C(16,16,4,M);gem(16,16,2.4);break;
  case'tshield':P([[6,3],[26,3],[26,22],[16,30],[6,22]],M);P([[8,5],[24,5],[24,21],[16,27],[8,21]],CL);R(15,5,2,22,M2);R(8,12,16,2,M2);gem(16,13,2.2);break;
  case'aegis':P([[5,3],[27,3],[27,20],[16,31],[5,20]],M);P([[8,6],[24,6],[24,19],[16,27],[8,19]],M2);P([[16,8],[21,14],[16,24],[11,14]],G);C(16,15,2.2,'#ffffff');P([[5,3],[2,0],[9,3]],M);P([[27,3],[30,0],[23,3]],M);break;
  case'ring':A(16,19,8,0,Math.PI*2,3.2,M);A(16,19,8,Math.PI*1.1,Math.PI*1.6,1.2,M2);P([[16,4],[21,9],[16,14],[11,9]],M2);gem(16,9,3.2-(col<1?1:0));if(col>=3){P([[9,7],[12,9],[9,11]],M);P([[23,7],[20,9],[23,11]],M)}break;
  case'quiver':P([[9,10],[19,6],[25,26],[15,30]],W);P([[10,12],[19,8],[20,11],[11,15]],M);L(12,8,8,1,1.4,'#e8e0d0');L(15,7,13,0,1.4,'#e8e0d0');L(18,6,18,0,1.4,'#e8e0d0');P([[6,0],[10,1],[8,4]],'#c0303a');P([[11,-1],[15,0],[13,3]],'#c0303a');P([[16,-1],[20,0],[18,3]],'#c0303a');if(col>=1)R(13,18,6,2,M2);break;
  case'bag':P([[7,10],[25,10],[27,28],[5,28]],W);P([[7,10],[25,10],[23,16],[9,16]],'#5a3a22');R(14,14,4,4,M);L(9,2,9,10,1.4,M2);L(13,2,13,10,1.4,M2);P([[8,0],[10,0],[10,3],[8,3]],M);P([[12,0],[14,0],[14,3],[12,3]],M);break;
  case'bandolier':L(4,4,28,28,5,W);for(let k=0;k<5;k++){const x=7+k*4.5,y=7+k*4.5;R(x-2,y-4,4,6,M2);R(x-2,y-5,4,1.5,'#c08a2a')}if(col>=4)gem(26,26,2.2);break;
  case'rosary':A(16,14,10,0,Math.PI*2,1,M2);for(let k=0;k<14;k++){const a=k/14*Math.PI*2;C(16+Math.cos(a)*10,14+Math.sin(a)*10,1.7,k%4?M:G)}R(15,24,2,8,M2);R(12,26,8,2,M2);break;
  case'reliq':P([[10,8],[22,8],[24,26],[8,26]],M);P([[12,10],[20,10],[21,24],[11,24]],CL);R(14.5,12,3,10,M2);R(12,15,8,2.5,M2);P([[10,8],[16,2],[22,8]],M2);gem(16,5.5,1.4);break;
  case'pbook':P([[5,7],[16,9],[27,7],[27,26],[16,28],[5,26]],'#f4efe6');L(16,9,16,28,1.2,'#c8c0a8');for(let k=0;k<4;k++){R(8,12+k*3,6,1,'#8a8070');R(18,12+k*3,6,1,'#8a8070')}R(14,2,4,8,G);break;
  case'chalice':P([[8,5],[24,5],[21,15],[11,15]],M);E(16,6,8,2.5,'#c0303a');R(14.5,15,3,8,M);E(16,26,8,3,M);gem(16,10,2);P([[10,6],[12,6],[12,13]],M2);break;
  case'halo':A(16,14,11,0,Math.PI*2,3.5,M2);A(16,14,11,Math.PI*1.1,Math.PI*1.7,1.4,'#ffffff');for(let k=0;k<4;k++){const a=k/4*Math.PI*2+Math.PI/4;P([[16+Math.cos(a)*14,14+Math.sin(a)*14],[16+Math.cos(a+.15)*11,14+Math.sin(a+.15)*11],[16+Math.cos(a-.15)*11,14+Math.sin(a-.15)*11]],M2)}gem(16,3,2);break;
  case'skull':C(16,14,10,'#e8e0d0');R(10,20,12,7,'#e8e0d0');E(12,14,3,3.5,'#1a0f26');E(20,14,3,3.5,'#1a0f26');P([[16,17],[17.5,20],[14.5,20]],'#1a0f26');for(let k=0;k<4;k++)R(11.5+k*2.6,23,1,4,'#1a0f26');C(12,14,1,G);C(20,14,1,G);break;
  case'lantern':R(15,1,2,4,M);A(16,5,3,Math.PI,0,1.4,M);P([[9,8],[23,8],[21,26],[11,26]],M);P([[11,10],[21,10],[19.5,24],[12.5,24]],G);C(16,17,3,'#e6fff0');R(15.3,10,1.4,14,M);R(8,26,16,3,M2);break;
  case'phyl':P([[16,1],[23,10],[23,22],[16,31],[9,22],[9,10]],M);P([[16,4],[20,11],[20,21],[16,27],[12,21],[12,11]],G);C(16,16,3,'#ffffff');for(const y of[10,22])R(9,y,14,1.5,M2);break;
  case'bcrown':R(6,18,20,7,'#e8e0d0');for(let k=0;k<5;k++)P([[6+k*5,18],[8.5+k*5,6+(k%2)*4],[11+k*5,18]],'#e8e0d0');for(let k=0;k<3;k++)C(9+k*7,21.5,1.6,G);R(6,24,20,2,M);break;
  default:C(16,16,10,G)}
 if(col>=3){g.globalCompositeOperation='destination-over';C(16,16,15,'rgba(255,255,255,0)');g.globalCompositeOperation='source-over'}
 pixelate(cv);const url=cv.toDataURL();ICACHE[k]=url;return url}
function icoH(c,sl,px,col){px=px||48;col=col||0;return`<img class="ic2${col>=3?' ic2g':''}" src="${itemImg(c,sl,col)}" width="${px}" height="${px}" alt="" draggable="false" style="--rc:${COLS[col][1]}">`}
const iname=(it,c)=>{c=c||cls;const T=(ITYPE[c]||ITYPE.mago)[it.s]||[],base=T[Math.min(4,it.c|0)]||INAME[c][it.s];return base+(it.set&&!base.endsWith(SETN[c].replace(/^d[aoe]s? /,''))?' '+SETN[c]:'')+(it.p?' +'+it.p:'')};

function epBest(){let w=Math.max(1,S.mundo||1);return Math.max(1,(w-1)*10+bestAll(w))}
const itxt=it=>Object.keys(it.st).map(k=>{const v=ival(it,k);return`${ISTAT[k][0]} +${ISTAT[k][1]?Math.round(v*100)+'%':Math.round(v)}`}).join(' · ');
function rollCol(b,c){b=(b||1)*(1+.12*(ILV-1)/3);const r=R()*(1-Math.min(.3,.01*charLvl(c||cls)));return r<.002+.005*b?4:r<.03*b?3:r<.1*b?2:r<.35?1:0}
function addItem(it,c){const o=CS(c);if(o.inv.length>=60){o.coins+=10*(it.c+1);return false}o.inv.push(it);return true}
function save(){try{localStorage.setItem('masmorra.v1',JSON.stringify(S))}catch(e){}}
function saveRun(ph){if(!p)return;try{localStorage.setItem('masmorra.run',JSON.stringify({p,ph:ph||phase,world,kills,runCoins,pendLv,cls,mode}))}catch(e){}save()}
function clearRun(){try{localStorage.removeItem('masmorra.run')}catch(e){}}
function loadRun(){try{const r=JSON.parse(localStorage.getItem('masmorra.run'));return r&&r.p?r:null}catch(e){return null}}

/* ---------- util ---------- */
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const R=Math.random,TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
if(!CanvasRenderingContext2D.prototype.roundRect)CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h){this.rect(x,y,w,h)};
function circ(x,y,r){X.beginPath();X.arc(x,y,r,0,TAU);X.fill()}

/* ---------- floor ---------- */
function makeFloor(h,s,l,mortar){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');const r=rng(h);g.fillStyle=mortar;g.fillRect(0,0,256,256);
for(let y=0;y<4;y++)for(let x=-1;x<4;x++){const off=(y%2)*32,px=x*64+off,py=y*64;g.fillStyle=`hsl(${h},${s}%,${l+r()*7-3.5}%)`;g.fillRect(px+2,py+2,60,60);g.fillStyle='rgba(255,255,255,.05)';g.fillRect(px+2,py+2,60,3);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(px+2,py+59,60,3)}
for(let i=0;i<160;i++){g.fillStyle=`rgba(0,0,0,${r()*.25})`;g.fillRect(r()*256,r()*256,2,2)}
return ctx.createPattern(c,'repeat')}
const FLOOR={1:makeFloor(28,13,23,'#130f0c'),2:makeFloor(212,16,25,'#0b1016')};
let LV={rooms:[],cors:[],cur:0,dec:[],tor:[]};

/* ---------- icons ---------- */
const I={bolt:'M13 2 5 13h6l-1 9 8-12h-6z',flame:'M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-7z',snow:'M12 2v20M3.5 7l17 10M3.5 17l17-10',orb:'M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 2v3M12 19v3M2 12h3M19 12h3',star:'M12 2l3 7 7 .5-5.5 4.5 2 7-6.5-4-6.5 4 2-7L2 9.5 9 9z',sword:'M19 3 8 14M6 12l6 6M4 20l3-3M19 3h2v2',axe:'M7 21 17 7M13 4c4-1 7 2 6 6-2-1-4-3-6-6z',spin:'M12 3a9 9 0 1 1-9 9M12 7a5 5 0 1 1-5 5',wave:'M2 10c3-4 6-4 9 0s6 4 9 0M2 16c3-4 6-4 9 0s6 4 9 0',shield:'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z',heart:'M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z',boot:'M7 3v10l-3 4v3h15v-3l-6-2V3z',magnet:'M6 3v9a6 6 0 0 0 12 0V3M6 7h4M14 7h4',fist:'M5 12l7-9 7 9-7 9z',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',clock:'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3 3',drop:'M12 2s7 8 7 13a7 7 0 0 1-14 0c0-5 7-13 7-13z',book:'M4 4h7v16H4zM13 4h7v16h-7z',meteor:'M10 15a5 5 0 1 0 10 0a5 5 0 1 0-10 0M3 3l8 8M7 2l5 5M2 7l5 5',stomp:'M3 20h18M7 16l5-12 5 12M4 13l3 3M20 13l-3 3',arrow:'M4 20 20 4M13 4h7v7M4 20l2-5 3 3z',rain:'M6 3v9M12 6v9M18 3v9M3 20h18'};

/* ---------- abilities & cards ---------- */
const AB={
 missil:{n:'Míssil arcano',i:'star',un:'c',up:'c',d:'Dispara mísseis mágicos no inimigo mais perto.',u:L=>(L===2||L===4)?'+1 míssil e +3 de dano':'+3 de dano'},
 fogo:{n:'Bola de fogo',i:'flame',un:'r',up:'c',d:'Lança uma bola de fogo que explode em área.',u:()=>'Explosão maior e +8 de dano'},
 raio:{n:'Raio em cadeia',i:'bolt',un:'r',up:'c',d:'Um raio que pula de inimigo em inimigo.',u:()=>'+1 salto e +5 de dano'},
 gelo:{n:'Nova de gelo',i:'snow',un:'r',up:'c',d:'Onda de gelo à sua volta: dano e inimigos lentos.',u:()=>'Onda maior e +5 de dano'},
 orbes:{n:'Orbes arcanos',i:'orb',un:'r',up:'c',d:'Orbes giram ao seu redor e acertam quem encostar.',u:()=>'+1 orbe e +3 de dano'},
 meteoro:{n:'Chuva de meteoros',i:'meteor',un:'l',up:'r',d:'Meteoros caem em cima dos inimigos.',u:L=>L%2?'+12 de dano':'+1 meteoro e +12 de dano'},
 espada:{n:'Espadada',i:'sword',un:'c',up:'c',d:'Golpe em arco no inimigo mais perto.',u:()=>'Golpe mais largo e +6 de dano'},
 redemoinho:{n:'Redemoinho',i:'spin',un:'r',up:'c',d:'Gira com a espada acertando tudo em volta.',u:()=>'Gira por mais tempo, área maior, +4 de dano'},
 machado:{n:'Machado bumerangue',i:'axe',un:'r',up:'c',d:'Arremessa um machado que vai e volta.',u:L=>L===3?'+1 machado e +6 de dano':'+6 de dano'},
 pisao:{n:'Pisão sísmico',i:'stomp',un:'r',up:'c',d:'Pisa no chão: dano em área e atordoa.',u:()=>'Área maior, atordoa mais, +8 de dano'},
 espinhos:{n:'Armadura de espinhos',i:'shield',un:'c',up:'c',d:'Quem encostar em você leva dano.',u:()=>'+6 de dano dos espinhos'},
 adagas:{n:'Adagas',i:'sword',un:'c',up:'c',d:'Arremessa adagas rápidas no inimigo mais perto.',u:L=>(L===2||L===4)?'+1 adaga e +3 de dano':'+3 de dano'},
 passo:{n:'Passo sombrio',i:'eye',un:'r',up:'c',d:'Golpeia vários inimigos perto de uma vez, das sombras.',u:()=>'+1 alvo e +10 de dano'},
 veneno:{n:'Nuvem de veneno',i:'drop',un:'r',up:'c',d:'Solta uma nuvem venenosa que machuca quem ficar dentro.',u:()=>'Nuvem maior e +3 de dano'},
 leque:{n:'Leque de facas',i:'star',un:'r',up:'c',d:'Solta facas pra todos os lados.',u:()=>'+2 facas e +4 de dano'},
 shuriken:{n:'Shuriken',i:'spin',un:'r',up:'c',d:'Uma shuriken que vai e volta atravessando inimigos.',u:L=>L===3?'+1 shuriken e +6 de dano':'+6 de dano'},
 execucao:{n:'Execução',i:'fist',un:'l',up:'r',d:'Mata na hora inimigos perto com pouca vida. Chefes levam dano alto.',u:()=>'Executa com mais vida e +15 de dano em chefes'},
 flecha:{n:'Flecha',i:'arrow',un:'c',up:'c',d:'Atira flechas no inimigo mais perto.',u:L=>(L===2||L===4)?'+1 flecha e +4 de dano':'+4 de dano'},
 chuva:{n:'Chuva de flechas',i:'rain',un:'r',up:'c',d:'Faz chover flechas numa área cheia de inimigos.',u:()=>'Área maior e +3 de dano'},
 perfurante:{n:'Flecha perfurante',i:'arrow',un:'r',up:'c',d:'Uma flecha enorme que atravessa todo mundo na linha.',u:()=>'+10 de dano'},
 armadilha:{n:'Armadilha',i:'stomp',un:'r',up:'c',d:'Deixa armadilhas no chão que explodem e atordoam.',u:()=>'+10 de dano e explosão maior'},
 explosiva:{n:'Flecha explosiva',i:'flame',un:'r',up:'c',d:'Flecha que explode ao acertar.',u:()=>'+8 de dano e explosão maior'},
 falcao:{n:'Falcão',i:'eye',un:'l',up:'r',d:'Um falcão voa à sua volta atacando os inimigos.',u:L=>(L===2||L===4)?'+1 falcão e +6 de dano':'+6 de dano'},
 luz:{n:'Luz sagrada',i:'star',un:'c',up:'c',d:'Dispara luz no inimigo mais perto e cura um pouco a cada acerto.',u:L=>(L===2||L===4)?'+1 raio de luz e +3 de dano':'+3 de dano'},
 aura:{n:'Aura sagrada',i:'orb',un:'r',up:'c',d:'Aura à sua volta que queima os inimigos perto.',u:()=>'Aura maior e +3 de dano'},
 prece:{n:'Prece',i:'heart',un:'c',up:'c',d:'A cada 6 segundos cura sua vida.',u:()=>'+5 de cura'},
 martelo:{n:'Martelo sagrado',i:'bolt',un:'r',up:'c',d:'Raios de luz caem do céu nos inimigos.',u:()=>'+10 de dano, mais raios'},
 escudo:{n:'Escudo divino',i:'shield',un:'r',up:'c',d:'A cada 8 segundos ganha um escudo que absorve dano.',u:()=>'+10 de escudo'},
 anjo:{n:'Anjo guardião',i:'star',un:'l',up:'r',d:'Anjos giram à sua volta e acertam os inimigos.',u:L=>(L===2||L===4)?'+1 anjo e +5 de dano':'+5 de dano'},
 invocar:{n:'Erguer mortos',i:'fist',un:'c',up:'c',d:'Invoca esqueletos que lutam por você.',u:()=>'+1 esqueleto e +3 de dano deles'},
 drenar:{n:'Drenar vida',i:'drop',un:'r',up:'c',d:'Suga a vida de um inimigo e cura você.',u:()=>'+4 de dano e mais cura'},
 ossos:{n:'Lança de osso',i:'arrow',un:'r',up:'c',d:'Atira lanças de osso que atravessam inimigos.',u:L=>(L===2||L===4)?'+1 lança e +5 de dano':'+5 de dano'},
 maldicao:{n:'Maldição',i:'eye',un:'r',up:'c',d:'Amaldiçoa uma área: dano contínuo e inimigos lentos.',u:()=>'Área maior e +2 de dano'},
 cadaver:{n:'Explosão de cadáver',i:'flame',un:'r',up:'c',d:'Inimigos que morrem podem explodir e machucar os outros.',u:()=>'+10% de chance e +6 de dano'},
 ceifador:{n:'Foice do ceifador',i:'spin',un:'l',up:'r',d:'Gira uma foice enorme à sua volta.',u:()=>'Foice maior e +15 de dano'},
 onda:{n:'Onda de corte',i:'wave',un:'l',up:'r',d:'Cada espadada solta uma onda que atravessa os inimigos.',u:()=>'+8 de dano da onda'}
};
const ST=(id,n,i,r,max,d,a)=>({id,n,i,r,max,d,a,kind:'st'});
const SHARED=[
 ST('forca','Força','fist','c',5,'+10% de dano',p=>p.dmg*=1.1),
 ST('forca2','Força bruta','fist','r',3,'+25% de dano',p=>p.dmg*=1.25),
 ST('vel','Botas leves','boot','c',4,'+8% de velocidade',p=>p.spd*=1.08),
 ST('vida','Pele grossa','heart','c',5,'+20 de vida máxima',p=>{p.maxHp+=20;p.hp+=20}),
 ST('regen','Coração de troll','heart','r',3,'Regenera 2 de vida por segundo',p=>p.regen+=2),
 ST('ima','Ímã','magnet','c',3,'+40% de alcance pra coletar XP',p=>p.magnet*=1.4),
 ST('pressa','Pressa','clock','r',4,'Tudo recarrega 10% mais rápido',p=>p.cd*=.9),
 ST('crit','Olho de águia','eye','r',4,'+8% de chance de crítico (dano dobrado)',p=>p.crit+=.08),
 ST('xp','Sabedoria','book','c',4,'+15% de XP',p=>p.xpMul*=1.15),
 ST('vamp','Sangue antigo','drop','l',2,'Cura 3% de todo dano que você causa',p=>p.ls+=.03),
 ST('cura','Poção maior','heart','c',99,'Recupera toda a vida',p=>p.hp=p.maxHp),
 ST('balsamo','Bálsamo','drop','c',3,'Regenera 1 de vida por segundo',p=>p.regen+=1),
 ST('brasa','Brasas','flame','r',3,'Críticos põem fogo no inimigo por 3s. Combina com crítico',p=>p.burn=(p.burn||0)+1),
 ST('gelido','Toque gélido','snow','r',2,'15% dos acertos deixam o inimigo lento',p=>p.chill=(p.chill||0)+1),
 ST('carrasco','Carrasco','fist','r',3,'+30% de dano em inimigos com menos de 30% de vida',p=>p.exe=(p.exe||0)+1),
 ST('gigante','Matador de gigantes','sword','r',3,'+25% de dano em elites e chefes',p=>p.giant=(p.giant||0)+1),
 ST('embalo','Embalo','star','r',2,'Cada abate dá +1% de dano por 5s (acumula até 20)',p=>p.combo=(p.combo||0)+1),
 ST('eco','Eco arcano','clock','l',2,'8% de chance de uma habilidade recarregar na hora',p=>p.echo=(p.echo||0)+1)
];
const CLS={
 mago:{abs:['missil','fogo','raio','gelo','orbes','meteoro'],st:[
  ST('barreira','Barreira de mana','shield','c',3,'+25 de vida máxima e recebe 5% menos dano',p=>{p.maxHp+=25;p.hp+=25;p.armor=Math.min(.6,p.armor+.05)}),
  ST('area','Foco arcano','orb','r',4,'+15% de área das magias',p=>p.area*=1.15),
  ST('canal','Canalização','star','l',2,'+1 projétil em todas as magias',p=>p.proj+=1),
  ST('perf','Penetração arcana','bolt','r',3,'Mísseis atravessam +1 inimigo',p=>p.pierce+=1),
  ST('mente','Mente veloz','clock','c',4,'Magias recarregam 6% mais rápido',p=>p.cd*=.94)]},
 guerreiro:{abs:['espada','redemoinho','machado','pisao','espinhos','onda'],st:[
  ST('arm','Armadura','shield','c',5,'Recebe 7% menos dano',p=>p.armor=Math.min(.6,p.armor+.07)),
  ST('larga','Lâmina larga','sword','r',4,'+15% de área dos golpes',p=>p.area*=1.15),
  ST('furia','Fúria','fist','l',2,'+25% de dano e golpes 8% mais rápidos',p=>{p.dmg*=1.25;p.cd*=.92}),
  ST('muralha','Muralha','shield','r',3,'+50 de vida máxima',p=>{p.maxHp+=50;p.hp+=50}),
  ST('ambi','Ambidestro','sword','l',1,'Golpeia pra frente e pra trás, +1 machado',p=>p.proj+=1)]},
 assassino:{abs:['adagas','passo','veneno','leque','shuriken','execucao'],st:[
  ST('letal','Golpe letal','fist','r',3,'Críticos dão +50% de dano',p=>p.critMul+=.5),
  ST('sombra','Sombra','boot','c',4,'+6% de velocidade e +4% de crítico',p=>{p.spd*=1.06;p.crit+=.04}),
  ST('reflexo','Reflexos','clock','r',3,'Dash recarrega 30% mais rápido',p=>p.dashMul*=.7),
  ST('frenesi','Frenesi','star','l',1,'+1 projétil em tudo',p=>p.proj+=1)]},
 arqueiro:{abs:['flecha','chuva','perfurante','armadilha','explosiva','falcao'],st:[
  ST('mira','Mira','eye','c',5,'+12% de dano',p=>p.dmg*=1.12),
  ST('aljava','Aljava extra','arrow','l',2,'+1 flecha em tudo',p=>p.proj+=1),
  ST('vento','Flechas do vento','wave','r',3,'Flechas atravessam +1 inimigo',p=>p.pierce+=1),
  ST('passos','Passos leves','boot','c',3,'+8% de velocidade e dash 15% mais rápido',p=>{p.spd*=1.08;p.dashMul*=.85})]},
 curandeiro:{abs:['luz','aura','prece','martelo','escudo','anjo'],st:[
  ST('fe','Fé','heart','c',4,'+15 de vida máxima e regenera +0,5 por segundo',p=>{p.maxHp+=15;p.hp+=15;p.regen+=.5}),
  ST('bencao','Bênção','orb','r',4,'+15% de área',p=>p.area*=1.15),
  ST('santo','Santidade','star','l',2,'+1 projétil em tudo',p=>p.proj+=1),
  ST('brilho','Brilho','fist','c',5,'+10% de dano',p=>p.dmg*=1.1)]},
 necromante:{abs:['invocar','drenar','ossos','maldicao','cadaver','ceifador'],st:[
  ST('horda','Horda','fist','r',3,'+1 esqueleto no máximo',p=>p.minExtra=(p.minExtra||0)+1),
  ST('ossoduro','Ossos duros','shield','c',4,'Esqueletos duram +3s e dão +15% de dano',p=>{p.minDur=(p.minDur||0)+3;p.minMul=(p.minMul||1)*1.15}),
  ST('pacto','Pacto sombrio','star','l',1,'+1 projétil em tudo',p=>p.proj+=1),
  ST('sombria','Alma sombria','heart','c',4,'+15 de vida máxima e cura 1% do dano causado',p=>{p.maxHp+=15;p.hp+=15;p.ls+=.01})]}
};
function pool(c){const sa=subAb(c);return[...CLS[c].abs.map(k=>k===BASE[c][4]&&sa?sa:k).map(k=>({id:k,kind:'ab',n:AB[k].n,i:AB[k].i})),...SHARED,...CLS[c].st]}
const rarOf=c=>c.kind==='evo'?'e':c.kind==='ab'?((p.ab[c.id]||0)?AB[c.id].up:AB[c.id].un):c.r;
const EVO={missil:['mente','Tempestade arcana','Dobra os mísseis e eles atravessam +2 inimigos'],fogo:['area','Inferno','+2 bolas de fogo e explosões 60% maiores'],raio:['crit','Fúria dos céus','O raio pula o dobro de vezes e paralisa'],gelo:['barreira','Zero absoluto','Congela os inimigos no lugar, onda 30% maior'],orbes:['canal','Constelação','+3 orbes e dano dobrado'],meteoro:['xp','Apocalipse','+3 meteoros, 50% maiores'],espada:['forca','Lâmina do rei','Golpe em 360° com 60% mais dano'],redemoinho:['vel','Furacão','Gira 3 vezes mais tempo'],machado:['pressa','Tempestade de machados','+2 machados por arremesso'],pisao:['arm','Terremoto','Área 80% maior e atordoa 1s a mais'],espinhos:['muralha','Ouriço','Espinhos dão o triplo de dano'],adagas:['letal','Mil lâminas','Dobra as adagas'],passo:['sombra','Dança das sombras','Acerta o dobro de alvos'],veneno:['vida','Peste','Nuvem 60% maior e dano dobrado'],leque:['pressa','Tempestade de aço','Dobra as facas'],shuriken:['frenesi','Estrela da morte','+2 shurikens'],execucao:['crit','Ceifador','Executa inimigos com 15% a mais de vida'],flecha:['vento','Tempestade de flechas','Dobra as flechas'],chuva:['mira','Dilúvio','Área 50% maior e dano dobrado'],perfurante:['forca','Lança de luz','3 flechas perfurantes com o dobro de dano'],armadilha:['pressa','Campo minado','2 armadilhas por vez, até 10 no chão'],explosiva:['passos','Artilharia','+2 flechas explosivas'],falcao:['crit','Revoada','+2 falcões'],luz:['brilho','Raio celestial','Dobra os raios e eles atravessam +3'],aura:['bencao','Santuário','Aura 50% maior e dano dobrado'],prece:['fe','Milagre','Cura em dobro, duas vezes mais rápido'],martelo:['forca','Julgamento','+3 raios do céu'],escudo:['vida','Égide','Escudo em dobro, recarrega na metade do tempo'],anjo:['santo','Coro celestial','+2 anjos'],invocar:['horda','Exército dos mortos','+3 esqueletos com dano dobrado'],drenar:['vamp','Sifão','Drena 3 inimigos e cura em dobro'],ossos:['forca','Lança do ossuário','Dano dobrado e atravessa todos'],maldicao:['xp','Praga','Área 60% maior e dano dobrado'],cadaver:['crit','Reação em cadeia','Dobro da chance e 50% mais dano'],ceifador:['pressa','Colheita','Gira a foice duas vezes mais rápido']};
function evoCards(){return Object.keys(EVO).filter(k=>(p.ab[k]||0)>=5&&p.taken[EVO[k][0]]&&!p.evo[k]).map(k=>({id:'evo_'+k,k,kind:'evo',n:EVO[k][1],i:AB[k].i,d:`Evolui ${AB[k].n}: ${EVO[k][2]}`}))}
const canTake=c=>c.kind==='ab'?(p.ab[c.id]||0)<5:(p.taken[c.id]||0)<c.max;

/* ---------- state ---------- */
let st='menu',cls='mago',world=1,p=null,E=[],P=[],EP=[],G=[],FX=[],PT=[],DN=[],WARN=[],PEND=[],SW=[],BOUL=[];
let CORPSE=[],GHOST=[],bigMap=false,MMR=null,DSRC='',DLOG={},DLOGT=0,EXP=false,MAPI=null,MIN=[],ZN=[],chestN=0,portal=null,total=0,spawned=0,T=0,phase=1,phaseT=0,isBoss=false,boss=null,bossSpawned=false,bossTimer=0,spawnT=0,kills=0,runCoins=0,shake=0,pendLv=0,eid=0,clearT=0,cam={x:MAP/2,y:MAP/2},offer=[];
const need=l=>Math.floor(5+l*5+Math.pow(l,1.85));

const BASE={mago:[100,178,0,.05,'missil',0],guerreiro:[130,168,.1,.05,'espada',0],assassino:[85,195,0,.1,'adagas',0],arqueiro:[95,182,0,.08,'flecha',0],curandeiro:[110,172,.05,.05,'luz',.5],necromante:[95,175,0,.05,'invocar',0]};
function newPlayer(c){const u=CS(c).up;const B=BASE[c];
 const q={x:MAP/2,y:MAP/2,r:13,cls:c,maxHp:B[0]+u.vida*15,hp:0,spd:B[1]*(1+u.vel*.05),dmg:1+u.dano*.08,cd:1,area:1,proj:0,pierce:0,magnet:75*(1+u.ima*.2),regen:B[5],armor:B[2],crit:B[3],critMul:2,dashMul:1,shield:0,xpMul:1,ls:0,lvl:1,xp:0,ab:{},t:{},taken:{},face:1,fa:0,moving:false,spin:0,spinTick:0,hurt:0,evo:{},dashCd:0,dashT:0};
 const o=CS(c),eqi=SLOTS.map(sl=>o.inv.find(i=>i.u===o.eq[sl])).filter(Boolean);for(const it of eqi)for(const k in it.st){const v=ival(it,k);if(k==='dmg')q.dmg+=v;else if(k==='hp')q.maxHp+=v;else if(k==='spd')q.spd*=1+v;else if(k==='crit')q.crit+=v;else if(k==='cd')q.cd*=1-Math.min(.5,v);else if(k==='area')q.area*=1+v}
 if(eqi.length===3&&eqi.every(i=>i.set)){q.dmg+=.15;q.maxHp*=1.1}q.dmg+=.05*(charLvl(c)-1);q.maxHp*=1+.06*(charLvl(c)-1);q.lvl=charLvl(c);{const F=atFx(atO(c));q.dmg*=1+F.dmg;q.maxHp*=1+F.hp;q.armor=Math.min(.75,(q.armor||0)+F.arm);q.crit+=F.crit;q.critMul=(q.critMul||2)+F.crm;q.cd/=1+F.as;q.spd*=1+F.ms;q.regen=(q.regen||0)+F.reg}applyTal(q,c);
 {const sd=subDef(c);if(sd)sd.mod(q)}q.hp=q.maxHp;q.ab[subAb(c)||B[4]]=abLvOf(q.lvl);return q}

/* ---------- enemies ---------- */
const ED={esq:{r:12,hp:12,spd:78,dmg:8,xp:1},bat:{r:9,hp:8,spd:105,dmg:3,xp:1},ogro:{r:20,hp:75,spd:50,dmg:15,xp:4},arq:{r:12,hp:16,spd:68,dmg:6,xp:2},slime:{r:11,hp:16,spd:55,dmg:6,xp:2},snake:{r:9,hp:10,spd:118,dmg:4,xp:1},garq:{r:12,hp:18,spd:66,dmg:6,xp:2},eye:{r:11,hp:22,spd:50,dmg:8,xp:3},bee:{r:8,hp:7,spd:138,dmg:3,xp:1},ghost:{r:12,hp:30,spd:85,dmg:9,xp:3},skmago:{r:12,hp:30,spd:55,dmg:9,xp:4},flor:{r:16,hp:60,spd:0,dmg:10,xp:5},golem:{r:40,hp:2500,spd:62,dmg:20,xp:60},lich:{r:38,hp:7000,spd:52,dmg:22,xp:150}};
const ENAME={esq:'Esqueleto',bat:'Morcego',ogro:'Ogro',arq:'Esqueleto Arqueiro',slime:'Gosma',snake:'Serpente',garq:'Goblin',eye:'Olho Maldito',bee:'Vespa',ghost:'Fantasma',skmago:'Esqueleto Mago',flor:'Planta Carnívora',golem:'Golem',lich:'Rei Lich'};
function epi(){if(mode==='inf')return phase;let t=0;for(let w=1;w<world;w++)t+=NPH(w);return phase+t}
function baseLv(){return 1+(epi()-1)*4}
function spawnEnemy(type,x,y,elite,lv){const __e=spawnEnemy0(type,x,y,elite,lv);if(__e){__e.spT=.45;if(!__e.boss&&FX.length<200)sfx('circle',x,y,Math.max(1.2,__e.r/12),.45)}return __e}
const monLv=e=>Math.max(1,1+(world-1)*8+Math.round(((e.lv||baseLv())-baseLv())*.6));
function spawnEnemy0(type,x,y,elite,lv){const d=ED[type],w2=false,bl=baseLv();lv=lv||bl;const dl=lv-bl,ep=epi(),m=Math.pow(1.24,ep-1)*Math.pow(1.17,dl);
 const e={id:eid++,type,x,y,r:d.r*(elite?1.5:1),hp:d.hp*m*(elite?6:1),spd:d.spd*(w2?1.1:1),dmg:d.dmg*Math.pow(1.09,ep-1)*Math.pow(1.09,dl),xp:d.xp*(elite?5:1)*(1+.15*Math.max(0,dl)),lv:lv+(elite?2:0),elite,hitCd:0,slow:0,stun:0,flash:0,kx:0,ky:0,orbCd:0,thorn:0,atk:1.5+R()*2,atk2:6,atk3:4,boss:type==='golem'||type==='lich',wind:0};
 if(!e.boss){e.hp*=2.5;e.dmg*=1.35}if(e.boss)e.hp=d.hp*Math.pow(1.24,ep-1)*.55*(p?.8+.03*p.lvl:1);e.maxHp=e.hp;E.push(e);return e}
function edgePos(){const a=R()*TAU,d=Math.hypot(W,H)/(2*Z)+40;return[clamp(p.x+Math.cos(a)*d,30,MAP-30),clamp(p.y+Math.sin(a)*d,30,MAP-30)]}
const RNG={arq:{near:200,far:270,cd:2.4,k:'arrow',sp:230},garq:{near:170,far:250,cd:2.2,k:'arrow',sp:220},eye:{near:220,far:300,cd:2.6,k:'orb',sp:180},skmago:{near:230,far:320,cd:3.2,k:'fire',sp:165,n:3},flor:{cd:3,k:'seed',sp:150,n:5,turret:1,far:330}};
const PHP={1:[['esq',5],['slime',4],['bat',2]],2:[['slime',3],['bat',3],['snake',3],['esq',2]],3:[['snake',3],['garq',3],['eye',2],['esq',2]],4:[['garq',3],['ogro',2],['arq',3],['eye',2]],5:[['esq',3],['garq',3],['ogro',2]],6:[['ghost',3],['skmago',2],['bee',3],['arq',2]],7:[['bee',3],['flor',1],['ghost',3],['ogro',2],['garq',2]],8:[['skmago',3],['eye',3],['flor',2],['ghost',2],['arq',2]],9:[['ogro',3],['skmago',3],['arq',2],['flor',2],['bee',2],['ghost',2]],10:[['esq',2],['skmago',3],['ghost',3]]};
function pickType(){let ph=mode==='inf'?((phase-1)%9)+1:Math.max(1,Math.round(phase*10/NPH()));if(world>=2&&mode!=='inf')ph=Math.min(9,ph+Math.min(5,world+1)+(phase%3)-1);const w=PHP[Math.min(10,Math.max(1,ph))];let s2=0;w.forEach(a=>s2+=a[1]);let r=R()*s2;for(const a of w){r-=a[1];if(r<=0)return a[0]}return w[0][0]}

/* ---------- combat ---------- */
function hurt(d){if(st!=='play'||p.dashT>0||p.skInv>0)return;d*=(1-p.armor);if(p.shield>0){const a=Math.min(p.shield,d);p.shield-=a;d-=a;if(d<=0)return}p.hp-=d;p.hurt=.3;p.hurtK=.18;shake=Math.min(12,shake+5);if(DN.length<80)DN.push({x:p.x+(R()-.5)*16,y:p.y-46,t:.9,v:'-'+Math.max(1,Math.round(d)),pd:1,dx:(R()-.5)});for(let i=0;i<10&&PT.length<450;i++){const a=R()*TAU,v=60+R()*120;PT.push({x:p.x,y:p.y-18,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,t:.45,m:.45,c:i%2?'#ff4a4a':'#ffd0d0',s:3})}if(p.hp<=0){if(p.revive&&!p.revived){p.revived=1;p.hp=p.maxHp*.3;banner('Segunda chance!','');burst(p.x,p.y,'#fff3a0',30);for(const e of E)if(!e.dead&&dist(e,p)<200){e.stun=1.5}return}p.hp=0;gameOver()}}
function hit(e,base,kb){if(e.dead)return;let d=base*(p.amb&&p.skInv<2.3?(p.amb=0,burst(e.x,e.y,'#b07cff',22),3):1)*p.dmg*(p.bDmg>0?1.4:1)*(e.mark>0?3:1)*(e.curse>0?1.5:1);if(p.exe&&e.hp<e.maxHp*.3)d*=1+.3*p.exe;if(p.giant&&(e.elite||e.boss))d*=1+.25*p.giant;if(p.stack>0&&p.stackT>0)d*=1+.01*p.stack;const c=R()<p.crit+(p.bCrit>0?.6:0);if(c){d*=p.critMul||2;sfx('spark',e.x,e.y-e.r,1.4,.25);if(p.burn){e.burn=3;e.burnD=Math.max(e.burnD||0,d*.12*p.burn)}}if(p.chill&&R()<.15*p.chill)e.slow=1.5;{const k=DSRC||'outros';DLOG[k]=(DLOG[k]||0)+Math.min(d,Math.max(0,e.hp))}e.hp-=d;e.flash=.08;if(FX.length<200&&R()<.35)sfx('psp',e.x+(R()-.5)*e.r,e.y-e.r*.6,1.6,.18,R()*TAU);
 if(p.ls)p.hp=Math.min(p.maxHp,p.hp+d*p.ls);
 if(DN.length<70)DN.push({x:e.x+(R()-.5)*14,y:e.y-e.r,t:.7,v:Math.round(d),c});
 if(kb&&!e.boss){const a=Math.atan2(e.y-p.y,e.x-p.x);e.kx+=Math.cos(a)*kb*7;e.ky+=Math.sin(a)*kb*7}
 if(e.hp<=0)kill(e)}
const ECOL={slime:'#5fbf6a',snake:'#7fb04a',garq:'#7fa34a',eye:'#f0d0c0',bee:'#ffd23f',ghost:'#e8f5c8',skmago:'#e9e3cf',flor:'#c84a6a',esq:'#e9e3cf',bat:'#7a5aa8',ogro:'#7fa34a',arq:'#c2364a',golem:'#ff8a2a',lich:'#7dff6a'};
function kill(e){if(e.type==='ore'){e.dead=true;const n=e.gem?1:2+(R()*2|0);for(let i=0;i<n;i++)G.push({x:e.x+(R()-.5)*30,y:e.y+(R()-.5)*20,k:e.gem?'gem':'ore',v:1});for(let i=0;i<10&&PT.length<300;i++){const a=R()*TAU,v=60+R()*120;PT.push({x:e.x,y:e.y-14,vx:Math.cos(a)*v,vy:Math.sin(a)*v-50,t:.5,m:.5,c:e.gem?'#5ad1ff':'#8a8792',s:4})}shake=Math.min(8,shake+2);return}e.dead=true;if(CORPSE.length<40)CORPSE.push({e,t:.4});{const DC={slime:'#5aff7a',bee:'#ffd23f',eye:'#ff6a8a',ghost:'#cfe8ff',flor:'#7dff6a',bat:'#a07ad0',snake:'#9acd32'};const c=DC[e.type]||'#e8e0d0';for(let i=0;i<(e.elite?16:7)&&PT.length<300;i++){const a=R()*TAU,v=60+R()*140;PT.push({x:e.x,y:e.y-e.r,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,t:.5,m:.5,c,s:3+R()*2})}if(e.elite){shake=Math.min(12,shake+5);sfx('flam',e.x,e.y-e.r,e.r/9,.5)}}if(p&&p.combo){p.stack=Math.min(20*p.combo,(p.stack||0)+1);p.stackT=5}sfx('spirit',e.x,e.y-e.r,Math.max(1.2,e.r/14),.35);kills++;qadd('kill');qadd('t_'+e.type);if(mode==='open')qadd('okill'+OSF());qadd('kw'+world);qadd('k_'+cls);if(e.elite)qadd('elite');if(e.boss){qadd('boss');qadd('b_'+cls)}if(e.type==='slime'&&!e.small){for(let i=0;i<2;i++){const s2=spawnEnemy('slime',e.x+(i?14:-14),e.y,false);s2.small=1;s2.r*=.65;s2.hp=s2.maxHp=s2.hp*.4;s2.xp=1;s2.spd*=1.25}}G.push({x:e.x,y:e.y,v:e.xp,k:'xp'});
 const nc=e.boss?15:e.elite?3:R()<(mode==='gold'?.5:.03)?(mode==='gold'?2:1):0;if(e.boss||(e.elite&&R()<.15))G.push({x:e.x+20,y:e.y,v:1,k:'chest'});if(R()<(e.elite?1:.025))G.push({x:e.x,y:e.y,v:25,k:'heal'});for(let i=0;i<nc;i++)G.push({x:e.x+(R()-.5)*40,y:e.y+(R()-.5)*40,v:1,k:'coin'});
 {ILV=Math.max(1,(e.lv||baseLv())+(e.boss?3:0));const camp=EXP&&LV.camps&&LV.camps.some(c=>c.pk===e.pack),ch=e.boss?1:e.elite?.35:camp?.25:.015*(1+Math.max(0,(e.lv||1)-p.lvl)*.15);if(R()<ch)G.push({x:e.x-20,y:e.y,v:1,k:'item',it:mkItem(SLOTS[R()*3|0],rollCol(e.boss||camp?2:1))});if(e.boss){G.push({x:e.x+30,y:e.y+20,v:1,k:'item',it:mkItem(SLOTS[R()*3|0],rollCol(2))});addCK(1,1);if(mode==='boss'||R()<.25)addCK(2,1)}}
 if(p.ab.cadaver&&!e.boss&&!kill.d&&R()<(.2+.1*p.ab.cadaver)*(p.evo.cadaver?2:1)){kill.d=1;explode(e.x,e.y,60*p.area,(15+6*p.ab.cadaver)*(p.evo.cadaver?1.5:1),'#9be07a');kill.d=0}
 burst(e.x,e.y,ECOL[e.type],e.boss?40:8);
 if(e.boss){boss=null;openPortal();shake=14;E.forEach(o=>{if(!o.dead){o.dead=true;burst(o.x,o.y,ECOL[o.type],4)}})}}
function burst(x,y,col,n){for(let i=0;i<n&&PT.length<450;i++){const a=R()*TAU,s=40+R()*160;PT.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:.4+R()*.4,m:.8,c:col,s:2+R()*3})}}
function los(x0,y0,x1,y1){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/22);for(let i=1;i<n;i++){const k=i/n;if(!walk(x0+(x1-x0)*k,y0+(y1-y0)*k,0,1))return false}return true}
function vis(e){if(!p)return true;if(Math.hypot(e.x-p.x,e.y-p.y)>(LV.open?320:300))return false;if(Math.abs(e.x-cam.x)>W/2/Z+10||Math.abs(e.y-cam.y)>H/2/Z+10)return false;if(!EXP)return true;if(e.vt>T)return e.vv;e.vt=T+.15;e.vv=LV.rooms.some(m=>m.seen&&inRoomP(m,e.x,e.y,-20))&&los(p.x,p.y-10,e.x,e.y-10);return e.vv}
function nearest(x,y,max,ex){let b=null,bd=max;for(const e of E){if(e.dead||(ex&&ex.has(e))||!vis(e))continue;const d=Math.hypot(e.x-x,e.y-y);if(d<bd){bd=d;b=e}}return b}
const ARNG=()=>({espada:200,machados:200,martelo:200,escudada:200,garras:180}[subAb(p.cls)||BASE[p.cls][4]]||300);
function nearestN(n,max){max=Math.min(max,ARNG());return E.filter(e=>!e.dead&&Math.hypot(e.x-p.x,e.y-p.y)<max&&vis(e)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,n)}
function shoot(o){o.hit=new Set();o.age=0;P.push(o)}


let VFX=[];
function vfxBoom(x,y,R,c){c=c||'#ff7b2a';VFX.push({k:'boom',x,y,R,t:.6,m:.6,c});VFX.push({k:'scorch',x,y,R:R*.7,t:3,m:3});for(let i=0;i<14;i++){const a=R2()*TAU,v=80+R2()*220;VFX.push({k:'sp',x,y:y-6,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.6-90,t:.5+R2()*.4,m:.9,c:i%3?'#ffd26b':'#ff6a2a',g:340})}for(let i=0;i<6;i++){const a=R2()*TAU;VFX.push({k:'smoke',x:x+Math.cos(a)*R*.3,y:y+Math.sin(a)*R*.2,vx:Math.cos(a)*20,vy:-30-R2()*30,t:1.1,m:1.1,r:R*.25+R2()*10})}}
const R2=Math.random;
function vfxTick(dt){for(const f of VFX){f.t-=dt;if(f.vx!=null){f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.g)f.vy+=f.g*dt;else{f.vx*=.96}}}VFX=VFX.filter(f=>f.t>0);if(VFX.length>500)VFX.splice(0,VFX.length-500)}
function vfxDraw(){for(const f of VFX){const k=f.t/f.m,q=1-k;
 if(f.k==='scorch'){X.save();X.globalAlpha=Math.min(1,k*2)*.35;X.fillStyle='#1a120a';X.beginPath();X.ellipse(f.x,f.y,f.R,f.R*.5,0,0,TAU);X.fill();X.restore();continue}
 if(f.k==='boom'){const r=f.R*(.35+q*.85);X.save();X.globalCompositeOperation='lighter';const g=X.createRadialGradient(f.x,f.y-r*.25,0,f.x,f.y-r*.25,r);g.addColorStop(0,`rgba(255,255,230,${k})`);g.addColorStop(.35,`rgba(255,200,80,${k*.9})`);g.addColorStop(.7,`rgba(255,90,30,${k*.6})`);g.addColorStop(1,'rgba(120,20,0,0)');X.fillStyle=g;X.beginPath();X.arc(f.x,f.y-r*.25,r,0,TAU);X.fill();X.restore();X.save();X.translate(f.x,f.y);X.scale(1,.5);X.strokeStyle=`rgba(255,220,150,${k*.9})`;X.lineWidth=4*k+1;X.beginPath();X.arc(0,0,f.R*(.4+q*1.1),0,TAU);X.stroke();X.restore();continue}
 if(f.k==='sp'){X.save();X.globalCompositeOperation='lighter';X.globalAlpha=Math.min(1,k*1.5);X.strokeStyle=f.c;X.lineWidth=2.5;X.beginPath();X.moveTo(f.x,f.y);X.lineTo(f.x-f.vx*.04,f.y-f.vy*.04);X.stroke();X.restore();continue}
 if(f.k==='smoke'){X.save();X.globalAlpha=k*.35;X.fillStyle='#3a3238';X.beginPath();X.arc(f.x,f.y,f.r*(1+q),0,TAU);X.fill();X.restore();continue}
 if(f.k==='tr'){X.save();X.globalCompositeOperation='lighter';X.globalAlpha=k;X.fillStyle=f.c;X.beginPath();X.arc(f.x,f.y,f.r*k+.5,0,TAU);X.fill();X.restore();continue}
 if(f.k==='pop'){const r=8+q*26;X.save();X.globalCompositeOperation='lighter';glow(f.x,f.y,r*1.6,f.rgb,k*.9);X.strokeStyle=`rgba(${f.rgb},${k})`;X.lineWidth=3*k;X.beginPath();X.arc(f.x,f.y,r,0,TAU);X.stroke();for(let i=0;i<6;i++){const a=i/6*TAU+f.a;X.fillStyle=`rgba(255,255,255,${k})`;X.fillRect(f.x+Math.cos(a)*r*1.2-1.5,f.y+Math.sin(a)*r*1.2-1.5,3,3)}X.restore();continue}}
 // meteoros caindo
 for(const m of PEND){if(m.holy)continue;const k=Math.max(0,1-m.t/m.m),sx=m.x+240*(1-k),sy=m.y-460*(1-k);X.save();X.translate(m.x,m.y);X.scale(1,.5);X.strokeStyle=`rgba(255,90,40,${.3+k*.6})`;X.lineWidth=2;X.setLineDash([6,5]);X.beginPath();X.arc(0,0,m.R*(1.2-k*.3),0,TAU);X.stroke();X.setLineDash([]);X.fillStyle=`rgba(255,60,20,${k*.18})`;X.beginPath();X.arc(0,0,m.R,0,TAU);X.fill();X.restore();
  X.save();X.globalCompositeOperation='lighter';const tg=X.createLinearGradient(sx,sy,sx+90,sy-170);tg.addColorStop(0,'rgba(255,200,90,.9)');tg.addColorStop(1,'rgba(255,60,20,0)');X.strokeStyle=tg;X.lineCap='round';X.lineWidth=16;X.beginPath();X.moveTo(sx,sy);X.lineTo(sx+90,sy-170);X.stroke();X.lineWidth=6;X.beginPath();X.moveTo(sx,sy);X.lineTo(sx+60,sy-110);X.stroke();glow(sx,sy,38,'255,150,50',.9);X.restore();X.fillStyle='#4a2a1a';X.beginPath();X.arc(sx,sy,11,0,TAU);X.fill();X.fillStyle='#ff9a3c';X.beginPath();X.arc(sx-3,sy+3,5,0,TAU);X.fill();if(R2()<.5)VFX.push({k:'tr',x:sx+R2()*10,y:sy-R2()*10,r:5,t:.35,m:.35,c:'#ff8a3a'})}}

function explode(x,y,Rr,dmg,col){for(const e of E)if(!e.dead&&Math.hypot(e.x-x,e.y-y)<Rr+e.r)hit(e,dmg,6);FX.push({k:'ring',x,y,R:Rr,t:.35,m:.35,c:col||'#ff9a3c',fill:true});if(col==='#fff3a0'){sfx('circle',x,y,Rr/11,.4);sfx('spark',x,y-10,Rr/14,.35)}else vfxBoom(x,y,Rr,col);burst(x,y,col||'#ffb347',10)}
function shootE(x,y,a,sp,r,dmg,k){EP.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,r,dmg,k,t:4})}

const ORBIT={orbes:{R:75,s:3,n:L=>1+L,d:L=>8+3*L,en:3,ed:2},falcao:{R:115,s:2.2,n:L=>1+(L>=3)+(L>=5),d:L=>15+6*L,en:2,ed:1},anjo:{R:95,s:-2.6,n:L=>1+(L>=3)+(L>=5),d:L=>12+5*L,en:2,ed:1}};
const orbN=k=>ORBIT[k].n(p.ab[k])+p.proj+(p.evo[k]?ORBIT[k].en:0);
function orbPos(k,i,n){const o=ORBIT[k],a=T*o.s+i*TAU/n;return[p.x+Math.cos(a)*o.R*p.area,p.y+Math.sin(a)*o.R*p.area,a]}
const FIRE={
 missil(L){const ev=p.evo.missil,n=(1+(L>=3)+(L>=5)+p.proj)*(ev?2:1);const ts=nearestN(n,620);if(!ts.length)return .2;
  for(let i=0;i<n;i++){const t=ts[i%ts.length];const a=Math.atan2(t.y-p.y,t.x-p.x)+(i>=ts.length?(i-ts.length+1)*.25:0);shoot({k:'mis',x:p.x,y:p.y-10,vx:Math.cos(a)*440,vy:Math.sin(a)*440,r:6,dmg:10+3*L,pierce:p.pierce+(ev?2:0),life:1.5})}return .72*p.cd},
 fogo(L){const ts=nearestN(6,520);if(!ts.length)return .3;for(let i=0;i<1+p.proj+(p.evo.fogo?2:0);i++){const t=ts[R()*ts.length|0];const a=Math.atan2(t.y-p.y,t.x-p.x);shoot({k:'fire',x:p.x,y:p.y-10,vx:Math.cos(a)*320,vy:Math.sin(a)*320,r:9,dmg:22+8*L,R:(55+8*L)*p.area*(p.evo.fogo?1.6:1),pierce:0,life:1.4})}return 2.4*p.cd},
 raio(L){let cur=nearest(p.x,p.y,340);if(!cur)return .3;const hs=new Set(),pts=[[p.x,p.y-12]];const n=(2+L+p.proj*2)*(p.evo.raio?2:1);
  for(let i=0;i<n&&cur;i++){hit(cur,14+5*L,2);if(p.evo.raio)cur.stun=.6;hs.add(cur);pts.push([cur.x,cur.y]);cur=nearest(cur.x,cur.y,170,hs)}FX.push({k:'bolt',pts,t:.2,m:.2});for(let i=1;i<pts.length;i++)sfx('thunder',pts[i][0],pts[i][1]-14,2.2,.3);return 2*p.cd},
 gelo(L){const Rr=(110+15*L)*p.area*(p.evo.gelo?1.3:1);for(const e of E)if(!e.dead&&dist(e,p)<Rr+e.r){e.slow=2.2;if(p.evo.gelo)e.stun=1.5;hit(e,10+5*L,3)}FX.push({k:'ring',x:p.x,y:p.y,R:Rr,t:.45,m:.45,c:'#9be7ff',fill:true});for(let i=0;i<8;i++){const a=i/8*TAU;sfx('ice',p.x+Math.cos(a)*Rr*.6,p.y+Math.sin(a)*Rr*.6,2.2,.55)}return 4.5*p.cd},
 meteoro(L){const c=E.filter(e=>!e.dead&&dist(e,p)<460&&vis(e));if(!c.length)return .5;for(let i=0;i<1+Math.ceil(L/2)+p.proj+(p.evo.meteoro?3:0);i++){const t=c[R()*c.length|0];PEND.push({x:t.x+(R()-.5)*30,y:t.y+(R()-.5)*30,t:.8,m:.8,R:80*p.area*(p.evo.meteoro?1.5:1),dmg:38+12*L})}return 6.5*p.cd},
 espada(L){const t=nearest(p.x,p.y,230);const a0=t?Math.atan2(t.y-p.y,t.x-p.x):p.fa;const n=1+(p.proj>0?1:0);const arc=p.evo.espada?TAU:2.2+L*.08,Rr=(78+6*L)*p.area;
  for(let k=0;k<n;k++){const a=a0+k*Math.PI;for(const e of E){if(e.dead)continue;const d=dist(e,p);if(d>Rr+e.r)continue;let da=Math.atan2(e.y-p.y,e.x-p.x)-a;da=Math.atan2(Math.sin(da),Math.cos(da));if(Math.abs(da)<arc/2||d<e.r+p.r+6)hit(e,(18+6*L)*(p.evo.espada?1.6:1),5)}
   FX.push({k:'slash',x:p.x,y:p.y,a,R:Rr,arc,t:.18,m:.18});
   if(p.ab.onda)shoot({k:'wave',x:p.x,y:p.y,vx:Math.cos(a)*420,vy:Math.sin(a)*420,a,r:18*p.area,dmg:12+8*p.ab.onda,pierce:99,life:.6})}
  if(t)p.face=Math.cos(a0)<0?-1:1;return .85*p.cd},
 redemoinho(L){p.spin=(1.2+.2*L)*(p.evo.redemoinho?3:1);p.spinTick=0;return 4*p.cd+p.spin},
 machado(L){const n=1+(L>=4)+p.proj+(p.evo.machado?2:0);const ts=nearestN(n,420);for(let i=0;i<n;i++){const t=ts[i%Math.max(1,ts.length)];const a=t?Math.atan2(t.y-p.y,t.x-p.x):p.fa+i*1.2;shoot({k:'axe',x:p.x,y:p.y,vx:Math.cos(a)*400,vy:Math.sin(a)*400,r:13*p.area,dmg:16+6*L,pierce:999,life:2.4,back:false})}return 2.2*p.cd},
 adagas(L){const ev=p.evo.adagas,n=(2+(L>=3)+(L>=5)+p.proj)*(ev?2:1);const ts=nearestN(n,560);if(!ts.length)return .2;for(let i=0;i<n;i++){const t=ts[i%ts.length];const a=Math.atan2(t.y-p.y,t.x-p.x)+(i>=ts.length?(R()-.5)*.5:0);shoot({k:'knife',x:p.x,y:p.y-8,vx:Math.cos(a)*520,vy:Math.sin(a)*520,a,r:5,dmg:8+3*L,pierce:p.pierce,life:1.1})}return .55*p.cd},
 passo(L){const n=(2+L+p.proj)*(p.evo.passo?2:1);const ts=nearestN(n,260);if(!ts.length)return .3;for(const e of ts){hit(e,25+10*L,4);FX.push({k:'slash',x:e.x,y:e.y,a:R()*TAU,R:e.r+18,arc:2.6,t:.22,m:.22})}burst(p.x,p.y,'#6b4fa0',8);return 2.6*p.cd},
 veneno(L){const t=nearest(p.x,p.y,300)||p,ev=p.evo.veneno;ZN.push({k:'poison',x:t.x,y:t.y,R:(70+10*L)*p.area*(ev?1.6:1),t:3.5,m:3.5,tick:.3,tk:0,dmg:(5+3*L)*(ev?2:1)});return 3.2*p.cd},
 leque(L){const n=(8+2*L+p.proj*2)*(p.evo.leque?2:1);for(let i=0;i<n;i++){const a=i/n*TAU+T;shoot({k:'knife',x:p.x,y:p.y-8,vx:Math.cos(a)*460,vy:Math.sin(a)*460,a,r:5,dmg:10+4*L,pierce:1,life:.7})}return 3*p.cd},
 shuriken(L){const n=1+(L>=4)+p.proj+(p.evo.shuriken?2:0);const ts=nearestN(n,420);for(let i=0;i<n;i++){const t=ts[i%Math.max(1,ts.length)];const a=t?Math.atan2(t.y-p.y,t.x-p.x):p.fa+i*1.2;shoot({k:'axe',look:'shur',x:p.x,y:p.y,vx:Math.cos(a)*420,vy:Math.sin(a)*420,r:12*p.area,dmg:14+6*L,pierce:999,life:2.4,back:false})}return 2*p.cd},
 execucao(L){const th=.15+.03*L+(p.evo.execucao?.15:0);let any=false;for(const e of E){if(e.dead||dist(e,p)>220)continue;if(e.boss){hit(e,40+15*L);any=true}else if(e.hp<e.maxHp*th){DN.push({x:e.x,y:e.y-e.r,t:.8,v:'X',c:1});kill(e);any=true}}if(any)FX.push({k:'ring',x:p.x,y:p.y,R:220,t:.3,m:.3,c:'#c2364a'});return 3*p.cd},
 flecha(L){const ev=p.evo.flecha,n=(1+(L>=3)+(L>=5)+p.proj)*(ev?2:1);const ts=nearestN(n,640);if(!ts.length)return .2;for(let i=0;i<n;i++){const t=ts[i%ts.length];const a=Math.atan2(t.y-p.y,t.x-p.x)+(i>=ts.length?(i-ts.length+1)*.15:0);shoot({k:'arrow',x:p.x,y:p.y-8,vx:Math.cos(a)*620,vy:Math.sin(a)*620,a,r:5,dmg:12+4*L,pierce:1+p.pierce,life:1.2})}return .65*p.cd},
 chuva(L){const ts=nearestN(8,480);if(!ts.length)return .4;const t=ts[R()*ts.length|0],ev=p.evo.chuva;ZN.push({k:'rain',x:t.x,y:t.y,R:(85+10*L)*p.area*(ev?1.5:1),t:1.6,m:1.6,tick:.2,tk:0,dmg:(6+3*L)*(ev?2:1)});return 4*p.cd},
 perfurante(L){const t=nearest(p.x,p.y,600);const a0=t?Math.atan2(t.y-p.y,t.x-p.x):p.fa;const ev=p.evo.perfurante,n=ev?3:1;for(let i=0;i<n;i++){const a=a0+(i-(n-1)/2)*.18;shoot({k:'big',x:p.x,y:p.y-8,vx:Math.cos(a)*650,vy:Math.sin(a)*650,a,r:12,dmg:(30+10*L)*(ev?2:1),pierce:999,life:1.2})}return 2.5*p.cd},
 armadilha(L){const ev=p.evo.armadilha,mx=ev?10:5;for(let i=0;i<(ev?2:1);i++){if(ZN.filter(z=>z.k==='trap').length>=mx)break;ZN.push({k:'trap',x:p.x+(i?34:0),y:p.y+(i?22:0),R:(70+8*L)*p.area,t:40,m:40,dmg:30+10*L})}return 3*p.cd},
 explosiva(L){const ts=nearestN(6,520);if(!ts.length)return .3;for(let i=0;i<1+p.proj+(p.evo.explosiva?2:0);i++){const t=ts[R()*ts.length|0];const a=Math.atan2(t.y-p.y,t.x-p.x);shoot({k:'fire',look:'arrow',a,x:p.x,y:p.y-8,vx:Math.cos(a)*480,vy:Math.sin(a)*480,r:7,dmg:20+8*L,R:(55+8*L)*p.area,pierce:0,life:1.2})}return 2.2*p.cd},
 luz(L){const ev=p.evo.luz,n=(1+(L>=3)+(L>=5)+p.proj)*(ev?2:1);const ts=nearestN(n,600);if(!ts.length)return .2;for(let i=0;i<n;i++){const t=ts[i%ts.length];const a=Math.atan2(t.y-p.y,t.x-p.x)+(i>=ts.length?(i-ts.length+1)*.25:0);shoot({k:'holy',x:p.x,y:p.y-10,vx:Math.cos(a)*420,vy:Math.sin(a)*420,r:6,dmg:11+3*L,pierce:p.pierce+(ev?3:0),life:1.4,heal:.6})}return .8*p.cd},
 prece(L){const ev=p.evo.prece,h=(10+5*L)*(ev?2:1);p.hp=Math.min(p.maxHp,p.hp+h);DN.push({x:p.x,y:p.y-28,t:.9,v:'+'+Math.round(h),h:1});FX.push({k:'ring',x:p.x,y:p.y,R:50,t:.4,m:.4,c:'#7dff8a',fill:true});sfx('aura',p.x,p.y-14,2.4,.5);return 6*p.cd*(ev?.5:1)},
 martelo(L){const c=E.filter(e=>!e.dead&&dist(e,p)<460&&vis(e));if(!c.length)return .4;for(let i=0;i<1+Math.floor(L/2)+p.proj+(p.evo.martelo?3:0);i++){const t=c[R()*c.length|0];PEND.push({x:t.x,y:t.y,t:.35,m:.35,R:60*p.area,dmg:30+10*L,holy:1})}return 2.5*p.cd},
 escudo(L){const ev=p.evo.escudo;p.shield=Math.max(p.shield||0,(20+10*L)*(ev?2:1));return 8*p.cd*(ev?.5:1)},
 invocar(L){const ev=p.evo.invocar,mx=2+L+p.proj+(p.minExtra||0)+(ev?3:0);for(let i=0;i<2&&MIN.length<mx;i++){const a=R()*TAU;MIN.push({x:p.x+Math.cos(a)*40,y:p.y+Math.sin(a)*40,t:14+(p.minDur||0),dmg:(8+3*L)*(p.minMul||1)*(ev?2:1),cd:0,id:eid++,r:11,mn:1});burst(p.x+Math.cos(a)*40,p.y+Math.sin(a)*40,'#9be07a',8)}return 2.5*p.cd},
 drenar(L){const ev=p.evo.drenar,ts=nearestN(ev?3:1,280);if(!ts.length)return .3;for(const t of ts){hit(t,10+4*L);p.hp=Math.min(p.maxHp,p.hp+(10+4*L)*p.dmg*.25*(ev?2:1));FX.push({k:'beam',x:p.x,y:p.y-10,x2:t.x,y2:t.y,t:.22,m:.22})}return .9*p.cd},
 ossos(L){const ev=p.evo.ossos,n=1+(L>=3)+(L>=5)+p.proj;const ts=nearestN(n,560);if(!ts.length)return .2;for(let i=0;i<n;i++){const t=ts[i%ts.length];const a=Math.atan2(t.y-p.y,t.x-p.x)+(i>=ts.length?(i-ts.length+1)*.2:0);shoot({k:'bone',x:p.x,y:p.y-8,vx:Math.cos(a)*480,vy:Math.sin(a)*480,a,r:7,dmg:(14+5*L)*(ev?2:1),pierce:ev?999:2+p.pierce,life:1.2})}return 1.2*p.cd},
 maldicao(L){const ts=nearestN(6,420);if(!ts.length)return .4;const t=ts[R()*ts.length|0],ev=p.evo.maldicao;ZN.push({k:'curse',x:t.x,y:t.y,R:(90+10*L)*p.area*(ev?1.6:1),t:4,m:4,tick:.4,tk:0,dmg:(4+2*L)*(ev?2:1)});return 5*p.cd},
 ceifador(L){const Rr=(120+10*L)*p.area;for(const e of E)if(!e.dead&&dist(e,p)<Rr+e.r)hit(e,40+15*L,6);FX.push({k:'slash',x:p.x,y:p.y,a:T*5,R:Rr,arc:TAU,t:.3,m:.3});return 3*p.cd*(p.evo.ceifador?.5:1)},
 pisao(L){const Rr=(130+15*L)*p.area*(p.evo.pisao?1.8:1);for(const e of E)if(!e.dead&&dist(e,p)<Rr+e.r){e.stun=1+.2*L+(p.evo.pisao?1:0);hit(e,20+8*L,8)}FX.push({k:'ring',x:p.x,y:p.y,R:Rr,t:.4,m:.4,c:'#d9a066',fill:true});for(let i=0;i<6;i++){const a=i/6*TAU;sfx('rock',p.x+Math.cos(a)*Rr*.55,p.y+Math.sin(a)*Rr*.55,2,.6)}shake=Math.min(12,shake+6);return 5*p.cd}
};

/* ---------- level ---------- */
const WTH={1:['Castelo do Rei Lich','rgba(60,30,10,.18)','#8a5a2a','#f5b83d'],2:['Cripta Gelada','rgba(90,150,230,.35)','#4a7ab0','#9be7ff'],3:['Pântano Venenoso','rgba(70,140,40,.35)','#3a7a2a','#9dff6a'],4:['Deserto de Ossos','rgba(220,180,90,.35)','#b08a3a','#ffd27a'],5:['Vulcão de Brasa','rgba(230,70,20,.35)','#a8341a','#ff8a3c'],6:['Floresta Sombria','rgba(40,90,60,.45)','#24503a','#7dffb0'],7:['Abismo Arcano','rgba(130,60,220,.38)','#5a2aa0','#c9a7ff'],8:['Geleira Eterna','rgba(200,240,255,.4)','#8ab8d0','#e6fbff'],9:['Cidade Afundada','rgba(30,140,150,.38)','#1e6a72','#6af0ff'],10:['Trono do Vazio','rgba(120,20,90,.45)','#4a0a3a','#ff6ad0']};
function NPH(w){return 10+((w||world)-1)*2}
const STORY={1:{t:'Mundo 1: Castelo do Rei Lich',i:'O Rei Lich tomou o castelo e encheu os salões de mortos-vivos. Atravesse os portões e suba sala por sala até a torre pra acabar com ele.',n:['Portões do castelo','Pátio em ruínas','Salão dos guardas','Corredores sombrios','Forja do Golem','Biblioteca proibida','Catacumbas','Capela profana','Escadaria da torre','Trono do Rei Lich'],l:['Os portões estão abertos. Algo te espera lá dentro.','O pátio virou cemitério. Os ossos começam a se mexer.','Os antigos guardas do castelo agora servem ao Lich.','Nos corredores, morcegos e arqueiros esperam no escuro.','Um golem de pedra guarda a forja. Ele não vai te deixar passar.','Os livros proibidos sussurram. Foi aqui que o Lich nasceu.','Debaixo do castelo, os mortos não param de levantar.','A capela foi corrompida. O ar pesa.','A escadaria leva ao topo da torre. Falta pouco.','O Rei Lich te espera no trono. Acabe com isso.']},
 2:{t:'Mundo 2: Cripta gelada',i:'Com o Lich derrotado, a maldição fugiu pro norte e se escondeu numa cripta coberta de gelo. Os mortos de lá são bem mais fortes.',n:['Entrada congelada','Túneis de gelo','Salão dos cristais','Ponte de gelo','Covil do Golem','Galeria dos espelhos','Poço sem fundo','Altar congelado','Portão do inverno','Trono gelado'],l:['O vento gelado corta. Dá pra ouvir passos lá dentro.','Os túneis brilham. Não é gelo, são olhos.','Os cristais refletem mil inimigos. Alguns são de verdade.','A ponte range a cada passo.','Outro golem, ainda maior, protege o caminho.','Cuidado com o que você vê nos espelhos.','Do fundo do poço, eles sobem sem parar.','O altar ainda pulsa com a magia do Lich.','O último portão. Depois dele, o trono.','A maldição tomou forma no trono gelado. É agora.']}};
for(let w=3;w<=10;w++){const nm=WTH[w][0],P=['Entrada','Trilha perdida','Acampamento inimigo','Ruínas antigas','Covil do guardião','Passagem escura','Santuário corrompido','Fortaleza','Portão final','Coração'];STORY[w]={t:`Mundo ${w}: ${nm}`,i:`O poder do Rei Lich se espalhou até o ${nm}. Os monstros daqui são mais fortes. Abra caminho até o fim.`,n:P.map(x=>`${x} · ${nm.split(' ')[0]}`),l:P.map((x,k)=>k===4?'Um guardião enorme bloqueia o caminho.':k===9?'O senhor deste mundo te espera.':'Cuidado: os inimigos aqui não perdoam.')}}
for(let w=1;w<=10;w++){if(!STORY[w]){const nm0=WTH[w][0];STORY[w]={t:`Mundo ${w}: ${nm0}`,i:'',n:[],l:[]}}const ST=STORY[w],nm=WTH[w][0].split(' ')[0];for(let k=ST.n.length;k<NPH(w);k++){ST.n.push(['Trilha','Ruínas','Covil','Passagem','Santuário','Fortaleza','Abismo','Torre'][k%8]+' '+(k+1)+' · '+nm);ST.l.push((k+1)%5===0?'Um guardião enorme bloqueia o caminho.':'Cuidado: os inimigos aqui não perdoam.')}if(NPH(w)>10){ST.n[9]=ST.n[9].replace('Coração','Portão '+10);ST.l[9]='Um guardião enorme bloqueia o caminho.';ST.n[NPH(w)-1]='Trono · '+nm;ST.l[NPH(w)-1]='O senhor deste mundo te espera.'}}

function buildExplore(){const r=rng((world*1000+phase*37+(Date.now()&1023))|0),ep=epi(),GX=ep<6?3:ep<13?4:5,GY=ep<3?2:ep<8?3:4,CW=1050,CH=880,rooms=[],cors=[],grid=[];
 for(let gy=0;gy<GY;gy++)for(let gx=0;gx<GX;gx++){const w=640+r()*140,h=500+r()*100,x=gx*CW+(CW-w)/2+(r()-.5)*90,y=gy*CH+(CH-h)/2+(r()-.5)*70;const m={x,y,w,h,q:0,k:0,gx,gy,id:rooms.length,nb:[]};rooms.push(m);grid[gy*GX+gx]=m}
 const at=(gx,gy)=>gx>=0&&gy>=0&&gx<GX&&gy<GY?grid[gy*GX+gx]:null;
 const link=(a,b)=>{if(a.nb.includes(b.id))return;a.nb.push(b.id);b.nb.push(a.id);let c;if(a.gy===b.gy){const L=a.x<b.x?a:b,Rr=a.x<b.x?b:a,y0=Math.max(L.y,Rr.y)+60,y1=Math.min(L.y+L.h,Rr.y+Rr.h)-60,cy=(y0+y1)/2;c={x:L.x+L.w-40,y:cy-80,w:Rr.x-L.x-L.w+80,h:160,hz:true}}else{const T2=a.y<b.y?a:b,B=a.y<b.y?b:a,x0=Math.max(T2.x,B.x)+60,x1=Math.min(T2.x+T2.w,B.x+B.w)-60,cx=(x0+x1)/2;c={x:cx-75,y:T2.y+T2.h-40,w:150,h:B.y-T2.y-T2.h+80}}c.open=true;c.a=a.id;c.b=b.id;cors.push(c)};
 const start=at(0,GY-1),seen=new Set([start.id]),stack=[start];
 while(stack.length){const m=stack[stack.length-1],opts=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>at(m.gx+dx,m.gy+dy)).filter(n=>n&&!seen.has(n.id));if(!opts.length){stack.pop();continue}const n=opts[r()*opts.length|0];link(m,n);seen.add(n.id);stack.push(n)}
 for(let i=0;i<GX*GY/3;i++){const m=rooms[r()*rooms.length|0],n=at(m.gx+(r()<.5?1:0),m.gy+(r()<.5?0:1));if(n&&n!==m)link(m,n)}
 // distances from start -> exit is farthest
 const dist2={[start.id]:0},q=[start];while(q.length){const m=q.shift();for(const k of m.nb)if(dist2[k]==null){dist2[k]=dist2[m.id]+1;q.push(rooms[k])}}
 let exit=start;for(const m of rooms)if(dist2[m.id]>dist2[exit.id])exit=m;
 const mids=rooms.filter(m=>m!==start&&m!==exit).sort(()=>r()-.5),na=ep<4?1:ep<9?2:3;mids.slice(0,na).forEach(m=>m.arena=true);
 const dec=[],tor=[];for(const m of rooms){const nd=m.w*m.h/14000|0;for(let i=0;i<nd;i++)dec.push({x:m.x+30+r()*(m.w-60),y:m.y+40+r()*(m.h-70),k:['bone','crack','grate','stain','bone','crack','crack','stain'][r()*8|0],a:r()*TAU,s:.7+r()*.6});
  for(const fx of[.18,.5,.82]){const tx=m.x+m.w*fx;if(cors.some(c=>!c.hz&&tx>c.x-30&&tx<c.x+c.w+30&&Math.abs(c.y+c.h-40-m.y)<5))continue;tor.push({x:tx,y:m.y-8})}}
 start.seen=true;LV={rooms,cors,cur:start.id,dec,tor,start:start.id,exit:exit.id}}/* ===================== MUNDO ABERTO (Mundo 1) ===================== */
let GRASSP=null,OPENBACK=0;const OSF=()=>world===1?'':'_'+world;
function grassPat(){if(GRASSP||!LI.m_grass)return GRASSP;const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.imageSmoothingEnabled=false;for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=32)g.drawImage(LI.m_grass,0,160,32,32,x,y,32,32);const r=rng(77);for(let i=0;i<6;i++){const x=32+r()*128|0,y=32+r()*128|0;g.drawImage(LI.m_grass,0,64,96,96,x,y,96,96)}if(LI.m_flowers){const FL=[[6,3,19,24],[136,7,16,16],[38,39,20,15],[7,40,18,16]];for(let i=0;i<7;i++){const q=FL[i%4];g.drawImage(LI.m_flowers,q[0],q[1],q[2],q[3],r()*230|0,r()*228|0,q[2],q[3])}}GRASSP=X.createPattern(c,'repeat');return GRASSP}
const OGX=6,OGY=6,OCW=900,OCH=760;
function pickAt(ph){const o=phase;phase=Math.max(1,Math.min(10,Math.round(ph)));const t=pickType();phase=o;return t}/* ---- mundo aberto: chão em blocos pré-desenhados ---- */
const OCH_={};let OCH_N=0;
function oChunk(cx,cy){const k=world+':'+(LV.seed||0)+':'+cx+','+cy;let c=OCH_[k];if(c){c.u=++OCH_N;return c.cv}
 const keys=Object.keys(OCH_);if(keys.length>16){keys.sort((a,b)=>OCH_[a].u-OCH_[b].u);for(const kk of keys.slice(0,4))delete OCH_[kk]}
 const cv=document.createElement('canvas');cv.width=cv.height=512;const g=cv.getContext('2d');g.imageSmoothingEnabled=false;const r=rng(cx*7919+cy*104729+17);
 for(let y=0;y<512;y+=32)for(let x=0;x<512;x+=32)g.drawImage(LI.m_grass,0,160,32,32,x,y,32,32);
 for(let i=0;i<6;i++){const x=r()*512,y=r()*512,rad=60+r()*110,gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,r()<.5?'rgba(150,200,80,.16)':'rgba(10,50,20,.18)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2)}
 for(let i=0;i<4;i++){const x=r()*512,y=r()*512,rx=40+r()*90,ry=rx*.6;g.fillStyle=r()<.5?'rgba(20,60,10,.16)':'rgba(190,220,90,.10)';g.beginPath();g.ellipse(x,y,rx,ry,r()*3,0,TAU);g.fill()}
 if(r()<.35){const x=60+r()*390,y=60+r()*390;g.fillStyle='rgba(110,80,45,.45)';g.beginPath();g.ellipse(x,y,50+r()*40,30+r()*20,r()*3,0,TAU);g.fill();g.fillStyle='rgba(140,104,62,.35)';g.beginPath();g.ellipse(x,y,34,18,0,0,TAU);g.fill()}
 const FL=[[6,3,19,24],[136,7,16,16],[162,37,29,24],[38,39,20,15],[7,40,18,16],[13,98,18,16],[95,104,19,24],[9,72,15,14]];
 if(LI.m_flowers)for(let k=0;k<3;k++){const cx2=r()*512,cy2=r()*512;for(let i=0;i<6;i++){const q=FL[r()*FL.length|0];g.drawImage(LI.m_flowers,q[0],q[1],q[2],q[3],cx2+(r()-.5)*90,cy2+(r()-.5)*60,q[2],q[3])}}
 for(let i=0;i<30;i++){const x=r()*512,y=r()*512;g.fillStyle=r()<.5?'#2f6a24':'#4a8a2e';g.fillRect(x,y,2,5);g.fillRect(x+3,y+1,2,4);g.fillRect(x-3,y+2,2,3)}
 for(let i=0;i<6;i++){const x=r()*512,y=r()*512;g.fillStyle='#8a8792';g.fillRect(x,y,5,3);g.fillStyle='#6d6a73';g.fillRect(x,y+3,5,1)}
 if(LV.paths&&LI.m_dirt){g.save();g.translate(-cx*512,-cy*512);const pc=document.createElement('canvas');pc.width=pc.height=32;pc.getContext('2d').drawImage(LI.m_dirt,32,160,32,32,0,0,32,32);const pat=g.createPattern(pc,'repeat');g.lineCap=g.lineJoin='round';const bb=q=>q.some(p=>p[0]>cx*512-80&&p[0]<cx*512+592&&p[1]>cy*512-80&&p[1]<cy*512+592);
  for(const q of LV.paths){if(!bb(q))continue;g.beginPath();g.moveTo(q[0][0],q[0][1]);for(const p of q)g.lineTo(p[0],p[1]);g.strokeStyle='rgba(60,40,20,.45)';g.lineWidth=52;g.stroke()}
  for(const q of LV.paths){if(!bb(q))continue;g.beginPath();g.moveTo(q[0][0],q[0][1]);for(const p of q)g.lineTo(p[0],p[1]);g.strokeStyle=pat;g.lineWidth=40;g.stroke()}
  g.fillStyle='rgba(255,240,210,.10)';for(const q of LV.paths)for(let i=1;i<q.length;i++)if(r()<.6){const p=q[i];g.fillRect(p[0]+(r()-.5)*24,p[1]+(r()-.5)*24,6,4)}g.restore()}
 if(world>1){g.fillStyle=WTH[world][1];g.fillRect(0,0,512,512)}
 OCH_[k]={cv,u:++OCH_N};return cv}

function drawLair(o){const x=o.x,y=o.y,t=o.t,rr=rng(o.s+3);X.fillStyle='rgba(70,50,30,.35)';X.beginPath();X.ellipse(x,y,86,48,0,0,TAU);X.fill();
 if(t==='esq'||t==='arq'||t==='skmago'||t==='ghost'){for(let i=0;i<7;i++){const a=rr()*TAU,d=30+rr()*55,bx=x+Math.cos(a)*d,by=y+Math.sin(a)*d*.55;X.fillStyle='#e8e0d0';X.fillRect(bx-6,by-1,12,3);X.beginPath();X.arc(bx-6,by,2.5,0,TAU);X.arc(bx+6,by,2.5,0,TAU);X.fill()}X.fillStyle='#e8e0d0';X.beginPath();X.arc(x+20,y-4,7,0,TAU);X.fill();X.fillStyle='#2a1a10';X.fillRect(x+16,y-6,3,3);X.fillRect(x+21,y-6,3,3);X.fillStyle='#7d7888';X.fillRect(x-34,y-22,14,22);X.beginPath();X.arc(x-27,y-22,7,Math.PI,0);X.fill();X.fillStyle='#5a5662';X.fillRect(x-30,y-16,6,2)}
 else if(t==='garq'||t==='ogro'){X.fillStyle='#6a4428';X.beginPath();X.moveTo(x-50,y-6);X.lineTo(x-26,y-50);X.lineTo(x-2,y-6);X.fill();X.fillStyle='#8a5a32';X.beginPath();X.moveTo(x-26,y-50);X.lineTo(x-2,y-6);X.lineTo(x-18,y-6);X.fill();X.fillStyle='#2a1a10';X.beginPath();X.moveTo(x-32,y-6);X.lineTo(x-26,y-26);X.lineTo(x-20,y-6);X.fill();const fx=x+30,fy=y+6;for(let k=0;k<5;k++){const a=k/5*TAU;X.fillStyle='#6d6a73';X.beginPath();X.arc(fx+Math.cos(a)*12,fy+Math.sin(a)*5,3.5,0,TAU);X.fill()}fxd('fire',((T*10+o.s)|0)%(FXN.fire||4),fx,fy-6,.7);glow(fx,fy-10,60,'255,140,40',.3);X.fillStyle='#6a4428';X.fillRect(x+46,y-30,3,30);X.fillStyle='#e8e0d0';X.beginPath();X.arc(x+47.5,y-33,5,0,TAU);X.fill()}
 else if(t==='slime'||t==='snake'||t==='flor'){X.fillStyle='rgba(90,140,40,.5)';X.beginPath();X.ellipse(x,y,60,26,0,0,TAU);X.fill();for(let i=0;i<5;i++){const a=rr()*TAU,bx=x+Math.cos(a)*40,by=y+Math.sin(a)*18;X.fillStyle='rgba(160,230,90,.6)';X.beginPath();X.arc(bx,by,4+rr()*4,0,TAU);X.fill()}for(let i=0;i<6;i++){const a=i/6*TAU,bx=x+Math.cos(a)*70,by=y+Math.sin(a)*34;X.strokeStyle='#3a6a2a';X.lineWidth=3;X.beginPath();X.moveTo(bx,by);X.quadraticCurveTo(bx+8,by-14,bx+2,by-24);X.stroke()}}
 else if(t==='bat'||t==='eye'||t==='bee'){X.fillStyle='#4a4652';X.beginPath();X.moveTo(x-50,y);X.quadraticCurveTo(x-40,y-60,x,y-64);X.quadraticCurveTo(x+40,y-60,x+50,y);X.fill();X.fillStyle='#141018';X.beginPath();X.moveTo(x-22,y);X.quadraticCurveTo(x-20,y-34,x,y-36);X.quadraticCurveTo(x+20,y-34,x+22,y);X.fill();X.strokeStyle='rgba(230,230,240,.5)';X.lineWidth=1;for(let k=0;k<4;k++){X.beginPath();X.moveTo(x+40,y-40);X.lineTo(x+60+k*6,y-10+k*4);X.stroke()}}
 else{for(let i=0;i<6;i++){const a=i/6*TAU;X.fillStyle='#7d7888';X.fillRect(x+Math.cos(a)*60-5,y+Math.sin(a)*30-14,10,14)}}}
function drawMark(o){const x=o.x,y=o.y,rr=rng(o.s+11);X.fillStyle='rgba(0,0,0,.22)';
 if(o.k==='tombs'){X.fillStyle='rgba(60,50,40,.35)';X.beginPath();X.ellipse(x,y,110,55,0,0,TAU);X.fill();for(let i=0;i<9;i++){const bx=x-80+(i%3)*80+(rr()-.5)*14,by=y-36+Math.floor(i/3)*36,h=16+rr()*10,tilt=(rr()-.5)*.3;X.save();X.translate(bx,by);X.rotate(tilt);X.fillStyle='rgba(0,0,0,.3)';X.fillRect(-9,-1,18,4);X.fillStyle='#8f8a96';X.fillRect(-8,-h,16,h);X.beginPath();X.arc(0,-h,8,Math.PI,0);X.fill();X.fillStyle='#6d6a73';X.fillRect(-1,-h+4,2,8);X.fillRect(-4,-h+7,8,2);X.restore()}X.strokeStyle='#3a2a20';X.lineWidth=3;X.beginPath();X.moveTo(x-120,y+40);X.lineTo(x+120,y+40);X.stroke();for(let k=-120;k<=120;k+=16){X.fillStyle='#3a2a20';X.fillRect(x+k-1,y+28,3,14)}}
 else if(o.k==='stones'){X.fillStyle='rgba(120,100,200,.12)';X.beginPath();X.ellipse(x,y,70,34,0,0,TAU);X.fill();for(let i=0;i<7;i++){const a=i/7*TAU,bx=x+Math.cos(a)*64,by=y+Math.sin(a)*30;X.fillStyle='rgba(0,0,0,.3)';X.fillRect(bx-8,by-1,16,4);X.fillStyle='#8f8a96';X.fillRect(bx-7,by-30,14,30);X.fillStyle='#a8a3b3';X.fillRect(bx-7,by-30,14,4);X.fillStyle=`rgba(170,130,255,${.4+Math.sin(T*2+i)*.3})`;X.fillRect(bx-2,by-22,4,8)}}
 else if(o.k==='wagon'){X.save();X.translate(x,y);X.rotate(.15);X.fillStyle='rgba(0,0,0,.3)';X.fillRect(-46,0,92,8);X.fillStyle='#6a4428';X.fillRect(-44,-26,88,22);X.fillStyle='#8a5a32';X.fillRect(-44,-30,88,5);X.fillStyle='#e8dcc0';X.beginPath();X.moveTo(-40,-30);X.quadraticCurveTo(0,-70,40,-30);X.fill();X.fillStyle='#3a2a20';X.beginPath();X.arc(-28,-4,11,0,TAU);X.fill();X.fillStyle='#6a4428';X.beginPath();X.arc(-28,-4,7,0,TAU);X.fill();X.restore();X.fillStyle='#3a2a20';X.beginPath();X.ellipse(x+40,y+12,10,4,.5,0,TAU);X.fill();drawProp('barrel',x-60,y+14,1)}
 else if(o.k==='statue'){X.fillStyle='rgba(0,0,0,.3)';X.beginPath();X.ellipse(x,y,30,9,0,0,TAU);X.fill();X.fillStyle='#7d7888';X.fillRect(x-24,y-18,48,18);X.fillStyle='#a8a3b3';X.fillRect(x-24,y-20,48,4);X.fillStyle='#9a96a4';X.fillRect(x-9,y-62,18,44);X.beginPath();X.arc(x,y-68,9,0,TAU);X.fill();X.fillRect(x+9,y-56,14,5);X.fillStyle='#c9ccd6';X.fillRect(x+20,y-80,3,30);X.fillStyle='#3f8a4a';X.fillRect(x-9,y-34,6,14);X.fillRect(x+3,y-26,5,8)}
 else if(o.k==='well'){X.fillStyle='rgba(0,0,0,.3)';X.beginPath();X.ellipse(x,y,30,9,0,0,TAU);X.fill();X.fillStyle='#7d7888';X.beginPath();X.ellipse(x,y-10,26,10,0,0,TAU);X.fill();X.fillStyle='#1a2a3a';X.beginPath();X.ellipse(x,y-12,18,6,0,0,TAU);X.fill();X.fillStyle='#6a4428';X.fillRect(x-24,y-50,4,40);X.fillRect(x+20,y-50,4,40);X.fillStyle='#8a3a2a';X.beginPath();X.moveTo(x-32,y-48);X.lineTo(x,y-66);X.lineTo(x+32,y-48);X.fill()}}

function drawOpenGround(x0,y0,x1,y1){const MW=OGX*OCW,MH=OGY*OCH;X.fillStyle='#10200b';X.fillRect(x0,y0,x1-x0,y1-y0);X.imageSmoothingEnabled=false;
 const a=Math.max(0,Math.floor(x0/512)),b=Math.min(Math.ceil(MW/512)-1,Math.floor(x1/512)),c=Math.max(0,Math.floor(y0/512)),d=Math.min(Math.ceil(MH/512)-1,Math.floor(y1/512));
 for(let cy=c;cy<=d;cy++)for(let cx=a;cx<=b;cx++){const w=Math.min(512,MW-cx*512),h=Math.min(512,MH-cy*512);if(w>0&&h>0)X.drawImage(oChunk(cx,cy),0,0,w,h,cx*512,cy*512,w,h)}}
/* ---- lagos, ruínas, troncos ---- */
function decorOpen(r,far,reserved){LV.ponds=[];LV.ruins=[];LV.logs=[];LV.mush=[];const MW=OGX*OCW,MH=OGY*OCH;
 for(let i=0;i<9;i++){const x=200+r()*(MW-400),y=200+r()*(MH-500);if(!far(x,y,180))continue;const rx=90+r()*80,ry=rx*.55;LV.ponds.push({x,y,rx,ry});reserved.push([x,y,rx+80]);for(let k=0;k<7;k++){const a=k/7*TAU;LV.obs.push({x:x+Math.cos(a)*rx*.55,y:y+Math.sin(a)*ry*.55,r:rx*.42})}}
 for(let i=0;i<7;i++){const x=200+r()*(MW-400),y=200+r()*(MH-500);if(!far(x,y,160))continue;const n=3+(r()*3|0),L=[];for(let k=0;k<n;k++){const px=x+(k-n/2)*46+(r()-.5)*10,py=y+(r()-.5)*30,h=20+r()*50;L.push({x:px,y:py,h});LV.obs.push({x:px,y:py-4,r:14})}LV.ruins.push({x,y,L});reserved.push([x,y,150])}
 for(let i=0;i<22;i++){const x=120+r()*(MW-240),y=120+r()*(MH-240);if(!far(x,y,60))continue;LV.logs.push({x,y,f:r()<.5});LV.obs.push({x,y:y-4,r:16})}
 for(let i=0;i<30;i++){const x=120+r()*(MW-240),y=120+r()*(MH-240);if(!far(x,y,30))continue;LV.mush.push({x,y,c:r()<.5?'#e5484d':'#b07cff'})}}
function drawPond(o,now){X.fillStyle='rgba(40,70,30,.6)';X.beginPath();X.ellipse(o.x,o.y+4,o.rx+10,o.ry+8,0,0,TAU);X.fill();X.fillStyle='#8a7a5a';X.beginPath();X.ellipse(o.x,o.y,o.rx+4,o.ry+4,0,0,TAU);X.fill();X.fillStyle='#2e6fb0';X.beginPath();X.ellipse(o.x,o.y,o.rx,o.ry,0,0,TAU);X.fill();X.fillStyle='#3b8cd0';X.beginPath();X.ellipse(o.x-o.rx*.1,o.y-o.ry*.1,o.rx*.8,o.ry*.7,0,0,TAU);X.fill();X.fillStyle='rgba(255,255,255,.35)';for(let k=0;k<5;k++){const a=now/1500+k*1.3;X.fillRect(o.x+Math.cos(a)*o.rx*.55,o.y+Math.sin(a*1.3)*o.ry*.5,10,2)}
 X.fillStyle='#3f8a4a';for(let k=0;k<6;k++){const a=k*1.1;const x=o.x+Math.cos(a)*o.rx*.5,y=o.y+Math.sin(a)*o.ry*.5;X.beginPath();X.ellipse(x,y,7,4,0,0,TAU);X.fill()}
 X.fillStyle='#4a7a2a';for(let k=0;k<10;k++){const a=k/10*TAU,x=o.x+Math.cos(a)*(o.rx+2),y=o.y+Math.sin(a)*(o.ry+2);X.fillRect(x,y-10,2,10);X.fillRect(x+3,y-7,2,7);X.fillStyle='#6a4a2a';X.fillRect(x,y-12,2,3);X.fillStyle='#4a7a2a'}}
function drawRuin(R2){for(const c of R2.L){X.fillStyle='rgba(0,0,0,.3)';X.beginPath();X.ellipse(c.x,c.y,18,6,0,0,TAU);X.fill();X.fillStyle='#8a8792';X.fillRect(c.x-12,c.y-c.h,24,c.h);X.fillStyle='#a8a3b3';X.fillRect(c.x-14,c.y-c.h-6,28,7);X.fillStyle='rgba(0,0,0,.22)';for(let k=8;k<c.h;k+=12)X.fillRect(c.x-12,c.y-c.h+k,24,2);X.fillStyle='#3f8a4a';X.fillRect(c.x-12,c.y-c.h*.4,5,c.h*.4);X.fillRect(c.x+6,c.y-c.h*.7,4,8)}}
function drawLog(o){X.fillStyle='rgba(0,0,0,.3)';X.beginPath();X.ellipse(o.x,o.y+2,28,6,0,0,TAU);X.fill();X.fillStyle='#6a4428';X.fillRect(o.x-26,o.y-14,52,14);X.fillStyle='#8a5a32';X.fillRect(o.x-26,o.y-14,52,4);X.fillStyle='#c9a06a';X.beginPath();X.ellipse(o.f?o.x+26:o.x-26,o.y-7,5,7,0,0,TAU);X.fill();X.fillStyle='#8a6a3a';X.beginPath();X.ellipse(o.f?o.x+26:o.x-26,o.y-7,2,3,0,0,TAU);X.fill();X.fillStyle='#3f8a4a';X.fillRect(o.x-6,o.y-16,10,3)}
function drawMush(o){X.fillStyle='#f4efe6';X.fillRect(o.x-1,o.y-6,3,6);X.fillStyle=o.c;X.beginPath();X.arc(o.x+.5,o.y-6,5,Math.PI,0);X.fill();X.fillStyle='#fff';X.fillRect(o.x-2,o.y-9,2,2)}
function drawCampOpen(now){const h=LV.home,tx=h.x-120,ty=h.y-40;
 // barraca
 X.fillStyle='rgba(0,0,0,.3)';X.beginPath();X.ellipse(tx,ty+4,60,12,0,0,TAU);X.fill();X.fillStyle='#2f5fa8';X.beginPath();X.moveTo(tx-56,ty);X.lineTo(tx,ty-76);X.lineTo(tx+56,ty);X.fill();X.fillStyle='#244a86';X.beginPath();X.moveTo(tx,ty-76);X.lineTo(tx+56,ty);X.lineTo(tx+14,ty);X.fill();X.fillStyle='#14203a';X.beginPath();X.moveTo(tx-14,ty);X.lineTo(tx,ty-38);X.lineTo(tx+14,ty);X.fill();X.fillStyle='#ffd76b';X.fillRect(tx-1,ty-90,3,16);X.fillStyle='#c0303a';X.fillRect(tx+2,ty-90,14,9);
 // fogueira com troncos
 const fx=h.x+110,fy=h.y-10;X.fillStyle='#5a3a22';X.fillRect(fx-18,fy-4,36,6);X.fillRect(fx-4,fy-12,8,16);for(let k=0;k<6;k++){const a=k/6*TAU;X.fillStyle='#6d6a73';X.beginPath();X.arc(fx+Math.cos(a)*20,fy+Math.sin(a)*8,5,0,TAU);X.fill()}fxd('fire',((now/100)|0)%(FXN.fire||4),fx,fy-10,1.1);glow(fx,fy-20,110,'255,140,40',.35);
 drawLog({x:fx-50,y:fy+24,f:0});drawProp('barrels',h.x-190,h.y+50,1.2);drawProp('chest',h.x-130,h.y+60,1.2);
 // estandarte
 X.fillStyle='#3a2a20';X.fillRect(h.x+170,h.y-90,4,90);const w2=Math.sin(now/300)*3;X.fillStyle='#c0303a';X.beginPath();X.moveTo(h.x+174,h.y-90);X.lineTo(h.x+204+w2,h.y-84);X.lineTo(h.x+174,h.y-64);X.fill();X.fillStyle='#ffd76b';X.fillRect(h.x+180,h.y-82,6,6)}

function buildOpen(){const r=rng(9001+(Date.now()&4095)),rooms=[],OV=90;
 for(let gy=0;gy<OGY;gy++)for(let gx=0;gx<OGX;gx++)rooms.push({x:gx*OCW-OV/2,y:gy*OCH-OV/2,w:OCW+OV,h:OCH+OV,q:0,k:0,gx,gy,id:rooms.length,nb:[]});
 rooms.forEach(m=>m.dep=Math.abs(m.gx-2)+(OGY-1-m.gy));
 const start=rooms[(OGY-1)*OGX+2],top=rooms.filter(m=>m.gy===0),bossR=top[r()*top.length|0];
 const cand=rooms.filter(m=>m!==bossR&&m.dep>=3&&m.gy>0).sort(()=>r()-.5),gang=cand.slice(0,2);
 const ctr=m=>({x:m.gx*OCW+OCW/2,y:m.gy*OCH+OCH/2});
 LV={rooms,cors:[],cur:start.id,dec:[],tor:[],start:start.id,exit:bossR.id,open:true,home:{x:ctr(start).x,y:ctr(start).y+150},bossR:bossR.id,bossC:ctr(bossR),gang:gang.map(m=>m.id),homeT:0,t0:T};
 start.seen=true}
function populateOpen(){LV.lairs=[];LV.pk=0;LV.packs=[];LV.camps=[];LV.obs=[];LV.props=[];LV.trees=[];LV.totems=[];LV.gangPk=[];LV.hunter=null;
 const r=rng(4242+(Date.now()&4095)),MW=OGX*OCW,MH=OGY*OCH,H0=LV.home,BC=LV.bossC,ctr=m=>({x:m.gx*OCW+OCW/2,y:m.gy*OCH+OCH/2});
 const reserved=[];const far=(x,y,d)=>Math.hypot(x-H0.x,y-H0.y)>300&&Math.hypot(x-BC.x,y-BC.y)>320&&!reserved.some(q=>Math.hypot(q[0]-x,q[1]-y)<q[2])&&!LV.trees.some(t=>Math.hypot(t.x-x,t.y-y)<d);
 const R=LV.rooms,pick=f=>{const L=R.filter(f).sort(()=>r()-.5);return L};
 const BL=baseLv(),lvOf=m=>BL+1+m.dep*3;
 // gangues
 for(const id of LV.gang){const m=R[id],c=ctr(m),lv=lvOf(m)+10,L=[];reserved.push([c.x,c.y,260]);for(let i=0;i<6;i++){const a=i/6*TAU;L.push({type:i%2?'ogro':pickAt(6+m.dep),x:c.x+Math.cos(a)*80,y:c.y+Math.sin(a)*60,el:i<3,lv})}const pk=spawnPack(m,L,{wr:60,ag:240});LV.gangPk.push({pk,room:id,x:c.x,y:c.y,done:false})}
 // totens
 const tr=pick(m=>m.dep>=1&&m.dep<=5&&!LV.gang.includes(m.id)&&m.id!==LV.bossR).slice(0,3);
 for(const m of tr){const c=ctr(m),x=c.x+(r()-.5)*300,y=c.y+(r()-.5)*240;reserved.push([x,y,200]);const lv=lvOf(m)+1,L=[];for(let i=0;i<4;i++){const a=i/4*TAU+.4;L.push({type:pickAt(1+m.dep*1.6),x:x+Math.cos(a)*90,y:y+Math.sin(a)*70,el:i===0,lv})}const pk=spawnPack(m,L,{wr:40,ag:220});LV.totems.push({x,y,pk,done:false,t:0});LV.obs.push({x,y:y-4,r:16})}
 // caçador perdido
 {const m=pick(m=>m.dep>=3&&!LV.gang.includes(m.id)&&m.id!==LV.bossR&&!tr.includes(m))[0]||R[0],c=ctr(m),x=c.x+(r()-.5)*200,y=c.y+(r()-.5)*160;reserved.push([x,y,200]);const lv=lvOf(m)+1,L=[];for(let i=0;i<5;i++){const a=i/5*TAU;L.push({type:pickAt(1+m.dep*1.6),x:x+Math.cos(a)*100,y:y+Math.sin(a)*80,el:i===0,lv})}const pk=spawnPack(m,L,{wr:40,ag:220});LV.hunter={x,y,pk,done:false}}
 // acampamentos com baú
 for(const m of pick(m=>m.dep>=1&&m.dep<=5&&!LV.gang.includes(m.id)&&m.id!==LV.bossR).slice(0,4)){const c=ctr(m);let cx=c.x+(r()-.5)*380,cy=c.y+(r()-.5)*300;if(reserved.some(q=>Math.hypot(q[0]-cx,q[1]-cy)<q[2]))continue;reserved.push([cx,cy,220]);const lv=lvOf(m)+4,L=[];for(let i=0;i<5;i++){const an=(i-2)*.5+Math.PI/2;L.push({type:pickAt(2+m.dep*1.6),x:cx+Math.cos(an)*95,y:cy+Math.sin(an)*85,el:i===2,lv})}const pk=spawnPack(m,L,{wr:18,ag:190});LV.camps.push({x:cx,y:cy,pk,open:false,room:m.id})}
 // bandos normais (renascem)
 for(const m of R){if(m.id===LV.start||m.id===LV.bossR||LV.gang.includes(m.id))continue;const np=1+(m.dep>1?1:0),c=ctr(m);for(let k=0;k<np;k++){let x,y,t=0;do{x=c.x+(r()-.5)*(OCW-160);y=c.y+(r()-.5)*(OCH-160);t++}while(t<20&&reserved.some(q=>Math.hypot(q[0]-x,q[1]-y)<q[2]));const n=4+(r()*3|0)+(m.dep>2?1:0),lv=lvOf(m)+(r()*2|0),main=pickAt(1+m.dep*1.6),L=[];LV.lairs=LV.lairs||[];LV.lairs.push({x,y,t:main,s:r()*1000|0});for(let i=0;i<n;i++){const a=r()*TAU,rr=20+r()*70;L.push({type:r()<.65?main:pickAt(1+m.dep*1.6),x:x+Math.cos(a)*rr,y:y+Math.sin(a)*rr*.7,el:(r()<.2+m.dep*.05&&i===0)||(m.dep>3&&i===1),lv})}spawnPack(m,L,{rsp:1,wr:90,ag:300})}}
 LV.seed=(r()*1e9)|0;LV.paths=[];LV.pathPts=[];LV.lairs=LV.lairs||[];LV.marks=[];
 {const tg=[...LV.totems,LV.hunter,...LV.camps,...LV.gangPk,{x:BC.x,y:BC.y+120}].filter(Boolean);const mk=(a,b)=>{const L=[],mx=(a.x+b.x)/2+(r()-.5)*260,my=(a.y+b.y)/2+(r()-.5)*200;for(let i=0;i<=24;i++){const t=i/24,x=(1-t)*(1-t)*a.x+2*(1-t)*t*mx+t*t*b.x,y=(1-t)*(1-t)*a.y+2*(1-t)*t*my+t*t*b.y;L.push([x,y]);LV.pathPts.push([x,y])}LV.paths.push(L)};
  const order=tg.slice().sort((a,b)=>Math.hypot(a.x-H0.x,a.y-H0.y)-Math.hypot(b.x-H0.x,b.y-H0.y));let prev={x:H0.x,y:H0.y-60};const used=[];for(const t of order){let best=prev,bd=Math.hypot(t.x-prev.x,t.y-prev.y);for(const u of used){const d=Math.hypot(t.x-u.x,t.y-u.y);if(d<bd){bd=d;best=u}}mk(best,{x:t.x,y:t.y+40});used.push(t);prev=t}
  for(const p of LV.pathPts)reserved.push([p[0],p[1],46])}
 for(const L of LV.lairs)reserved.push([L.x,L.y,90]);
 // marcos do mapa: cemitério, círculo de pedras, carroça, estátua, poço
 {const K=['tombs','stones','wagon','statue','tombs','well','statue','stones'];for(let i=0;i<K.length;i++){for(let t=0;t<25;t++){const x=250+r()*(MW-500),y=250+r()*(MH-500);if(!far(x,y,120))continue;LV.marks.push({k:K[i],x,y,s:r()*1000|0});reserved.push([x,y,170]);LV.obs.push({x,y:y-6,r:K[i]==='tombs'||K[i]==='stones'?10:26});break}}}
 decorOpen(r,far,reserved);subEntrances(r,far,reserved);
 // árvores e pedras
 for(let x=20;x<MW;x+=64){LV.trees.push({x:x+r()*20,y:-20+r()*20,p:r()<.5},{x:x+r()*20,y:MH-30+r()*10,p:r()<.5})}
 for(let y=40;y<MH;y+=60){LV.trees.push({x:-10+r()*20,y:y+r()*20,p:r()<.5},{x:MW-10+r()*14,y:y+r()*20,p:r()<.5})}
 for(let i=0;i<340;i++){const x=80+r()*(MW-160),y=80+r()*(MH-160);if(!far(x,y,70))continue;const cl=r()<.5;LV.trees.push({x,y,p:r()<.55});if(cl)for(let k=0;k<2;k++){const x2=x+(r()-.5)*120,y2=y+(r()-.5)*90;if(far(x2,y2,60))LV.trees.push({x:x2,y:y2,p:r()<.55})}}
 for(const t of LV.trees)LV.obs.push({x:t.x,y:t.y-6,r:18});
 for(let i=0;i<70;i++){const x=80+r()*(MW-160),y=80+r()*(MH-160);if(!far(x,y,40))continue;const n=['rockbig','rocks','rocks2','rockpile','rocks'][r()*5|0],s=1.35;LV.props.push({n,x,y,s,rr:20});if(n==='rockbig'||n==='rockpile')LV.obs.push({x,y:y-6,r:16})}}
function openTick(dt){exploreSlow(dt);subTick(dt);if(SUBA||!LV.open)return;
 for(const m of LV.rooms){if(inRoomP(m,p.x,p.y,40))LV.cur=m.id;if(!m.seen&&inRoomP(m,p.x,p.y,-160)){m.seen=true;if(m.id===LV.bossR)banner(world===1?'Covil do Rei Lich':'Covil do Lich Ancião','Chegue perto do altar se tiver coragem');else if(LV.gang.includes(m.id))banner('⚠ Gangue dos Ogros','Muito mais fortes que você. Fuja se precisar!')}}
 for(const t of LV.totems){if(t.done)continue;const d=Math.hypot(p.x-t.x,p.y-t.y);if(d<60){const alive=E.some(e=>!e.dead&&e.pack===t.pk);if(alive){if(!t.warn){t.warn=1;banner('Totem protegido','Derrote os guardas primeiro')}}else{t.t+=dt;if(t.t>1){t.done=true;qadd('totem'+OSF());burst(t.x,t.y,'#b07cff',30);sfx('spark',t.x,t.y-30,3,.5);shake=6;const n=LV.totems.filter(x=>x.done).length;banner('Totem destruído!',`${n}/3 neste mapa`)}}}else t.t=0}
 const hu=LV.hunter;if(hu&&!hu.done&&Math.hypot(p.x-hu.x,p.y-hu.y)<60){if(E.some(e=>!e.dead&&e.pack===hu.pk)){if(!hu.warn){hu.warn=1;banner('Caçador cercado!','Derrote os monstros em volta dele')}}else{hu.done=true;qadd('rescue'+OSF());burst(hu.x,hu.y,'#7dff8a',24);banner('Caçador resgatado!','"Valeu, herói! Vou contar pro Batedor Kiro."');CS().coins+=80;runCoins+=80}}
 for(const g of LV.gangPk){if(g.done)continue;if(!E.some(e=>!e.dead&&e.pack===g.pk)){g.done=true;qadd('gang'+OSF());qadd('gangall');banner('Gangue eliminada!','Os ogros não vão mais incomodar');addCK(1,1);for(let i=0;i<20;i++)G.push({x:g.x+(R()-.5)*120,y:g.y+(R()-.5)*90,v:1,k:'coin'});G.push({x:g.x,y:g.y,k:'item',it:mkItem(SLOTS[R()*3|0],Math.max(2,rollCol(2)))})}}
 if(!LV.bossOn&&!LV.bossDown&&Math.hypot(p.x-LV.bossC.x,p.y-LV.bossC.y)<280){LV.bossOn=true;boss=spawnEnemy('lich',LV.bossC.x,LV.bossC.y-60,false,baseLv()+16);sfx('circle',boss.x,boss.y,7,.9);sfx('aura',boss.x,boss.y-30,5,.9);banner('Rei Lich','Chefão do Mundo 1!');shake=10}
 const dh=Math.hypot(p.x-LV.home.x,p.y-LV.home.y);if(dh>160)LV.left=true;if(dh<70&&LV.left&&!E.some(e=>!e.dead&&!e.idle&&Math.hypot(e.x-p.x,e.y-p.y)<320)){LV.homeT+=dt;if(LV.homeT>=1.6){LV.homeT=0;clearPhase()}}else LV.homeT=0}
function openFinish(won){OPENBACK=1;const o=CS();for(const g of G){if(g.k==='item'){addItem(g.it);continue}if(g.k==='ore'||g.k==='gem'){matO()[g.k]++;continue}if(g.k==='coin'){const v=Math.floor(g.v*(p.coinMul||1)+R());runCoins+=v;o.coins+=v}}G=[];
 if(won){qadd('oboss'+OSF());qadd('bossall');S.prog=S.prog||{};S.prog[world]=Math.max(S.prog[world]||0,NPH(world));if(world<10&&(S.mundo||1)<world+1)S.mundo=world+1;const b=400;o.coins+=b;runCoins+=b;addItem(mkItem(SLOTS[R()*3|0],Math.max(2,rollCol(2))))}
 endRun();clearRun();save();st='win';$('hud').style.display='none';$('wint').textContent=won?'Rei Lich derrotado!':'De volta ao acampamento';$('winp').textContent=won?`O Mundo ${world} foi libertado${world<10?' e o Mundo '+(world+1)+' abriu':''}! Fale com o Batedor Kiro e com o Rei Aldric pra pegar suas recompensas.`:`Você voltou ao reino com ${runCoins} moedas. Fale com o Batedor Kiro, perto dos portais, pra entregar as missões.`;$('wins').innerHTML=statsHTML();show('win')}
function drawOpenFloor(now){if(!LI.m_grass)return;const vw=W/2/Z+120,vh=H/2/Z+120;drawOpenGround(cam.x-vw,cam.y-vh,cam.x+vw,cam.y+vh);for(const o of LV.ponds||[])if(Math.abs(o.x-cam.x)<vw+o.rx&&Math.abs(o.y-cam.y)<vh+o.ry)drawPond(o,now);for(const o of LV.mush||[])if(Math.abs(o.x-cam.x)<vw&&Math.abs(o.y-cam.y)<vh)drawMush(o);for(const en of LV.ents||[])if(Math.abs(en.x-cam.x)<vw+100&&Math.abs(en.y-cam.y)<vh+100)drawEntrance(en,now);for(const o of LV.lairs||[])if(Math.abs(o.x-cam.x)<vw+100&&Math.abs(o.y-cam.y)<vh+100)drawLair(o);for(const o of LV.marks||[])if(Math.abs(o.x-cam.x)<vw+140&&Math.abs(o.y-cam.y)<vh+140)drawMark(o);
 // caminho de terra do acampamento ao covil
 X.strokeStyle='rgba(120,86,50,.55)';X.lineWidth=70;X.lineCap='round';X.beginPath();X.moveTo(LV.home.x,LV.home.y+60);X.quadraticCurveTo((LV.home.x+LV.bossC.x)/2+300,(LV.home.y+LV.bossC.y)/2,LV.bossC.x,LV.bossC.y+150);X.stroke();X.strokeStyle='rgba(150,110,66,.45)';X.lineWidth=50;X.stroke();
 // acampamento (saída)
 const h=LV.home;X.fillStyle='rgba(110,80,45,.55)';X.beginPath();X.ellipse(h.x,h.y,240,130,0,0,TAU);X.fill();X.fillStyle='rgba(140,104,62,.4)';X.beginPath();X.ellipse(h.x,h.y,200,100,0,0,TAU);X.fill();const k=LV.homeT/1.6;X.save();X.translate(h.x,h.y);X.scale(1,.5);glow(0,0,90,'110,170,255',.35+Math.sin(now/300)*.1);X.strokeStyle='#9ad5ff';X.lineWidth=5;X.beginPath();X.arc(0,0,60,0,TAU);X.stroke();X.rotate(now/900);X.strokeStyle='rgba(255,255,255,.55)';X.lineWidth=3;for(let i=0;i<3;i++){X.rotate(TAU/3);X.beginPath();X.arc(0,0,40,0,1.6);X.stroke()}X.restore();if(k>0){X.save();X.translate(h.x,h.y);X.scale(1,.5);X.strokeStyle='#7dffb0';X.lineWidth=9;X.beginPath();X.arc(0,0,60,-Math.PI/2,-Math.PI/2+TAU*k);X.stroke();X.restore()}X.font="14px 'Fredoka',sans-serif";X.textAlign='center';X.lineWidth=3;X.strokeStyle='#0c0a2e';X.strokeText('VOLTAR AO REINO · fique no portal',h.x,h.y+56);X.fillStyle='#bfe3ff';X.fillText('VOLTAR AO REINO · fique no portal',h.x,h.y+56);drawCampOpen(now);
 // covil do chefe
 const b=LV.bossC;X.fillStyle='rgba(40,20,60,.55)';X.beginPath();X.ellipse(b.x,b.y,260,170,0,0,TAU);X.fill();X.save();X.translate(b.x,b.y);X.scale(1,.62);X.strokeStyle=`rgba(176,124,255,${.45+Math.sin(now/400)*.2})`;X.lineWidth=5;X.beginPath();X.arc(0,0,200,0,TAU);X.stroke();X.lineWidth=2;X.beginPath();X.arc(0,0,160,0,TAU);X.stroke();X.rotate(now/3000);for(let i=0;i<5;i++){X.beginPath();X.moveTo(Math.cos(i/5*TAU)*160,Math.sin(i/5*TAU)*160);X.lineTo(Math.cos((i+2)/5*TAU)*160,Math.sin((i+2)/5*TAU)*160);X.stroke()}X.restore();
 for(let i=0;i<10;i++){const a=i/10*TAU,x=b.x+Math.cos(a)*230,y=b.y+Math.sin(a)*150;X.fillStyle='#e8e0d0';X.beginPath();X.arc(x,y-6,7,0,TAU);X.fill();X.fillStyle='#1a1020';X.fillRect(x-4,y-8,3,3);X.fillRect(x+1,y-8,3,3)}if(!LV.bossDown){X.font="18px 'Fredoka',sans-serif";X.fillStyle='#c9a7ff';X.fillText('COVIL DO REI LICH',b.x,b.y-190)}}
function drawOpenEnt(e,now){if(e.tr){drawTree(X,e.tr.x,e.tr.y,e.tr.p);return}
 if(e.tm){const t=e.tm;if(t.done){X.fillStyle='#4a4050';X.fillRect(t.x-10,t.y-8,20,8);return}glow(t.x,t.y-30,60,'176,124,255',.35+Math.sin(now/250)*.1);X.fillStyle='#d8d0c0';for(let k=0;k<3;k++){X.beginPath();X.arc(t.x,t.y-10-k*16,9-k,0,TAU);X.fill();X.fillStyle=k%2?'#d8d0c0':'#c8c0b0'}X.fillStyle='#2a1030';X.fillRect(t.x-5,t.y-46,3,3);X.fillRect(t.x+2,t.y-46,3,3);X.fillStyle='#b07cff';X.fillRect(t.x-2,t.y-62,4,10);if(t.t>0){X.strokeStyle='#ffd76b';X.lineWidth=4;X.beginPath();X.arc(t.x,t.y-30,30,-Math.PI/2,-Math.PI/2+TAU*t.t);X.stroke()}return}
 if(e.hu){const h=e.hu;X.save();X.translate(h.x,h.y);drawLPC('npc_tonho',2,false,0,1);X.restore();X.font="13px 'Fredoka',sans-serif";X.textAlign='center';X.fillStyle=h.done?'#7dff8a':'#ffd76b';X.fillText(h.done?'Caçador (salvo)':'Socorro!',h.x,h.y-62)}}
function openMini(tx,ty,big){const z=big?2:1;for(const t of LV.totems){if(t.done)continue;const x=tx(t.x),y=ty(t.y);X.fillStyle='#b07cff';X.beginPath();X.moveTo(x,y-5*z);X.lineTo(x+4*z,y);X.lineTo(x,y+5*z);X.lineTo(x-4*z,y);X.fill();X.strokeStyle='#000';X.lineWidth=1;X.stroke()}
 if(LV.hunter&&!LV.hunter.done){const x=tx(LV.hunter.x),y=ty(LV.hunter.y);X.fillStyle='#7dff8a';X.fillRect(x-1.5*z,y-5*z,3*z,10*z);X.fillRect(x-5*z,y-1.5*z,10*z,3*z)}
 for(const g of LV.gangPk){if(g.done)continue;X.fillStyle='#ff4a3a';X.font=`${12*z}px sans-serif`;X.textAlign='center';X.fillText('☠',tx(g.x),ty(g.y)+4*z)}
 for(const en of LV.ents||[]){X.fillStyle=en.done?'#777':en.k==='mine'?'#e8b04a':'#c9a7ff';X.font=`${11*z}px sans-serif`;X.textAlign='center';X.fillText(en.k==='mine'?'⛏':'▣',tx(en.x),ty(en.y)+4*z)}X.fillStyle='#5ad1ff';X.font=`${11*z}px sans-serif`;X.textAlign='center';X.fillText('⌂',tx(LV.home.x),ty(LV.home.y)+4*z)}

/* ===================== HABILIDADES ATIVAS ===================== */
const SKL={
 mago:[['meteoro','Chuva de Meteoros','☄','6 meteoros caem nos inimigos perto',14,0,1],['nova','Nova de Gelo','❄','Congela e fere tudo em volta',12,800,3],['escudoa','Escudo Arcano','🔮','Escudo de 40% da vida',20,1500,6],['tempest','Tempestade','⚡','12 raios em inimigos próximos',18,3000,10]],
 guerreiro:[['grito','Grito de Guerra','📣','+40% de dano por 6s e empurra todos',15,0,1],['terremoto','Terremoto','🪨','Fere e atordoa em volta',12,800,3],['pele','Pele de Ferro','🛡','Escudo de 50% da vida',20,1500,6],['redemo','Redemoinho','🌀','Gira 3s cortando tudo perto',16,3000,10]],
 assassino:[['sombras','Sumir nas Sombras','🌑','Some por 2,5s e o próximo golpe dá 3x dano',14,0,1],['laminas','Lâminas Giratórias','🗡','Corta os 6 inimigos mais perto',10,800,3],['marca','Marca da Morte','🎯','Alvo mais forte leva 3x dano por 6s',16,1500,6],['veneno','Nuvem Tóxica','☠','Nuvem de veneno por 5s',15,3000,10]],
 arqueiro:[['chuvaf','Chuva de Flechas','🏹','Flechas caem em área no alvo',12,0,1],['perfura','Disparo Perfurante','➶','Linha de dano na sua frente',10,800,3],['armgelo','Armadilha de Gelo','🧊','Congela os inimigos perto',14,1500,6],['falcao','Olho do Falcão','🦅','+60% de crítico por 6s',18,3000,10]],
 necromante:[['exercito','Exército','💀','Invoca 4 lacaios',16,0,1],['drenar','Drenar Almas','🩸','Fere em volta e cura por inimigo',12,800,3],['maldicao','Maldição','🕯','Inimigos perto lentos e +50% dano',16,1500,6],['ossos','Explosão de Ossos','🦴','Grande explosão em volta',14,3000,10]],
 curandeiro:[['luz','Luz Sagrada','✨','Cura 40% e fere em volta',16,0,1],['santuario','Santuário','⛪','Escudo de 50% da vida',20,800,3],['julgamento','Julgamento','🔱','Pilares em 5 inimigos',12,1500,6],['bencao','Bênção','💖','Regenera muita vida por 6s',18,3000,10]]};
function skO(c){const o=CS(c||cls);if(!o.sk){const f=SKL[c||cls][0][0];o.sk={own:[f],eq:[f,null,null]}}while(o.sk.eq.length<3)o.sk.eq.push(null);return o.sk}
const skDef=id=>{for(const c in SKL)for(const s of SKL[c])if(s[0]===id)return s;return null};
const skPow=()=>(1+(p.lvl-1)*.12)*(1+(epi()-1)*.25);
function skCast(i){if(st!=='play'||!p)return;const so=skO(),id=so.eq[i];if(!id)return;p.skc=p.skc||[0,0,0];if(p.skc.length<3)p.skc.push(0,0);if(p.skc[i]>0)return;const d=skDef(id);if(!d)return;p.skc=p.skc.length<3?[...p.skc,0,0,0].slice(0,3):p.skc;
 const k=skPow(),near=(n,r)=>E.filter(e=>!e.dead&&Math.hypot(e.x-p.x,e.y-p.y)<r).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,n);
 const ring=(R,dm,col,f)=>{for(const e of E)if(!e.dead&&Math.hypot(e.x-p.x,e.y-p.y)<R+e.r){hit(e,dm,8);f&&f(e)}FX.push({k:'ring',x:p.x,y:p.y,R,t:.45,m:.45,c:col,fill:true});shake=Math.max(shake,6)};
 DSRC='Habilidade: '+d[1];
 switch(id){
  case'meteoro':{const t=near(6,330);if(!t.length){for(let j=0;j<4;j++){const a=R()*TAU;t.push({x:p.x+Math.cos(a)*150,y:p.y+Math.sin(a)*150})}}t.forEach((e,j)=>setTimeout(()=>{if(!p)return;explode(e.x,e.y,70,40*k,'#ff9a3c');sfx('fire',e.x,e.y-20,2.4,.5)},j*120));break}
  case'nova':ring(190,22*k,'#9be7ff',e=>{e.slow=3;e.stun=1.6});break;
  case'escudoa':case'pele':case'santuario':p.shield=(p.shield||0)+p.maxHp*(id==='escudoa'?.4:.5);burst(p.x,p.y,'#9ad5ff',24);break;
  case'tempest':{const t=near(12,320);t.forEach((e,j)=>setTimeout(()=>{if(!p||e.dead)return;hit(e,30*k,4);sfx('spark',e.x,e.y-20,2.2,.35);FX.push({k:'ring',x:e.x,y:e.y,R:30,t:.25,m:.25,c:'#fff3a0',fill:true})},j*70));break}
  case'grito':p.bDmg=6;ring(170,6*k,'#ff9a8a',e=>{const a=Math.atan2(e.y-p.y,e.x-p.x);e.x+=Math.cos(a)*70;e.y+=Math.sin(a)*70});break;
  case'terremoto':ring(210,28*k,'#c9a06a',e=>{e.stun=1.4});break;
  case'redemo':p.spinSk=3;break;
  case'sombras':p.skInv=2.5;p.amb=1;burst(p.x,p.y,'#3a2a5a',30);FX.push({k:'ring',x:p.x,y:p.y,R:70,t:.5,m:.5,c:'#6a5aa0',fill:true});banner('Nas sombras!','Próximo golpe: dano triplo');break;
  case'laminas':near(6,300).forEach((e,j)=>setTimeout(()=>{if(!p||e.dead)return;hit(e,34*k,6);sfx('slashc',e.x,e.y-10,1.8,.3,R()*TAU)},j*60));break;
  case'marca':{const t=E.filter(e=>!e.dead&&Math.hypot(e.x-p.x,e.y-p.y)<320).sort((a,b)=>b.hp-a.hp)[0];if(t){t.mark=6;burst(t.x,t.y,'#ff4a3a',20);banner('Marcado!','O alvo leva 3x dano')}break}
  case'veneno':p.cloud={x:p.x,y:p.y,t:5,tk:0};break;
  case'chuvaf':{const t=near(1,330)[0]||{x:p.x+p.face*120,y:p.y};for(let j=0;j<10;j++)setTimeout(()=>{if(!p)return;const a=R()*TAU,r2=R()*80;explode(t.x+Math.cos(a)*r2,t.y+Math.sin(a)*r2,40,14*k,'#e8d8a0')},j*60);break}
  case'perfura':{const a=p.moving?p.fa:(p.face<0?Math.PI:0),dx=Math.cos(a),dy=Math.sin(a);for(const e of E){if(e.dead)continue;const rx=e.x-p.x,ry=e.y-p.y,t=rx*dx+ry*dy;if(t>0&&t<520&&Math.abs(rx*dy-ry*dx)<30+e.r)hit(e,45*k,10)}for(let j=1;j<10;j++)FX.push({k:'ring',x:p.x+dx*j*52,y:p.y+dy*j*52,R:20,t:.3,m:.3,c:'#fff3a0',fill:true});break}
  case'armgelo':ring(170,12*k,'#9be7ff',e=>{e.stun=2.2;e.slow=3});break;
  case'falcao':p.bCrit=6;burst(p.x,p.y,'#ffd76b',18);break;
  case'exercito':for(let j=0;j<4;j++){const a=j/4*TAU;MIN.push({x:p.x+Math.cos(a)*40,y:p.y+Math.sin(a)*40,t:14,dmg:(10+4*p.lvl)*k*.3,cd:0,id:eid++,r:11,mn:1});burst(p.x+Math.cos(a)*40,p.y+Math.sin(a)*40,'#9be07a',8)}break;
  case'drenar':{let n=0;ring(200,20*k,'#c0303a',()=>n++);p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.04*n);break}
  case'maldicao':ring(260,4*k,'#7a3aa0',e=>{e.curse=6;e.slow=6});break;
  case'ossos':ring(240,40*k,'#e8e0d0');break;
  case'luz':p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.4);ring(160,18*k,'#fff3a0');break;
  case'julgamento':near(5,320).forEach((e,j)=>setTimeout(()=>{if(!p||e.dead)return;explode(e.x,e.y,50,38*k,'#fff3a0')},j*110));break;
  case'bencao':p.regenSk=6;burst(p.x,p.y,'#ff9ad5',20);break}
 DSRC=null;p.skc[i]=d[4]*(p.cd||1);sfx('circle',p.x,p.y,2,.4)}
function skTick(dt){if(!p)return;p.skc=p.skc||[0,0,0];if(p.skc.length<3)p.skc.push(0,0);if(p.skInv>0&&R()<dt*14)FX.push({k:'ring',x:p.x+(R()-.5)*30,y:p.y-10-R()*30,R:10+R()*10,t:.5,m:.5,c:'#3a2a5a',fill:true});for(let i=0;i<3;i++)if(p.skc[i]>0)p.skc[i]-=dt;
 for(const k of['bDmg','bCrit','skInv','spinSk','regenSk'])if(p[k]>0)p[k]-=dt;
 if(p.regenSk>0)p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.06*dt);
 if(p.spinSk>0){p.spinT=(p.spinT||0)-dt;if(p.spinT<=0){p.spinT=.25;for(const e of E)if(!e.dead&&Math.hypot(e.x-p.x,e.y-p.y)<110+e.r)hit(e,9*skPow(),5);FX.push({k:'ring',x:p.x,y:p.y,R:110,t:.25,m:.25,c:'#c9ccd6',fill:false})}}
 if(p.cloud){const c=p.cloud;c.t-=dt;c.tk-=dt;if(c.tk<=0){c.tk=.4;for(const e of E)if(!e.dead&&Math.hypot(e.x-c.x,e.y-c.y)<130+e.r)hit(e,6*skPow(),0);FX.push({k:'ring',x:c.x,y:c.y,R:130,t:.4,m:.4,c:'#7ddf6a',fill:true})}if(c.t<=0)p.cloud=null}
 for(const e of E){if(e.mark>0)e.mark-=dt;if(e.curse>0)e.curse-=dt}}
function skHud(){{const v=(st==='play'||st==='levelup')&&!MENU?'':'hidden';for(const id of['atkb','dash','sk1','sk2','sk3']){const b=$(id);if(b&&b.style.visibility!==v)b.style.visibility=v}}if(!p)return;const so=skO();for(let i=0;i<3;i++){const b=$('sk'+(i+1)),id=so.eq[i];if(!id){b.style.display='none';continue}b.style.display='';const d=skDef(id);if(b.dataset.id!==id){b.dataset.id=id;b.innerHTML=`<span>${d[2]}</span>`}const c=Math.max(0,(p.skc||[0,0,0])[i]||0);b.style.setProperty('--cd',(c/(d[4]*(p.cd||1))*100)+'%');b.classList.toggle('rdy',c<=0)}}
function svcSkills(){const so=skO(),L=SKL[cls],cl=charLvl(cls),o=CS();return`<p class="svnote">Escolha 3 habilidades pros botões Q, E e R (no celular ficam do lado do Dash). Nível do ${NAMES[cls]}: <b style="color:#ffd76b">${cl}</b></p>`+L.map(s=>{const own=so.own.includes(s[0]),slot=so.eq.indexOf(s[0]);let btn;if(own)btn=slot>=0?`<button data-sv="skun" data-k="${s[0]}" class="alt">Tecla ${"QER"[slot]} ✓</button>`:`<button data-sv="skeq" data-k="${s[0]}">Equipar</button>`;else if(cl<s[6])btn=`<button disabled>Nível ${s[6]}</button>`;else btn=`<button data-sv="skbuy" data-k="${s[0]}" ${o.coins>=s[5]?'':'disabled'}>${s[5]} 🪙</button>`;return`<div class="svrow ${own?'':'sold'}" style="opacity:1"><span class="chi" style="--c:#7d6ff0">${s[2]}</span><span class="svt"><b>${s[1]}</b><small>${s[3]} · recarga ${s[4]}s</small></span>${btn}</div>`}).join('')}

/* ===================== SUBCLASSES (especialização) ===================== */
Object.assign(AB,{
 arcolongo:{n:'Arco longo',i:'arrow',un:'c',up:'c',d:'Flecha enorme e lenta que atravessa 3 inimigos.',u:()=>'+7 de dano'},
 pistola:{n:'Pistola',i:'star',un:'c',up:'c',d:'Tiros rápidos no inimigo mais perto.',u:L=>L===3||L===5?'+1 tiro e +3 de dano':'+3 de dano'},
 bestas:{n:'Bestas duplas',i:'arrow',un:'c',up:'c',d:'Duas bestas: atira em dois inimigos ao mesmo tempo.',u:L=>L===3||L===5?'+1 virote e +3 de dano':'+3 de dano'},
 chama:{n:'Bola de chamas',i:'flame',un:'c',up:'c',d:'Bola de fogo que explode no alvo.',u:()=>'+5 de dano e explosão maior'},
 cristal:{n:'Estilhaços de gelo',i:'snow',un:'c',up:'c',d:'3 estilhaços de gelo que deixam lento.',u:()=>'+3 de dano'},
 faisca:{n:'Faísca em cadeia',i:'bolt',un:'c',up:'c',d:'Raio que pula entre 3 inimigos.',u:()=>'+1 salto e +3 de dano'},
 escudada:{n:'Espada e escudo',i:'sword',un:'c',up:'c',d:'Golpe de espada e bloqueio com escudo.',u:()=>'+6 de dano'},
 machados:{n:'Machados duplos',i:'axe',un:'c',up:'c',d:'Giro com dois machados acertando tudo em volta.',u:()=>'+6 de dano e giro maior'},
 lanca:{n:'Lança',i:'sword',un:'c',up:'c',d:'Estocada longa em linha.',u:()=>'+7 de dano e mais alcance'},
 shuriken:{n:'Shurikens',i:'star',un:'c',up:'c',d:'Shurikens em leque.',u:L=>L%2?'+3 de dano':'+1 shuriken e +3 de dano'},
 garras:{n:'Garras sombrias',i:'sword',un:'c',up:'c',d:'Golpes rápidos de perto com muito crítico.',u:()=>'+4 de dano'},
 dardo:{n:'Dardos venenosos',i:'drop',un:'c',up:'c',d:'Dardos que envenenam e causam dano contínuo.',u:()=>'Veneno mais forte'},
 legiao:{n:'Legião',i:'book',un:'c',up:'c',d:'Invoca lacaios mais fortes e em maior número.',u:()=>'+1 lacaio e mais dano'},
 foice:{n:'Foice',i:'sword',un:'c',up:'c',d:'Golpe de foice em arco que rouba vida.',u:()=>'+6 de dano'},
 almas:{n:'Almas errantes',i:'orb',un:'c',up:'c',d:'Caveiras de alma voam nos inimigos.',u:L=>L%2?'+3 de dano':'+1 alma e +3 de dano'},
 bencaoluz:{n:'Luz curativa',i:'heart',un:'c',up:'c',d:'Luz sagrada que fere e cura bastante.',u:()=>'+3 de dano e mais cura'},
 martelo:{n:'Martelo sagrado',i:'stomp',un:'c',up:'c',d:'Martelo de luz que explode no alvo.',u:()=>'+6 de dano'},
 raizes:{n:'Raízes',i:'drop',un:'c',up:'c',d:'Raízes prendem e ferem 3 inimigos.',u:()=>'+1 alvo e +3 de dano'}});
Object.assign(FIRE,{
 arcolongo(L){const ts=nearestN(1+p.proj,720);if(!ts.length)return .2;ts.forEach(t=>{const a=Math.atan2(t.y-p.y,t.x-p.x);shoot({k:'big',x:p.x,y:p.y-8,vx:Math.cos(a)*900,vy:Math.sin(a)*900,a,r:7,dmg:26+7*L,pierce:3+p.pierce,life:1})});return .95*p.cd},
 pistola(L){const n=1+(L>=3)+(L>=5)+p.proj,ts=nearestN(n,560);if(!ts.length)return .2;ts.forEach((t,i)=>{const a=Math.atan2(t.y-p.y,t.x-p.x);shoot({k:'knife',x:p.x+Math.cos(a)*14,y:p.y-10+Math.sin(a)*14,vx:Math.cos(a)*820,vy:Math.sin(a)*820,a,r:4,dmg:7+3*L,pierce:p.pierce,life:.8});FX.push({k:'ring',x:p.x+Math.cos(a)*18,y:p.y-10+Math.sin(a)*18,R:8,t:.08,m:.08,c:'#ffd76b',fill:true})});return .3*p.cd},
 bestas(L){const n=2+(L>=3)+(L>=5)+p.proj,ts=nearestN(n,620);if(!ts.length)return .2;for(let i=0;i<n;i++){const t=ts[i%ts.length],ox=i%2?9:-9,a=Math.atan2(t.y-p.y,t.x-p.x-ox);shoot({k:'arrow',x:p.x+ox,y:p.y-8,vx:Math.cos(a)*700,vy:Math.sin(a)*700,a,r:5,dmg:9+3*L,pierce:p.pierce,life:1})}return .6*p.cd},
 chama(L){const t=nearest(p.x,p.y,560);if(!t)return .2;for(let i=0;i<1+p.proj;i++){const a=Math.atan2(t.y-p.y,t.x-p.x)+(i?(R()-.5)*.4:0);shoot({k:'fire',x:p.x,y:p.y-10,vx:Math.cos(a)*420,vy:Math.sin(a)*420,r:8,dmg:15+5*L,R:(50+6*L)*p.area,pierce:0,life:1.3})}return .95*p.cd},
 cristal(L){const t=nearest(p.x,p.y,560);if(!t)return .2;const a0=Math.atan2(t.y-p.y,t.x-p.x),n=3+p.proj;for(let i=0;i<n;i++){const a=a0+(i-(n-1)/2)*.18;shoot({k:'knife',ice:1,x:p.x,y:p.y-10,vx:Math.cos(a)*560,vy:Math.sin(a)*560,a,r:5,dmg:8+3*L,pierce:p.pierce,life:1,slow:1})}return .7*p.cd},
 faisca(L){let cur=nearest(p.x,p.y,360);if(!cur)return .2;const hs=new Set(),pts=[[p.x,p.y-12]],n=3+Math.floor(L/2)+p.proj;for(let i=0;i<n&&cur;i++){hit(cur,10+3*L,2);hs.add(cur);pts.push([cur.x,cur.y]);cur=nearest(cur.x,cur.y,170,hs)}FX.push({k:'bolt',pts,t:.18,m:.18});return .85*p.cd},
 escudada(L){const r=FIRE.espada(L);p.shield=Math.min(p.maxHp*.3,(p.shield||0)+2+L);return r},
 machados(L){const Rr=(90+8*L)*p.area;for(const e of E)if(!e.dead&&dist(e,p)<Rr+e.r)hit(e,17+6*L,5);FX.push({k:'slash',x:p.x,y:p.y,a:T*8,R:Rr,arc:TAU,t:.2,m:.2});return 1.05*p.cd},
 lanca(L){const t=nearest(p.x,p.y,260);const a=t?Math.atan2(t.y-p.y,t.x-p.x):p.fa,len=(200+15*L)*p.area,dx=Math.cos(a),dy=Math.sin(a);for(const e of E){if(e.dead)continue;const rx=e.x-p.x,ry=e.y-p.y,tt=rx*dx+ry*dy;if(tt>0&&tt<len&&Math.abs(rx*dy-ry*dx)<22+e.r)hit(e,22+7*L,8)}for(let j=1;j<=6;j++)FX.push({k:'ring',x:p.x+dx*len*j/6,y:p.y+dy*len*j/6,R:10,t:.15,m:.15,c:'#e8e0d0',fill:true});return .85*p.cd},
 shuriken(L){const t=nearest(p.x,p.y,560);if(!t)return .2;const a0=Math.atan2(t.y-p.y,t.x-p.x),n=3+Math.floor(L/2)+p.proj;for(let i=0;i<n;i++){const a=a0+(i-(n-1)/2)*.22;shoot({k:'knife',x:p.x,y:p.y-8,vx:Math.cos(a)*560,vy:Math.sin(a)*560,a,r:5,dmg:7+3*L,pierce:p.pierce+1,life:1})}return .6*p.cd},
 garras(L){const ts=nearestN(2,150);if(!ts.length)return .15;ts.forEach(t=>{hit(t,(13+4*L)*(R()<.35?1.8:1),3);const a=Math.atan2(t.y-p.y,t.x-p.x);FX.push({k:'slash',x:p.x,y:p.y,a,R:60,arc:1.6,t:.14,m:.14})});return .38*p.cd},
 dardo(L){const ts=nearestN(2+p.proj,560);if(!ts.length)return .2;ts.forEach(t=>{const a=Math.atan2(t.y-p.y,t.x-p.x);shoot({k:'knife',poison:5+2*L,x:p.x,y:p.y-8,vx:Math.cos(a)*600,vy:Math.sin(a)*600,a,r:4,dmg:5+2*L,pierce:p.pierce,life:1})});return .65*p.cd},
 legiao(L){p.minMul=Math.max(p.minMul||1,1.35);p.minExtra=Math.max(p.minExtra||0,2);return FIRE.invocar(L)},
 foice(L){const t=nearest(p.x,p.y,220);const a=t?Math.atan2(t.y-p.y,t.x-p.x):p.fa,Rr=(105+6*L)*p.area;let n=0;for(const e of E){if(e.dead)continue;const d=dist(e,p);if(d>Rr+e.r)continue;let da=Math.atan2(e.y-p.y,e.x-p.x)-a;da=Math.atan2(Math.sin(da),Math.cos(da));if(Math.abs(da)<1.5){hit(e,17+6*L,5);n++}}p.hp=Math.min(p.maxHp,p.hp+n*1.5);FX.push({k:'slash',x:p.x,y:p.y,a,R:Rr,arc:3,t:.2,m:.2});return .9*p.cd},
 almas(L){const n=2+Math.floor(L/2)+p.proj,ts=nearestN(n,600);if(!ts.length)return .2;for(let i=0;i<n;i++){const t=ts[i%ts.length],a=Math.atan2(t.y-p.y,t.x-p.x)+(i-(n-1)/2)*.15;shoot({k:'holy',x:p.x,y:p.y-10,vx:Math.cos(a)*460,vy:Math.sin(a)*460,r:6,dmg:10+3*L,pierce:p.pierce,life:1.3})}return .8*p.cd},
 bencaoluz(L){const r=FIRE.luz(L);p.hp=Math.min(p.maxHp,p.hp+.6+L*.3);return r},
 martelo(L){const t=nearest(p.x,p.y,480);if(!t)return .2;explode(t.x,t.y,(60+6*L)*p.area,20+6*L,'#fff3a0');return 1.1*p.cd},
 raizes(L){const ts=nearestN(3+Math.floor(L/2)+p.proj,420);if(!ts.length)return .2;ts.forEach(t=>{hit(t,9+3*L,0);t.stun=Math.max(t.stun||0,.9);FX.push({k:'ring',x:t.x,y:t.y,R:22,t:.4,m:.4,c:'#7ddf6a',fill:true})});return 1.1*p.cd}});
const SUBC={
 arqueiro:[{id:'atirador',n:'Atirador de Elite',w:'Arco longo',ab:'arcolongo',d:'Tiros lentos, fortíssimos e perfurantes. +10% crítico.',mod:q=>{q.crit+=.1},qt:'t_esq',qn:50,qd:'Derrote 50 Esqueletos'},{id:'pistoleiro',n:'Pistoleiro',w:'Pistola',ab:'pistola',d:'Tiros muito rápidos. +8% velocidade.',mod:q=>{q.spd*=1.08},qt:'t_garq',qn:30,qd:'Derrote 30 Goblins'},{id:'bestas',n:'Mestre das Bestas',w:'Bestas duplas',ab:'bestas',d:'Duas armas: atira em vários alvos. +10% dano.',mod:q=>{q.dmg+=.1},qt:'t_ogro',qn:8,qd:'Derrote 8 Ogros'}],
 mago:[{id:'piromante',n:'Piromante',w:'Cajado de fogo',ab:'chama',d:'Bolas de fogo que explodem. +10% área.',mod:q=>{q.area*=1.1},qt:'t_esq',qn:50,qd:'Derrote 50 Esqueletos'},{id:'criomante',n:'Criomante',w:'Varinha de gelo',ab:'cristal',d:'Estilhaços de gelo em leque. +20 de vida.',mod:q=>{q.maxHp+=20},qt:'t_garq',qn:30,qd:'Derrote 30 Goblins'},{id:'arcanista',n:'Arcanista',w:'Orbe do trovão',ab:'faisca',d:'Raio que pula entre inimigos. +6% recarga.',mod:q=>{q.cd*=.94},qt:'t_ogro',qn:8,qd:'Derrote 8 Ogros'}],
 guerreiro:[{id:'cavaleiro',n:'Cavaleiro',w:'Espada e escudo',ab:'escudada',d:'Golpeia e ganha escudo. +10% armadura.',mod:q=>{q.armor=Math.min(.6,q.armor+.1)},qt:'t_esq',qn:50,qd:'Derrote 50 Esqueletos'},{id:'berserker',n:'Berserker',w:'Machados duplos',ab:'machados',d:'Gira com dois machados. +15% dano, -10% vida.',mod:q=>{q.dmg+=.15;q.maxHp*=.9},qt:'t_ogro',qn:8,qd:'Derrote 8 Ogros'},{id:'lanceiro',n:'Lanceiro',w:'Lança',ab:'lanca',d:'Estocadas longas em linha. +8% velocidade.',mod:q=>{q.spd*=1.08},qt:'t_garq',qn:30,qd:'Derrote 30 Goblins'}],
 assassino:[{id:'ninja',n:'Ninja',w:'Shurikens',ab:'shuriken',d:'Leque de shurikens. +8% velocidade.',mod:q=>{q.spd*=1.08},qt:'t_garq',qn:30,qd:'Derrote 30 Goblins'},{id:'sombra',n:'Lâmina Sombria',w:'Garras',ab:'garras',d:'Golpes rápidos de perto. +15% crítico.',mod:q=>{q.crit+=.15},qt:'t_esq',qn:50,qd:'Derrote 50 Esqueletos'},{id:'envenenador',n:'Envenenador',w:'Zarabatana',ab:'dardo',d:'Dardos com veneno contínuo. +10% dano.',mod:q=>{q.dmg+=.1},qt:'t_ogro',qn:8,qd:'Derrote 8 Ogros'}],
 necromante:[{id:'senhor',n:'Senhor dos Mortos',w:'Grimório',ab:'legiao',d:'Mais lacaios e mais fortes. +10% vida.',mod:q=>{q.maxHp*=1.1},qt:'t_esq',qn:50,qd:'Derrote 50 Esqueletos'},{id:'ceifador',n:'Ceifador',w:'Foice',ab:'foice',d:'Foice de perto que rouba vida. +10% dano.',mod:q=>{q.dmg+=.1},qt:'t_ogro',qn:8,qd:'Derrote 8 Ogros'},{id:'bruxo',n:'Bruxo das Almas',w:'Crânio',ab:'almas',d:'Caveiras que voam nos inimigos. +6% recarga.',mod:q=>{q.cd*=.94},qt:'t_garq',qn:30,qd:'Derrote 30 Goblins'}],
 curandeiro:[{id:'sacerdote',n:'Sacerdote',w:'Cetro sagrado',ab:'bencaoluz',d:'Luz que fere e cura muito. +1 regeneração.',mod:q=>{q.regen+=1},qt:'t_esq',qn:50,qd:'Derrote 50 Esqueletos'},{id:'inquisidor',n:'Inquisidor',w:'Martelo de guerra',ab:'martelo',d:'Martelo que explode em área. +10% dano.',mod:q=>{q.dmg+=.1},qt:'t_ogro',qn:8,qd:'Derrote 8 Ogros'},{id:'druida',n:'Druida',w:'Cajado de raiz',ab:'raizes',d:'Raízes prendem os inimigos. +15 de vida.',mod:q=>{q.maxHp+=15},qt:'t_garq',qn:30,qd:'Derrote 30 Goblins'}]};
const SUBLV=25;
function subChaps(d){return[{t:`Capítulo 1 · ${d.qd.replace(/\d+/,m=>m*2)}`,k:d.qt,n:d.qn*2,s:'Primeiro, mostre que domina o básico.'},{t:'Capítulo 2 · Derrote 15 elites',k:'elite',n:15,s:'Os inimigos com estrela são mais fortes. Vença 15 deles.'},{t:'Capítulo 3 · Saqueie 3 acampamentos',k:'camp',n:3,s:'Tome os baús dos acampamentos guardados.'},{t:'Capítulo 4 · Elimine uma Gangue dos Ogros',k:'gangall',n:1,s:'Agora enfrente uma gangue inteira.'},{t:`Capítulo final · Derrote um chefe de mundo`,k:'bossall',n:1,s:`Derrote o chefe de um mundo e você será ${d.n}.`}]}
function subO(c){return CS(c||cls).sub||null}
function subDef(c){const s=subO(c);if(!s||s.st!=='done')return null;return SUBC[c||cls].find(x=>x.id===s.id)||null}
function subAb(c){const d=subDef(c);return d?d.ab:null}
function svcSub(){const c=cls,o=CS(),s=o.sub,L=SUBC[c],cl=charLvl(c);
 if(s&&s.st==='done'){const d=subDef();return`<p class="svnote">Você já é <b style="color:#ffd76b">${d.n}</b>. A classe foi escolhida e não pode mudar.</p><div class="svrow"><span class="chi" style="--c:#ffd76b">⚔</span><span class="svt"><b>${d.n}</b><small>Arma: ${d.w} · ${d.d}</small></span></div>`}
 if(s&&s.st==='quest'){const d=L.find(x=>x.id===s.id),C=subChaps(d),ch=s.ch||0,cc=C[ch],v=Math.max(0,QV(cc.k)-s.b),ok=v>=cc.n,last=ch===C.length-1;return`<p class="svnote">Prova do <b style="color:#ffd76b">${d.n}</b> · capítulo ${ch+1} de ${C.length}<br><i style="font-style:normal;color:#cfc8ff">${cc.s}</i></p><div class="tq"><b>${cc.t}</b><small>${Math.min(v,cc.n)}/${cc.n}</small><div class="bar"><i style="width:${Math.min(100,v/cc.n*100)}%"></i></div><span class="rw">${last?'⚔ Vira '+d.n+' com '+d.w:'📜 Libera o próximo capítulo'}</span><button data-sv="subok" ${ok?'':'disabled'}>${ok?(last?'Tornar-se':'Concluir'):'…'}</button></div>`+C.map((c,k)=>`<div class="svrow" style="opacity:${k<ch?.55:k===ch?1:.4}"><span class="svt"><b>${k<ch?'✔ ':k>ch?'🔒 ':'▶ '}${c.t}</b></span></div>`).join('')}
 const lock=cl<SUBLV;return`<p class="svnote">${lock?`No nível <b style="color:#ffd76b">${SUBLV}</b> do ${NAMES[c]} você escolhe sua classe avançada (você está no nível ${cl}).`:'Escolha <b style="color:#ffd76b">uma</b> classe avançada. Cada uma tem uma prova em 5 capítulos. <b>Só dá pra escolher uma vez.</b>'}</p>`+L.map(d=>`<div class="svrow"><span class="chi" style="--c:#ffd76b">⚔</span><span class="svt"><b>${d.n}</b><small>Arma: ${d.w}</small><small>${d.d}</small><small style="color:#ffd76b">Prova: ${d.qd}</small></span><button data-sv="subpick" data-k="${d.id}" ${lock?'disabled':''}>Escolher</button></div>`).join('')}

/* ===================== MINAS E MASMORRAS DENTRO DO MUNDO ===================== */
let SUBA=null;
ED.ore={r:16,hp:30,spd:0,dmg:0,xp:0};ENAME.ore='Veio de minério';
function matO(){return S.mat||(S.mat={ore:0,gem:0})}
function drawOre(e){const gem=e.gem,b=e.flash>0?1:0;X.fillStyle='rgba(0,0,0,.35)';X.beginPath();X.ellipse(0,2,20,6,0,0,TAU);X.fill();
 X.fillStyle=b?'#fff':'#6d6a73';X.beginPath();X.moveTo(-18,0);X.lineTo(-14,-16);X.lineTo(-4,-24);X.lineTo(8,-22);X.lineTo(18,-10);X.lineTo(16,0);X.closePath();X.fill();X.fillStyle=b?'#fff':'#8a8792';X.beginPath();X.moveTo(-12,-14);X.lineTo(-4,-22);X.lineTo(6,-20);X.lineTo(0,-12);X.closePath();X.fill();
 if(gem){for(const[ox,oy,h] of[[-6,-12,14],[4,-14,18],[10,-8,10]]){X.fillStyle='#5ad1ff';X.beginPath();X.moveTo(ox,oy);X.lineTo(ox+4,oy-h*.6);X.lineTo(ox,oy-h);X.lineTo(ox-4,oy-h*.6);X.closePath();X.fill();X.fillStyle='#d8f4ff';X.fillRect(ox-1,oy-h*.8,2,h*.4)}glow(2,-20,30,'90,200,255',.35)}
 else{X.fillStyle='#e8b04a';for(const[ox,oy] of[[-8,-10],[2,-16],[8,-6],[-2,-4]]){X.fillRect(ox,oy,4,3)}}
 const k=Math.max(0,e.hp/e.maxHp);if(k<1){X.fillStyle='#0008';X.fillRect(-16,-34,32,4);X.fillStyle=gem?'#5ad1ff':'#e8b04a';X.fillRect(-16,-34,32*k,4)}}
function subEntrances(r,far,reserved){LV.ents=[];const R2=LV.rooms.filter(m=>m.id!==LV.start&&m.id!==LV.bossR&&!LV.gang.includes(m.id)).sort(()=>r()-.5),ctr=m=>({x:m.gx*OCW+OCW/2,y:m.gy*OCH+OCH/2});
 const kinds=['mine','dg','dg','mine'];let n=0;for(const m of R2){if(n>=kinds.length)break;const c=ctr(m),x=c.x+(r()-.5)*240,y=c.y+(r()-.5)*180;if(reserved.some(q=>Math.hypot(q[0]-x,q[1]-y)<q[2]))continue;reserved.push([x,y,200]);LV.ents.push({x,y,k:kinds[n],done:false,t:0,dep:m.dep});LV.obs.push({x:x-60,y:y-20,r:26},{x:x+60,y:y-20,r:26});n++}}
function drawEntrance(en,now){const x=en.x,y=en.y;X.fillStyle='rgba(0,0,0,.35)';X.beginPath();X.ellipse(x,y+6,90,22,0,0,TAU);X.fill();
 if(en.k==='mine'){X.fillStyle='#6a5a4a';X.beginPath();X.ellipse(x,y-26,92,56,0,Math.PI,0);X.lineTo(x+92,y);X.lineTo(x-92,y);X.fill();X.fillStyle='#7d6a5a';X.beginPath();X.ellipse(x-10,y-40,60,34,0,Math.PI,0);X.fill();X.fillStyle='#120c08';X.fillRect(x-30,y-58,60,58);X.fillStyle='#6a4428';X.fillRect(x-36,y-64,8,64);X.fillRect(x+28,y-64,8,64);X.fillRect(x-40,y-68,80,9);X.fillStyle='#4a2a18';X.fillRect(x-40,y-60,80,2);
  X.fillStyle='#5a4a3a';X.fillRect(x-14,y-8,4,40);X.fillRect(x+10,y-8,4,40);for(let k=0;k<5;k++){X.fillStyle='#6a4428';X.fillRect(x-18,y-4+k*8,36,3)}
  X.fillStyle='#4a4652';X.fillRect(x+40,y+6,30,16);X.fillStyle='#e8b04a';X.fillRect(x+44,y+2,6,5);X.fillRect(x+54,y+3,7,4);X.fillStyle='#222';X.beginPath();X.arc(x+46,y+24,4,0,TAU);X.arc(x+64,y+24,4,0,TAU);X.fill();
  for(const s2 of[-1,1]){X.fillStyle='#3a2a20';X.fillRect(x+s2*46-1,y-90,3,22);fxd('fire',((now/100+s2)|0)%(FXN.fire||4),x+s2*46,y-92,.6);glow(x+s2*46,y-98,40,'255,160,60',.35)}}
 else{X.fillStyle='#5f5a66';X.beginPath();X.ellipse(x,y-30,96,62,0,Math.PI,0);X.lineTo(x+96,y);X.lineTo(x-96,y);X.fill();X.fillStyle='#7d7888';X.fillRect(x-44,y-84,88,84);X.fillStyle='rgba(0,0,0,.25)';for(let k=0;k<6;k++)X.fillRect(x-44,y-78+k*14,88,2);X.fillStyle='#0c0816';X.beginPath();X.arc(x,y-46,28,Math.PI,0);X.lineTo(x+28,y);X.lineTo(x-28,y);X.fill();glow(x,y-30,60,'176,124,255',.3+Math.sin(now/300)*.1);
  X.fillStyle='#e8e0d0';X.beginPath();X.arc(x,y-92,10,0,TAU);X.fill();X.fillStyle='#1a0a20';X.fillRect(x-5,y-95,3,3);X.fillRect(x+2,y-95,3,3);for(const s2 of[-1,1]){X.fillStyle='#4a4652';X.fillRect(x+s2*52-6,y-60,12,60);X.fillStyle='#3a2a20';X.fillRect(x+s2*52-1,y-80,3,20);fxd('fire',((now/100+s2)|0)%(FXN.fire||4),x+s2*52,y-82,.6);glow(x+s2*52,y-88,40,'255,160,60',.35)}}
 X.font="15px 'Fredoka',sans-serif";X.textAlign='center';X.lineWidth=4;X.strokeStyle='#0c0a2e';const t=en.k==='mine'?(en.done?'MINA (esgotada)':'MINA'):(en.done?'MASMORRA (vencida)':'MASMORRA');X.strokeText(t,x,y+36);X.fillStyle=en.done?'#9a9a9a':en.k==='mine'?'#e8b04a':'#c9a7ff';X.fillText(t,x,y+36);
 if(en.t>0){X.strokeStyle='#7dffb0';X.lineWidth=6;X.beginPath();X.arc(x,y-30,40,-Math.PI/2,-Math.PI/2+TAU*en.t);X.stroke()}}
function subTick(dt){if(SUBA||!LV.ents)return;for(const en of LV.ents){if(en.done){en.t=0;continue}const d=Math.hypot(p.x-en.x,p.y-(en.y+20));if(d<46&&!E.some(e=>!e.dead&&!e.idle&&Math.hypot(e.x-p.x,e.y-p.y)<260)){en.t+=dt/1.2;if(en.t>=1){en.t=0;enterSub(en)}}else en.t=0}}
function enterSub(en){SUBA={en,stash:{LV,E,G,MIN,x:p.x,y:p.y+70,phase}};E=[];G=[];P=[];EP=[];MIN=[];PEND=[];portal=null;clearT=0;
 phase=Math.min(NPH(),Math.max(1,Math.round(1+en.dep*.8))+(en.k==='dg'?1:0));buildExplore();LV.sub=en.k;const m0=LV.rooms[LV.start];p.x=m0.x+m0.w/2;p.y=m0.y+m0.h/2;cam.x=p.x;cam.y=p.y;
 if(en.k==='dg'){populate();banner('Masmorra','Vença as arenas e o guardião · baú épico no fim')}
 else{LV.pk=0;LV.packs=[];LV.camps=[];LV.obs=[];LV.props=[];LV.mine=true;for(const m of LV.rooms)m.arena=false;const r=rng(Date.now()&4095);for(const m of LV.rooms){const n=m.id===LV.start?2:5+(r()*3|0);for(let i=0;i<n;i++){const e=spawnEnemy0('ore',m.x+60+r()*(m.w-120),m.y+70+r()*(m.h-120),false);e.idle=false;e.gem=r()<.22;e.hp=e.maxHp=e.hp*(e.gem?2:1)}if(m.id!==LV.start&&r()<.7){const L=[];const c={x:m.x+m.w/2,y:m.y+m.h/2};for(let i=0;i<4;i++)L.push({type:pickAt(phase),x:c.x+(r()-.5)*200,y:c.y+(r()-.5)*150,el:i===0,lv:baseLv()+1});spawnPack(m,L,{wr:60,ag:220})}}
  portal={x:m0.x+m0.w/2,y:m0.y+m0.h/2+150,t:0,mineExit:1};LV.left=false;banner('Mina','Ataque os veios pra minerar · volte pelo portal pra sair')}
 dots()}
function exitSub(won){const en=SUBA.en,st0=SUBA.stash;for(const g of G){if(g.k==='item'){addItem(g.it);continue}if(g.k==='coin'){const v=Math.floor(g.v*(p.coinMul||1)+R());runCoins+=v;CS().coins+=v}if(g.k==='ore'||g.k==='gem'){matO()[g.k]++}}
 LV=st0.LV;E=st0.E;G=st0.G;MIN=st0.MIN;phase=st0.phase;p.x=st0.x;p.y=st0.y;cam.x=p.x;cam.y=p.y;P=[];EP=[];PEND=[];portal=null;clearT=0;SUBA=null;en.done=true;
 if(won&&en.k==='dg'){G.push({x:p.x+30,y:p.y,v:1,k:'chest'},{x:p.x-30,y:p.y,k:'item',it:mkItem(SLOTS[R()*3|0],Math.max(2,rollCol(2)))});for(let i=0;i<25;i++)G.push({x:p.x+(R()-.5)*120,y:p.y+(R()-.5)*80,v:1,k:'coin'});addCK(1,1);qadd('dungeon');banner('Masmorra vencida!','Baú, item épico+ e chave rara')}else banner(en.k==='mine'?'Saiu da mina':'Saiu da masmorra',en.k==='mine'?`Minério: ${matO().ore} · Cristais: ${matO().gem}`:'')
 dots()}

function inRoomP(m,x,y,pad){return x>m.x+pad&&x<m.x+m.w-pad&&y>m.y+pad&&y<m.y+m.h-pad}
function wakeE(e){if(!e.idle)return;for(const o of E)if(o.idle&&o.pack===e.pack){o.idle=false;o.alert=.8;if(DN.length<80)DN.push({x:o.x,y:o.y-o.r-14,t:.8,v:'!',c:1})}}
function idleAI(e,d,dt){if((!(e.calm>0)&&d<(e.ag||(RNG[e.type]?340:270))&&vis(e))||e.flash>0){wakeE(e);return false}
 if(!e.wt||e.wt<=0||Math.hypot(e.wx-e.x,e.wy-e.y)<8){e.wt=1.5+R()*2.5;const a=R()*TAU,rr=R()*(e.wr||70);e.wx=e.hx+Math.cos(a)*rr;e.wy=e.hy+Math.sin(a)*rr}e.wt-=dt;
 const dx=e.wx-e.x,dy=e.wy-e.y,dd=Math.hypot(dx,dy)||1;if(dd>8){e.x+=dx/dd*e.spd*.35*dt;e.y+=dy/dd*e.spd*.35*dt}return true}
function spawnPack(m,list,o){const pk=++LV.pk,es=[];for(const q of list){const e=spawnEnemy(q.type,q.x,q.y,q.el,q.lv);e.idle=true;e.pack=pk;e.hx=e.x;e.hy=e.y;e.wr=o.wr||70;e.ag=o.ag||0;if(o.guard)e.guard=true;es.push(e)}if(o.rsp)LV.packs.push({pk,room:m.id,list,t:0,o});return pk}
function packList(m,n,lv,cx,cy,spr,elN){const main=pickType(),L=[];for(let i=0;i<n;i++){const a=R()*TAU,rr=20+R()*spr;L.push({type:R()<.65?main:pickType(),x:clamp(cx+Math.cos(a)*rr,m.x+40,m.x+m.w-40),y:clamp(cy+Math.sin(a)*rr*.7,m.y+50,m.y+m.h-40),el:i<elN,lv})}return L}
function populate(){LV.pk=0;LV.packs=[];LV.camps=[];LV.obs=[];LV.props=[];const bl=baseLv(),tot=Math.round((14+6*Math.min(Math.round(phase*10/NPH()),10))*LV.rooms.length/6),rs=LV.rooms.filter(m=>m.id!==LV.start&&!m.arena),per=tot/rs.length;
 // depth
 const dd={[LV.start]:0},q=[LV.rooms[LV.start]];while(q.length){const m=q.shift();for(const k of m.nb)if(dd[k]==null){dd[k]=dd[m.id]+1;q.push(LV.rooms[k])}}LV.rooms.forEach(m=>m.dep=dd[m.id]||0);
 // camps
 const campRooms=rs.filter(m=>m.id!==LV.exit).sort(()=>R()-.5).slice(0,Math.min(4,1+Math.floor(LV.rooms.length/4)));
 for(const m of campRooms){const cs=[[0,0],[1,0],[0,1],[1,1]].filter(([a,b])=>!LV.cors.some(c=>(c.a===m.id||c.b===m.id)&&Math.hypot(c.x+c.w/2-(a?m.x+m.w:m.x),c.y+c.h/2-(b?m.y+m.h:m.y))<260));const [a,b]=cs.length?cs[R()*cs.length|0]:[1,0];
  const cx=a?m.x+m.w-75:m.x+75,cy=b?m.y+m.h-55:m.y+95,lv=bl+5+(R()*2|0),L=[],tcx=m.x+m.w/2,tcy=m.y+m.h/2,ang=Math.atan2(tcy-cy,tcx-cx),main=pickType();
  for(let i=0;i<5;i++){const an=ang+(i-2)*.42;L.push({type:i===2?main:pickType(),x:cx+Math.cos(an)*95,y:cy+Math.sin(an)*85,el:i===2,lv})}
  const pk=spawnPack(m,L,{wr:18,ag:190});LV.camps.push({x:cx,y:cy,pk,open:false,room:m.id});m.camp=[cx,cy]}
 for(const m of rs){const ex=m.id===LV.exit,lv=bl+Math.min(4,m.dep);let left=Math.round(per*(ex?1.4:1));
  if(ex){spawnPack(m,packList(m,left,lv+2,m.x+m.w/2,m.y+m.h*.45,110,1+(phase>>2)),{guard:true});continue}
  const np=Math.max(2,Math.min(4,Math.round(left/4)));
  for(let k=0;k<np;k++){const n=Math.ceil(left/(np-k));left-=n;let cx,cy,t=0;do{cx=m.x+110+R()*(m.w-220);cy=m.y+120+R()*(m.h-200);t++}while(t<20&&m.camp&&Math.hypot(cx-m.camp[0],cy-m.camp[1])<230);
   spawnPack(m,packList(m,n,lv,cx,cy,70,R()<.2+phase*.02?1:0),{rsp:1})}}
 // wanderers in corridors-adjacent spots of start room? none. Props:
 for(const m of LV.rooms)decorate(m)}
function decorate(m){const P2=LV.props,blocked=(x,y,rad)=>LV.cors.some(c=>x>c.x-rad&&x<c.x+c.w+rad&&y>c.y-rad&&y<c.y+c.h+rad)||(m.arena&&Math.hypot(x-m.x-m.w/2,y-m.y-m.h/2)<190+rad)||(m.camp&&Math.hypot(x-m.camp[0],y-m.camp[1])<140+rad)||(m.id===LV.start&&Math.hypot(x-m.x-m.w/2,y-m.y-m.h/2)<120)||P2.some(o=>Math.hypot(o.x-x,o.y-y)<o.rr+rad);
 const add=(n,x,y,s,solid)=>{const d=PRD[n],w=d[2]*s;if(blocked(x,y,w/2+10))return false;P2.push({n,x,y,s,rr:w/2});if(solid)LV.obs.push({x,y:y-6,r:Math.max(12,w*.42)});return true};
 // along top wall
 const tops=['shelf','cab1','cab2','cab3','shelf','barrels','hay'];for(let i=0;i<4;i++){const n=tops[R()*tops.length|0];add(n,m.x+80+R()*(m.w-160),m.y+(n==='shelf'||n.startsWith('cab')?78:70),1.35,true)}
 // corners
 for(const [a,b] of[[0,0],[1,0],[0,1],[1,1]])if(R()<.6){const n=['barrels','barrel','hay','bucket','bucketw','rockpile'][R()*6|0];add(n,a?m.x+m.w-50:m.x+50,b?m.y+m.h-20:m.y+80,1.35,n!=='bucket'&&n!=='bucketw')}
 // interior
 const nI=5+(R()*4|0);for(let i=0;i<nI;i++){const n=['rockbig','rocks','rocks2','rockpile','vase','bowl','barrel','table','chair','rocks'][R()*10|0];add(n,m.x+70+R()*(m.w-140),m.y+90+R()*(m.h-130),1.35,['rockbig','barrel','table','vase','rockpile'].includes(n))}}
function exploreSlow(dt){for(const pk of LV.packs){if(!pk.alive){}const alive=E.some(e=>!e.dead&&e.pack===pk.pk);if(alive){pk.t=0;continue}if(!pk.t){pk.t=45;continue}pk.t-=dt;const m=LV.rooms[pk.room];if(pk.t<=0&&!inRoomP(m,p.x,p.y,-200)){pk.t=0;const old=pk.pk,L=pk.list.map(q=>({...q}));LV.packs=LV.packs.filter(x=>x!==pk);spawnPack(m,L,pk.o);break}}
 for(const c of LV.camps){if(c.open)continue;if(!E.some(e=>!e.dead&&e.pack===c.pk)&&Math.hypot(p.x-c.x,p.y-c.y+10)<46){c.open=true;qadd('camp');qadd('chest');G.push({x:c.x+30,y:c.y+20,v:1,k:'chest'},{x:c.x,y:c.y+40,k:'item',it:mkItem(SLOTS[R()*3|0],rollCol(2))});for(let i=0;i<20;i++)G.push({x:c.x+(R()-.5)*80,y:c.y+20+(R()-.5)*50,v:1,k:'coin'});burst(c.x,c.y,'#f5b83d',20);sfx('spark',c.x,c.y-20,2.5,.4);addCK(0,1);if(R()<.3)addCK(1,1);banner('Baú aberto!','+chave de baú, itens e moedas')}}}
function buildLevel(){const r=rng((world*1000+phase*37+(Date.now()&1023))|0),rooms=[],cors=[],n=isBoss?1:3;let cx=0,cy=0;
 for(let i=0;i<n;i++){const w=isBoss?1100:620+r()*260,h=isBoss?900:520+r()*180,x=cx-w/2,y=cy-h;rooms.push({x,y,w,h,q:0,k:0});
  if(i<n-1){const ch=220,cw=150,cx2=clamp(cx+(r()-.5)*420,x+cw/2+50,x+w-cw/2-50);cors.push({x:cx2-cw/2,y:y-ch-40,w:cw,h:ch+80,open:false});cx=cx2;cy=y-ch}}
 const dec=[],tor=[];for(const m of rooms){const nd=m.w*m.h/26000|0;for(let i=0;i<nd;i++)dec.push({x:m.x+30+r()*(m.w-60),y:m.y+40+r()*(m.h-70),k:['bone','crack','grate','stain','bone','crack'][r()*6|0],a:r()*TAU,s:.7+r()*.6});
  for(const fx of[.18,.5,.82]){const tx=m.x+m.w*fx;if(cors.some(c=>tx>c.x-30&&tx<c.x+c.w+30&&Math.abs(c.y+c.h-40-m.y)<5))continue;tor.push({x:tx,y:m.y-8})}
  tor.push({x:m.x-8,y:m.y+m.h*.5},{x:m.x+m.w+8,y:m.y+m.h*.5})}
 LV={rooms,cors,cur:0,dec,tor}}
function walk(x,y,r,no){if(!no&&LV.obs&&r>0)for(const o of LV.obs){const dx=x-o.x,dy=y-o.y,rr=o.r+r*.7;if(dx<rr&&dx>-rr&&dy<rr*.6&&dy>-rr*.6&&dx*dx+dy*dy/.36<rr*rr)return false}for(const m of LV.rooms)if(x>m.x+r&&x<m.x+m.w-r&&y>m.y+r+6&&y<m.y+m.h-r*.6)return true;for(const c of LV.cors)if(c.open&&(c.hz?x>c.x&&x<c.x+c.w&&y>c.y+r+6&&y<c.y+c.h-r*.6:x>c.x+r&&x<c.x+c.w-r&&y>c.y&&y<c.y+c.h))return true;return false}
function moveP(dx,dy){if(walk(p.x+dx,p.y,p.r))p.x+=dx;if(walk(p.x,p.y+dy,p.r))p.y+=dy}
function spawnPos(){const m=LV.rooms[LV.cur];let x=m.x+m.w/2,y=m.y+m.h/2;for(let t=0;t<14;t++){x=m.x+40+R()*(m.w-80);y=m.y+50+R()*(m.h-90);if(Math.hypot(x-p.x,y-p.y)>280)break}burst(x,y,'#6a5a7a',6);return[x,y]}
function startRoom(i){const m=LV.rooms[i];m.started=true;LV.cur=i;if(isBoss)return;for(let k=0;k<3+(phase>>1)&&m.k<m.q;k++){const[x,y]=spawnPos();spawnEnemy(pickType(),x,y,false);m.k++}if(i>0)banner(`Sala ${i+1} de ${LV.rooms.length}`,'')}
buildLevel();cam.x=LV.rooms[0].x+LV.rooms[0].w/2;cam.y=LV.rooms[0].y+LV.rooms[0].h/2;
/* ---------- flow ---------- */
function continueRun(){const r=loadRun();if(!r)return;p=r.p;p.hurt=0;p.spin=0;p.t=p.t||{};p.evo=p.evo||{};p.dashCd=0;p.dashT=0;p.critMul=p.critMul||2;p.dashMul=p.dashMul||1;p.shield=p.shield||0;cls=r.cls;world=r.world;phase=r.ph;mode=r.mode||'hist';intro=false;kills=r.kills||0;runCoins=r.runCoins||0;pendLv=0;T=0;startPhase();show(null);$('hud').style.display='block';st='play';if(pendLv>0)openLevel()}
let intro=false,mode='hist';
const pname=n=>mode==='inf'?`Andar ${n}`:mode==='gold'?'Cofre do castelo':(STORY[world].n[n-1]||`Andar ${n}`);
function startRun(m,b){m=m||'hist';mode=m;if(m!=='hist')world=m==='inf'?1:world;clearRun();p=newPlayer(cls);phase=m==='boss'?b:m==='gold'?3:1;kills=0;runCoins=0;T=0;pendLv=0;intro=true;st='clear';DLOG={};DLOGT=0;
 if(m==='hist'){const ub=Math.min(bestAll(world)+1,NPH()),sp=Math.min(selNode||ub,ub);phase=sp;}
 
 const ti={open:`Mundo ${world} · ${WTH[world][0]}`,hist:STORY[world].t,boss:'Desafio do chefe',gold:'Masmorra do ouro',inf:'Modo infinito'}[m],tx={open:(world>1?'Os monstros daqui são muito mais fortes que os do mundo anterior. ':'')+'O mundo todo é aberto. Ande pra onde quiser: bandos de monstros rondam por aí, acampamentos guardam baús, totens de osso e um caçador perdido esperam por você. Cuidado com a Gangue dos Ogros (☠ no mapa): é forte demais no começo. O covil do chefe fica no norte.<br><br><small>Pra voltar ao acampamento, fique no círculo azul de SAÍDA.</small>',hist:`${phase===1?STORY[world].i+'<br><br>':''}<b>Fase ${phase}: ${STORY[world].n[phase-1]}</b><br><i>${STORY[world].l[phase-1]}</i>`,boss:`Você entra direto na sala do ${b===5?'Golem de pedra':'Rei Lich'}, reforçado. Escolha suas 8 cartas e acabe com ele.`,gold:'O cofre do castelo está cheio de guardas. Cada um que cai derruba muito mais moedas.',inf:'Os andares não acabam. A cada 5 andares vem um chefe. Vá o mais longe que conseguir.'}[m];
 if(m==='open'){nextPhase();worldIntro();return}
 $('clrt').textContent=ti;$('clrp').innerHTML=tx;$('next').textContent='Entrar';show('clr')}
function worldIntro(){const el=document.createElement('div');el.className='wintro';el.innerHTML=`<small>MUNDO ${world}</small><b>${WTH[world][0]}</b><div class="wchips"><span>◆ Totens</span><span>+ Caçador</span><span>☠ Gangue</span><span>👑 Chefe ao norte</span></div><em>Pra voltar: fique no portal azul do acampamento</em>`;document.body.appendChild(el);setTimeout(()=>el.remove(),3600)}
function startPhase(){MIN=[];ZN=[];E=[];P=[];EP=[];G=[];WARN=[];PEND=[];FX=[];SW=[];BOUL=[];boss=null;bossSpawned=false;clearT=0;
 isBoss=mode==='boss'||(phase%5===0||phase===NPH())&&mode!=='gold';phaseT=40;bossTimer=1.5;spawnT=1;
 for(const k in p.ab)p.t[k]=.4;total=isBoss?0:Math.round((20+7.5*phase)*(world===2?1.3:1));spawned=0;portal=null;
 EXP=!isBoss;
 if(EXP&&mode==='open'){buildOpen();p.x=LV.home.x;p.y=LV.home.y;cam.x=p.x;cam.y=p.y;populateOpen();dots();return}
 if(EXP){buildExplore();const m0=LV.rooms[LV.start];p.x=m0.x+m0.w/2;p.y=m0.y+m0.h/2;cam.x=p.x;cam.y=p.y;populate();const na=LV.rooms.filter(m=>m.arena).length;
  banner(`${mode==='inf'?'':'Fase '+phase+': '}${pname(phase)}`,`Explore · Vença ${na>1?'as '+na+' arenas':'a arena'} e o guardião`);dots();return}
 buildLevel();const n=LV.rooms.length;LV.rooms.forEach((m,i)=>m.q=Math.floor(total/n)+(i===n-1?total%n:0));const m0=LV.rooms[0];p.x=m0.x+m0.w/2;p.y=m0.y+m0.h-50;cam.x=p.x;cam.y=p.y;startRoom(0);
 banner(`${mode==='inf'?'':'Fase '+phase+': '}${pname(phase)}`,isBoss?'Chefe!':`Sala 1 de ${n}`);dots()}
function exploreTick(dt){if(LV.open){openTick(dt);return}if(LV.mine){exploreSlow(dt);for(const m of LV.rooms)if(!m.seen&&inRoomP(m,p.x,p.y,-30))m.seen=true;for(const c of LV.cors)if(!c.seen&&(LV.rooms[c.a].seen||LV.rooms[c.b].seen))c.seen=true;for(const m of LV.rooms)if(inRoomP(m,p.x,p.y,10))LV.cur=m.id;return}exploreSlow(dt);for(const m of LV.rooms)if(!m.seen&&inRoomP(m,p.x,p.y,-30)){m.seen=true;if(m.arena&&!m.done)banner('Arena!','Entre no círculo pra começar a horda');else if(m.id===LV.exit)banner('Sala do guardião','Derrote o guardião pra abrir o portal')}
 for(const c of LV.cors)if(!c.seen&&(LV.rooms[c.a].seen||LV.rooms[c.b].seen))c.seen=true;
 const cm=LV.rooms[LV.cur];
 if(cm&&cm.arenaOn){if(cm.k>=cm.q&&!E.some(e=>!e.dead&&!e.idle&&inRoomP(cm,e.x,e.y,-40))){cm.arenaOn=false;cm.done=true;qadd('arena');for(const c of LV.cors)if(c.a===cm.id||c.b===cm.id)c.open=true;G.push({x:cm.x+cm.w/2,y:cm.y+cm.h/2,v:1,k:'chest'});for(const g of G)g.pull=1;const a=LV.rooms.filter(m=>m.arena),d=a.filter(m=>m.done).length;if(R()<.35)addCK(0,1);banner('Arena vencida!',`Arenas ${d}/${a.length} · o portão abriu`)}}
 else for(const m of LV.rooms)if(m.arena&&!m.done&&!m.arenaOn&&Math.hypot(p.x-(m.x+m.w/2),p.y-(m.y+m.h/2))<120){m.arenaOn=true;LV.cur=m.id;m.k=0;m.q=Math.round(10+4*phase);for(const c of LV.cors)if(c.a===m.id||c.b===m.id)c.open=false;spawnT=.3;shake=8;banner('Horda!','Sobreviva e mate todos');break}
 if(!LV.guardDone&&!E.some(e=>!e.dead&&e.guard)){LV.guardDone=true;const a=LV.rooms.filter(m=>m.arena);if(a.every(m=>m.done))openPortal();else banner('Guardião derrotado!',`Falta vencer ${a.length-a.filter(m=>m.done).length>1?'as arenas':'a arena'}`)}
 else if(LV.guardDone&&!portal&&LV.rooms.every(m=>!m.arena||m.done))openPortal()}
function openPortal(){if(LV.open){LV.bossDown=true;clearT=1;portal={x:LV.bossC.x,y:LV.bossC.y-40,t:0};banner('Rei Lich derrotado!','Entre no portal para voltar');for(const g of G)g.pull=1;return}clearT=1;const m=LV.rooms[EXP?LV.exit:LV.rooms.length-1];portal={x:m.x+m.w/2,y:m.y+m.h*.3,t:0};banner('Fase limpa!','Entre no portal');for(const g of G)g.pull=1}
function clearPhase(){if(SUBA){const w=!portal||!portal.mineExit;portal=null;exitSub(w);return}portal=null;if(st!=='play')return;if(mode==='open'){openFinish(!!LV.bossDown);return}qadd('phase');if(mode==='hist'){S.prog=S.prog||{};S.prog[world]=Math.max(S.prog[world]||0,phase);if(phase>=10&&world===1)S.prog[2]=S.prog[2]||0}
 for(const g of G){if(g.k==='heal')continue;if(g.k==='item'){addItem(g.it);continue}if(g.k==='chest'){chestN++;continue}if(g.k==='xp')gainXP(g.v*p.xpMul);else{const v=Math.floor(g.v*(p.coinMul||1)+R());runCoins+=v;CS().coins+=v}}G=[];

 const bonus=3*phase*world;runCoins+=bonus;CS().coins+=bonus;
 if(mode==='boss'||mode==='gold'){const rw=mode==='boss'?60:0;CS().coins+=rw;runCoins+=rw;if(mode==='boss')addItem(mkItem(SLOTS[R()*3|0],Math.max(2,rollCol(2))));endRun();clearRun();save();st='win';$('hud').style.display='none';$('wint').textContent=mode==='boss'?'Chefe derrotado!':'Cofre saqueado!';$('winp').textContent=mode==='boss'?'Você ganhou 60 moedas e um item épico ou melhor. Veja em Herói.':`Você saiu com ${runCoins} moedas.`;$('wins').innerHTML=statsHTML();show('win');return}
 if(phase>=NPH()&&mode==='hist'){if(world<10&&(S.mundo||1)<world+1)S.mundo=world+1;endRun();clearRun();save();st='win';$('hud').style.display='none';
  $('wint').textContent=`Mundo ${world} conquistado!`;
  $('winp').textContent=world===1?'O Rei Lich caiu. O Mundo 2, a Cripta gelada, foi desbloqueado: inimigos bem mais fortes te esperam.':'Você limpou a Cripta gelada. Por enquanto é o fim. Mais mundos vêm nas próximas versões.';
  $('wins').innerHTML=statsHTML();show('win');return}
 saveRun(phase+1);st='clear';$('clrt').textContent=`Fase ${phase} concluída!`;
 $('clrp').innerHTML=`+${bonus} moedas de bônus. Você recupera 25% da vida.<br>Próxima: <b>${mode==='inf'?'':'fase '+(phase+1)+': '}${pname(phase+1)}</b>${mode==='hist'?`<br><i>${STORY[world].l[phase]}</i>`:(phase+1)%5===0?' · chefe':''}`;show('clr')}
function nextPhase(){$('next').textContent='Próxima fase';if(intro){intro=false;startPhase();show(null);$('hud').style.display='block';st='play';return}phase++;p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.25);startPhase();show(null);st='play';if(pendLv>0)openLevel()}
function endRun(){const o=CS();qadd('coins',runCoins||0);o.xp+=kills+phase*10*world;if(mode==='inf'){S.inf=S.inf||{};S.inf[cls]=Math.max(S.inf[cls]||0,phase);return}if(mode!=='hist')return;S.rec=S.rec||{};const r=S.rec[cls],sc=world*100+phase;if(!r||sc>r.w*100+r.ph||(sc===r.w*100+r.ph&&p.lvl>r.lvl))S.rec[cls]={w:world,ph:phase,lvl:p.lvl,k:kills,d:new Date().toLocaleDateString('pt-BR')}}
function gameOver(){st='over';endRun();clearRun();save();$('hud').style.display='none';$('overp').textContent=`${mode==='inf'?'Andar '+phase:mode==='hist'?'Mundo '+world+' · fase '+phase:'Desafio'}. XP, itens e moedas que você pegou ficam com você.`;$('overs').innerHTML=statsHTML();show('over')}
function statsHTML(){return`<div><b>${p.lvl}</b><span>nível</span></div><div><b>${kills}</b><span>abates</span></div><div><b>${runCoins}</b><span>moedas</span></div>`}
function toMenu(){st='menu';p=null;$('hud').style.display='none';buildMenu();show('menu')}
function show(id){if(typeof resetInput==='function')resetInput();if(id!=='pause')MENU=false;for(const o of document.querySelectorAll('.ov'))o.classList.toggle('show',o.id===id)}
function banner(a,b){const el=$('ban');el.innerHTML=`${a}<small>${b||''}</small>`;el.classList.remove('go');void el.offsetWidth;el.classList.add('go')}
function dots(){let h='';if(mode!=='hist'){$('dots').innerHTML='';return}for(let i=1;i<=10;i++)h+=`<i class="${i===5||i===10?'b ':''}${i<phase?'done':i===phase?'on':''}"></i>`;$('dots').innerHTML=h}

/* ---------- level up ---------- */
function rollRar(){const l=p.lvl,le=l>=8?Math.min(.08,l*.003):0,ra=Math.min(.35,.15+l*.012),r=R();return r<le?'l':r<le+ra?'r':'c'}
function openLevel(){st='levelup';const lucky=chestN>0;if(lucky)chestN--;const av=pool(p.cls).filter(canTake);const src=av;offer=[];const ev=evoCards();
 if(ev.length&&(lucky||R()<.6))offer.push(ev[R()*ev.length|0]);
 for(let s=offer.length;s<(p.cards||3);s++){const want=lucky?(R()<(p.lvl>=8?.15:0)?'l':'r'):rollRar();let got=null;for(const rr of[want,'r','c','l']){const c=src.filter(c=>rarOf(c)===rr&&!offer.includes(c));if(c.length){got=c[R()*c.length|0];break}}if(got)offer.push(got)}
 $('cards').classList.toggle('four',(p.cards||3)>3);$('lvt').textContent=lucky?'Baú do tesouro!':`Nível ${p.lvl}!`;
 $('cards').innerHTML=offer.map((c,i)=>{const r=rarOf(c),ab=c.kind==='ab',evo=c.kind==='evo',L=ab?(p.ab[c.id]||0):(p.taken[c.id]||0);
  const lv=evo?'Evolução lendária':ab?(L?`Nível ${L} → ${L+1}`:'Nova habilidade'):(L&&c.max<99?`Você já tem ${L}`:'Melhoria');
  const d=evo?c.d:ab?(L?AB[c.id].u(L):AB[c.id].d):c.d;
  return`<button class="card ${r}" data-i="${i}"><span class="tag">${{c:'Comum',r:'Rara',l:'Lendária',e:'Evolução'}[r]}</span><svg viewBox="0 0 24 24"><path d="${I[c.i]}"/></svg><b>${c.n}</b><small>${lv}</small><p>${d}</p></button>`}).join('');
 show('lv')}
function choose(i){const c=offer[i];if(!c||st!=='levelup')return;if(c.kind==='evo'){p.evo[c.k]=true}else if(c.kind==='ab'){p.ab[c.id]=(p.ab[c.id]||0)+1;if(p.t[c.id]==null)p.t[c.id]=.3}else{c.a(p);p.taken[c.id]=(p.taken[c.id]||0)+1}
 pendLv--;if(pendLv>0)openLevel();else{show(null);st='play'}}
$('cards').addEventListener('click',e=>{const b=e.target.closest('.card');if(b)choose(+b.dataset.i)});

/* ---------- input ---------- */
const keys={};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(st==='levelup'&&'123'.includes(e.key))choose(+e.key-1);if((e.key==='Escape'||e.key==='p')&&(st==='play'||st==='pause'))togglePause()});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
function doDash(){if(st!=='play'||!p||p.dashCd>0)return;p.dashA=p.moving?p.fa:(p.face<0?Math.PI:0);p.dashT=.18;p.dashCd=2.5*(p.dashMul||1)}
addEventListener('keydown',e=>{if(e.key===' '||e.key==='Shift'){e.preventDefault();doDash()}});
$('dash').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();doDash()});
const ATK={on:false,k:false,ids:new Set()};function atkSet(){ATK.on=ATK.k||ATK.ids.size>0;$('atkb').classList.toggle('on',ATK.on)}
{const ab=$('atkb');ab.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();try{ab.setPointerCapture(e.pointerId)}catch(_){}ATK.ids.add(e.pointerId);atkSet()});const up=e=>{ATK.ids.delete(e.pointerId);atkSet()};ab.addEventListener('pointerup',up);ab.addEventListener('pointercancel',up);ab.addEventListener('lostpointercapture',up);ab.addEventListener('contextmenu',e=>e.preventDefault())}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='j'||k==='k'||k==='enter'&&st==='play'){ATK.k=true;atkSet()}});addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='j'||k==='k'||k==='enter'){ATK.k=false;atkSet()}});
['sk1','sk2','sk3'].forEach((id,i)=>{$(id).dataset.key='QER'[i];$(id).addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();skCast(i)})});addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='q')skCast(0);if(k==='e'&&st==='play')skCast(1);if(k==='r'&&st==='play')skCast(2)});
const joy={on:false,id:null,ox:0,oy:0,x:0,y:0};
cv.addEventListener('pointerdown',e=>{if(st==='map'){st='play';bigMap=false;return}if(st!=='play')return;if(EXP&&MMR){const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(x>MMR.x&&x<MMR.x+MMR.w&&y>MMR.y&&y<MMR.y+MMR.h){st='map';bigMap=true;resetInput();return}}joy.on=true;joy.id=e.pointerId;joy.ox=joy.x=e.clientX;joy.oy=joy.y=e.clientY;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(joy.on&&e.pointerId===joy.id){joy.x=e.clientX;joy.y=e.clientY}});
const jend=e=>{if(e.pointerId===joy.id)joy.on=false};
cv.addEventListener('pointerup',jend);cv.addEventListener('pointercancel',jend);cv.addEventListener('lostpointercapture',jend);
addEventListener('pointerup',jend);addEventListener('pointercancel',jend);
function resetInput(){joy.on=false;joy.id=null;for(const k in keys)keys[k]=false;try{ATK.k=false;ATK.ids.clear();atkSet()}catch(e){}}
addEventListener('blur',resetInput);
let ptab='st';
function statsPanel(){const pc=v=>(v>=0?'+':'')+Math.round(v*100)+'%',o=CS(),L=charLvl(cls),x0=xpFor(L),x1=xpFor(L+1),xp=o.xp||0,pr=Math.max(0,Math.min(1,(xp-x0)/Math.max(1,x1-x0))),ap=atPts(cls);
 const rows=[['❤','Vida',`${Math.ceil(p.hp)} / ${Math.round(p.maxHp)}`,'#ff6b7a'],['⚔','Dano',pc(p.dmg-1),'#ffb84a'],['🛡','Defesa',Math.round(p.armor*100)+'%','#8fc6ff'],['✦','Crítico',`${Math.round(p.crit*100)}% · x${(p.critMul||2).toFixed(1)}`,'#ffd76b'],['⏱','Vel. ataque',pc(1/p.cd-1),'#b6f07a'],['➤','Movimento',Math.round(p.spd),'#7ae0d0'],['✚','Regeneração',(+p.regen).toFixed(1)+'/s','#7aff9a'],['♥','Roubo de vida',Math.round(p.ls*100)+'%','#ff7ab0']];
 if(p.area>1.001)rows.push(['◎','Área',pc(p.area-1),'#c9a0ff']);if(p.proj>0)rows.push(['⇶','Projéteis','+'+p.proj,'#c9a0ff']);
 let h='';
 const head=`<div class="psh"><div class="psl"><b>${L}</b><small>NÍVEL</small></div><div class="psm"><div class="psn">${NAMES[cls]}<span>${kills} abates · ${runCoins} 🪙</span></div><div class="psx"><i style="width:${(pr*100).toFixed(1)}%"></i><em>${Math.round(xp-x0)} / ${x1-x0} XP</em></div></div></div>`;
 if(ptab==='st')h=head+(ap?`<button class="psap" id="psap">⭐ Você tem ${ap} ponto${ap>1?'s':''} de atributo — distribuir</button>`:'')+`<div class="psr">${rows.map(r=>`<div style="--c:${r[3]}"><i>${r[0]}</i><span>${r[1]}</span><b>${r[2]}</b></div>`).join('')}</div>`;
 else if(ptab==='ab'){const so=skO(),SL=SKL[cls],cl=L;
  const slots=[0,1,2].map(i=>{const id=so.eq[i],d=id&&skDef(id);return`<div class="pss${d?'':' em'}"><kbd>${'QER'[i]}</kbd>${d?`<i>${d[2]}</i><b>${d[1]}</b><small>${d[4]}s de recarga</small>`:`<i>＋</i><b>Vazio</b><small>equipe uma abaixo</small>`}</div>`}).join('');
  const list=SL.map(sk=>{const own=so.own.includes(sk[0]),slot=so.eq.indexOf(sk[0]);let tag;
   if(own)tag=slot>=0?`<button class="pk on" data-pk="un" data-k="${sk[0]}">Tecla ${'QER'[slot]} ✓</button>`:`<button class="pk" data-pk="eq" data-k="${sk[0]}">Equipar</button>`;
   else if(cl<sk[6])tag=`<span class="plk">🔒 Nível ${sk[6]}</span>`;else tag=`<span class="plk ok">🪙 ${sk[5]} no Mestre Orin</span>`;
   return`<div class="psk${own?'':' lk'}"><i>${sk[2]}</i><div><b>${sk[1]}</b><small>${sk[3]} · ${sk[4]}s</small></div>${tag}</div>`}).join('');
  h=`<div class="pssl">${slots}</div><div class="psk-l">${list}</div><p class="pshint">📜 Novas habilidades são <b>liberadas pelo nível</b> e compradas com o <b>Mestre Orin</b> (Mestre das Classes) no reino. Toque em Equipar pra pôr no Q, E ou R.</p>`}
 else{const tot=Object.values(DLOG).reduce((a,b)=>a+b,0)||1,ks=Object.keys(DLOG).sort((a,b)=>DLOG[b]-DLOG[a]),nm=k=>AB[k]?AB[k].n:k==='brasas'?'Brasas':k==='outros'?'Outros':k;h=`<div class="dl">${ks.map(k=>`<div><span>${nm(k)}</span><i style="width:${Math.round(DLOG[k]/tot*100)}%"></i><b>${Math.round(DLOG[k]/tot*100)}%</b></div>`).join('')||'<p>Nenhum dano ainda.</p>'}</div><p class="dps">Dano por segundo: <b>${Math.round(tot/Math.max(1,DLOGT))}</b></p><button class="pcopy" id="pcopy">Copiar registro pra mandar pro Claude</button>`}
 $('pstats').innerHTML=h;{const ap=$('psap');if(ap)ap.onclick=()=>atOpen();$('pstats').querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{const so=skO(),k=b.dataset.k;if(b.dataset.pk==='un'){const i=so.eq.indexOf(k);if(i>=0)so.eq[i]=null}else{let i=so.eq.indexOf(null);if(i<0)i=2;so.eq[i]=k}save();try{skHud()}catch(e){}statsPanel()})}document.querySelectorAll('.ptabs button').forEach(b=>b.classList.toggle('on',b.dataset.p===ptab));const cp=$('pcopy');if(cp)cp.onclick=()=>{const txt=dlogText();(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>{cp.textContent='Copiado! Cola no chat'},()=>{cp.textContent='Não deu pra copiar';const ta=document.createElement('textarea');ta.value=txt;ta.style.cssText='width:100%;height:120px;font-size:11px';cp.after(ta);ta.select()})}}
function dlogText(){const r=v=>Math.round(v);return JSON.stringify({classe:p.cls,mundo:world,fase:phase,modo:mode,nivel:p.lvl,tempo_s:r(DLOGT),abates:kills,dano_total:r(Object.values(DLOG).reduce((a,b)=>a+b,0)),dano_por_poder:Object.fromEntries(Object.entries(DLOG).map(([k,v])=>[k,r(v)])),poderes:p.ab,cartas:p.taken,evolucoes:p.evo,atributos:{vida:r(p.maxHp),dano:+p.dmg.toFixed(2),recarga:+p.cd.toFixed(2),area:+p.area.toFixed(2),crit:+p.crit.toFixed(2),critMul:p.critMul,proj:p.proj,armadura:+p.armor.toFixed(2)},itens:SLOTS.map(sl=>{const it=CS().inv.find(i=>i.u===CS().eq[sl]);return it?{slot:sl,cor:it.c,nivel:it.lv||1,mais:it.p}:null}),nivel_inimigos:baseLv(),vida_inimigo_base:r(Math.pow(1.24,epi()-1))})}
document.querySelectorAll('.ptabs button').forEach(b=>b.onclick=()=>{ptab=b.dataset.p;statsPanel()});
let MENU=false;function togglePause(){if(st==='pause'){st='play';MENU=false;show(null)}else if(st==='play'){MENU=!$('pause').classList.contains('show');if(MENU){saveRun();statsPanel();show('pause')}else show(null)}try{skHud()}catch(e){}}
setInterval(()=>{try{if(st==='play'&&$('pause').classList.contains('show')&&p&&ptab==='st')statsPanel()}catch(e){}},700);
$('pbtn').onclick=togglePause;$('resume').onclick=togglePause;
$('quit').onclick=()=>{st='play';gameOver()};
$('lobby').onclick=()=>{clearRun();p=null;st='menu';$('hud').style.display='none';E=[];P=[];EP=[];G=[];show('menu');buildMenu()};
$('next').onclick=nextPhase;$('again').onclick=startRun;$('tomenu').onclick=toMenu;$('tomenu2').onclick=toMenu;
document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();if(st==='play')saveRun();else if(st==='levelup'||st==='pause')saveRun()}});
addEventListener('pagehide',()=>{if(st==='play'||st==='levelup'||st==='pause')saveRun()});
$('cont').onclick=continueRun;

/* ---------- update ---------- */
function update(dt){T+=dt;
 let mx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),my=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
 if(joy.on){const dx=joy.x-joy.ox,dy=joy.y-joy.oy,d=Math.hypot(dx,dy);if(d>6){const k=Math.min(1,d/50);mx=dx/d*k;my=dy/d*k}}
 const ml=Math.hypot(mx,my);if(ml>1){mx/=ml;my/=ml}
 p.moving=ml>.05;if(p.moving){p.fa=Math.atan2(my,mx);if(Math.abs(mx)>.1)p.face=mx<0?-1:1}
 moveP(mx*p.spd*dt,my*p.spd*dt);
 p.dashCd-=dt;skTick(dt);if(p.dashT>0){p.dashT-=dt;if(GHOST.length<12)GHOST.push({x:p.x,y:p.y,t:.3,d:p.ldir!=null?p.ldir:2});moveP(Math.cos(p.dashA)*p.spd*3.4*dt,Math.sin(p.dashA)*p.spd*3.4*dt);if(PT.length<450)PT.push({x:p.x,y:p.y,vx:0,vy:0,t:.25,m:.25,c:'#f5b83d',s:5})}
 p.hp=Math.min(p.maxHp,p.hp+p.regen*dt);p.hurt-=dt;
 p.atkT=(p.atkT||0)-dt;const BK=subAb(p.cls)||BASE[p.cls][4];for(const k in p.ab){if(!FIRE[k]||!p.ab[k])continue;p.t[k]-=dt;if(k===BK&&!ATK.on){if(p.t[k]<0)p.t[k]=0;continue}if(p.t[k]<=0){DSRC=k;const n0=P.length,z0=ZN.length,m0=PEND.length,mi0=MIN.length;p.t[k]=FIRE[k](p.ab[k]);if(p.echo&&R()<.08*p.echo)p.t[k]*=.15;for(let i=n0;i<P.length;i++)P[i].src=k;for(let i=z0;i<ZN.length;i++)ZN[i].src=k;for(let i=m0;i<PEND.length;i++)PEND[i].src=k;for(let i=mi0;i<MIN.length;i++)MIN[i].src=k;DSRC='';if(k===(subAb(p.cls)||BASE[p.cls][4])&&p.t[k]>.25){const tg=nearest(p.x,p.y,600);if(tg){p.lookA=Math.atan2(tg.y-p.y,tg.x-p.x);p.atkT=.45}}}}
 if(p.spin>0){p.spin-=dt;p.spinTick-=dt;if(p.spinTick<=0){p.spinTick=.2;const L=p.ab.redemoinho,Rr=(85+8*L)*p.area;for(const e of E)if(!e.dead&&dist(e,p)<Rr+e.r)hit(e,8+4*L,3)}}
 for(const k in ORBIT){if(!p.ab[k])continue;DSRC=k;const o=ORBIT[k],L=p.ab[k],n=orbN(k);for(let i=0;i<n;i++){const[ox,oy]=orbPos(k,i,n);for(const e of E)if(!e.dead&&e.orbCd<=0&&Math.hypot(e.x-ox,e.y-oy)<e.r+10){hit(e,o.d(L)*(p.evo[k]?o.ed:1),3);e.orbCd=.35}}}
 if(p.ab.aura){DSRC='aura';p.auraT=(p.auraT||0)-dt;if(p.auraT<=0){p.auraT=.5;const L=p.ab.aura,ev=p.evo.aura,Rr=(90+10*L)*p.area*(ev?1.5:1);for(const e of E)if(!e.dead&&dist(e,p)<Rr+e.r)hit(e,(5+3*L)*(ev?2:1))}}
 for(const z of ZN){DSRC=z.src||'';z.t-=dt;if(z.k==='trap'){for(const e of E)if(!e.dead&&Math.hypot(e.x-z.x,e.y-z.y)<e.r+16){for(const o of E)if(!o.dead&&Math.hypot(o.x-z.x,o.y-z.y)<z.R+o.r)o.stun=1;explode(z.x,z.y,z.R,z.dmg,'#d9a066');z.t=0;break}}else{z.tk-=dt;if(z.tk<=0){z.tk=z.tick;for(const e of E)if(!e.dead&&Math.hypot(e.x-z.x,e.y-z.y)<z.R+e.r){if(z.k==='curse')e.slow=.6;hit(e,z.dmg)}}}}
 for(const m of MIN){DSRC=m.src||'invocar';m.t-=dt;m.cd-=dt;const t=nearest(m.x,m.y,360);let tx=p.x,ty=p.y,near=70;if(t){tx=t.x;ty=t.y;near=t.r+m.r+2}const dx=tx-m.x,dy=ty-m.y,d=Math.hypot(dx,dy)||1;if(d>near){m.x+=dx/d*150*dt;m.y+=dy/d*150*dt;m.f=dx<0?-1:1}else if(t&&m.cd<=0){hit(t,m.dmg,2);m.cd=.6}}
 MIN=MIN.filter(m=>{if(m.t<=0){burst(m.x,m.y,'#9be07a',6);return false}return true});
 ZN=ZN.filter(z=>z.t>0);
 // spawning
 if(clearT<=0){spawnT-=dt;if(spawnT<=0){spawnT=Math.max(.3,.95-.05*phase)*(world===2?.8:1)*(isBoss?2.2:1);const b=1+Math.floor(phase/3);const rm=LV.rooms[LV.cur];if(!EXP||rm.arenaOn)for(let i=0;i<b&&E.filter(e=>!e.idle).length<Math.min(160,(isBoss?8:10)+phase*3)&&(isBoss||rm.k<rm.q);i++){const[x,y]=spawnPos();spawnEnemy(pickType(),x,y,R()<.04+phase*.006,EXP&&rm.arenaOn?Math.max(baseLv()+(rm.dep||0)+1,p.lvl-2):0);rm.k++}}}
 if(isBoss&&!bossSpawned){bossTimer-=dt;if(bossTimer<=0){bossSpawned=true;const a=R()*TAU;const bm=LV.rooms[0];boss=spawnEnemy((mode==='boss'?phase===5:phase!==NPH())?'golem':'lich',bm.x+bm.w/2,bm.y+bm.h*.3);sfx('circle',boss.x,boss.y,7,.9);sfx('aura',boss.x,boss.y-30,5,.9);if(mode==='boss'){boss.hp*=1.5;boss.maxHp=boss.hp}banner(boss.type==='golem'?'Golem de pedra':'Rei Lich',boss.type==='golem'?'Mini chefe':'Chefão');shake=10}}
 if(EXP&&clearT<=0)exploreTick(dt);
 if(!EXP&&!isBoss&&clearT<=0){const m=LV.rooms[LV.cur];if(m.started&&!m.done&&m.k>=m.q&&!E.some(e=>!e.dead)){m.done=true;for(const g of G)g.pull=1;if(LV.cur<LV.rooms.length-1){LV.cors[LV.cur].open=true;banner('Sala limpa!','O portão abriu')}else openPortal()}
  const nx=LV.rooms[LV.cur+1];if(nx&&m.done&&p.y<nx.y+nx.h-30)startRoom(LV.cur+1);
  const cm=LV.rooms[LV.cur];if(LV.cur>0&&!cm.sealed&&p.y<cm.y+cm.h-90){cm.sealed=true;LV.cors[LV.cur-1].open=false}}
 if(portal){portal.t+=dt;const dpo=Math.hypot(p.x-portal.x,p.y-portal.y);if(portal.mineExit&&dpo>90)portal.armed=1;if(dpo<34&&(!portal.mineExit||portal.armed)){clearPhase();return}}
 // enemies
 if(p.stackT>0)p.stackT-=dt;else p.stack=0;DLOGT+=dt;
 for(const e of E){if(e.dead)continue;if(LV.open&&e.idle&&Math.abs(e.x-p.x)+Math.abs(e.y-p.y)>1500)continue;if(e.spT>0)e.spT-=dt;e.moving=Math.abs(e.x-(e.px||e.x))+Math.abs(e.y-(e.py||e.y))>.3;e.px=e.x;e.py=e.y;if(e.burn>0){e.burn-=dt;const bd=e.burnD*dt;DLOG.brasas=(DLOG.brasas||0)+bd;e.hp-=bd;if(R()<dt*6)PT.length<300&&PT.push({x:e.x+(R()-.5)*e.r,y:e.y-e.r,vx:0,vy:-40,t:.4,m:.4,c:'#ff8a3c',s:3});if(e.hp<=0){kill(e);continue}}e.hitCd-=dt;e.flash-=dt;e.orbCd-=dt;e.thorn-=dt;e.slow-=dt;
  const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;
  const ox=e.x,oy=e.y;e.alert=(e.alert||0)-dt;
  if(!e.idle&&!e.boss&&e.hx!=null&&Math.hypot(e.x-e.hx,e.y-e.hy)>700&&d>260){e.idle=true;e.calm=3;e.hp=e.maxHp;e.wx=e.hx;e.wy=e.hy;e.wt=3}if(e.calm>0)e.calm-=dt;
  if(e.stun>0)e.stun-=dt;else if(e.idle&&idleAI(e,d,dt)){}else{if(e.sv==null){e.sv=.82+R()*.36;e.fo=(R()-.5)*1.1;e.ph=R()*TAU}let ux=dx/d,uy=dy/d,sp=e.spd*(e.slow>0?.5:1)*e.sv*(e.boss?1:(.8+.38*Math.max(0,Math.sin(T*2.6+e.ph))));if(!e.boss&&!RNG[e.type]&&d>70){const fa=e.fo*Math.min(1,(d-70)/220)+Math.sin(T*1.3+e.ph)*.18,c=Math.cos(fa),s2=Math.sin(fa);[ux,uy]=[ux*c-uy*s2,ux*s2+uy*c]}if(R()<dt*.25)e.fo=(R()-.5)*1.1;
   if(e.type==='snake'){const w=Math.sin(T*9+e.id)*.9,c=Math.cos(w),s=Math.sin(w);[ux,uy]=[ux*c-uy*s,ux*s+uy*c]}
   if(e.type==='bat'||e.type==='bee'){const w=Math.sin(T*4+e.id)*.7,c=Math.cos(w),s=Math.sin(w);[ux,uy]=[ux*c-uy*s,ux*s+uy*c]}
   if(!e.boss&&!RNG[e.type]&&e.dmg>0){const reach=e.r+p.r+14;if(e.sl==null)e.sl=(e.id*2.399)%TAU;e.ac=(e.ac==null?R()*.8:e.ac)-dt;
    if(e.wu>0){e.wu-=dt;sp=0;e.wa=e.wa+Math.atan2(Math.sin(Math.atan2(dy,dx)-e.wa),Math.cos(Math.atan2(dy,dx)-e.wa))*Math.min(1,dt*2.5);if(e.wu<=0){let da=Math.atan2(dy,dx)-e.wa;da=Math.atan2(Math.sin(da),Math.cos(da));e.kx+=Math.cos(e.wa)*170;e.ky+=Math.sin(e.wa)*170;e.sw=.2;if(d<reach+18&&Math.abs(da)<1.15)hurt(e.dmg);else if(DN.length<80&&d<reach+60)DN.push({x:p.x,y:p.y-40,t:.6,v:'esquivou',c:0});e.ac=1.15+R()*.7}}
    else if(d<reach+4){if(e.ac<=0){e.wu=e.elite?.62:.48;e.wa=Math.atan2(dy,dx);sp=0}else{const sg=(e.id%2?1:-1);ux=-dy/d*sg;uy=dx/d*sg;sp=e.spd*.3}}
    else if(d<240){const tx=p.x+Math.cos(e.sl)*(reach-4),ty=p.y+Math.sin(e.sl)*(reach-4),qx=tx-e.x,qy=ty-e.y,qd=Math.hypot(qx,qy)||1;const w=Math.min(1,(240-d)/140);ux=ux*(1-w)+qx/qd*w;uy=uy*(1-w)+qy/qd*w;const nn=Math.hypot(ux,uy)||1;ux/=nn;uy/=nn;if(qd<6&&d<reach+10){sp=0}}
    if(e.sw>0)e.sw-=dt}
   e.at=(e.at||0)-dt;{const RG=RNG[e.type];if(RG){if(RG.turret)sp=0;else if(d<RG.near){ux=-ux;uy=-uy}else if(d<RG.far){const sg=(e.id%2?1:-1)*(Math.sin(T*.8+(e.ph||0))>0?1:-1);ux=-dy/d*sg;uy=dx/d*sg;sp*=.45}e.atk-=dt;if(e.atk<=0&&d<RG.far+160&&vis(e)){e.atk=RG.cd*(.85+R()*.3);const ld=p.moving?Math.min(90,p.spd*d/RG.sp*.6):0,a=Math.atan2(dy+Math.sin(p.fa)*ld,dx+Math.cos(p.fa)*ld),n=RG.n||1;for(let i=0;i<n;i++)shootE(e.x,e.y-16,a+(i-(n-1)/2)*(RG.turret?.45:.22),RG.sp,RG.k==='arrow'?6:7,e.dmg,RG.k);e.at=.5}}}
   if(e.boss){bossAI(e,dt,dx,dy);if(e.wind>0||e.tele>0||e.chg>0){e.wind-=dt;sp=0}}
   e.x+=ux*sp*dt;e.y+=uy*sp*dt}
  e.x+=e.kx*dt;e.y+=e.ky*dt;e.kx*=.86;e.ky*=.86;
  if(d<e.r+p.r&&e.dmg>0){if(e.boss&&e.hitCd<=0){hurt(e.dmg);e.hitCd=.7}if(p.ab.espinhos&&e.thorn<=0){DSRC='espinhos';hit(e,(6+6*p.ab.espinhos)*(p.evo.espinhos?3:1));e.thorn=.4}}
  if(EXP){if(!walk(e.x,e.y,e.r)){if(walk(e.x,oy,e.r))e.y=oy;else if(walk(ox,e.y,e.r))e.x=ox;else if(walk(ox,oy,e.r)){e.x=ox;e.y=oy}}}else{const m=LV.rooms[LV.cur];e.x=clamp(e.x,m.x+e.r,m.x+m.w-e.r);e.y=clamp(e.y,m.y+e.r+6,m.y+m.h-e.r*.6)}}
 for(let i=0;i<E.length;i++){const a=E[i];if(a.dead)continue;if(LV.open&&Math.abs(a.x-p.x)+Math.abs(a.y-p.y)>1100)continue;for(let j=i+1;j<E.length;j++){const b=E[j];if(b.dead)continue;const dx=b.x-a.x,dy=b.y-a.y,rr=a.r+b.r;if(Math.abs(dx)>rr||Math.abs(dy)>rr)continue;const d=Math.hypot(dx,dy)||.01;if(d<rr){const o=(rr-d)/2,nx=dx/d*o,ny=dy/d*o;if(a.boss){b.x+=nx*2;b.y+=ny*2}else if(b.boss){a.x-=nx*2;a.y-=ny*2}else{a.x-=nx;a.y-=ny;b.x+=nx;b.y+=ny}}}}
 E=E.filter(e=>!e.dead);
 // projectiles
 for(const o of P){DSRC=o.src||'';o.age+=dt;o.life-=dt;
  if(o.k==='axe'){if(!o.back&&o.age>.45){o.back=true;o.hit.clear()}if(o.back){const a=Math.atan2(p.y-o.y,p.x-o.x);o.vx=Math.cos(a)*460;o.vy=Math.sin(a)*460;if(Math.hypot(p.x-o.x,p.y-o.y)<20)o.life=0}}
  o.x+=o.vx*dt;o.y+=o.vy*dt;if(EXP&&!walk(o.x,o.y,0,1)){o.life=0;if(o.k!=='fire')burst(o.x,o.y,'#9a8f84',3)}
  for(const e of E){if(e.dead||o.hit.has(e)||o.life<=0)continue;if(Math.hypot(e.x-o.x,e.y-o.y)<e.r+o.r){if(o.k==='fire'){explode(o.x,o.y,o.R,o.dmg);o.life=0;o.done=1;break}hit(e,o.dmg,o.k==='mis'?2:4);if(o.k==='mis')VFX.push({k:'pop',x:o.x,y:o.y,t:.3,m:.3,rgb:'170,130,255',a:R2()*6});if(o.slow)e.slow=2;if(o.poison){e.burn=3;e.burnD=o.poison}if(o.heal)p.hp=Math.min(p.maxHp,p.hp+o.heal);o.hit.add(e);o.pierce--;if(o.pierce<0)o.life=0}}
  if(o.life<=0&&o.k==='fire'&&!o.done){o.done=1;explode(o.x,o.y,o.R,o.dmg)}}
 P=P.filter(o=>o.life>0);
 for(const o of EP){o.t-=dt;o.x+=o.vx*dt;o.y+=o.vy*dt;if(EXP&&!walk(o.x,o.y,0,1))o.t=0;if(Math.hypot(o.x-p.x,o.y-p.y)<o.r+p.r-2){hurt(o.dmg);o.t=0}}
 EP=EP.filter(o=>o.t>0);
 for(const w of WARN){w.t-=dt;if(w.f){w.x=w.f.x;w.y=w.f.y;if(w.f.dead)w.t=-1}if(w.t<=0&&w.t>-1){if(Math.hypot(p.x-w.x,p.y-w.y)<w.R+p.r)hurt(w.dmg);FX.push({k:'ring',x:w.x,y:w.y,R:w.R,t:.3,m:.3,c:'#ff5a4a',fill:true});if(w.R>90){for(let i=0;i<7;i++){const an=i/7*TAU;sfx('rock',w.x+Math.cos(an)*w.R*.6,w.y+Math.sin(an)*w.R*.5,2.6,.6)}sfx('rock',w.x,w.y-8,3.2,.6)}else sfx('rock',w.x,w.y-8,Math.min(3.4,w.R/17),.6);burst(w.x,w.y,'#9a8f84',12);if(w.sh)for(let i=0;i<w.sh;i++)shootE(w.x,w.y,i/w.sh*TAU+R(),190,7,9,'shard');if(w.sw)for(let i=0;i<w.sw;i++)SW.push({x:w.x,y:w.y,r:20,dl:i*.4,hit:0});shake=Math.min(12,shake+5)}}
 WARN=WARN.filter(w=>w.t>0);
 for(const s2 of SW){if(s2.dl>0){s2.dl-=dt;continue}s2.r+=230*dt;if(!s2.hit&&p.dashT<=0&&Math.abs(Math.hypot(p.x-s2.x,p.y-s2.y)-s2.r)<16){hurt(18);s2.hit=1}}SW=SW.filter(s2=>s2.r<620);
 for(const b of BOUL)b.t-=dt;BOUL=BOUL.filter(b=>b.t>0);
 for(const m of PEND){m.t-=dt;if(m.t<=0){DSRC=m.src||'';explode(m.x,m.y,m.R,m.dmg,m.holy?'#fff3a0':'#ff7b2a');shake=Math.min(12,shake+3)}}
 PEND=PEND.filter(m=>m.t>0);
 // gems
 for(const g of G){const dx=p.x-g.x,dy=p.y-g.y,d=Math.hypot(dx,dy);if(d<p.magnet||g.pull){g.pull=1;const s=Math.min(d,(560)*dt);g.x+=dx/(d||1)*s;g.y+=dy/(d||1)*s}
  if(d<p.r+8){g.got=1;if(g.k==='item'){addItem(g.it);DN.push({x:p.x,y:p.y-30,t:1.6,v:INAME[cls][g.it.s]+' '+COLS[g.it.c][0]+'!',c:1});burst(p.x,p.y,COLS[g.it.c][1],14)}else if(g.k==='chest'){chestN++;runCoins+=15;CS().coins+=15;if(R()<.4)addItem(mkItem(SLOTS[R()*3|0],rollCol(1)));burst(p.x,p.y,'#f5b83d',16)}else if(g.k==='heal'){p.hp=Math.min(p.maxHp,p.hp+g.v);DN.push({x:p.x,y:p.y-24,t:.8,v:'+'+g.v,c:0,h:1})}else if(g.k==='ore'||g.k==='gem'){matO()[g.k]++;qadd(g.k);DN.push({x:p.x,y:p.y-30,t:.9,v:g.k==='gem'?'+1 cristal':'+1 minério',c:g.k==='gem'?1:0})}else if(g.k==='xp'){gainXP(g.v*p.xpMul)}else{const v=Math.floor(g.v*(p.coinMul||1)+R());runCoins+=v;CS().coins+=v}}}
 G=G.filter(g=>!g.got);
 if(G.length>350)G.splice(0,G.length-350);

 for(const f of FX)f.t-=dt;FX=FX.filter(f=>f.t>0);vfxTick(dt);
 for(const q of PT){q.t-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=.92;q.vy*=.92}PT=PT.filter(q=>q.t>0);
 for(const n of DN){n.t-=dt;n.y-=30*dt}DN=DN.filter(n=>n.t>0);
 shake*=.88;
 if(pendLv>0&&st==='play')openLevel()}

function bossAI(e,dt,dx,dy){const half=e.hp<e.maxHp/2;
 if(e.type==='golem'){const m=LV.rooms[LV.cur];
  if(e.tele>0){e.tele-=dt;if(e.tele>.35)e.chgA=Math.atan2(dy,dx);if(e.tele<=0){e.chg=half?.75:.6;e.chgHit=0}return}
  if(e.chg>0){e.chg-=dt;const sp=half?660:540,nx=e.x+Math.cos(e.chgA)*sp*dt,ny=e.y+Math.sin(e.chgA)*sp*dt;if(R()<.5)burst(e.x,e.y,'#9a8f84',1);
   if(!e.chgHit&&Math.hypot(p.x-e.x,p.y-e.y)<e.r+p.r+8){hurt(26);e.chgHit=1}
   if(nx<m.x+e.r||nx>m.x+m.w-e.r||ny<m.y+e.r+6||ny>m.y+m.h-e.r*.6){e.chg=0;shake=Math.min(14,shake+8);sfx('rock',e.x,e.y-10,3,.6);for(let i=0;i<(half?10:6);i++)shootE(e.x,e.y,i/(half?10:6)*TAU,170,7,9,'shard')}else{e.x=nx;e.y=ny}return}
  e.atk-=dt;if(e.atk<=0&&e.wind<=0){e.atk=half?2.3:3;e.wind=e.windM=.55;const n=half?2:1;for(let i=0;i<n;i++){const tx=p.x+(i?(R()-.5)*160:0),ty=p.y+(i?(R()-.5)*160:0),fl=half?.95:1.15;BOUL.push({x0:e.x,y0:e.y-50,x1:tx,y1:ty,t:fl+.25,m:fl+.25,d:.25});WARN.push({x:tx,y:ty,R:70,t:fl+.25,m:fl+.25,dmg:22,sh:half?10:6})}}
  e.atk2-=dt;if(e.atk2<=0&&e.wind<=0){e.atk2=7.5;e.wind=e.windM=1.1;WARN.push({x:e.x,y:e.y,R:170,t:1.1,m:1.1,dmg:28,f:e,sw:half?2:1})}
  e.atk3-=dt;if(e.atk3<=0&&e.wind<=0){e.atk3=half?7:9;e.tele=.9;e.chgA=Math.atan2(dy,dx)}
  if(half){e.atk4=(e.atk4??3)-dt;if(e.atk4<=0){e.atk4=9;for(let i=0;i<6;i++){const a=R()*TAU,r=40+R()*200;WARN.push({x:clamp(p.x+Math.cos(a)*r,m.x+30,m.x+m.w-30),y:clamp(p.y+Math.sin(a)*r,m.y+40,m.y+m.h-30),R:55,t:1.1+i*.12,m:1.1+i*.12,dmg:16,fall:1})}}}}
 else{e.atk-=dt;if(e.atk<=0){e.atk=half?2:2.8;const n=half?18:12;for(let i=0;i<n;i++)shootE(e.x,e.y-20,i/n*TAU+T,170,9,10,'skull')}
  e.atk2-=dt;if(e.atk2<=0){e.atk2=7;for(let i=0;i<5;i++){const a=i/5*TAU,x2=e.x+Math.cos(a)*70,y2=e.y+Math.sin(a)*70;spawnEnemy('esq',x2,y2,false);sfx('circle',x2,y2,2.4,.6);sfx('flamg',x2,y2-14,1.6,.5)}}
  e.atk3-=dt;if(e.atk3<=0){e.atk3=4;const a=Math.atan2(dy,dx);for(let i=-1;i<=1;i++)shootE(e.x,e.y-20,a+i*.2,250,9,12,'skull')}}}

/* ---------- sprites ---------- */
function shadow(r){X.fillStyle='rgba(0,0,0,.38)';X.beginPath();X.ellipse(0,r*.95,r*.95,r*.36,0,0,TAU);X.fill()}
function drawMage(f,mov,t){const b=mov?Math.sin(t*14)*1.6:Math.sin(t*3)*.8;X.save();X.scale(f,1);shadow(14);
 X.strokeStyle='#7a5230';X.lineWidth=3;X.beginPath();X.moveTo(10,6+b);X.lineTo(13,-28+b);X.stroke();
 X.fillStyle='rgba(143,243,255,.25)';circ(13,-31+b,9);X.fillStyle='#8ff3ff';circ(13,-31+b,4.5);
 X.fillStyle='#5b3a9e';X.beginPath();X.moveTo(-12,13);X.lineTo(12,13);X.lineTo(7,-7+b);X.lineTo(-7,-7+b);X.closePath();X.fill();
 X.fillStyle='#43297a';X.fillRect(-12,10,24,3);X.fillStyle='#f5b83d';X.fillRect(-7,1+b,14,3);
 X.fillStyle='#f1c9a0';circ(9,1+b,3);circ(0,-12+b,6.5);X.fillStyle='#e8e2d8';X.beginPath();X.moveTo(-4,-9+b);X.lineTo(6,-9+b);X.lineTo(2,-1+b);X.closePath();X.fill();
 X.fillStyle='#2a1a10';circ(3,-13+b,1.2);
 X.fillStyle='#3f2775';X.beginPath();X.ellipse(0,-16+b,11,3.6,0,0,TAU);X.fill();X.beginPath();X.moveTo(-7,-17+b);X.lineTo(-1,-37+b);X.lineTo(7,-17+b);X.closePath();X.fill();
 X.fillStyle='#f5b83d';circ(1,-26+b,1.8);X.restore()}
function drawWarrior(f,mov,t){const b=mov?Math.sin(t*14)*1.6:0,st=mov?Math.sin(t*14)*3:0;X.save();X.scale(f,1);shadow(15);
 X.fillStyle='#8f1d25';X.beginPath();X.moveTo(-8,-6+b);X.lineTo(6,-6+b);X.lineTo(4-st*.4,14);X.lineTo(-14-st*.4,13);X.closePath();X.fill();
 X.fillStyle='#2b2421';X.fillRect(-7,8+st*.5,5,6);X.fillRect(2,8-st*.5,5,6);
 X.fillStyle='#8d99a6';X.beginPath();X.roundRect(-9,-8+b,18,18,5);X.fill();X.fillStyle='#c9d2db';X.fillRect(-5,-5+b,9,4);X.fillStyle='#5a3a22';X.fillRect(-9,5+b,18,3);
 X.fillStyle='#6b4423';circ(-10,1+b,6.5);X.strokeStyle='#f5b83d';X.lineWidth=1.6;X.beginPath();X.arc(-10,1+b,6.5,0,TAU);X.stroke();
 X.fillStyle='#e6edf3';X.fillRect(10,-27+b,3.5,25);X.fillStyle='#f5b83d';X.fillRect(6,-3+b,11,3);X.fillStyle='#5a3a22';X.fillRect(10.2,0+b,3,6);
 X.fillStyle='#aab4bf';circ(0,-14+b,7.5);X.fillStyle='#1a1d22';X.fillRect(0,-15.5+b,7.5,2.4);X.fillStyle='#c0262f';X.beginPath();X.moveTo(-3,-21+b);X.quadraticCurveTo(-9,-27+b,-13,-20+b);X.lineTo(-4,-18+b);X.fill();
 X.restore()}
function drawAssassin(f,mov,t){const b=mov?Math.sin(t*16)*1.6:Math.sin(t*3)*.6,st=mov?Math.sin(t*16)*3:0;X.save();X.scale(f,1);shadow(13);
 X.fillStyle='#c2364a';X.beginPath();X.moveTo(-3,-9+b);X.quadraticCurveTo(-12,-8+b,-18-st,-3+Math.sin(t*9)*2);X.lineTo(-16-st,0);X.quadraticCurveTo(-10,-5+b,-2,-6+b);X.fill();
 X.fillStyle='#1b1c2a';X.fillRect(-6,8+st*.5,4,6);X.fillRect(2,8-st*.5,4,6);
 X.fillStyle='#24263a';X.beginPath();X.moveTo(-10,12);X.lineTo(10,12);X.lineTo(7,-7+b);X.lineTo(-7,-7+b);X.closePath();X.fill();
 X.fillStyle='#3a3d5c';X.fillRect(-6,-5+b,12,10);X.fillStyle='#5a3a22';X.fillRect(-7,3+b,14,2.5);
 X.fillStyle='#d9e0e8';X.beginPath();X.moveTo(9,1+b);X.lineTo(17,-6+b);X.lineTo(11,3+b);X.fill();X.beginPath();X.moveTo(-9,3+b);X.lineTo(-15,-3+b);X.lineTo(-10,5+b);X.fill();
 X.fillStyle='#24263a';X.beginPath();X.arc(0,-13+b,8,0,TAU);X.fill();X.beginPath();X.moveTo(-6,-18+b);X.lineTo(-5,-25+b);X.lineTo(3,-19+b);X.fill();
 X.fillStyle='#0d0d14';X.beginPath();X.ellipse(2.5,-12+b,4.5,3.5,0,0,TAU);X.fill();X.fillStyle='#ff4d6d';circ(1.5,-12.5+b,1.1);circ(4.5,-12.5+b,1.1);X.restore()}
function drawArcher(f,mov,t){const b=mov?Math.sin(t*14)*1.6:0,st=mov?Math.sin(t*14)*3:0;X.save();X.scale(f,1);shadow(14);
 X.fillStyle='#6b4423';X.save();X.translate(-7,-4+b);X.rotate(-.35);X.fillRect(-3,-12,6,16);X.fillStyle='#c2364a';X.fillRect(-3,-15,2,4);X.fillRect(1,-16,2,5);X.restore();
 X.fillStyle='#2f5a2b';X.beginPath();X.moveTo(-10,12);X.lineTo(9,12);X.lineTo(7,-7+b);X.lineTo(-7,-7+b);X.closePath();X.fill();
 X.fillStyle='#3a2a20';X.fillRect(-6,9+st*.5,4,5);X.fillRect(2,9-st*.5,4,5);
 X.fillStyle='#7a5230';X.fillRect(-6,-5+b,12,11);X.fillStyle='#4a2f1c';X.fillRect(-6,2+b,12,2.5);
 X.fillStyle='#f1c9a0';circ(0,-12+b,6.3);X.fillStyle='#2a1a10';circ(3,-12.5+b,1.1);
 X.fillStyle='#3f7d3a';X.beginPath();X.arc(0,-13+b,7.5,Math.PI*.95,Math.PI*2.05);X.fill();X.beginPath();X.moveTo(-6,-16+b);X.lineTo(-13,-10+b);X.lineTo(-5,-11+b);X.fill();
 X.strokeStyle='#8a5a2e';X.lineWidth=2.5;X.beginPath();X.arc(8,-1+b,12,-1.25,1.25);X.stroke();X.strokeStyle='#eee';X.lineWidth=.8;X.beginPath();X.moveTo(11.7,-12.4+b);X.lineTo(11.7,10.4+b);X.stroke();X.restore()}
function drawHealer(f,mov,t){const b=mov?Math.sin(t*14)*1.6:Math.sin(t*3)*.8;X.save();X.scale(f,1);shadow(14);
 X.strokeStyle='#d9a066';X.lineWidth=3;X.beginPath();X.moveTo(11,8+b);X.lineTo(12,-26+b);X.stroke();X.fillStyle='rgba(255,224,138,.35)';circ(12,-29+b,9);X.fillStyle='#ffe08a';circ(12,-29+b,4.5);X.strokeStyle='#ffe08a';X.lineWidth=1.5;for(let i=0;i<6;i++){const a=i/6*TAU+t;X.beginPath();X.moveTo(12+Math.cos(a)*6,-29+b+Math.sin(a)*6);X.lineTo(12+Math.cos(a)*9,-29+b+Math.sin(a)*9);X.stroke()}
 X.fillStyle='#efe9dc';X.beginPath();X.moveTo(-12,13);X.lineTo(12,13);X.lineTo(7,-7+b);X.lineTo(-7,-7+b);X.closePath();X.fill();
 X.fillStyle='#f5b83d';X.fillRect(-12,10,24,3);X.fillStyle='#4fb3ff';X.fillRect(-7,0+b,14,3);X.fillRect(-1.5,-6+b,3,8);
 X.fillStyle='#f1c9a0';circ(9,2+b,3);circ(0,-12+b,6.5);X.fillStyle='#8a5a2e';X.beginPath();X.arc(0,-13+b,7,Math.PI,TAU);X.fill();X.fillRect(-7,-13+b,3,7);
 X.fillStyle='#2a1a10';circ(3,-12+b,1.1);X.strokeStyle='#f5b83d';X.lineWidth=2;X.beginPath();X.ellipse(0,-23+b,7,2.4,0,0,TAU);X.stroke();X.restore()}
function drawNecro(f,mov,t){const b=mov?Math.sin(t*14)*1.6:Math.sin(t*3)*.8;X.save();X.scale(f,1);shadow(14);
 X.strokeStyle='#3a2a20';X.lineWidth=3;X.beginPath();X.moveTo(11,8+b);X.lineTo(12,-26+b);X.stroke();X.fillStyle='rgba(155,224,122,.35)';circ(12,-30+b,9);X.fillStyle='#e9e3cf';circ(12,-30+b,5);X.fillStyle='#1a1210';circ(10.5,-30.5+b,1.2);circ(13.5,-30.5+b,1.2);
 X.fillStyle='#1f2a22';X.beginPath();X.moveTo(-12,13);X.lineTo(12,13);X.lineTo(7,-7+b);X.lineTo(-7,-7+b);X.closePath();X.fill();X.fillStyle='#4a7a3a';X.fillRect(-12,10,24,3);X.fillStyle='#2e3d31';X.fillRect(-6,-4+b,12,9);
 X.fillStyle='#d8d0c0';circ(0,-12+b,6.3);X.fillStyle='#111';circ(-2,-12.5+b,1.8);circ(2.5,-12.5+b,1.8);X.fillStyle='#9be07a';circ(-2,-12.5+b,.9);circ(2.5,-12.5+b,.9);
 X.fillStyle='#16201a';X.beginPath();X.arc(0,-13+b,8,Math.PI*1.02,Math.PI*1.98);X.lineTo(4,-22+b);X.closePath();X.fill();X.beginPath();X.moveTo(-8,-13+b);X.lineTo(-9,-4+b);X.lineTo(-5,-9+b);X.fill();X.restore()}
const SPR0={necromante:drawNecro,mago:drawMage,guerreiro:drawWarrior,assassino:drawAssassin,arqueiro:drawArcher,curandeiro:drawHealer};
const SPR={};for(const c in SPR0)SPR[c]=(f,mov,t)=>{X.save();X.translate(0,13);const ok=drawHero(c,2,false,0,.72);X.restore();if(!ok)SPR0[c](f,mov,t)};
function drawSkel(e,hood){const b=Math.sin(T*10+e.id)*1.2;shadow(e.r);const s=e.r/12;X.save();X.scale(s,s);
 X.strokeStyle='#cfc6ad';X.lineWidth=2.2;X.beginPath();X.moveTo(-3,6);X.lineTo(-5,13);X.moveTo(3,6);X.lineTo(5,13);X.moveTo(-5,-2+b);X.lineTo(-10,5+b);X.moveTo(5,-2+b);X.lineTo(10,4+b);X.stroke();
 X.fillStyle='#d8d0b8';X.fillRect(-4,-4+b,8,11);X.fillStyle='#3a3028';X.fillRect(-4,-1+b,8,1.3);X.fillRect(-4,2+b,8,1.3);
 if(hood){X.fillStyle='#8c1c2b';X.beginPath();X.moveTo(-9,-4+b);X.lineTo(0,-22+b);X.lineTo(9,-4+b);X.closePath();X.fill();X.strokeStyle='#7a5230';X.lineWidth=2;X.beginPath();X.arc(10,0+b,9,-1.2,1.2);X.stroke();X.strokeStyle='#ddd';X.lineWidth=.8;X.beginPath();X.moveTo(13.3,-8.4+b);X.lineTo(13.3,8.4+b);X.stroke()}
 X.fillStyle='#ece6d2';circ(0,-10+b,7);X.fillRect(-4,-6+b,8,4);X.fillStyle='#1a1210';circ(-2.6,-10+b,2);circ(2.6,-10+b,2);X.fillStyle='#ff4d4d';circ(-2.6,-10+b,.8);circ(2.6,-10+b,.8);X.restore()}
function drawBat(e){const fl=Math.sin(T*22+e.id)*6;shadow(e.r*.7);X.save();X.translate(0,-8);X.fillStyle='#3d2b56';
 X.beginPath();X.moveTo(-3,0);X.lineTo(-15,-6+fl);X.lineTo(-11,3);X.lineTo(-7,1);X.closePath();X.fill();X.beginPath();X.moveTo(3,0);X.lineTo(15,-6+fl);X.lineTo(11,3);X.lineTo(7,1);X.closePath();X.fill();
 X.fillStyle='#5a4280';X.beginPath();X.ellipse(0,0,5,6,0,0,TAU);X.fill();X.fillStyle='#ffd23f';circ(-2,-1,1.3);circ(2,-1,1.3);X.restore()}
function drawOgre(e){const s=e.r/20,b=Math.sin(T*6+e.id)*1.5;shadow(e.r);X.save();X.scale(s,s);
 X.strokeStyle='#5a3a22';X.lineWidth=5;X.beginPath();X.moveTo(14,4+b);X.lineTo(24,-14+b);X.stroke();X.fillStyle='#4a2f1c';circ(24,-15+b,6);
 X.fillStyle='#55762f';X.beginPath();X.ellipse(0,0+b,19,18,0,0,TAU);X.fill();X.fillStyle='#86a85a';X.beginPath();X.ellipse(0,5+b,11,9,0,0,TAU);X.fill();
 X.fillStyle='#6b4a2a';X.fillRect(-16,8+b,32,6);
 X.fillStyle='#55762f';circ(0,-15+b,10);X.fillStyle='#111';circ(-4,-17+b,1.8);circ(4,-17+b,1.8);X.fillStyle='#f3ead0';X.beginPath();X.moveTo(-5,-11+b);X.lineTo(-3,-16+b);X.lineTo(-1,-11+b);X.fill();X.beginPath();X.moveTo(5,-11+b);X.lineTo(3,-16+b);X.lineTo(1,-11+b);X.fill();X.restore()}
function drawGolem(e){const b=Math.sin(T*4)*2,s=e.r/40;shadow(e.r);X.save();X.scale(s,s);
 X.fillStyle='#57524d';X.beginPath();X.ellipse(-30,4+b,13,16,.3,0,TAU);X.fill();X.beginPath();X.ellipse(30,4+b,13,16,-.3,0,TAU);X.fill();
 X.fillStyle='#6e6a66';X.beginPath();X.moveTo(-26,-22+b);X.lineTo(26,-24+b);X.lineTo(32,14);X.lineTo(14,32);X.lineTo(-16,32);X.lineTo(-32,12);X.closePath();X.fill();
 X.fillStyle='#837e78';X.beginPath();X.moveTo(-18,-20+b);X.lineTo(10,-22+b);X.lineTo(4,-4+b);X.lineTo(-20,-6+b);X.closePath();X.fill();
 X.strokeStyle='#ff8a2a';X.lineWidth=3;X.shadowColor='#ff8a2a';X.shadowBlur=10;X.beginPath();X.moveTo(-10,0+b);X.lineTo(-2,10+b);X.lineTo(8,6+b);X.lineTo(14,20+b);X.moveTo(-20,14);X.lineTo(-10,22);X.stroke();
 X.fillStyle='#5f5a55';X.beginPath();X.roundRect(-12,-40+b,24,20,6);X.fill();X.fillStyle='#ffb347';X.fillRect(-8,-33+b,5,3);X.fillRect(3,-33+b,5,3);X.shadowBlur=0;X.restore()}
function drawLich(e){const b=Math.sin(T*2.5)*4,s=e.r/38;X.save();X.scale(s,s);X.fillStyle='rgba(0,0,0,.35)';X.beginPath();X.ellipse(0,36,30,10,0,0,TAU);X.fill();
 X.strokeStyle='#3a2a20';X.lineWidth=4;X.beginPath();X.moveTo(26,20+b);X.lineTo(30,-46+b);X.stroke();X.shadowColor='#7dff6a';X.shadowBlur=18;X.fillStyle='#7dff6a';circ(30,-50+b,7);
 X.shadowBlur=0;X.fillStyle='#2a1840';X.beginPath();X.moveTo(-30,30+b);X.quadraticCurveTo(0,40+b,30,30+b);X.lineTo(14,-22+b);X.lineTo(-14,-22+b);X.closePath();X.fill();
 X.fillStyle='#4a2a6e';X.beginPath();X.moveTo(-18,-14+b);X.lineTo(0,-46+b);X.lineTo(18,-14+b);X.closePath();X.fill();
 X.fillStyle='#d8d0c0';circ(0,-24+b,10);X.fillStyle='#111';circ(-4,-25+b,3);circ(4,-25+b,3);X.shadowColor='#7dff6a';X.shadowBlur=10;X.fillStyle='#7dff6a';circ(-4,-25+b,1.6);circ(4,-25+b,1.6);X.shadowBlur=0;
 X.fillStyle='#f5b83d';X.beginPath();X.moveTo(-10,-34+b);X.lineTo(-10,-44+b);X.lineTo(-5,-38+b);X.lineTo(0,-46+b);X.lineTo(5,-38+b);X.lineTo(10,-44+b);X.lineTo(10,-34+b);X.closePath();X.fill();
 X.fillStyle='#7a3ea8';X.fillRect(-14,0+b,28,4);X.restore()}
function drawEnemy(e){X.save();X.translate(e.x,e.y);if(e.type==='ore'){drawOre(e);X.restore();return}if(e.moving&&!e.boss){const ph=T*11+(e.ph||0);X.translate(0,-Math.abs(Math.sin(ph))*2.2);X.rotate(Math.sin(ph)*.05)}
 const sp=e.spT>0?1-e.spT/.45:1;if(sp<1){X.globalAlpha=sp;X.translate(0,(1-sp)*18)}
 const LSC={esq:1,arq:1,garq:1,skmago:1,ogro:1.35,golem:2,lich:1.8},CRE={slime:['c_slime',32,32],snake:['c_snake',32,32],eye:['c_eyeball',32,38],bee:['c_bee',32,32],ghost:['c_ghost',40,46],flor:['c_man_eater_flower',60,76],bat:['bat',32,32]},edir=p?dirOfA(Math.atan2(p.y-e.y,p.x-e.x)):2,fly=e.type==='bat'||e.type==='bee'||e.type==='ghost'||e.type==='eye';
 // shadow
 X.fillStyle='rgba(0,0,0,.32)';X.beginPath();X.ellipse(0,1,e.r*(fly?.7:1),e.r*(fly?.25:.36),0,0,TAU);X.fill();
 // elite / boss aura
 if(e.elite||e.boss){const k=.5+Math.sin(T*5+e.id)*.5,col=e.boss?'229,72,77':'255,170,40';X.save();X.scale(1,.42);X.rotate(T*1.4);X.strokeStyle=`rgba(${col},${.55+k*.3})`;X.lineWidth=3;X.setLineDash([10,7]);X.beginPath();X.arc(0,0,e.r*1.35,0,TAU);X.stroke();X.setLineDash([]);X.restore();
  const g=X.createRadialGradient(0,-e.r*.6,0,0,-e.r*.6,e.r*2);g.addColorStop(0,`rgba(${col},${.16+k*.12})`);g.addColorStop(1,`rgba(${col},0)`);X.fillStyle=g;X.fillRect(-e.r*2,-e.r*2.6,e.r*4,e.r*4);
  if(R()<.25&&PT.length<300)PT.push({x:e.x+(R()-.5)*e.r*1.6,y:e.y-R()*e.r,vx:0,vy:-50,t:.6,m:.6,c:e.boss?'#ff6a5a':'#ffb347',s:3})}
 if(e.stun>0){X.fillStyle='#ffd23f';for(let i=0;i<3;i++){const a=T*5+i*2.1;circ(Math.cos(a)*e.r*.8,-e.r*2-6+Math.sin(a)*3,2.5)}}
 // squash on hit / bob
 const hs=e.flash>0?1+e.flash*1.6:1,bob=fly?Math.sin(T*6+e.id)*3:0;X.translate(0,bob-(fly?8:0));X.scale(hs,2-hs);

 e.hgt=LSC[e.type]?58*LSC[e.type]*(e.elite?1.4:1):CRE[e.type]?CRE[e.type][2]*(e.elite?1.5:1)*1.2:e.r*2.4;
 const drawIt=()=>{if(LSC[e.type]&&lpcReady){const ra=RNG[e.type]&&e.at>0,atk=(e.type==='golem'&&e.wind>0)||ra;drawLPC(e.type,edir,atk,atk?(ra?1-e.at/.5:1-e.wind/(e.windM||1.1)):(e.idle&&!e.moving?0:1+((T*9+e.id)|0)%8),LSC[e.type]*(e.elite?1.4:1));return true}
  if(CRE[e.type]&&LI[CRE[e.type][0]]){const C=CRE[e.type],im=LI[C[0]+(FLW?'_wh':'')]||LI[C[0]];X.imageSmoothingEnabled=false;const fr=((T*8+e.id)|0)%3,s2=(e.elite?1.5:1)*(e.small?.65:1)*(e.type==='flor'?1:1.25),sq=e.type==='slime'?1+Math.sin(T*8+e.id)*.08:1;X.save();X.scale(1/sq,sq);X.drawImage(im,fr*C[1],edir*C[2],C[1],C[2],-C[1]/2*s2,(-C[2]+4)*s2,C[1]*s2,C[2]*s2);X.restore();return true}return false};
 if(e.type==='ghost')X.globalAlpha*=.8;
 if(!drawIt()){const f=p&&p.x<e.x?-1:1;X.scale(f,1);const VF={esq:()=>drawSkel(e,false),arq:()=>drawSkel(e,true),bat:()=>drawBat(e),ogro:()=>drawOgre(e),golem:()=>drawGolem(e),lich:()=>drawLich(e)};(VF[e.type]||(()=>{X.fillStyle=ECOL[e.type]||'#fff';circ(0,-e.r,e.r)}))()}
 if(e.flash>0){const a0=X.globalAlpha;X.globalAlpha=Math.min(1,e.flash*10)*.85;FLW=true;drawIt();FLW=false;X.globalAlpha=a0}
 if(e.slow>0){X.fillStyle='rgba(155,231,255,.8)';for(let i=0;i<4;i++){const a=T*3+i*1.6;X.fillRect(Math.cos(a)*e.r-2,-e.r+Math.sin(a*1.3)*e.r*.8-2,4,4)}}
 // ranged charge glow
 if(RNG[e.type]&&e.at>0){const k=1-e.at/.5,col=e.type==='skmago'?'255,120,40':e.type==='eye'?'190,110,255':e.type==='flor'?'125,255,106':'255,230,150';const g=X.createRadialGradient(0,-e.r*1.4,0,0,-e.r*1.4,10+k*14);g.addColorStop(0,`rgba(${col},${.9*k})`);g.addColorStop(1,`rgba(${col},0)`);X.fillStyle=g;X.fillRect(-30,-e.r*1.4-30,60,60)}
 X.restore();
 if(e.idle&&!e.boss&&((T+e.id*.37)%3)<1.2){const q=((T+e.id*.37)%3)/1.2;X.globalAlpha=1-q;X.font="12px 'Fredoka',sans-serif";X.fillStyle='#cfe8ff';X.textAlign='center';X.fillText('z',e.x+8+q*8,e.y-e.r*2.2-q*14);X.globalAlpha=1}
 if(e.boss){X.font="16px 'Fredoka',sans-serif";X.textAlign='center';X.lineWidth=4;X.strokeStyle='#000';const nm=e.type==='golem'?'Golem de pedra':'Rei Lich';X.strokeText(nm,e.x,e.y-e.r-40);X.fillStyle='#ffd1f0';X.fillText(nm,e.x,e.y-e.r-40);const w=e.r*2.4;X.fillStyle='#000a';X.fillRect(e.x-w/2,e.y-e.r-32,w,6);X.fillStyle='#a24bd6';X.fillRect(e.x-w/2,e.y-e.r-32,w*Math.max(0,e.hp/e.maxHp),6)}
 if(e.elite){const w=Math.max(30,e.r*2),y0=e.y-(e.hgt||e.r*2.4)-8;X.fillStyle='#0c0a2e';X.fillRect(e.x-w/2-1,y0-1,w+2,6);X.fillStyle='#e5484d';X.fillRect(e.x-w/2,y0,w*Math.max(0,e.hp/e.maxHp),4);X.fillStyle='#ffd23f';X.beginPath();X.moveTo(e.x-7,y0-3);X.lineTo(e.x-7,y0-10);X.lineTo(e.x-3.5,y0-6);X.lineTo(e.x,y0-12);X.lineTo(e.x+3.5,y0-6);X.lineTo(e.x+7,y0-10);X.lineTo(e.x+7,y0-3);X.fill();X.strokeStyle='#5a3a00';X.lineWidth=1;X.stroke()}}

/* ---------- draw ---------- */
function draw(now){X=ctx;X.setTransform(DPR,0,0,DPR,0,0);X.fillStyle=LV&&!LV.open?'#1c1f2a':'#0b0807';X.fillRect(0,0,W,H);if(LV&&!LV.open){for(let i=0;i<6;i++){const q=now/9000+i*1.9,px=W*(.5+.55*Math.sin(q*1.1+i*2.3)),py=H*(.5+.5*Math.cos(q*.8+i*1.4)),rr=Math.max(W,H)*.45;const rg=X.createRadialGradient(px,py,0,px,py,rr);rg.addColorStop(0,'rgba(150,160,185,.16)');rg.addColorStop(1,'rgba(150,160,185,0)');X.fillStyle=rg;X.fillRect(px-rr,py-rr,rr*2,rr*2)}}
 if(p){cam.x+=(p.x-cam.x)*.15;cam.y+=(p.y-cam.y)*.15;if(LV&&LV.open&&!SUBA){const hw=W/2/Z,hh=H/2/Z,MW=OGX*OCW,MH=OGY*OCH;if(MW>hw*2)cam.x=Math.max(hw-20,Math.min(MW-hw+20,cam.x));if(MH>hh*2)cam.y=Math.max(hh-40,Math.min(MH-hh+10,cam.y))}}else{const m=LV.rooms[0];cam.x=m.x+m.w/2+Math.cos(now/5000)*120;cam.y=m.y+m.h/2+Math.sin(now/5000)*90}
 const sx=(R()-.5)*shake,sy=(R()-.5)*shake;X.translate(W/2+sx,H/2+sy);X.scale(Z,Z);X.translate(-cam.x,-cam.y);
 const vw=W/2/Z+90,vh=H/2/Z+90,x0=cam.x-vw,x1=cam.x+vw,y0=cam.y-vh,y1=cam.y+vh,inV=(x,y,m)=>x>x0-m&&x<x1+m&&y>y0-m&&y<y1+m;
 const wc=world===2?'#1d2734':'#2a201b',wt=world===2?'#3b4b5e':'#4a3a2e',RS=[...LV.rooms,...LV.cors];
 if(LV.open)drawOpenFloor(now);else{X.fillStyle=wc;for(const m of RS)X.fillRect(m.x-26,m.y-70,m.w+52,m.h+96);
 if(LI.walls){X.imageSmoothingEnabled=false;for(const m of LV.rooms){if(m.y-70>y1||m.y<y0)continue;for(let xx=m.x-26;xx<m.x+m.w+26;xx+=32){const w=Math.min(32,m.x+m.w+26-xx);X.drawImage(LI.walls,32,192,w,32,xx,m.y-64,w,32);X.drawImage(LI.walls,32,224,w,32,xx,m.y-32,w,32)}if(world===2){X.fillStyle='rgba(90,150,230,.28)';X.fillRect(m.x-26,m.y-64,m.w+52,64)}}}
 else{X.fillStyle=wt;for(const m of LV.rooms){X.fillRect(m.x-26,m.y-40,m.w+52,10);X.fillRect(m.x-26,m.y-24,m.w+52,4)}}
 if(LI.walls){for(const c of LV.cors){if(!c.hz)continue;for(let xx=c.x+40;xx<c.x+c.w-40;xx+=32){const w=Math.min(32,c.x+c.w-40-xx);X.drawImage(LI.walls,32,192,w,32,xx,c.y-64,w,32);X.drawImage(LI.walls,32,224,w,32,xx,c.y-32,w,32)}}}
 X.fillStyle=LV.mine?'#3a2e26':FLOOR[world];for(const m of RS)X.fillRect(m.x,m.y,m.w,m.h);}
 if(EXP)for(const m of LV.rooms){if(!m.arena)continue;const cx=m.x+m.w/2,cy=m.y+m.h/2,on=m.arenaOn,dn=m.done;X.strokeStyle=dn?'rgba(125,255,138,.35)':on?'rgba(255,90,74,.9)':`rgba(229,72,77,${.45+Math.sin(now/300)*.2})`;X.lineWidth=4;X.beginPath();X.arc(cx,cy,120,0,TAU);X.stroke();X.lineWidth=2;X.beginPath();X.arc(cx,cy,96,0,TAU);X.stroke();for(let i=0;i<5;i++){const a=i/5*TAU+now/2000;X.beginPath();X.moveTo(cx+Math.cos(a)*96,cy+Math.sin(a)*96);X.lineTo(cx+Math.cos(a+TAU*2/5)*96,cy+Math.sin(a+TAU*2/5)*96);X.stroke()}if(!dn){X.font="16px 'Fredoka',sans-serif";X.textAlign='center';X.fillStyle=on?'#ff5a4a':'#ffb3a8';X.fillText(on?'HORDA':'ARENA',cx,cy-130)}}
 if(!LV.open){X.fillStyle='rgba(0,0,0,.3)';for(const m of LV.rooms)X.fillRect(m.x,m.y,m.w,14)}
 for(const c of LV.cors){if(c.open)continue;if(c.hz){for(const gx of[c.x+40,c.x+c.w-40]){X.fillStyle='#2b241f';X.fillRect(gx-5,c.y,10,c.h);X.fillStyle='#7a6f66';for(let yy=c.y+6;yy<c.y+c.h;yy+=16)X.fillRect(gx-3,yy,6,10)}continue}for(const gy of[c.y+c.h-40,c.y+40]){X.fillStyle='#2b241f';X.fillRect(c.x-4,gy-5,c.w+8,10);X.fillStyle='#7a6f66';for(let xx=c.x+6;xx<c.x+c.w;xx+=16){X.fillRect(xx,gy-30,5,34);X.beginPath();X.moveTo(xx-2,gy-30);X.lineTo(xx+2.5,gy-38);X.lineTo(xx+7,gy-30);X.fill()}}}
 for(const d of LV.dec){if(!inV(d.x,d.y,30))continue;X.save();X.translate(d.x,d.y);X.rotate(d.a);X.scale(d.s,d.s);
  if(d.k==='bone'){X.fillStyle='#bdb49c';X.fillRect(-9,-1.5,18,3);circ(-9,-2,2.4);circ(-9,2,2.4);circ(9,-2,2.4);circ(9,2,2.4)}
  else if(d.k==='crack'){X.strokeStyle='rgba(0,0,0,.45)';X.lineWidth=1.6;X.beginPath();X.moveTo(-16,-4);X.lineTo(-4,2);X.lineTo(4,-3);X.lineTo(16,5);X.moveTo(-4,2);X.lineTo(-2,10);X.stroke()}
  else if(d.k==='grate'){X.fillStyle='#14100d';X.fillRect(-14,-14,28,28);X.strokeStyle='#4a4038';X.lineWidth=2;for(let i=-10;i<=10;i+=5){X.beginPath();X.moveTo(i,-14);X.lineTo(i,14);X.stroke()}}
  else{X.fillStyle=world===2?'rgba(120,180,220,.12)':'rgba(90,20,20,.3)';X.beginPath();X.ellipse(0,0,18,11,0,0,TAU);X.fill()}
  X.restore()}
 for(const t of LV.tor){if(!inV(t.x,t.y,120))continue;const fl=1+Math.sin(now/90+t.x)*.08;const g=X.createRadialGradient(t.x,t.y,0,t.x,t.y,130*fl);g.addColorStop(0,world===2?'rgba(120,200,255,.22)':'rgba(255,170,70,.25)');g.addColorStop(1,'rgba(0,0,0,0)');X.fillStyle=g;X.fillRect(t.x-140,t.y-140,280,280);
  if(LI.lights){X.imageSmoothingEnabled=false;X.drawImage(LI.lights,64,0,32,64,t.x-16,t.y-46,32,64)}else{X.fillStyle='#3a2a20';X.fillRect(t.x-3,t.y-4,6,12);X.fillStyle=world===2?'#9be7ff':'#ffb347';X.beginPath();X.ellipse(t.x,t.y-8,4*fl,7*fl,0,0,TAU);X.fill();X.fillStyle='#fff3c4';circ(t.x,t.y-7,2)}}
 // floor-level fx
 for(const w of WARN){const k=1-w.t/w.m;X.fillStyle=`rgba(229,72,77,${.12+k*.25})`;circ(w.x,w.y,w.R);X.strokeStyle='rgba(255,90,74,.8)';X.lineWidth=2;X.beginPath();X.arc(w.x,w.y,w.R*k,0,TAU);X.stroke();if(w.fall&&w.t<.5){const h=w.t/.5*260;fxd('rockp',(T*10)|0,w.x,w.y-h,2.6,T*6)}}
 if(boss&&boss.tele>0){X.save();X.translate(boss.x,boss.y);X.rotate(boss.chgA);const k=1-boss.tele/.9;X.fillStyle=`rgba(229,72,77,${.15+k*.25})`;X.fillRect(0,-boss.r*.8,700,boss.r*1.6);X.strokeStyle='rgba(255,90,74,.85)';X.lineWidth=2;X.strokeRect(0,-boss.r*.8,700*k,boss.r*1.6);X.restore()}
 for(const s2 of SW){if(s2.dl>0)continue;const a=Math.max(0,1-s2.r/620);X.globalAlpha=a;X.strokeStyle='rgba(120,90,60,.55)';X.lineWidth=22;X.beginPath();X.arc(s2.x,s2.y,s2.r,0,TAU);X.stroke();X.strokeStyle='#d9b27a';X.lineWidth=4;X.beginPath();X.arc(s2.x,s2.y,s2.r,0,TAU);X.stroke();const n=Math.min(36,s2.r/22|0);for(let i=0;i<n;i++){const an=i/n*TAU;fxd('rockp',i,s2.x+Math.cos(an)*s2.r,s2.y+Math.sin(an)*s2.r-6,1.4,0)}X.globalAlpha=1}
 for(const z of ZN){if(!inV(z.x,z.y,z.R))continue;const a=Math.min(1,z.t,(z.m-z.t)*4);
  if(z.k==='poison'||z.k==='curse'){const cu=z.k==='curse',rgb=cu?'170,90,255':'120,255,90',dark=cu?'40,10,60':'20,50,10';X.save();X.globalAlpha=a;
   X.save();X.translate(z.x,z.y);X.scale(1,.55);const gr=X.createRadialGradient(0,0,z.R*.2,0,0,z.R);gr.addColorStop(0,`rgba(${dark},.55)`);gr.addColorStop(.75,`rgba(${dark},.35)`);gr.addColorStop(1,`rgba(${dark},0)`);X.fillStyle=gr;X.beginPath();X.arc(0,0,z.R,0,TAU);X.fill();X.restore();
   for(let i=0;i<6;i++){const q=now/900+i*1.05,rx=Math.cos(q)*z.R*.55,ry=Math.sin(q*1.3)*z.R*.3;glow(z.x+rx,z.y+ry,z.R*.45,rgb,.28)}
   if(cu){X.save();X.translate(z.x,z.y);X.scale(1,.55);X.rotate(T*.8);X.globalCompositeOperation='lighter';X.strokeStyle=`rgba(${rgb},.6)`;X.lineWidth=3;X.beginPath();X.arc(0,0,z.R*.8,0,TAU);X.stroke();for(let i=0;i<5;i++){const an=i/5*TAU;X.beginPath();X.moveTo(Math.cos(an)*z.R*.8,Math.sin(an)*z.R*.8);X.lineTo(Math.cos(an+TAU*2/5)*z.R*.8,Math.sin(an+TAU*2/5)*z.R*.8);X.stroke()}X.restore()}
   else for(let i=0;i<4;i++){const an=i*1.7+z.x,rr=z.R*.45;fxd('flamg',((T*10+i*2)|0)%5,z.x+Math.cos(an)*rr,z.y+Math.sin(an)*rr*.5-10,1.6,0,.75)}
   for(let i=0;i<10;i++){const q=((T*.8+i*.13+z.x*.01)%1+1)%1,an=i*2.39+z.y,rr=z.R*.8*((i*37)%10)/10,x=z.x+Math.cos(an)*rr,y=z.y+Math.sin(an)*rr*.5-q*40;X.globalAlpha=a*(1-q);X.strokeStyle=`rgba(${rgb},.9)`;X.lineWidth=1.5;X.beginPath();X.arc(x,y,2+q*4,0,TAU);X.stroke()}
   X.restore()}
  else if(z.k==='rain'){X.save();X.globalAlpha=a;X.save();X.translate(z.x,z.y);X.scale(1,.5);X.strokeStyle='rgba(255,230,160,.55)';X.lineWidth=3;X.setLineDash([12,8]);X.rotate(T);X.beginPath();X.arc(0,0,z.R,0,TAU);X.stroke();X.setLineDash([]);X.restore();
   for(let i=0;i<10;i++){const q=(T*2.2+i*.31)%1,an=i*2.39,rr=z.R*((i*41)%10)/10,x=z.x+Math.cos(an)*rr,y=z.y+Math.sin(an)*rr*.6;if(q<.75){const k=q/.75,ay=y-(1-k)*220;X.save();X.translate(x+(1-k)*40,ay);X.rotate(1.75);X.strokeStyle='#8a5a2e';X.lineWidth=2;X.beginPath();X.moveTo(-14,0);X.lineTo(8,0);X.stroke();X.fillStyle='#e6edf3';X.beginPath();X.moveTo(12,0);X.lineTo(6,-3.5);X.lineTo(6,3.5);X.fill();X.restore();glow(x+(1-k)*40,ay-8,10,'255,230,160',.4)}else{const k=(q-.75)/.25;X.globalAlpha=a*(1-k);X.fillStyle='#c9a77a';X.beginPath();X.ellipse(x,y,6+k*10,3+k*4,0,0,TAU);X.fill();X.globalAlpha=a}}X.restore()}
  else{const pu=.5+Math.sin(T*6+z.x)*.5;glow(z.x,z.y,26,'255,80,60',.35+pu*.35);X.fillStyle='#1e1a1e';X.beginPath();X.ellipse(z.x,z.y,14,8,0,0,TAU);X.fill();X.strokeStyle='#c9d2db';X.lineWidth=2.2;for(let i=0;i<10;i++){const an=i/10*TAU;X.beginPath();X.moveTo(z.x+Math.cos(an)*9,z.y+Math.sin(an)*5);X.lineTo(z.x+Math.cos(an)*15,z.y+Math.sin(an)*9-5);X.stroke()}X.fillStyle='#ff5a4a';X.beginPath();X.arc(z.x,z.y-1,3,0,TAU);X.fill()}}
 for(const m of PEND){const k=1-m.t/m.m;if(m.holy){X.save();X.globalCompositeOperation='lighter';const w=10+k*26,gr=X.createLinearGradient(m.x-w,0,m.x+w,0);gr.addColorStop(0,'rgba(255,240,150,0)');gr.addColorStop(.5,`rgba(255,250,210,${.25+k*.6})`);gr.addColorStop(1,'rgba(255,240,150,0)');X.fillStyle=gr;X.fillRect(m.x-w,m.y-520,w*2,520);X.restore();glow(m.x,m.y,m.R*(.6+k*.6),'255,230,120',.5+k*.4);X.save();X.translate(m.x,m.y);X.scale(1,.5);X.rotate(T*2);X.strokeStyle=`rgba(255,240,170,${.5+k*.5})`;X.lineWidth=3;X.beginPath();X.arc(0,0,m.R,0,TAU);X.stroke();X.restore();continue}
  X.save();X.translate(m.x,m.y);X.scale(1,.5);X.fillStyle=`rgba(0,0,0,${.25+k*.35})`;X.beginPath();X.arc(0,0,m.R*(.3+k*.7),0,TAU);X.fill();X.strokeStyle=`rgba(255,110,40,${.4+k*.5})`;X.lineWidth=3;X.setLineDash([10,6]);X.rotate(-T*2);X.beginPath();X.arc(0,0,m.R,0,TAU);X.stroke();X.setLineDash([]);X.restore();
  const mx=m.x+(1-k)*140,my=m.y-(1-k)*420;for(let i=1;i<6;i++){const u=i*.06;glow(mx+u*140*2.3,my-u*420*2.3,22-i*3,'255,120,30',.5-i*.07)}glow(mx,my,40,'255,150,50',.8);fxd('fire',((T*12)|0)%4,mx,my,4.2,Math.atan2(420,-140)+Math.PI/2)}
 for(const g of G){if(!inV(g.x,g.y,10))continue;if(g.k==='item'){const cc=COLS[g.it.c][1],b=Math.sin(now/180)*2;{const gr=X.createLinearGradient(0,g.y-90,0,g.y);gr.addColorStop(0,cc+'00');gr.addColorStop(1,cc+'88');X.fillStyle=gr;X.fillRect(g.x-7,g.y-90,14,90)}X.fillStyle=cc+'55';circ(g.x,g.y,18);if(LI.items){X.imageSmoothingEnabled=false;X.drawImage(LI.items,icoI(cls,g.it.s)*16,g.it.c*16,16,16,g.x-17,g.y-22+b,34,34)}else{X.fillStyle=cc;X.fillRect(g.x-2.5,g.y-12,5,20)}continue}if(g.k==='ore'||g.k==='gem'){const b=Math.sin(now/200+g.x)*2;if(g.k==='gem'){glow(g.x,g.y-6,16,'90,200,255',.5);X.fillStyle='#5ad1ff';X.beginPath();X.moveTo(g.x,g.y-14+b);X.lineTo(g.x+6,g.y-6+b);X.lineTo(g.x,g.y+2+b);X.lineTo(g.x-6,g.y-6+b);X.fill()}else{X.fillStyle='#6d6a73';X.beginPath();X.arc(g.x,g.y-5+b,6,0,TAU);X.fill();X.fillStyle='#e8b04a';X.fillRect(g.x-3,g.y-8+b,3,3);X.fillRect(g.x+1,g.y-5+b,3,2)}continue}if(g.k==='chest'){const b=Math.sin(now/200)*2;X.fillStyle='rgba(245,184,61,.25)';circ(g.x,g.y,22);X.fillStyle='#6b4423';X.fillRect(g.x-13,g.y-8+b,26,17);X.fillStyle='#8a5a2e';X.fillRect(g.x-13,g.y-13+b,26,7);X.fillStyle='#f5b83d';X.fillRect(g.x-13,g.y-7+b,26,2.5);X.fillRect(g.x-2.5,g.y-9+b,5,7);continue}if(g.k==='heal'){X.fillStyle='rgba(229,72,77,.3)';circ(g.x,g.y,11);X.fillStyle='#e5484d';X.fillRect(g.x-7,g.y-2.5,14,5);X.fillRect(g.x-2.5,g.y-7,5,14);continue}if(g.k==='xp'){const big=g.v>=4;X.fillStyle=big?'#b08cff':'#5ad1ff';X.save();X.translate(g.x,g.y+Math.sin(now/200+g.x)*1.5);X.rotate(Math.PI/4);const s=big?6:4.2;X.fillRect(-s,-s,s*2,s*2);X.fillStyle='rgba(255,255,255,.6)';X.fillRect(-s,-s,s,s*.7);X.restore()}else{X.fillStyle='#a8701a';circ(g.x,g.y+1.5,5.5);X.fillStyle='#f5b83d';circ(g.x,g.y,5.5);X.fillStyle='#ffe08a';circ(g.x-1.5,g.y-1.5,2)}}
 {const m=LV.rooms[LV.cur],c=LV.cors[LV.cur];if(!EXP&&p&&m&&m.done&&c&&c.open&&!portal){const tx=c.x+c.w/2,ty=c.y+c.h/2,dx=tx-p.x,dy=ty-p.y;if(Math.hypot(dx,dy)>90){const a=Math.atan2(dy,dx);X.save();X.translate(p.x+Math.cos(a)*48,p.y+Math.sin(a)*48);X.rotate(a);X.fillStyle='#f5b83d';X.beginPath();X.moveTo(12,0);X.lineTo(-6,-8);X.lineTo(-6,8);X.closePath();X.fill();X.restore()}}}
 if(portal){const q=portal,k=Math.min(1,q.t*2);X.save();X.translate(q.x,q.y);X.scale(k,k*.55);for(let i=0;i<3;i++){X.strokeStyle=['#5ad1ff','#b08cff','#e6f7ff'][i];X.lineWidth=6-i*1.5;X.beginPath();X.arc(0,0,34-i*9,now/300*(i%2?-1:1),now/300*(i%2?-1:1)+4.6);X.stroke()}X.fillStyle='rgba(90,209,255,.25)';circ(0,0,34);X.restore();
  if(p){const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d>90){const a=Math.atan2(dy,dx);X.save();X.translate(p.x+Math.cos(a)*48,p.y+Math.sin(a)*48);X.rotate(a);X.fillStyle='#5ad1ff';X.beginPath();X.moveTo(12,0);X.lineTo(-6,-8);X.lineTo(-6,8);X.closePath();X.fill();X.restore()}}}
 // entities
 for(const c of CORPSE){c.t-=1/60;if(c.t<=0)continue;const e=c.e,k=c.t/.4;X.save();X.globalAlpha=k;X.translate(e.x,e.y);X.scale(1+(1-k)*.4,k);X.translate(-e.x,-e.y);const f0=e.flash;e.flash=0;try{FLW=true;drawEnemy(e)}finally{FLW=false;e.flash=f0}X.restore()}CORPSE=CORPSE.filter(c=>c.t>0);
 const ents=E.filter(e=>inV(e.x,e.y,60));if(p)ents.push(p);for(const m of MIN)ents.push(m);if(EXP&&LV.props){for(const o of LV.props)if(inV(o.x,o.y,120))ents.push({pr:o,y:o.y});for(const c of LV.camps)if(inV(c.x,c.y,60))ents.push({cp:c,y:c.y})}if(LV.open){for(const t of LV.trees)if(inV(t.x,t.y,110))ents.push({tr:t,y:t.y});for(const t of LV.totems)if(inV(t.x,t.y,80))ents.push({tm:t,y:t.y});if(LV.hunter&&inV(LV.hunter.x,LV.hunter.y,80))ents.push({hu:LV.hunter,y:LV.hunter.y});for(const o of LV.ruins||[])if(inV(o.x,o.y,200))ents.push({ru:o,y:o.y});for(const o of LV.logs||[])if(inV(o.x,o.y,60))ents.push({lg:o,y:o.y})}ents.sort((a,b)=>a.y-b.y);
 for(const e of ents){if(e.ru){drawRuin(e.ru);continue}if(e.lg){drawLog(e.lg);continue}if(e.tr||e.tm||e.hu){drawOpenEnt(e,now);continue}if(e.pr){drawProp(e.pr.n,e.pr.x,e.pr.y,e.pr.s);continue}if(e.cp){const c=e.cp,free=!c.open&&!E.some(o=>!o.dead&&o.pack===c.pk);if(free||!c.open){X.fillStyle=free?`rgba(245,184,61,${.25+Math.sin(now/200)*.12})`:'rgba(245,184,61,.12)';X.beginPath();X.ellipse(c.x,c.y-4,30,14,0,0,TAU);X.fill()}drawProp(c.open?'chesto':'chest',c.x,c.y,1.5);continue}if(e.mn){X.save();X.translate(e.x,e.y);X.fillStyle='rgba(155,224,122,.35)';X.beginPath();X.ellipse(0,e.r*.9,e.r*1.1,e.r*.4,0,0,TAU);X.fill();if(e.t<2)X.globalAlpha=.5;if(!drawLPC('minion',(e.f||1)<0?1:3,false,1+((T*10+e.id)|0)%8,.85)){X.scale(e.f||1,1);drawSkel(e,false)}X.restore();continue}if(e===p){for(const g of GHOST){g.t-=.016;if(g.t<=0)continue;X.save();X.translate(g.x,g.y);X.globalAlpha=g.t*1.6;X.globalCompositeOperation='lighter';drawHero(p.cls,g.d,false,1,1.05);X.restore()}GHOST=GHOST.filter(g=>g.t>0);X.save();X.translate(p.x,p.y);if(p.skInv>0)X.globalAlpha=.32;if(p.hurtK>0){p.hurtK-=.016;const k=p.hurtK/.18;X.scale(1+k*.12,1-k*.1);X.rotate((Math.random()-.5)*k*.2)}if(p.hurt>0&&Math.floor(p.hurt*30)%2)X.globalAlpha=.55;{const atk=(p.atkT||0)>0,a=atk?p.lookA:p.fa,dir=(p.moving||atk)?dirOfA(a):(p.ldir!=null?p.ldir:2);p.ldir=dir;X.fillStyle='rgba(0,0,0,.3)';X.beginPath();X.ellipse(0,0,11,4.5,0,0,TAU);X.fill();if(!drawHero(p.cls,dir,atk,atk?1-p.atkT/.45:(p.moving?1+((T*11)|0)%8:0),1.05))(SPR[p.cls]||drawMage)(p.face,p.moving,T);if(p.hurt>.12){X.globalAlpha=1;glow(0,-22,40,'255,60,60',(p.hurt-.12)*2.5)}}X.restore()}else drawEnemy(e)}
 if(p){
  for(const k in ORBIT){if(!p.ab[k])continue;const n=orbN(k);for(let i=0;i<n;i++){const[ox,oy,a]=orbPos(k,i,n);if(k==='orbes'){glow(ox,oy,24,'170,120,255',.9);if(!fxd('ballp',((T*12+i)|0)%4,ox,oy,1.7,a+Math.PI)){X.fillStyle='#c9a7ff';circ(ox,oy,7)}glow(ox,oy,8,'255,255,255',.6)}else{X.save();X.translate(ox,oy);X.rotate(a+(ORBIT[k].s>0?Math.PI/2:-Math.PI/2));const fl=Math.sin(T*18+i)*4;if(k==='falcao'){glow(0,0,18,'255,210,120',.35);X.fillStyle='#7a5230';X.beginPath();X.moveTo(0,-6);X.lineTo(-14,2+fl);X.lineTo(0,3);X.lineTo(14,2+fl);X.closePath();X.fill();X.fillStyle='#e8d6b0';circ(0,-6,3.5);X.fillStyle='#f5b83d';X.fillRect(-1,-11,2,3)}else{X.fillStyle='rgba(255,243,160,.35)';circ(0,0,15);X.fillStyle='#fff';X.beginPath();X.moveTo(-3,0);X.lineTo(-13,-6+fl);X.lineTo(-9,4);X.closePath();X.fill();X.beginPath();X.moveTo(3,0);X.lineTo(13,-6+fl);X.lineTo(9,4);X.closePath();X.fill();X.fillStyle='#efe9dc';X.fillRect(-3,-3,6,9);X.fillStyle='#f1c9a0';circ(0,-6,3);X.strokeStyle='#f5b83d';X.lineWidth=1.5;X.beginPath();X.ellipse(0,-11,4,1.5,0,0,TAU);X.stroke()}X.restore()}}}
  if(p.ab.aura){const Rr=(90+10*p.ab.aura)*p.area*(p.evo.aura?1.5:1);X.save();X.translate(p.x,p.y);X.scale(1,.5);const gr=X.createRadialGradient(0,0,Rr*.3,0,0,Rr);gr.addColorStop(0,'rgba(255,220,120,0)');gr.addColorStop(.85,`rgba(255,220,120,${.18+Math.sin(now/300)*.06})`);gr.addColorStop(1,'rgba(255,220,120,0)');X.fillStyle=gr;X.beginPath();X.arc(0,0,Rr,0,TAU);X.fill();X.globalCompositeOperation='lighter';X.rotate(T*.6);X.strokeStyle='rgba(255,230,150,.55)';X.lineWidth=3;X.beginPath();X.arc(0,0,Rr*.92,0,TAU);X.stroke();X.lineWidth=2;X.beginPath();X.arc(0,0,Rr*.78,0,TAU);X.stroke();for(let i=0;i<8;i++){const an=i/8*TAU;X.save();X.rotate(an);X.translate(Rr*.85,0);X.rotate(T*2);X.strokeRect(-4,-4,8,8);X.restore()}X.restore();sparkle(p.x,p.y,Rr*.9,'255,220,120',6,1)}
  if(p.shield>0){const cy=p.y-24,gr=X.createRadialGradient(p.x-8,cy-10,4,p.x,cy,34);gr.addColorStop(0,'rgba(220,245,255,.45)');gr.addColorStop(.7,'rgba(125,200,255,.12)');gr.addColorStop(1,'rgba(125,200,255,.5)');X.fillStyle=gr;X.beginPath();X.arc(p.x,cy,34,0,TAU);X.fill();X.save();X.globalCompositeOperation='lighter';X.strokeStyle=`rgba(160,220,255,${.6+Math.sin(T*5)*.2})`;X.lineWidth=2.5;X.beginPath();X.arc(p.x,cy,34,0,TAU);X.stroke();X.lineWidth=1.2;for(let i=0;i<6;i++){const an=i/6*TAU+T;X.beginPath();X.arc(p.x+Math.cos(an)*18,cy+Math.sin(an)*18,10,0,TAU);X.stroke()}X.restore()}
  if(p.spin>0){const Rr=(85+8*p.ab.redemoinho)*p.area;X.save();X.globalCompositeOperation='lighter';for(let i=0;i<3;i++){X.strokeStyle=`rgba(200,230,255,${.35-i*.1})`;X.lineWidth=10-i*3;X.beginPath();X.arc(p.x,p.y-10,Rr*(.55+i*.15),T*14+i,T*14+i+4);X.stroke()}X.restore();fxd('circslash',((T*14)|0)%4,p.x,p.y-10,Rr/14,T*10,.8);for(let i=0;i<3;i++){const a=T*14+i*TAU/3;X.save();X.translate(p.x,p.y);X.rotate(a);X.fillStyle='#e6edf3';X.fillRect(14,-2,Rr-14,4);X.fillStyle='#f5b83d';X.fillRect(12,-5,3,10);X.restore()}}}
 for(const o of P){X.save();X.translate(o.x,o.y);
  if(o.k==='mis'){glow(0,0,26,'150,100,255',.9);const g2=X.createRadialGradient(0,0,0,0,0,9);g2.addColorStop(0,'#ffffff');g2.addColorStop(.45,'#d9c4ff');g2.addColorStop(1,'rgba(140,90,255,0)');X.fillStyle=g2;X.beginPath();X.arc(0,0,9,0,TAU);X.fill();X.strokeStyle='rgba(220,200,255,.8)';X.lineWidth=1.5;for(let j=0;j<2;j++){X.beginPath();X.arc(0,0,11,T*9+j*Math.PI,T*9+j*Math.PI+1.4);X.stroke()}if(R2()<.8)VFX.push({k:'tr',x:o.x+(R2()-.5)*6,y:o.y+(R2()-.5)*6,r:3.5,t:.35,m:.35,c:R2()<.5?'#b48cff':'#7a5cff'})}
  else if(o.k==='bone'){glow(0,0,18,'125,255,106',.6);X.rotate(o.a);X.fillStyle='#e9e3cf';X.fillRect(-12,-2,22,4);X.beginPath();X.moveTo(14,0);X.lineTo(8,-4);X.lineTo(8,4);X.fill();circ(-12,-2.5,2.5);circ(-12,2.5,2.5)}
  else if(o.k==='knife'&&LI.fx_kunai){X.rotate(o.a);fxd('kunai',0,0,0,2.2,0)}else if(o.k==='knife'){X.rotate(o.a);X.fillStyle='#d9e0e8';X.beginPath();X.moveTo(9,0);X.lineTo(-3,-2.5);X.lineTo(-3,2.5);X.closePath();X.fill();X.fillStyle='#3a3d5c';X.fillRect(-8,-1.5,5,3)}
  else if(o.k==='arrow'||o.k==='big'){const s=o.k==='big'?2:1;X.rotate(o.a);X.save();X.globalCompositeOperation='lighter';const tg=X.createLinearGradient(-40*s,0,0,0);tg.addColorStop(0,'rgba(255,240,200,0)');tg.addColorStop(1,s>1?'rgba(255,230,140,.7)':'rgba(255,240,200,.45)');X.fillStyle=tg;X.fillRect(-40*s,-2*s,40*s,4*s);X.restore();X.scale(s,s);if(s>1){X.fillStyle='rgba(255,243,160,.35)';X.beginPath();X.ellipse(0,0,16,6,0,0,TAU);X.fill()}X.strokeStyle='#8a5a2e';X.lineWidth=2;X.beginPath();X.moveTo(-11,0);X.lineTo(7,0);X.stroke();X.fillStyle='#e6edf3';X.beginPath();X.moveTo(11,0);X.lineTo(5,-3.5);X.lineTo(5,3.5);X.fill();X.fillStyle='#c2364a';X.fillRect(-12,-3,4,2);X.fillRect(-12,1,4,2)}
  else if(o.k==='holy'){glow(0,0,22,'255,230,120',.85);glow(-o.vx*.04,-o.vy*.04,12,'255,230,120',.5);if(!fxd('bally',(T*12)|0,0,0,1.6,Math.atan2(o.vy,o.vx)+Math.PI/2)){X.fillStyle='#fff3a0';circ(0,0,6)}}
  else if(o.k==='fire'&&o.look==='arrow'){glow(Math.cos(o.a)*7,Math.sin(o.a)*7,18,'255,120,30',.8);X.rotate(o.a);X.strokeStyle='#8a5a2e';X.lineWidth=2;X.beginPath();X.moveTo(-11,0);X.lineTo(5,0);X.stroke();X.fillStyle='rgba(255,123,42,.4)';circ(7,0,8);X.fillStyle='#ff7b2a';circ(7,0,4.5)}
  else if(o.k==='fire'){glow(0,0,30,'255,120,30',.85);glow(-o.vx*.05,-o.vy*.05,16,'255,90,20',.5);if(!fxd('fire',(T*12)|0,0,0,2.3,Math.atan2(o.vy,o.vx)+Math.PI/2)){X.fillStyle='#ff7b2a';circ(0,0,9)}}
  else if(o.k==='wave'){X.rotate(o.a);X.globalAlpha=Math.min(1,o.life*3);fxd('slashc',(o.age*10|0)%4,0,0,(o.r+8)/12,0);X.strokeStyle='#d8f3ff';X.lineWidth=5;X.beginPath();X.arc(-10,0,o.r+8,-1.1,1.1);X.stroke();X.strokeStyle='rgba(90,209,255,.5)';X.lineWidth=10;X.beginPath();X.arc(-16,0,o.r+8,-1,1);X.stroke()}
  else if(o.k==='axe'&&o.look==='shur'&&LI.fx_bigshuri){fxd('bigshuri',(o.age*12|0)%2,0,0,o.r/11,o.age*20)}else if(o.k==='axe'&&o.look==='shur'){X.rotate(o.age*20);const s=o.r/12;X.scale(s,s);X.fillStyle='#c9d2db';for(let i=0;i<4;i++){X.rotate(Math.PI/2);X.beginPath();X.moveTo(0,-3);X.lineTo(13,0);X.lineTo(0,3);X.fill()}X.fillStyle='#24263a';circ(0,0,3)}
  else if(o.k==='axe'){X.save();X.globalCompositeOperation='lighter';X.strokeStyle='rgba(220,235,255,.35)';X.lineWidth=6;X.beginPath();X.arc(0,0,o.r*1.1,o.age*18,o.age*18+2.2);X.stroke();X.restore();X.rotate(o.age*18);const s=o.r/13;X.scale(s,s);X.fillStyle='#6b4423';X.fillRect(-2,-12,4,24);X.fillStyle='#c9d2db';X.beginPath();X.moveTo(2,-12);X.quadraticCurveTo(14,-8,12,2);X.lineTo(2,-2);X.closePath();X.fill()}
  X.restore()}
 for(const o of EP){if(o.k==='arrow'){X.save();X.translate(o.x,o.y);X.rotate(Math.atan2(o.vy,o.vx));X.strokeStyle='#c9a77a';X.lineWidth=2;X.beginPath();X.moveTo(-10,0);X.lineTo(6,0);X.stroke();X.fillStyle='#ddd';X.beginPath();X.moveTo(9,0);X.lineTo(4,-3);X.lineTo(4,3);X.fill();X.restore()}else if(o.k==='shard'||o.k==='rock'){fxd('rockp',(T*10+o.x)|0,o.x,o.y,o.k==='rock'?2.4:1.4,T*8)}else if(o.k==='fire'){X.fillStyle='rgba(255,140,50,.3)';circ(o.x,o.y,13);fxd('fire',(T*12)|0,o.x,o.y,2,Math.atan2(o.vy,o.vx)+Math.PI/2)}else if(o.k==='seed'){fxd('plantspike',(T*10)|0,o.x,o.y,1.6,Math.atan2(o.vy,o.vx))}else if(o.k==='orb'||o.k==='skull'){X.fillStyle=o.k==='orb'?'rgba(190,110,255,.3)':'rgba(125,255,106,.28)';circ(o.x,o.y,13);fxd(o.k==='orb'?'ballp':'ballg',(T*12)|0,o.x,o.y,1.7,Math.atan2(o.vy,o.vx)+Math.PI/2)}else{const PC={orb:['rgba(190,110,255,.35)','#c27dff'],fire:['rgba(255,140,50,.35)','#ff8a2a'],seed:['rgba(150,230,90,.35)','#8fdc4a']}[o.k]||['rgba(125,255,106,.3)','#7dff6a'];X.fillStyle=PC[0];circ(o.x,o.y,12);X.fillStyle=PC[1];circ(o.x,o.y,7);X.fillStyle='#eaffe4';circ(o.x,o.y,3)}}
 for(const b of BOUL){const el=b.m-b.t;if(el<b.d)continue;const u=Math.min(1,(el-b.d)/(b.m-b.d)),x=b.x0+(b.x1-b.x0)*u,y=b.y0+(b.y1-b.y0)*u,h=Math.sin(u*Math.PI)*190;X.fillStyle=`rgba(0,0,0,${.15+u*.2})`;X.beginPath();X.ellipse(x,y,14+u*10,6+u*4,0,0,TAU);X.fill();fxd('rockp',(T*8)|0,x,y-h,3.4,T*7)}
 vfxDraw();for(const f of FX){const k=f.t/f.m;
  if(f.k==='spr'){fxd(f.n,(1-k)*FXN[f.n],f.x,f.y,f.s,f.a);continue}
  if(f.k==='slash'){X.save();X.globalCompositeOperation='lighter';X.globalAlpha=k;X.strokeStyle='#fff';X.lineWidth=9*k+2;X.lineCap='round';X.beginPath();X.arc(f.x,f.y,f.R*.8,f.a-f.arc/2*(1.4-k*.4),f.a+f.arc/2*(1.4-k*.4));X.stroke();X.strokeStyle='rgba(245,184,61,.6)';X.lineWidth=4;X.beginPath();X.arc(f.x,f.y,f.R*.55,f.a-f.arc/2,f.a+f.arc/2);X.stroke();X.restore();if(f.arc>=6)fxd('circslash',(1-k)*4,f.x,f.y,f.R/13,f.a);else fxd('slashc',(1-k)*4,f.x+Math.cos(f.a)*f.R*.35,f.y+Math.sin(f.a)*f.R*.35,f.R/17,f.a)}
  else if(f.k==='ring'){X.save();const r=f.R*(1.15-k*.5);X.translate(f.x,f.y);X.scale(1,.6);if(f.fill){const gr=X.createRadialGradient(0,0,r*.2,0,0,r);gr.addColorStop(0,f.c+'00');gr.addColorStop(.8,f.c+'55');gr.addColorStop(1,f.c+'00');X.globalAlpha=k;X.fillStyle=gr;X.beginPath();X.arc(0,0,r,0,TAU);X.fill()}X.globalCompositeOperation='lighter';X.globalAlpha=k;X.strokeStyle=f.c;X.lineWidth=8*k+2;X.beginPath();X.arc(0,0,r,0,TAU);X.stroke();X.strokeStyle='#fff';X.globalAlpha=k*.7;X.lineWidth=2;X.beginPath();X.arc(0,0,r,0,TAU);X.stroke();X.restore()}
  else if(f.k==='beam'){glow(f.x2,f.y2,22,'150,255,120',k);X.save();X.globalCompositeOperation='lighter';X.globalAlpha=k;X.strokeStyle='#9be07a';X.lineWidth=7;X.shadowColor='#9be07a';X.shadowBlur=14;X.beginPath();X.moveTo(f.x,f.y);for(let s2=1;s2<=5;s2++){const u=s2/5;X.lineTo(f.x+(f.x2-f.x)*u+(s2<5?(R()-.5)*10:0),f.y+(f.y2-f.y)*u+(s2<5?(R()-.5)*10:0))}X.stroke();X.restore()}
  else if(f.k==='bolt'){for(const q of f.pts)glow(q[0],q[1],26,'120,200,255',k);X.save();X.globalCompositeOperation='lighter';X.globalAlpha=k;X.strokeStyle='#e6faff';X.lineWidth=3.5;X.shadowColor='#5ad1ff';X.shadowBlur=16;X.beginPath();f.pts.forEach((q,i)=>{if(!i){X.moveTo(q[0],q[1]);return}const pr=f.pts[i-1];for(let s=1;s<=4;s++){const u=s/4;X.lineTo(pr[0]+(q[0]-pr[0])*u+(s<4?(R()-.5)*14:0),pr[1]+(q[1]-pr[1])*u+(s<4?(R()-.5)*14:0))}});X.stroke();X.restore()}}
 for(const e of E){if(e.dead||!(e.wu>0)||!inV(e.x,e.y,80))continue;const tot=e.elite?.62:.48,k=1-e.wu/tot,R2=e.r+p.r+30;X.save();X.translate(e.x,e.y);X.rotate(e.wa);X.globalAlpha=.22+.25*k;X.fillStyle='#ff3a2a';X.beginPath();X.moveTo(0,0);X.arc(0,0,R2,-1.1,1.1);X.closePath();X.fill();X.globalAlpha=.75;X.fillStyle='#ff6a4a';X.beginPath();X.moveTo(0,0);X.arc(0,0,R2*k,-1.1,1.1);X.closePath();X.fill();X.restore();X.save();X.font="900 18px 'Fredoka',sans-serif";X.textAlign='center';X.lineWidth=4;X.strokeStyle='#000';X.fillStyle='#ffdd44';X.strokeText('!',e.x,e.y-(e.hgt||e.r*2.4)-10);X.fillText('!',e.x,e.y-(e.hgt||e.r*2.4)-10);X.restore()}
 if(EXP&&p){X.textAlign='center';X.font="11px 'Fredoka',sans-serif";X.lineWidth=3;X.strokeStyle='#000';const LBS=new Set(E.filter(e=>!e.dead&&!e.boss&&Math.hypot(e.x-p.x,e.y-p.y)<430).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,1));for(const e of E){if(e.dead||e.boss||!inV(e.x,e.y,40)||Math.hypot(e.x-p.x,e.y-p.y)>430)continue;if(!LBS.has(e)&&!e.elite)continue;const shl=monLv(e),dl=shl-p.lvl,t=(e.elite?'★ ':'')+(ENAME[e.type]||'')+' · Nv '+shl,y=e.y-(e.hgt||e.r*2.4)-(e.elite?20:6);X.strokeText(t,e.x,y);X.fillStyle=dl>=3?'#ff5a4a':dl>=0?'#ffd23f':'#e8e0d0';X.fillText(t,e.x,y)}}
 if(EXP){const fog=(x,y,w,h,a,sd)=>{if(a<=0||!inV(x+w/2,y+h/2,Math.max(w,h)))return;X.globalAlpha=a*.9;X.fillStyle='#2c3040';X.fillRect(x,y,w,h);const F=70;let g=X.createLinearGradient(x-F,0,x,0);g.addColorStop(0,'rgba(44,48,64,0)');g.addColorStop(1,'#2c3040');X.fillStyle=g;X.fillRect(x-F,y,F,h);g=X.createLinearGradient(x+w,0,x+w+F,0);g.addColorStop(0,'#2c3040');g.addColorStop(1,'rgba(44,48,64,0)');X.fillStyle=g;X.fillRect(x+w,y,F,h);g=X.createLinearGradient(0,y-F,0,y);g.addColorStop(0,'rgba(44,48,64,0)');g.addColorStop(1,'#2c3040');X.fillStyle=g;X.fillRect(x,y-F,w,F);g=X.createLinearGradient(0,y+h,0,y+h+F);g.addColorStop(0,'#2c3040');g.addColorStop(1,'rgba(44,48,64,0)');X.fillStyle=g;X.fillRect(x,y+h,w,F);
   X.globalAlpha=a;for(let i=0;i<7;i++){const q=now/4000+i*1.7+sd,px=x+w*(.5+.38*Math.sin(q+i)),py=y+h*(.5+.35*Math.cos(q*1.3+i*2)),rr=Math.max(90,Math.min(w,h)*.45);const rg=X.createRadialGradient(px,py,0,px,py,rr);rg.addColorStop(0,'rgba(190,200,220,.22)');rg.addColorStop(1,'rgba(190,200,220,0)');X.fillStyle=rg;X.fillRect(px-rr,py-rr,rr*2,rr*2)}X.globalAlpha=1};
  for(const m of LV.rooms){if(m.fogA==null)m.fogA=m.seen?0:1;if(m.seen&&m.fogA>0)m.fogA=Math.max(0,m.fogA-.035);fog(m.x-30,m.y-75,m.w+60,m.h+100,m.fogA,m.id)}
  for(const c of LV.cors){if(c.fogA==null)c.fogA=c.seen?0:1;if(c.seen&&c.fogA>0)c.fogA=Math.max(0,c.fogA-.05);if(c.fogA>0){X.globalAlpha=c.fogA*.9;X.fillStyle='#2c3040';X.fillRect(c.x+(c.hz?40:0),c.y+(c.hz?0:40),c.w-(c.hz?80:0),c.h-(c.hz?0:80));X.globalAlpha=1}}}
 for(const q of PT){X.globalAlpha=Math.max(0,q.t/q.m);X.fillStyle=q.c;X.fillRect(q.x-q.s/2,q.y-q.s/2,q.s,q.s)}X.globalAlpha=1;
 X.textAlign='center';X.lineWidth=3;X.strokeStyle='#000';
 for(const n of DN){if(n.m==null)n.m=n.t;const age=n.m-n.t,pop=1+.7*Math.max(0,1-age/.14);X.globalAlpha=Math.min(1,n.t*2.5);X.save();X.translate(n.x+(n.dx||0)*age*60,n.y);X.scale(pop,pop);X.font=`${n.pd?'22px':n.c?'21px':'15px'} 'Fredoka',sans-serif`;X.lineWidth=n.pd?5:3;X.strokeStyle=n.pd?'#3a0006':'#000';X.strokeText(n.v,0,0);X.fillStyle=n.pd?'#ff4a4a':n.h?'#7dff8a':n.c?'#ffd23f':'#fff';X.fillText(n.v,0,0);X.restore()}X.globalAlpha=1;
 // screen space
 X.setTransform(DPR,0,0,DPR,0,0);
 if(EXP&&p&&(st==='play'||st==='pause'||st==='map')){let mx0=1e9,my0=1e9,mx1=-1e9,my1=-1e9;for(const m of LV.rooms){mx0=Math.min(mx0,m.x);my0=Math.min(my0,m.y);mx1=Math.max(mx1,m.x+m.w);my1=Math.max(my1,m.y+m.h)}
  const big=st==='map',MW=big?Math.min(W*.9,560):Math.min(150,W*.32),sc=MW/(mx1-mx0),MH=(my1-my0)*sc,ox=big?(W-MW)/2:W-MW-12,oy=big?Math.max(80,(H-MH)/2):Math.max(78,H*.11),tx=x=>ox+(x-mx0)*sc,ty=y=>oy+(y-my0)*sc;
  MMR={x:ox-8,y:oy-8,w:MW+16,h:MH+16};
  if(big){X.fillStyle='rgba(0,0,0,.6)';X.fillRect(0,0,W,H)}
  X.fillStyle='rgba(20,14,10,.82)';X.strokeStyle='#8a6a3a';X.lineWidth=2;X.beginPath();X.roundRect(ox-8,oy-8,MW+16,MH+16,10);X.fill();X.stroke();
  for(const c of LV.cors){if(!c.seen)continue;X.fillStyle=c.open?'#6b5a48':'#a83a3a';X.fillRect(tx(c.x),ty(c.y),c.w*sc,c.h*sc)}
  for(const m of LV.rooms){X.fillStyle=m.seen?(m.id===LV.cur&&inRoomP(m,p.x,p.y,0)?'#cdb48c':'#9a8a72'):'#2e2620';X.beginPath();X.roundRect(tx(m.x),ty(m.y),m.w*sc,m.h*sc,big?6:3);X.fill();if(!m.seen){X.fillStyle='#5a4a3a';X.font=`${big?22:11}px 'Fredoka',sans-serif`;X.textAlign='center';X.fillText('?',tx(m.x+m.w/2),ty(m.y+m.h/2)+(big?8:4))}
   const cx=tx(m.x+m.w/2),cy=ty(m.y+m.h/2),z=big?2:1;if(m.arena){X.fillStyle=m.done?'#7dff8a':'#e5484d';X.beginPath();X.arc(cx,cy,4*z,0,TAU);X.fill();X.strokeStyle='#000';X.lineWidth=1;X.stroke()}if(m.id===LV.exit){X.fillStyle=portal?'#5ad1ff':LV.guardDone?'#7dff8a':'#f5b83d';X.font=`${11*z}px sans-serif`;X.textAlign='center';X.fillText(portal?'◎':'☠',cx,cy+4*z)}}
  if(LV.camps)for(const c of LV.camps){const x=tx(c.x),y=ty(c.y),z=big?2.2:1.2;X.fillStyle=c.open?'#6a5a4a':'#f5b83d';X.strokeStyle='#000';X.lineWidth=1;X.fillRect(x-4*z,y-3*z,8*z,6*z);X.strokeRect(x-4*z,y-3*z,8*z,6*z);if(!c.open){X.fillStyle='#6b4423';X.fillRect(x-4*z,y-.5*z,8*z,1.2*z)}}
  if(LV.open)openMini(tx,ty,big);X.fillStyle='#fff';X.beginPath();X.arc(tx(p.x),ty(p.y),big?6:3.2,0,TAU);X.fill();X.strokeStyle='#000';X.lineWidth=1.5;X.stroke();
  if(big){X.fillStyle='#ffe9c2';X.font="16px 'Fredoka',sans-serif";X.textAlign='center';X.fillText(LV.open?'Toque pra fechar · ■ baú  ◆ totem  + caçador  ☠ perigo  ⌂ saída':'Toque pra fechar · ■ baú  ● arena  ☠ guardião',W/2,oy+MH+34)}}
 if(!vig){vig=X.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.75);vig.addColorStop(0,'rgba(0,0,0,0)');vig.addColorStop(1,'rgba(0,0,0,.7)')}
 X.fillStyle=vig;X.fillRect(0,0,W,H);
 if(p&&p.hurt>0){const vr=X.createRadialGradient(W/2,H/2,Math.min(W,H)*.32,W/2,H/2,Math.max(W,H)*.72);vr.addColorStop(0,'rgba(229,40,50,0)');vr.addColorStop(1,`rgba(229,40,50,${Math.min(.75,p.hurt*2.4)})`);X.fillStyle=vr;X.fillRect(0,0,W,H)}
 if(p&&p.hp<p.maxHp*.25&&st==='play'){const vr=X.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.75);vr.addColorStop(0,'rgba(229,40,50,0)');vr.addColorStop(1,`rgba(229,40,50,${.25+Math.sin(now/180)*.15})`);X.fillStyle=vr;X.fillRect(0,0,W,H)}
 if(joy.on&&st==='play'){X.fillStyle='rgba(255,255,255,.1)';X.strokeStyle='rgba(255,255,255,.3)';X.lineWidth=2;X.beginPath();X.arc(joy.ox,joy.oy,50,0,TAU);X.fill();X.stroke();const dx=joy.x-joy.ox,dy=joy.y-joy.oy,d=Math.hypot(dx,dy),k=d>50?50/d:1;X.fillStyle='rgba(245,184,61,.75)';X.beginPath();X.arc(joy.ox+dx*k,joy.oy+dy*k,22,0,TAU);X.fill()}}

/* ---------- HUD ---------- */
let hudT=0;
function hud(){if(!p)return;try{skHud()}catch(e){}$('dash').style.setProperty('--cd',(Math.max(0,p.dashCd)/(2.5*(p.dashMul||1))*100)+'%');const hp=$('hpb');hp.firstChild.style.width=(p.hp/p.maxHp*100)+'%';hp.lastChild.textContent=`${Math.ceil(p.hp)} / ${Math.round(p.maxHp)}`;
 {const L=charLvl(cls),o=CS(),pv=xpFor(L),nx=xpFor(L+1);$('atHud').style.display=st==='play'?'':'none';$('xpb').firstChild.style.width=Math.min(100,(o.xp-pv)/(nx-pv)*100)+'%';$('lvl').textContent=L;p.lvl=L}if(!hud.pt||T-hud.pt>1||hud.pt>T){hud.pt=T;try{const c=$('hpor'),g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,96,96);g.imageSmoothingEnabled=false;const o=X;X=g;g.save();g.translate(48,182);if(!drawHero(p.cls,2,false,0,3.4))drawLPC(p.cls,2,false,0,3.4);g.restore();X=o}catch(e){}}
 const s=Math.max(0,Math.ceil(phaseT));$('ph').innerHTML=SUBA?`<b>${SUBA.en.k==='mine'?'⛏ Mina':'🏰 Masmorra'}</b><div class="qch"><span>⛏ ${matO().ore}</span><span>💎 ${matO().gem}</span></div>`:mode==='open'?(()=>{const tt=LV.totems||[],td=tt.filter(t=>t.done).length,hu=LV.hunter&&LV.hunter.done,gg=(LV.gangPk||[]).some(g=>g.done);return `<b>${WTH[world][0]}</b><div class="qch"><span class="${td>=tt.length&&tt.length?'ok':''}"><i style="color:#c9a7ff">◆</i>${td}/${tt.length}</span><span class="${hu?'ok':''}"><i style="color:#7dff8a">+</i>${hu?'✓':'—'}</span><span class="${gg?'ok':''}"><i style="color:#ff6a5a">☠</i>${gg?'✓':'—'}</span><span class="${LV.bossDown?'ok':''}"><i>👑</i>${LV.bossDown?'✓':'—'}</span></div>`})():`${mode==='inf'?'Infinito · Andar '+phase:mode==='boss'?'Desafio do chefe':mode==='gold'?'Masmorra do ouro':'Mundo '+world+' · Fase '+phase}<small>${isBoss?(boss?'Derrote o chefe':clearT>0?'Vá pro portal':'Prepare-se'):(clearT>0?'Vá pro portal':EXP?(()=>{const a=LV.rooms.filter(m=>m.arena),cm=LV.rooms[LV.cur];return cm&&cm.arenaOn?`Horda · faltam ${cm.q-cm.k+E.filter(e=>!e.dead&&!e.idle).length}`:`Arenas ${a.filter(m=>m.done).length}/${a.length} · Guardião ${LV.guardDone?'✓':'✗'}`})():(()=>{const m=LV.rooms[LV.cur];return m.done?'Siga pelo portão':`Sala ${LV.cur+1}/${LV.rooms.length} · Faltam ${m.q-m.k+E.filter(e=>!e.dead).length}`})())}</small>`;
 const bb=$('bossbar');if(boss){bb.style.display='block';$('bossname').textContent=boss.type==='golem'?'Golem de pedra':'Rei Lich';bb.querySelector('i').style.width=(Math.max(0,boss.hp)/boss.maxHp*100)+'%'}else bb.style.display='none'}

/* ---------- menu ---------- */
const UPS=[['vida','Vida','+15 de vida máxima'],['dano','Dano','+8% de dano'],['vel','Velocidade','+5% de velocidade'],['ima','Ímã','+20% de alcance de coleta']];
const cost=l=>[15,30,50,80,120][l];
const SICON={arma:'<svg viewBox="0 0 24 24"><path d="M19 2h3v3L9.5 17.5l1.8 1.8-1.4 1.4-2-2L5 21.6 2.4 19l2.9-2.9-2-2 1.4-1.4 1.8 1.8z"/></svg>',armadura:'<svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5.2 3.4 9.6 8 11 4.6-1.4 8-5.8 8-11V5z"/></svg>',amuleto:'<svg viewBox="0 0 24 24"><path d="M8 2h8l-4 5zM12 8a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm0 3.5L9.5 15 12 18.5 14.5 15z"/></svg>'};
const SNAME={arma:'Arma',armadura:'Armadura',amuleto:'Amuleto'};
const ICL=['mago','guerreiro','assassino','arqueiro','necromante','curandeiro'];
const ISV={
mago_arma:'<path d="M14 58 46 26" stroke="#5a3418" stroke-width="7" stroke-linecap="round"/><path d="M14 58 46 26" stroke="#a8692e" stroke-width="3.5" stroke-linecap="round"/><circle cx="49" cy="15" r="11" fill="url(#G)"/><circle cx="45" cy="11" r="3.5" fill="#fff" opacity=".85"/><path d="M40 24l6 6 6-12" fill="none" stroke="#5a3418" stroke-width="4" stroke-linecap="round"/>',
guerreiro_arma:'<path d="M50 6 56 8 58 14 26 46 18 38z" fill="url(#S)"/><path d="M50 9 23 36" stroke="#fff" stroke-width="2" opacity=".7"/><path d="M14 34 30 50" stroke="url(#G)" stroke-width="7" stroke-linecap="round"/><path d="M10 54 22 42" stroke="#5a3418" stroke-width="7" stroke-linecap="round"/><circle cx="9" cy="55" r="4.5" fill="url(#G)"/>',
assassino_arma:'<path d="M10 8 36 34 30 38 6 12z" fill="url(#S)"/><path d="M54 8 28 34 34 38 58 12z" fill="url(#S)"/><path d="M26 40 14 52M38 40 50 52" stroke="#3a2418" stroke-width="7" stroke-linecap="round"/><path d="M24 34 34 44M40 34 30 44" stroke="url(#G)" stroke-width="5" stroke-linecap="round"/>',
arqueiro_arma:'<path d="M22 6c22 8 30 40 0 52" fill="none" stroke="#5a3418" stroke-width="8" stroke-linecap="round"/><path d="M22 6c22 8 30 40 0 52" fill="none" stroke="url(#G)" stroke-width="4" stroke-linecap="round"/><path d="M22 6v52" stroke="#e8e0d0" stroke-width="2"/><path d="M10 32h40" stroke="#8a5a2e" stroke-width="3"/><path d="M50 32l-8-5v10z" fill="url(#S)"/>',
curandeiro_arma:'<path d="M32 22v38" stroke="#5a3418" stroke-width="7" stroke-linecap="round"/><path d="M32 22v38" stroke="url(#G)" stroke-width="3.5"/><path d="M32 2l12 12-12 12-12-12z" fill="url(#G)"/><path d="M32 7v14M25 14h14" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
necromante_arma:'<path d="M40 60 40 8" stroke="#3a2418" stroke-width="7" stroke-linecap="round"/><path d="M40 8C26 2 10 10 8 26c8-10 20-12 32-8" fill="url(#S)"/><path d="M38 12C26 9 16 14 12 22" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/><circle cx="40" cy="8" r="5" fill="url(#G)"/>',
mago_armadura:'<path d="M20 10h24l10 14-6 4v30H16V28l-6-4z" fill="url(#G)"/><path d="M28 10l4 10 4-10" fill="#0003"/><path d="M32 20v38" stroke="#ffd76b" stroke-width="4"/><path d="M16 54h32" stroke="#ffd76b" stroke-width="4"/><path d="M20 16c4 4 8 4 12 4" stroke="#fff8" stroke-width="2" fill="none"/>',
guerreiro_armadura:'<path d="M12 12c8-4 14 2 20 2s12-6 20-2l2 16-8 6v22H18V34l-8-6z" fill="url(#S)"/><path d="M18 34h28M32 14v42" stroke="url(#G)" stroke-width="4"/><path d="M16 16c6-2 10 2 14 2" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>',
assassino_armadura:'<path d="M32 4c-10 0-16 8-16 18L8 58h48l-8-36c0-10-6-18-16-18z" fill="url(#G)"/><path d="M24 22c0-6 4-10 8-10s8 4 8 10-4 8-8 8-8-2-8-8z" fill="#0c0a1e"/><circle cx="32" cy="36" r="3" fill="#e5484d"/><path d="M20 16c2-6 6-8 10-8" stroke="#fff6" stroke-width="2" fill="none"/>',
arqueiro_armadura:'<path d="M14 10h12l6 6 6-6h12l4 16-6 2v30H16V28l-6-2z" fill="url(#G)"/><path d="M32 16v42" stroke="#3a2418" stroke-width="3"/><path d="M16 40h32" stroke="#3a2418" stroke-width="5"/><rect x="28" y="37" width="8" height="6" fill="#ffd76b"/><circle cx="26" cy="24" r="2" fill="#ffd76b"/><circle cx="38" cy="24" r="2" fill="#ffd76b"/>',
curandeiro_armadura:'<path d="M18 10h28l10 14-6 4v30H14V28l-6-4z" fill="#f3efe4"/><path d="M18 10h28l10 14-6 4v30H14V28l-6-4z" fill="url(#G)" opacity=".45"/><path d="M32 22v20M24 30h16" stroke="#ffd76b" stroke-width="5" stroke-linecap="round"/><path d="M14 52h36" stroke="#ffd76b" stroke-width="4"/>',
necromante_armadura:'<path d="M32 4c-10 0-15 8-15 16L10 52l6 6 6-6 5 6 5-6 5 6 5-6 6 6 6-6-7-32c0-8-5-16-15-16z" fill="url(#G)"/><path d="M25 20c0-5 3-8 7-8s7 3 7 8-3 7-7 7-7-2-7-7z" fill="#0c0a1e"/><circle cx="29" cy="20" r="1.8" fill="#7dff6a"/><circle cx="35" cy="20" r="1.8" fill="#7dff6a"/>',
mago_amuleto:'<path d="M20 52h24l-4-8H24z" fill="#5a3418"/><circle cx="32" cy="28" r="18" fill="url(#G)"/><circle cx="26" cy="22" r="6" fill="#fff" opacity=".6"/><path d="M24 34c6 4 12 2 16-4" stroke="#fff6" stroke-width="2" fill="none"/>',
guerreiro_amuleto:'<path d="M20 4l12 16 12-16" fill="none" stroke="#c0392b" stroke-width="6"/><circle cx="32" cy="38" r="18" fill="url(#S)"/><circle cx="32" cy="38" r="12" fill="url(#G)"/><path d="M32 30l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="#fff" opacity=".85"/>',
assassino_amuleto:'<circle cx="32" cy="38" r="17" fill="none" stroke="url(#S)" stroke-width="8"/><path d="M32 6l10 12-10 10-10-10z" fill="url(#G)"/><path d="M29 12l3-3 3 3" stroke="#fff" stroke-width="2" fill="none"/>',
arqueiro_amuleto:'<path d="M18 16h22l4 42H22z" fill="#6b4423"/><path d="M18 16h22l4 42H22z" fill="url(#G)" opacity=".5"/><path d="M24 16 22 4M30 16V2M36 16l4-12" stroke="#5a3418" stroke-width="3"/><path d="M19 6l3-4 3 4zM27 4l3-4 3 4zM37 6l3-4 3 3z" fill="#e5484d"/><path d="M20 30h22" stroke="#ffd76b" stroke-width="3"/>',
curandeiro_amuleto:'<path d="M22 6q10 10 20 0" fill="none" stroke="#ffd76b" stroke-width="3"/><path d="M32 12l14 20-14 26-14-26z" fill="url(#G)"/><path d="M32 22v24M24 32h16" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
necromante_amuleto:'<path d="M14 28c0-12 8-20 18-20s18 8 18 20c0 6-3 10-6 12v8H20v-8c-3-2-6-6-6-12z" fill="url(#S)"/><circle cx="25" cy="28" r="5" fill="#0c0a1e"/><circle cx="39" cy="28" r="5" fill="#0c0a1e"/><circle cx="25" cy="28" r="2" fill="url(#G)"/><circle cx="39" cy="28" r="2" fill="url(#G)"/><path d="M26 48v6M32 48v6M38 48v6" stroke="#0c0a1e" stroke-width="2"/>'};
function itemSVG(c,sl,col,px){const cc=COLS[col][1],id='g'+Math.random().toString(36).slice(2,7),b=ISV[c+'_'+sl]||'';return`<svg class="isv" width="${px}" height="${px}" viewBox="0 0 64 64"><defs><linearGradient id="${id}G" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="${cc}"/><stop offset="1" stop-color="${cc}" stop-opacity=".75"/></linearGradient><linearGradient id="${id}S" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#c8d2de"/><stop offset="1" stop-color="#6b7888"/></linearGradient></defs><g stroke-linejoin="round" style="filter:drop-shadow(0 2px 0 #0c0a2e)">${b.replace(/url\(#G\)/g,`url(#${id}G)`).replace(/url\(#S\)/g,`url(#${id}S)`)}</g></svg>`}function icoI(c,sl){return ICL.indexOf(c)*3+SLOTS.indexOf(sl)}
function icoH_old(c,sl,px,col){px=px||48;col=col||0;if(ISV[c+'_'+sl])return itemSVG(c,sl,col,px);return`<span class="ic" style="width:${px}px;height:${px}px;background-size:${18*px}px ${5*px}px;background-position:-${icoI(c,sl)*px}px -${col*px}px"></span>`}
function buildEq(){const o=CS(),c=cls,inv=[...o.inv].sort((a,b)=>b.c-a.c||b.p-a.p||SLOTS.indexOf(a.s)-SLOTS.indexOf(b.s));$('eqsum').textContent=`Nível ${charLvl(c)}`;
 const eqi=SLOTS.map(sl=>o.inv.find(i=>i.u===o.eq[sl]));const full=eqi.every(i=>i&&i.set);
 const groups={};for(const it of o.inv)if(it.c<4){const k=it.s+'|'+it.c;groups[k]=(groups[k]||0)+1}
 const esc=t=>String(t).replace(/[&<>"']/g,m=>'&#'+m.charCodeAt(0)+';');
 let sel=o.inv.find(i=>i.u===selIt);
 const det=it=>{const eqd=o.eq[it.s]===it.u,cost=upCost(it),cur=o.inv.find(i=>i.u===o.eq[it.s]);return`<div class="idet" style="border-color:${COLS[it.c][1]}"><b style="color:${COLS[it.c][1]}">${esc(iname(it))}</b> <small>${COLS[it.c][0]} · ${SNAME[it.s]}</small><p>${itxt(it)}${!eqd&&cur?`<br><span style="opacity:.7">Usando agora: ${itxt(cur)}</span>`:''}${it.set?`<br><span style="color:var(--gold)">Peça do conjunto ${SETN[c]}</span>`:''}</p><div class="row">${eqd?`<button data-a="uneq" data-u="${it.u}" style="background:linear-gradient(#8a8aa8,#5a5a7a);color:#fff">Desequipar</button>`:(it.cl&&it.cl!==c?`<button disabled>Só ${NAMES[it.cl]}</button>`:`<button data-a="eq" data-u="${it.u}">Equipar</button>`)}<button data-a="up" data-u="${it.u}" ${it.p>=5||o.coins<cost?'disabled':''}>${it.p>=5?'Nível máx':'Melhorar · '+cost}</button><button data-a="sell" data-u="${it.u}" ${eqd?'disabled':''} style="flex:.7;background:#6b3a2a;color:#fff">Vender · ${8*(it.c+1)}</button></div></div>`};
 const empties=Math.max(30-inv.length,(Math.ceil((inv.length+1)/6)*6)-inv.length);
 $('eq').innerHTML=`<div class="eqslots">${SLOTS.map((sl,i)=>{const it=eqi[i];return`<button class="eqs" data-a="pick" data-u="${it?it.u:''}" style="border-color:${it?COLS[it.c][1]:'#4a3a2e'};color:${it?COLS[it.c][1]:'#6a5a4a'};background:${it?COLS[it.c][1]+'22':'#0006'}">${it?icoH(c,sl,34,it.c):SICON[sl]}<small>${SNAME[sl]}</small>${it?`<b>${esc(iname(it))}</b>`:'<small>vazio</small>'}</button>`}).join('')}</div>
 <p style="margin:8px 0 0;font-size:12px;opacity:.8">Conjunto ${SETN[c]}: com as 3 peças, +15% de dano e +10% de vida. ${full?'<b style="color:var(--gold)">Ativo!</b>':''}</p>
 ${sel?det(sel):''}
 <div class="invh"><span>Inventário</span><small class="coins">${o.inv.length}/60</small></div>
 <div class="invg">${inv.map(it=>`<button class="inv${it.u===selIt?' sel':''}" data-a="pick" data-u="${it.u}" style="border-color:${COLS[it.c][1]};color:${COLS[it.c][1]};background:linear-gradient(${COLS[it.c][1]},${COLS[it.c][1]}77)">${icoH(c,it.s,38,it.c)}${o.eq[it.s]===it.u?'<u>E</u>':''}${it.p?`<i>+${it.p}</i>`:''}</button>`).join('')}${'<div class="inv empty"></div>'.repeat(empties)}</div>
 ${inv.length?'':'<p style="margin:8px 0 0;opacity:.8;font-size:13px">Itens caem de inimigos (principalmente elites e acampamentos), de chefes e de baús.</p>'}
 ${Object.entries(groups).filter(g=>g[1]>=3).map(([k,n])=>{const[sl,cc]=k.split('|');return`<div class="forge"><span><b>Fornalha</b><br>3 × ${INAME[c][sl]} ${COLS[cc][0]} → 1 ${COLS[+cc+1][0]}</span><button data-a="forge" data-k="${k}">Fundir</button></div>`}).join('')}
 <button class="eqb" data-a="shop">Abrir baús na loja</button>`}
$('eq').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const o=CS(),a=b.dataset.a;
 if(a==='shop'){setTab('loja');return}
 if(a==='pick'){selIt=b.dataset.u&&selIt!==b.dataset.u?b.dataset.u:null;buildEq();return}
 if(a==='sell'){const it=o.inv.find(i=>i.u===b.dataset.u);if(it&&o.eq[it.s]!==it.u){o.inv=o.inv.filter(i=>i!==it);o.coins+=8*(it.c+1);selIt=null}}
 if(a==='buy'&&o.coins>=60){o.coins-=60;const ni=mkItem(SLOTS[R()*3|0],rollCol(1));if(addItem(ni))selIt=ni.u}
 else if(a==='eq'){const it=o.inv.find(i=>i.u===b.dataset.u);if(it&&(!it.cl||it.cl===cls))o.eq[it.s]=it.u}
 else if(a==='uneq'){const it=o.inv.find(i=>i.u===b.dataset.u);if(it&&o.eq[it.s]===it.u)delete o.eq[it.s]}
 else if(a==='up'){const it=o.inv.find(i=>i.u===b.dataset.u);if(it){const cost=upCost(it);if(it.p<5&&o.coins>=cost){o.coins-=cost;it.p++}}}
 else if(a==='forge'){doForge(b.dataset.k)}
 save();buildMenu()});
function doForge(k){const o=CS();const[sl,cc]=k.split('|');const cands=o.inv.filter(i=>i.s===sl&&i.c===+cc).sort((x,y)=>(o.eq[sl]===x.u)-(o.eq[sl]===y.u)||x.p-y.p).slice(0,3);if(cands.length!==3)return null;qadd('forge');const set=cands.some(i=>i.set);o.inv=o.inv.filter(i=>!cands.includes(i));if(cands.some(i=>i.u===o.eq[sl]))o.eq[sl]=null;const ni=mkItem(sl,+cc+1,set);o.inv.push(ni);if(!o.eq[sl])o.eq[sl]=ni.u;return ni}
function buildRec(){const I2=S.inf||{},ik=Object.keys(I2).sort((a,b)=>I2[b]-I2[a]);setTimeout(()=>{const el=$('recinf');if(el)el.innerHTML=ik.length?ik.map((k,i)=>`<div class="it"><b style="color:var(--gold);width:22px">${i+1}º</b><span><b>${NAMES[k]}</b><small>Andar ${I2[k]}</small></span></div>`).join(''):'<p style="margin:0;opacity:.8">Ninguém jogou o modo infinito ainda.</p>'});const R2=S.rec||{};const ks=Object.keys(R2).sort((a,b)=>(R2[b].w*100+R2[b].ph)-(R2[a].w*100+R2[a].ph)||R2[b].lvl-R2[a].lvl);$('rec').innerHTML=ks.length?ks.map((k,i)=>{const r=R2[k];return`<div class="it"><b style="color:var(--gold);width:22px">${i+1}º</b><span><b>${NAMES[k]}</b><small>Mundo ${r.w} · Fase ${r.ph} · Nível ${r.lvl} · ${r.k} abates · ${r.d}</small></span></div>`}).join('')+'<small style="opacity:.7">Por enquanto são os seus recordes neste aparelho. O ranking entre jogadores vem junto com o online.</small>':'<p style="margin:0;opacity:.8">Nenhum recorde ainda. Termine uma partida pra aparecer aqui.</p>'}
const CDESC={mago:'Magia à distância: mísseis, fogo, raios, gelo e meteoros. Pouca vida.',guerreiro:'Corpo a corpo: espadadas, redemoinho, machados e pisões. Mais vida e armadura.',assassino:'Rápido e letal: adagas, golpes das sombras, veneno e execução. Pouca vida.',arqueiro:'Ataca de longe: flechas, chuva de flechas, armadilhas e um falcão.',necromante:'Invoca esqueletos que lutam por você, drena vida e amaldiçoa.',curandeiro:'Se cura sozinho: luz sagrada, aura, escudo divino e anjos.'};
let tab='mapa',selNode=null;
function setTab(t){tab=t;try{$('hub').classList.toggle('town',t==='mapa')}catch(e){}try{$('psheet').classList.remove('on');$('tdlg').classList.remove('on');if(t==='mapa')setTimeout(townHud,0)}catch(e){}if(t==='mapa')setTimeout(buildMap,30);document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x.id==='t-'+t));document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));$('tabs').scrollTop=0}
document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>setTab(b.dataset.t));
let hsub='heroi',selIt=null;function setH(h){hsub=h;document.querySelectorAll('.subt button').forEach(b=>b.classList.toggle('on',b.dataset.h===h));document.querySelectorAll('.hpane').forEach(x=>x.classList.toggle('on',x.id==='hp-'+h))}
document.querySelectorAll('.subt button').forEach(b=>b.onclick=()=>setH(b.dataset.h));document.querySelectorAll('#show .gs').forEach(g=>g.onclick=()=>setH('equip'));$('avatar').onclick=()=>setTab('heroi');
const CKN=['comum','rara','épica'],CKF=['grayscale(1) brightness(1.5)','hue-rotate(175deg) saturate(1.6)','hue-rotate(235deg) saturate(1.8)'];function ckeys(){if(!S.ck)S.ck=[3,1,0];return S.ck}function addCK(t,n){ckeys();S.ck[t]=Math.min(99,S.ck[t]+n);save()}function ckImg(t,px){return`<img class="pxk" src="lpc/ui_key.png" alt="chave ${CKN[t]}" style="filter:${CKF[t]};width:${px||16}px;height:${px||16}px">`}
function addKey(n){keysNow();S.keys.n=Math.min(9,S.keys.n+n);save()}
function keysNow(){const per=2*3600e3,k=S.keys||(S.keys={n:3,t:Date.now()});while(k.n<3&&Date.now()-k.t>=per){k.n++;k.t+=per}if(k.n>=3)k.t=Date.now();return k}
function useKey(){const k=keysNow();if(k.n<1)return false;if(k.n===3)k.t=Date.now();k.n--;save();return true}
const MAPBG={};
function makeMapBG(w,VH,P){VH=VH||650;const H2=VH*2,key=w+'_'+VH+'_'+P.length;if(MAPBG[key])return MAPBG[key];if(!LI.m_grass||!LI.m_castle)return null;const c=document.createElement('canvas');c.width=720;c.height=H2;const g=c.getContext('2d');g.imageSmoothingEnabled=false;const rr=rng(w*7919+3);
 for(let y=0;y<H2;y+=64)for(let x=0;x<720;x+=64){g.drawImage(LI.m_grass,0,160,32,32,x,y,64,64)}
 for(let i=0;i<H2/50;i++){const x=rr()*720,y=rr()*H2;g.drawImage(LI.m_grass,0,64,96,96,x-60,y-60,120,120)}
 const pts=P.map(q=>[q[0]*2,q[1]*2]);const LP=pts[pts.length-1],CY=Math.max(120,LP[1]-60);pts.push([LP[0]*.5+210,CY+40],[420,CY]);
 const pc=document.createElement('canvas');pc.width=pc.height=64;const pg=pc.getContext('2d');pg.imageSmoothingEnabled=false;pg.drawImage(LI.m_dirt,32,160,32,32,0,0,64,64);const pat=g.createPattern(pc,'repeat');
 g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(pts[0][0],H2+40);for(const q of pts)g.lineTo(q[0],q[1]);g.strokeStyle='rgba(60,38,18,.75)';g.lineWidth=58;g.stroke();g.strokeStyle=pat;g.lineWidth=46;g.stroke();
 const FL=[[6,3,19,24],[136,7,16,16],[162,37,29,24],[38,39,20,15],[7,40,18,16],[13,98,18,16],[95,104,19,24],[9,72,15,14],[1,112,18,16]],near=(x,y,d)=>pts.some(q=>Math.hypot(q[0]-x,q[1]-y)<d);
 for(let i=0;i<H2/16;i++){const x=rr()*720,y=CY+rr()*(H2-CY);if(near(x,y,40))continue;const q=FL[rr()*FL.length|0];g.drawImage(LI.m_flowers,q[0],q[1],q[2],q[3],x,y,q[2]*2,q[3]*2)}
 if(LI.m_rock)for(let i=0;i<H2/120;i++){const x=rr()*720,y=CY+rr()*(H2-CY);if(near(x,y,60))continue;g.drawImage(LI.m_rock,0,0,40,32,x,y,80,64)}
 const PP=[];for(let i=0;i<pts.length-1;i++)for(let k=0;k<1;k+=.1)PP.push([pts[i][0]+(pts[i+1][0]-pts[i][0])*k,pts[i][1]+(pts[i+1][1]-pts[i][1])*k]);const nearP=(x,y,d)=>PP.some(q=>Math.abs(q[0]-x)<d&&q[1]>y-d*.6&&q[1]<y+170);
 const trees=[];for(let i=0;i<H2/18;i++){const x=rr()*720,y=rr()*(H2+150);if(nearP(x,y,110)||x>140&&x<700&&y<CY+40)continue;trees.push([x,y,rr()<.7])}trees.sort((a,b)=>a[1]-b[1]);
 for(const [x,y,pine] of trees){g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(x,y,40,14,0,0,7);g.fill();if(pine)g.drawImage(LI.m_tree,4,101,85,91,x-85,y-170,170,182);else g.drawImage(LI.m_tree,1,0,94,80,x-94,y-150,188,160)}
 // castle
 const cx=420,by=CY;g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(cx,by,260,26,0,0,7);g.fill();
 g.drawImage(LI.m_castle,160,32,192,224,cx-192,by-448,384,448);
 g.drawImage(LI.m_castle,32,0,96,352,cx-192-150,by-500,150,500);g.save();g.translate(cx+192+150,0);g.scale(-1,1);g.drawImage(LI.m_castle,32,0,96,352,0,by-500,150,500);g.restore();
 if(w>1){g.globalCompositeOperation='color';g.fillStyle=WTH[w][2];g.globalAlpha=.7;g.fillRect(0,0,720,H2);g.globalAlpha=1;g.globalCompositeOperation='source-over';if(w===2||w===8){g.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<220;i++){const x=rr()*720,y=rr()*H2,r=1+rr()*2.5;g.fillRect(x,y,r*2,r*2)}}if(w===5){for(let i=0;i<60;i++){g.fillStyle=`rgba(255,${120+rr()*80|0},40,.8)`;g.fillRect(rr()*720,rr()*H2,3,3)}}}
 const vg=g.createRadialGradient(360,H2/2,H2*.25,360,H2/2,H2*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=vg;g.fillRect(0,0,720,H2);
 return MAPBG[key]=c.toDataURL()}
const BOSSIMG={};function bossImg(k){if(BOSSIMG[k])return BOSSIMG[k];const im=LI[k+'_walk'];if(!im)return null;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(im,0,128,64,64,0,0,64,64);return BOSSIMG[k]=c.toDataURL()}
function goSide(g){if(g==='tal'){setTab('heroi');setH('tal')}else if(g==='equip'){setTab('heroi');setH('equip')}else if(g==='map'){$('mapmodal').classList.add('on');requestAnimationFrame(()=>{const el=document.querySelector('.node.here'),w=$('mapwrap');if(el&&w){const r1=el.getBoundingClientRect(),r2=w.getBoundingClientRect();w.scrollTop+=r1.top-r2.top-w.clientHeight/2}})}else setTab(g)}
document.addEventListener('click',e=>{const pl=e.target.closest('.plus');if(pl){setTab(pl.dataset.go);return}const b=e.target.closest('.sbtn');if(b)goSide(b.dataset.go);if(e.target.closest('#mmclose')||e.target.closest('#mmplay'))$('mapmodal').classList.remove('on')});
function homeInfo(){const best=bestAll(world),n=Math.min(selNode||Math.min(best+1,NPH()),NPH()),ST2=STORY[world];const hs=$('hsname');if(!hs)return;hs.textContent=LOCKW?`${WTH[world][0]} · ${NPH()} fases`:`Fase ${n}: ${ST2.n[n-1]}`;if($('htrack'))$('htrack').innerHTML=Array.from({length:10},(_,i)=>`<i class="${i+1===n?'c':i+1<=best?'d':''} ${i===4||i===9?'b':''}">${i===4||i===9?'☠':i+1}</i>`).join('')}
function drawIsland(t){const c=$('island');if(!c)return;const cw=Math.round(c.clientWidth*2),ch=Math.round(c.clientHeight*2);if(cw<10||ch<10)return;if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cw,ch);const SC=Math.min(cw/720,ch/720)*1.05;g.setTransform(SC,0,0,SC,cw/2-360*SC,ch/2-360*SC+Math.sin(t*1.2)*6*SC);g.imageSmoothingEnabled=false;
 // clouds
 g.fillStyle='rgba(255,255,255,.55)';for(let i=0;i<6;i++){const x=((i*170+t*12)%1000)-140,y=120+((i*97)%380);g.beginPath();g.ellipse(x,y,70,22,0,0,TAU);g.ellipse(x+40,y-12,50,20,0,0,TAU);g.fill()}
 // island body
 g.save();g.beginPath();g.ellipse(360,430,250,80,0,0,TAU);g.clip();if(LI.m_grass){for(let y=340;y<520;y+=64)for(let x=100;x<620;x+=64)g.drawImage(LI.m_grass,0,160,32,32,x,y,64,64)}g.restore();
 g.fillStyle='#6b4423';g.beginPath();g.moveTo(110,440);g.quadraticCurveTo(360,780,610,440);g.quadraticCurveTo(360,520,110,440);g.fill();
 g.fillStyle='#4a2e16';g.beginPath();g.moveTo(170,470);g.quadraticCurveTo(360,720,550,470);g.quadraticCurveTo(360,530,170,470);g.fill();
 for(let i=0;i<9;i++){g.fillStyle=i%2?'#7a5030':'#5a3a20';const x=150+i*48,y=470+Math.sin(i)*10;g.fillRect(x,y,26,40+((i*37)%60))}
 g.strokeStyle='#2e1c0c';g.lineWidth=6;g.beginPath();g.ellipse(360,430,250,80,0,0,Math.PI);g.stroke();
 if(LI.m_tree){for(const [x,y,s2] of [[170,430,1.3],[560,440,1.3],[220,470,1.1],[510,480,1]]){g.drawImage(LI.m_tree,4,101,85,91,x-85*s2/2*1.2,y-91*s2*1.2,85*s2*1.2,91*s2*1.2)}}
 if(LI.m_castle){g.drawImage(LI.m_castle,160,32,192,224,360-110,430-256,220,256);g.drawImage(LI.m_castle,32,0,96,352,360-110-70,430-300,70,300);g.save();g.translate(360+110+70,0);g.scale(-1,1);g.drawImage(LI.m_castle,32,0,96,352,0,430-300,70,300);g.restore()}
 if(world>1){g.globalCompositeOperation='source-atop';g.fillStyle=WTH[world][1];g.fillRect(0,0,720,720);g.globalCompositeOperation='source-over'}
 // hero in front
 const old=X;X=g;g.save();g.translate(360,500);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(0,0,34,10,0,0,TAU);g.fill();drawHero(cls,2,false,0,3.2);g.restore();X=old}
function bestAll(w){let b=0;for(const k in(S.rec||{})){const rc=S.rec[k];b=Math.max(b,rc.w>w?NPH(w):rc.w===w?rc.ph-1:0)}return Math.max(b,(S.prog||{})[w]||0)}
let LOCKW=false;function buildMap(){LOCKW=world>Math.max(1,S.mundo||1);const r=loadRun(),best=LOCKW?0:bestAll(world),cur=r&&r.cls===cls&&r.world===world&&(r.mode||'hist')==='hist'?r.ph:0,ST2=STORY[world];
 const mwE=$('mapwrap'),cw0=mwE&&mwE.clientWidth||360,ch0=mwE&&mwE.clientHeight||650,VH=Math.max(480,Math.round(360*ch0/cw0)),u=VH/ch0,TOP=118*u+40,BOT=VH-172*u-30;$('map').setAttribute('viewBox',`0 0 360 ${VH}`);
 const NN=NPH(),COLS2=NN<=10?3:4,ROWS=Math.ceil((NN-1)/COLS2),pts=[];for(let i=0;i<NN;i++){const last=i===NN-1,row=last?ROWS:Math.floor(i/COLS2),col=i%COLS2,cc=row%2?COLS2-1-col:col,y=BOT-(BOT-TOP)*row/ROWS-(!last&&COLS2===3&&cc===1?14:0),x=last?180:(COLS2===3?95+cc*85:84+cc*64);pts.push([x,y])}
 let h=`<defs><radialGradient id="gn" cx=".35" cy=".3"><stop offset="0" stop-color="#8a7058"/><stop offset="1" stop-color="#3a2a20"/></radialGradient><radialGradient id="gd" cx=".35" cy=".3"><stop offset="0" stop-color="#ffd36b"/><stop offset="1" stop-color="#a8641a"/></radialGradient><radialGradient id="gb" cx=".35" cy=".3"><stop offset="0" stop-color="#c0404c"/><stop offset="1" stop-color="#4a0f18"/></radialGradient><radialGradient id="gl" cx=".35" cy=".3"><stop offset="0" stop-color="#4a4038"/><stop offset="1" stop-color="#1e1814"/></radialGradient><radialGradient id="glow"><stop offset="0" stop-color="#f5b83d" stop-opacity=".55"/><stop offset="1" stop-color="#f5b83d" stop-opacity="0"/></radialGradient></defs>`;
 const ice=world===2,c1=ice?'#2a3a4c':'#2b2230',c2=ice?'#9be7ff':'#f5b83d';
 const bg=makeMapBG(world,VH,pts);if(bg)h+=`<image href="${bg}" x="0" y="0" width="360" height="${VH}" preserveAspectRatio="none" style="image-rendering:pixelated"/>`;else{h+=`<g fill="${c1}"><path d="M110 50h20v-30h12v16h16v-16h12v30h20v-45h14v15h12v-15h14v45h20v-30h12v16h16v-16h12v30h20v30H110z" opacity=".9"/></g>`;h+=`<polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#6b5544" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`}

 const doneN=Math.max(best,cur?cur-1:0);if(doneN>0)h+=`<polyline points="${pts.slice(0,doneN+1).map(p=>p.join(',')).join(' ')}" fill="none" stroke="${c2}" stroke-width="5" stroke-dasharray="2 10" stroke-linecap="round"/>`;
 pts.forEach(([x,y],i)=>{const n=i+1,bossN=n%5===0||n===NPH(),done=n<=best,here=!LOCKW&&(cur?n===cur:n===Math.min(best+1,NPH())),Rr=bossN?26:19,sel=selNode===n;
  const lock=LOCKW||n>Math.min(best+1,NPH());
  h+=`<g class="node${here?' here':''}" data-n="${n}">${here?`<circle cx="${x}" cy="${y}" r="40" fill="url(#glow)"><animate attributeName="r" values="34;46;34" dur="1.6s" repeatCount="indefinite"/></circle>`:''}<circle cx="${x}" cy="${y+5}" r="${Rr}" fill="#000" opacity=".55"/><circle cx="${x}" cy="${y}" r="${Rr}" fill="url(#${done?'gd':bossN?'gb':lock?'gl':'gn'})" stroke="${sel?'#fff':done||here?c2:'#2a1d16'}" stroke-width="${sel?4:3}"/><circle cx="${x}" cy="${y}" r="${Rr-5}" fill="none" stroke="#ffffff" stroke-opacity=".18" stroke-width="2"/>`;
  const bi=bossN&&bossImg(n===NPH()?'lich':'golem');
  h+=bossN?(bi?`<image href="${bi}" x="${x-26}" y="${y-30}" width="52" height="52" style="image-rendering:pixelated${lock?';opacity:.45':''}"/>`:'')+`<text x="${x}" y="${y+Rr+14}" text-anchor="middle" font-family="Lilita One" font-size="12" fill="#ff8a8a" stroke="#000" stroke-width="3" paint-order="stroke">${n===NPH()?'CHEFÃO':'MINI CHEFE'}</text>`:lock?`<path d="M${x-6} ${y-1}h12v9h-12zM${x-4} ${y-1}v-3a4 4 0 0 1 8 0v3" fill="none" stroke="#8a7a6a" stroke-width="2.4"/>`:`<text x="${x}" y="${y+6}" text-anchor="middle" font-family="Lilita One" font-size="17" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${n}</text>`;
  if(done)h+=`<path d="M${x} ${y-Rr-12}l3 6 6.5 1-4.7 4.6 1.1 6.4-5.9-3.1-5.9 3.1 1.1-6.4-4.7-4.6 6.5-1z" fill="#ffd23f" stroke="#7a4a00" stroke-width="1.2"/>`;
  h+=`</g>`});
 const hn=cur||Math.min(best+1,NPH()),[hx,hy]=pts[hn-1];
 let img='';try{const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.setTransform(2.6,0,0,2.6,48,62);const old=X;X=g;SPR[cls](1,false,0);X=old;img=c.toDataURL()}catch(e){}
 if(img&&!LOCKW)h+=`<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0" dur="1.1s" repeatCount="indefinite"/><ellipse cx="${hx}" cy="${hy-22}" rx="14" ry="4" fill="#000" opacity=".35"/><image href="${img}" x="${hx-30}" y="${hy-80}" width="60" height="60"/></g>`;
 if(LOCKW)h+=`<rect x="0" y="0" width="360" height="${VH}" fill="#0c0a2e" opacity=".45"/><g transform="translate(180,${VH/2-10})"><circle r="40" fill="#241c78" stroke="#0c0a2e" stroke-width="5"/><path d="M-14 -2h28v24h-28zM-9 -2v-8a9 9 0 0 1 18 0v8" fill="none" stroke="#ffd76b" stroke-width="5"/><text y="66" text-anchor="middle" font-family="Lilita One" font-size="17" fill="#fff" stroke="#0c0a2e" stroke-width="4" paint-order="stroke">Vença o Mundo ${world-1} pra liberar</text><text y="88" text-anchor="middle" font-family="Lilita One" font-size="13" fill="#ffd76b" stroke="#0c0a2e" stroke-width="3" paint-order="stroke">${NPH()} fases · inimigos muito mais fortes</text></g>`;
 $('map').innerHTML=h;if(tab==='mapa'&&st==='menu')setTimeout(()=>{const el=document.querySelector('.node.here')||document.querySelector('.node'),w=$('mapwrap');if(el&&w){const r1=el.getBoundingClientRect(),r2=w.getBoundingClientRect();w.scrollTop+=r1.top-r2.top-(78+(w.clientHeight-78-190)/2)}},60);
 const n=selNode||hn;$('nodeinfo').innerHTML=`<b>Fase ${n}: ${ST2.n[n-1]}</b>${n===NPH()?' · chefão':n%5===0?' · mini chefe':''}<br>${ST2.l[n-1]}`;
 const cb=$('cont');if(r){cb.style.display='block';const same=r.cls===cls;cb.textContent=`Continuar · ${NAMES[r.cls]} · ${r.mode==='inf'?'Infinito · andar '+r.ph:'Mundo '+r.world+' · fase '+r.ph}`;cb.className=same?'big':'ghost';$('play').textContent=same?'Nova partida':`Jogar de ${NAMES[cls]} · Fase ${Math.min(selNode||Math.min(bestAll(world)+1,NPH()),NPH())}`;$('play').className=same?'ghost':'big'}else{cb.style.display='none';$('play').textContent=`JOGAR · Fase ${Math.min(selNode||Math.min(bestAll(world)+1,NPH()),NPH())}`;$('play').className='big'}$('play').disabled=LOCKW;if(LOCKW){$('cont').style.display='none';$('play').textContent=`🔒 Mundo ${world} bloqueado`}}
$('map').addEventListener('click',e=>{const g=e.target.closest('.node');if(!g)return;const n=+g.dataset.n;if(LOCKW||n>Math.min(bestAll(world)+1,NPH())){toastM('Fase bloqueada');return}selNode=n;buildMap();homeInfo()});
function toastM(t){const el=$('nodeinfo');if(el){el.innerHTML=`<b>${t}</b>`}}
const TALI={furia:'fist',precisao:'eye',rapidez:'clock',maestria:'star',vigor:'heart',couraca:'shield',recup:'drop',segunda:'spin',agil:'boot',ganancia:'magnet',saber:'book',escolha:'orb'},TALC=['#ff6a4a','#4fb3ff','#7dff8a'];
const TAL=[['Ataque',[['furia','Fúria','+3% de dano',5,q=>q.dmg+=.03],['precisao','Precisão','+2% de crítico',5,q=>q.crit+=.02],['rapidez','Rapidez','Recarga 3% mais rápida',3,q=>q.cd*=.97],['maestria','Maestria','+10% de dano e +10% de área',1,q=>{q.dmg+=.1;q.area*=1.1}]]],
 ['Defesa',[['vigor','Vigor','+8 de vida',5,q=>q.maxHp+=8],['couraca','Couraça','+2% de armadura',5,q=>q.armor=Math.min(.6,q.armor+.02)],['recup','Recuperação','+0,3 de vida por segundo',3,q=>q.regen+=.3],['segunda','Segunda chance','Uma vez por partida, volta com 30% da vida',1,q=>q.revive=1]]],
 ['Sorte',[['agil','Agilidade','+2% de velocidade',5,q=>q.spd*=1.02],['ganancia','Ganância','+10% de moedas',3,q=>q.coinMul=(q.coinMul||1)+.1],['saber','Sabedoria','+5% de XP',3,q=>q.xpMul*=1.05],['escolha','Mestria','+8% de dano e +8% de vida',1,q=>{q.dmg*=1.08;q.maxHp*=1.08}]]]];
function talPts(c){const o=CS(c);o.tal=o.tal||{};let used=0;for(const k in o.tal)used+=o.tal[k];return charLvl(c)-1+1-used+(o.btal||0)}
function brPts(c,bi,upto){const t=CS(c).tal||{};return TAL[bi][1].slice(0,upto).reduce((a,n)=>a+(t[n[0]]||0),0)}
function applyTal(q,c){const t=CS(c).tal||{};for(const[,ns]of TAL)for(const n of ns)for(let i=0;i<(t[n[0]]||0);i++)n[4](q)}
/* ícones de talento em pixel art */
const TICACHE={};
function talImg(k){if(TICACHE[k])return TICACHE[k];const cv=document.createElement('canvas');cv.width=cv.height=32;const g=cv.getContext('2d');
 const C=(x,y,r,f)=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()},R=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)},P=(pts,f)=>{g.fillStyle=f;g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fill()},E=(x,y,rx,ry,f)=>{g.fillStyle=f;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()};
 const sw=(rot,col)=>{g.save();g.translate(16,16);g.rotate(rot);P([[-2,-13],[0,-16],[2,-13],[2,4],[-2,4]],col);R(-6,4,12,2.5,'#8a5a32');R(-1.3,6.5,2.6,6,'#5a3a22');g.restore()};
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
 pixelate(cv);return TICACHE[k]=cv.toDataURL()}

function buildTal(){const o=CS(),t=o.tal=o.tal||{},pts=talPts(cls);$('talpts').textContent=`${pts} ponto${pts===1?'':'s'} livre${pts===1?'':'s'}`;
 $('tal').innerHTML=`<p class="desc" style="margin-top:0">Ganha 1 ponto por nível geral. Cada nó abre depois de gastar 3 pontos no anterior da mesma coluna.</p><div class="tb">${TAL.map(([bn,ns],bi)=>`<div class="br" style="--tc:${TALC[bi]}"><b class="brh">${bn}</b>${ns.map((n,i)=>{const r=t[n[0]]||0,open=brPts(cls,bi,i)>=i*3,can=open&&r<n[3]&&pts>0;return`${i?`<i class="tlink ${open?'on':''}"></i>`:''}<button class="tn2 ${r?'on':''} ${r>=n[3]?'max':''} ${can?'can':''}" data-t="${n[0]}" ${!open||(!can&&!r)?'disabled':''}><span class="tico"><img src="${talImg(n[0])}" alt="" draggable="false">${!open?'<em>🔒</em>':''}</span><b>${n[1]}</b><small>${n[2]}</small><span class="pips">${Array.from({length:n[3]},(_,k)=>`<u class="${k<r?'f':''}"></u>`).join('')}</span></button>`}).join('')}</div>`).join('')}</div><div style="margin-top:8px;text-align:right"><button class="eqb" id="talreset">Refazer talentos (grátis)</button></div>`}
$('tal').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const o=CS();o.tal=o.tal||{};if(b.id==='talreset'){o.tal={};save();buildMenu();return}const k=b.dataset.t;let n,bi,idx;TAL.forEach(([,ns],j)=>ns.forEach((x,i)=>{if(x[0]===k){n=x;bi=j;idx=i}}));if(!n)return;const r=o.tal[k]||0;if(r<n[3]&&talPts(cls)>0&&brPts(cls,bi,idx)>=idx*3){o.tal[k]=r+1;save();buildMenu()}});
function buildHero(){buildTal();{const o=CS();for(const sl of SLOTS){const it=o.inv.find(i=>i.u===o.eq[sl]),el=$('gs-'+sl);el.style.borderColor=it?COLS[it.c][1]:'#4a3a2e';el.innerHTML=it?`${icoH(cls,sl,36,it.c)}<span style="color:${COLS[it.c][1]}">${(ITYPE[cls]||ITYPE.mago)[sl][it.c]}${it.p?' +'+it.p:''}</span>`:`<span style="opacity:.6">${sl==='arma'?'Arma':sl==='armadura'?'Armadura':'Amuleto'}<br>vazio</span>`}}
const q=newPlayer(cls),o=CS(),L=charLvl(cls),nx=xpFor(L+1),pv=xpFor(L);$('clsdesc').textContent=CDESC[cls];$('hcls').textContent=NAMES[cls];{const pw=Math.round(q.maxHp*2+q.dmg*300+q.crit*400+q.spd*.5+q.armor*500+q.area*80);$('hpow').innerHTML=`<small>PODER</small><b>${pw}</b>`}
 $('hstats').innerHTML=`<div class="xp"><span>Nível ${L}</span><div class="xpbar"><i style="width:${Math.min(100,(o.xp-pv)/(nx-pv)*100)}%"></i></div></div>`+[['Vida',Math.round(q.maxHp)],['Dano','+'+Math.round((q.dmg-1)*100)+'%'],['Crítico',Math.round(q.crit*100)+'%'],['Veloc.',Math.round(q.spd)],['Armad.',Math.round(q.armor*100)+'%'],['Área','+'+Math.round((q.area-1)*100)+'%']].map(r=>`<div><b>${r[1]}</b><span>${r[0]}</span></div>`).join('')+atHTML()}
const CHESTS=[['Baú comum',100,0,'#b8b0a4','Qualquer cor',1],['Baú raro',375,1,'#4fb3ff','Raro ou melhor',1],['Baú épico',1000,2,'#b07cff','Épico ou melhor',2]];
function buildShop(){const o=CS();$('ckbar').innerHTML=[0,1,2].map(t=>`<span class="ckp">${ckImg(t,22)}<b>${ckeys()[t]}</b></span>`).join('');$('chests').innerHTML=CHESTS.map((c,i)=>`<div class="chest2" style="--cc:${c[3]}"><div class="cglow"></div><canvas class="ccv" width="96" height="80" data-ci="${i}"></canvas><b>${c[0]}</b><small>${c[4]}</small><button class="cbuy" data-ch="${i}" ${o.coins<c[1]||ckeys()[i]<1?'disabled':''}>${ckImg(i)}1 + <img class="pxk" src="lpc/ui_coin.png" alt="">${c[1]}</button></div>`).join('');
 for(const cv2 of document.querySelectorAll('.ccv')){const g=cv2.getContext('2d'),i=+cv2.dataset.ci;g.clearRect(0,0,96,80);g.imageSmoothingEnabled=false;if(LI.props){const d=PRD.chest;g.drawImage(LI.props,d[0],d[1],d[2],d[3],48-d[2]*1.3,80-d[3]*2.6,d[2]*2.6,d[3]*2.6);if(i>0){g.globalCompositeOperation='source-atop';g.fillStyle=CHESTS[i][3]+'66';g.fillRect(0,0,96,80);g.globalCompositeOperation='source-over'}}}
 {const g=$('sban').getContext('2d');g.clearRect(0,0,360,120);g.imageSmoothingEnabled=false;if(LI.floor)for(let y=0;y<120;y+=48)for(let x=0;x<360;x+=48)g.drawImage(LI.floor,6*32,5*32,32,32,x,y,48,48);g.fillStyle='rgba(30,15,5,.55)';g.fillRect(0,0,360,120);const gl=g.createRadialGradient(280,90,5,280,90,120);gl.addColorStop(0,'rgba(245,184,61,.7)');gl.addColorStop(1,'rgba(245,184,61,0)');g.fillStyle=gl;g.fillRect(0,0,360,120);if(LI.props){const d=PRD.chesto;g.drawImage(LI.props,d[0],d[1],d[2],d[3],240,30,d[2]*2.6,d[3]*2.6)}if(LI.items)for(let k=0;k<5;k++){g.drawImage(LI.items,icoI(cls,SLOTS[k%3])*16,k*16,16,16,214+k*26,8+Math.abs(2-k)*8,26,26)}}
 const UIC={vida:'heart',dano:'sword',vel:'boot',ima:'magnet'},UCC={vida:'#ff6a6a',dano:'#ffb347',vel:'#7dff8a',ima:'#7ac8ff'};$('shop').innerHTML=UPS.map(([k,n,d])=>{const l=o.up[k],c=cost(l);return`<div class="up2" style="--uc:${UCC[k]}"><span class="uic"><svg viewBox="0 0 24 24"><path d="${I[UIC[k]]}"/></svg></span><b>${n}</b><small>${d}</small><span class="pips">${Array.from({length:5},(_,q)=>`<u class="${q<l?'f':''}"></u>`).join('')}</span><button data-k="${k}" ${l>=5||o.coins<c?'disabled':''}>${l>=5?'Máximo':`<img class="pxk" src="lpc/ui_coin.png" alt=""> ${c}`}</button></div>`}).join('')}
$('chests').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;buyChest(+b.dataset.ch)});
function buyChest(ci,pr){const c=CHESTS[ci],o=CS(),ck=ckeys();pr=pr==null?c[1]:pr;if(o.coins<pr||ck[ci]<1)return false;o.coins-=pr;ck[ci]--;ILV=Math.max(1,1+(epBest()-1)*3);const it=mkItem(SLOTS[R()*3|0],Math.max(c[2],rollCol(1+c[2])));ILV=1;addItem(it);qadd('buy');qadd('chest');save();openChestFX(it,c);buildMenu();return true}
function openChestFX(it,c){const ov=$('chestov');const strip=[];for(let i=0;i<34;i++){const sl=SLOTS[R()*3|0],cc=i===30?it.c:Math.min(4,Math.max(c[2],rollCol(1+c[2])));strip.push(`<div class="rc" style="border-color:${COLS[cc][1]};background:radial-gradient(circle,${COLS[cc][1]}55,#0008)">${icoH(cls,i===30?it.s:sl,52,cc)}</div>`)}
 ov.innerHTML=`<div class="cbox"><div class="cchest" id="cch"><svg viewBox="0 0 40 32" width="120" height="96"><rect x="4" y="12" width="32" height="18" rx="2" fill="#6b4423"/><g id="clid"><rect x="4" y="5" width="32" height="10" rx="4" fill="#8a5a2e"/><rect x="17" y="11" width="6" height="8" fill="${c[3]}"/></g><rect x="4" y="13" width="32" height="3" fill="${c[3]}"/></svg></div><div class="rwin"><div class="rstrip" id="rstrip">${strip.join('')}</div><i class="rmark"></i></div><div class="cres" id="cres"></div></div>`;ov.classList.add('show');
 const st2=$('rstrip');st2.style.transform='translateX(0)';setTimeout(()=>{$('cch').classList.add('open')},600);
 setTimeout(()=>{const w=ov.querySelector('.rwin').clientWidth;st2.style.transition='transform 3.2s cubic-bezier(.12,.75,.2,1)';st2.style.transform=`translateX(${-(30*74+37)+w/2}px)`},900);
 setTimeout(()=>{const r=$('cres');r.innerHTML=`<div class="rglow" style="--c:${COLS[it.c][1]}">${icoH(cls,it.s,84,it.c)}</div><b style="color:${COLS[it.c][1]}">${COLS[it.c][0]}!</b><span>${iname(it)} · Nv ${it.lv||1}</span><small>${itxt(it)}</small><div class="row"><button id="ceq">Equipar</button><button id="cok" class="gh">OK</button></div>`;r.classList.add('on');$('ceq').onclick=()=>{CS().eq[it.s]=it.u;save();buildMenu();ov.classList.remove('show')};$('cok').onclick=()=>ov.classList.remove('show')},4300)}
const MODES=[['boss','Desafio do chefe','Chefe reforçado, você começa com 8 cartas. Prêmio: moedas, chave e item épico+.',1],['gold','Masmorra do ouro','Inimigos que derrubam muito mais moedas.',1],['inf','Modo infinito','Andares sem fim, cada vez mais difíceis. Vale ranking.',0]];
function buildModes(){const k=keysNow(),left=k.n<3?Math.ceil((2*3600e3-(Date.now()-k.t))/60000):0;$('keytimer').textContent=`Você tem ${k.n}. `+(k.n<3?`Próxima em ${Math.floor(left/60)}h${String(left%60).padStart(2,'0')}.`:'Cheio.');const bi=((S.inf||{})[cls]||0);
 const TH={boss:['#5a1a22','#1a0a0c','#e5484d','Chefe'],gold:['#5a4210','#1a1206','#f5b83d','Ouro'],inf:['#1e2a5a','#0a0c1a','#7a9bff','Infinito']};
 $('modes').innerHTML=MODES.map(m=>{const th=TH[m[0]];return`<div class="mode2" style="--a:${th[0]};--b:${th[1]};--c:${th[2]}"><canvas width="360" height="200" data-mc="${m[0]}"></canvas><div class="mtag">${th[3]}</div><div class="mbody"><b>${m[1]}</b><p>${m[2]}${m[0]==='inf'&&bi?` <span class="rec">Recorde: andar ${bi}</span>`:''}</p><div class="row">${m[0]==='boss'?`<button class="mbtn" data-m="boss" data-b="5" ${k.n<1?'disabled':''}><span>Golem</span><small><img class="pxk" src="lpc/ui_key.png" alt="chave">×1</small></button><button class="mbtn" data-m="boss" data-b="10" ${k.n<1?'disabled':''}><span>Rei Lich</span><small><img class="pxk" src="lpc/ui_key.png" alt="chave">×1</small></button>`:`<button class="mbtn" data-m="${m[0]}" ${m[3]&&k.n<1?'disabled':''}>${m[3]?`<span>Entrar</span><small><img class="pxk" src="lpc/ui_key.png" alt="chave">×1</small>`:'<span>Entrar</span><small>grátis</small>'}</button>`}</div></div></div>`}).join('');
 drawModes(0)}
function drawModes(t){for(const c of document.querySelectorAll('#modes canvas')){const g=c.getContext('2d'),m=c.dataset.mc;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,360,200);g.imageSmoothingEnabled=false;
  if(LI.floor){for(let y=0;y<200;y+=64)for(let x=0;x<360;x+=64)g.drawImage(LI.floor,5*32,5*32,32,32,x,y,64,64);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(0,0,360,200)}
  const gl=g.createRadialGradient(250,150,10,250,150,170);gl.addColorStop(0,m==='boss'?'rgba(229,72,77,.6)':m==='gold'?'rgba(245,184,61,.6)':'rgba(120,150,255,.6)');gl.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gl;g.fillRect(0,0,360,200);
  const old=X;X=g;
  if(m==='boss'){g.setTransform(1,0,0,1,215,176);if(!drawLPC('golem',2,false,0,2.3))drawGolem({r:26,id:0});g.setTransform(1,0,0,1,310,170);drawLPC('lich',2,false,0,2)}
  else if(m==='gold'){if(LI.props){for(let i=0;i<4;i++){g.setTransform(1,0,0,1,170+i*45,186-(i%2)*10);drawProp('chest',0,0,2.6)}}g.fillStyle='#f5b83d';for(let i=0;i<24;i++){g.setTransform(1,0,0,1,0,0);const x=150+((i*53)%190),y=150+((i*29)%45);g.beginPath();g.arc(x,y,7,0,TAU);g.fill();g.fillStyle='#ffe08a';g.beginPath();g.arc(x-2,y-2,2.5,0,TAU);g.fill();g.fillStyle='#f5b83d'}g.setTransform(1,0,0,1,290,170);drawLPC('garq',3,false,0,1.8)}
  else{g.setTransform(1,0,0,1,0,0);for(let i=0;i<3;i++){g.strokeStyle=['#5ad1ff','#b08cff','#e6f7ff'][i];g.lineWidth=8-i*2;g.beginPath();g.ellipse(255,110,70-i*16,95-i*20,0,0,TAU);g.stroke()}g.fillStyle='rgba(90,209,255,.25)';g.beginPath();g.ellipse(255,110,70,95,0,0,TAU);g.fill();g.setTransform(1,0,0,1,170,186);drawLPC('esq',3,false,0,1.7);g.setTransform(1,0,0,1,330,186);drawLPC('skmago',1,false,0,1.7)}
  X=old;g.setTransform(1,0,0,1,0,0);const sh=g.createLinearGradient(0,0,200,0);sh.addColorStop(0,'rgba(0,0,0,.85)');sh.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=sh;g.fillRect(0,0,200,200)}}
$('modes').addEventListener('click',e=>{const b=e.target.closest('button.mbtn');if(!b)return;const m=b.dataset.m;if(m!=='inf'&&!useKey())return;startRun(m,+b.dataset.b||0)});
function dailyCheck(){if(st!=='menu'){setTimeout(dailyCheck,5000);return}const d=new Date().toDateString();if(S.dl&&S.dl.d===d)return;const day=S.dl?((S.dl.n||0)%7):0;const R7=[['moedas',50],['chave comum',1],['moedas',120],['chave rara',1],['moedas',250],['chave comum',2],['chave épica',1]];const ov=$('dailyov');ov.innerHTML=`<div class="dbox"><b class="dt">Prêmio diário</b><small>Entre todo dia pra ganhar mais</small><div class="dgrid">${R7.map((r,i)=>`<div class="dd ${i<day?'got':i===day?'now':''}"><em>Dia ${i+1}</em>${r[0]==='moedas'?'<img class="pxk" src="lpc/ui_coin.png" style="width:28px;height:28px">':ckImg(r[0]==='chave comum'?0:r[0]==='chave rara'?1:2,28)}<b>${r[0]==='moedas'?r[1]:'×'+r[1]}</b>${i<day?'<i>✓</i>':''}</div>`).join('')}</div><button class="big" id="dclaim">Pegar prêmio do dia ${day+1}</button></div>`;ov.classList.add('show');$('dclaim').onclick=()=>{const r=R7[day];if(r[0]==='moedas')CS().coins+=r[1];else addCK(r[0]==='chave comum'?0:r[0]==='chave rara'?1:2,r[1]);S.dl={d,n:day+1};save();ov.classList.remove('show');buildMenu()}}
function buildMenu(){keysNow();if(!buildMenu.dc&&!$('cc').classList.contains('on')&&S.chars&&S.chars.length&&!tutOn()){buildMenu.dc=1;buildMenu.dc2=1;setTimeout(dailyCheck,700)}setTimeout(homeInfo,0);buildEq();buildRec();buildMap();buildHero();buildShop();buildModes();$('shopcls').textContent=NAMES[cls];$('coins').textContent=Math.floor(CS().coins);$('tname').textContent=(curChar()?curChar().name:NAMES[cls]);{const L=charLvl(cls),o=CS(),nx=xpFor(L+1),pv=xpFor(L),q=newPlayer(cls);$('tlvn').textContent=L;$('txpb').style.width=Math.min(100,Math.max(0,(o.xp-pv)/(nx-pv)*100))+'%';$('tlvl').textContent='Poder '+Math.round(q.maxHp*2+q.dmg*300+q.crit*400+q.spd*.5+q.armor*500+q.area*80)}
 const ac=$('avc').getContext('2d'),old=X;ac.setTransform(1,0,0,1,0,0);ac.clearRect(0,0,96,96);ac.setTransform(2.4,0,0,2.4,48,60);X=ac;SPR[cls](1,false,0);X=old;
 {const mx=Math.max(1,S.mundo||1);$('wnum').textContent='MUNDO '+world;$('wtit').textContent=WTH[world][0];$('wsel').style.setProperty('--wc',WTH[world][3]);$('wsel').style.setProperty('--wb',WTH[world][2]);$('wdots').innerHTML=Array.from({length:10},(_,i)=>`<i class="${i+1===world?'on':i+1<=mx?'ok':''}"></i>`).join('');$('wprev').disabled=world<=1;$('wnext').disabled=world>=10;$('wnext').classList.remove('lock');$('wsel').classList.toggle('locked',world>mx)}
 document.querySelectorAll('.cls').forEach(b=>b.classList.toggle('sel',b.dataset.c===cls))}
$('shop').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k,c=cost(CS().up[k]);if(CS().coins>=c&&CS().up[k]<5){CS().coins-=c;CS().up[k]++;save();buildMenu()}});
document.querySelectorAll('.cls').forEach(b=>b.onclick=()=>{cls=b.dataset.c;buildMenu()});
$('wprev').onclick=()=>{if(world>1){world--;selNode=null;buildMenu()}};$('wnext').onclick=()=>{if(world<10){world++;selNode=null;buildMenu()}};
$('play').onclick=()=>{if(LOCKW)return;startRun('hist')};
setInterval(()=>{if(st==='menu'&&tab==='masm')buildModes()},30000);
let hRot=2,hRotT=0,hDrag=null;
function portraits(t){try{dlgFig(t)}catch(e){}try{ccAnim(t)}catch(e){}if(tab==='mapa'){try{drawTown(t)}catch(e){console.error(e)}}if(tab==='heroi'&&hsub==='heroi'){const c=$('hero');{const cw=Math.min(1400,Math.round(c.clientWidth*2)),ch=Math.min(1400,Math.round(c.clientHeight*2));if(cw>0&&ch>0&&(c.width!==cw||c.height!==ch)){c.width=cw;c.height=ch}}const g=c.getContext('2d'),SC=Math.min(c.width,c.height)/520;let CX=c.width/2;{const rc=c.getBoundingClientRect(),rs=$('show').getBoundingClientRect();if(rc.width>0)CX=(rs.left+rs.width/2-rc.left)*(c.width/rc.width)}g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.setTransform(SC,0,0,SC,CX-240*SC,c.height-520*SC);const W2=480,H2=480;
  g.save();g.translate(240,250);for(let i=0;i<8;i++){g.rotate(TAU/8);const gr=g.createLinearGradient(0,0,0,-300);gr.addColorStop(0,'rgba(255,200,90,.12)');gr.addColorStop(1,'rgba(255,200,90,0)');g.fillStyle=gr;g.beginPath();g.moveTo(-18,0);g.lineTo(18,0);g.lineTo(60,-300);g.lineTo(-60,-300);g.fill()}g.restore();g.save();g.translate(240,250);g.rotate(t*.15);g.restore();
  const gr=g.createRadialGradient(240,462,10,240,462,200);gr.addColorStop(0,'rgba(245,184,61,.55)');gr.addColorStop(1,'rgba(245,184,61,0)');g.fillStyle=gr;g.fillRect(0,0,W2,H2);
  g.fillStyle='#0c0a2e';g.beginPath();g.ellipse(240,468,150,30,0,0,TAU);g.fill();g.fillStyle='#5b4bd6';g.beginPath();g.ellipse(240,462,140,24,0,0,TAU);g.fill();g.strokeStyle='rgba(245,184,61,.7)';g.lineWidth=3;g.beginPath();g.ellipse(240,462,140,24,0,0,TAU);g.stroke();
  for(let i=0;i<14;i++){const q=(t*.25+i*.17)%1,x=240+Math.sin(i*2.3+t*.6)*150,y=470-q*380;g.fillStyle=`rgba(255,220,130,${(1-q)*.7})`;g.fillRect(x,y,4,4)}
  if(!hDrag){hRotT+=1/60;if(hRotT>2.6){hRotT=0;hRot=[2,3,1,0][([2,3,1,0].indexOf(hRot)+1)%4]}}
  g.setTransform(SC,0,0,SC,CX,c.height-58*SC+Math.sin(t*2)*3*SC);g.imageSmoothingEnabled=false;const old=X;X=g;if(!drawHero(cls,hRot,false,hDrag?1+((t*9)|0)%8:0,7.2))SPR[cls](1,false,t);X=old}
 for(const c of document.querySelectorAll('.cls canvas')){const fn=SPR[c.parentNode.dataset.c],g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,96,96);g.setTransform(2.2,0,0,2.2,48,62);X=g;fn(1,false,t)}X=ctx}
{const sh=document.getElementById('show');if(sh){sh.addEventListener('pointerdown',e=>{if(e.target.closest('.gs'))return;hDrag={x:e.clientX}});addEventListener('pointermove',e=>{if(!hDrag)return;const dx=e.clientX-hDrag.x;if(Math.abs(dx)>40){const ord=[2,3,1,0];hRot=ord[(ord.indexOf(hRot)+(dx>0?1:3))%4];hDrag.x=e.clientX}});addEventListener('pointerup',()=>{hDrag=null;hRotT=0})}}
/* ===================== REINO ===================== */
const TW=2100,TH=3000,TX0=-1100,TSP={x:480,y:830};
const TP={x:480,y:830,tx:480,ty:830,dir:2,wt:0,mv:false},TCAM={x:480,y:830};let TBG=null,tPend=null,tNear=null,tLast=0,tDown=false;
const TN={
 rei:{n:'Rei Aldric',r:'Rei de Valdoria',spr:'npc_rei',x:480,y:476,dir:2,hi:['Valdoria precisa de você, herói. Os portais ao sul levam aos mundos tomados pelas trevas.','Cada mundo libertado devolve um pedaço do reino. Não desista!']},
 ferreiro:{n:'Borin',r:'Ferreiro',spr:'npc_ferreiro',x:160,y:700,dir:2,hi:['Ferro quente, herói! Traga 3 itens iguais que eu fundo num melhor.','Equipamento bom muda a sua cara e a sua força. Bora melhorar isso aí.'],act:[['Abrir equipamento e forja',()=>{closeDlg();setTab('heroi');setH('equip')}]]},
 mercador:{n:'Zara',r:'Mercadora',spr:'npc_mercador',x:810,y:668,dir:2,hi:['Baús fresquinhos! Traga chaves que eu abro pra você.','Quanto melhor a chave, melhor o que sai do baú.'],act:[['Abrir loja de baús',()=>{closeDlg();setTab('loja')}]]},
 mestre:{n:'Mestre Orin',r:'Mestre das Classes',spr:'npc_sabio',x:170,y:992,dir:2,hi:['Cada classe tem seu caminho. Mostre do que o seu herói é capaz.','Treine sua classe e eu te ensino segredos: pontos de talento extra.'],act:[['Ver talentos',()=>{closeDlg();setTab('heroi');setH('tal')}]]},
 arena:{n:'Gruk',r:'Mestre da Arena',spr:'npc_orc',x:790,y:988,dir:2,hi:['GRUK GOSTA DE LUTA! Vença arenas, saqueie acampamentos.','Elites são fortes. Gruk paga bem por cada uma.'],act:[['Abrir masmorras',()=>{closeDlg();setTab('masm')}]]},
 kiro:{n:'Batedor Kiro',r:'Batedor dos Mundos',spr:'npc_kiro',x:217,y:1262,dir:2,hi:['O portal do Mundo 1 leva direto pra floresta. É tudo aberto lá: ande, explore e volte aqui me contar.','Cuidado com a Gangue dos Ogros. Se ver o ☠ no mapa, pense duas vezes.','O covil do Rei Lich fica no norte da floresta. Fique forte antes.']},
 brok:{n:'Brok',r:'Chefe dos Mineradores',spr:'npc_brok',x:1255,y:1003,dir:2,hi:['Pedra boa dá minério bom! Achou mina nos mundos? Traz tudo pra cá.','As minas ficam no mundo aberto, marcadas com picareta no mapa.','Cristal azul vale ouro, herói.']},
 pescador:{n:'Zé',r:'Pescador',spr:'npc_tonho',x:1160,y:612,dir:0,hi:['Shhh... os peixes estão mordendo hoje.','Dizem que tem um peixe dourado nesse lago.','Pescar acalma a alma, herói.']},
 marceneiro:{n:'Tião',r:'Marceneiro',spr:'npc_marceneiro',x:630,y:585,dir:2,hi:['Cadeira, mesa, cama de rei... eu faço de tudo!','Sua casa tá vazia? Deixa comigo.','Madeira boa é madeira de carvalho, herói.']},
 capitao:{n:'Capitão Tor',r:'Capitão da Guarda',spr:'npc_guarda',x:356,y:858,dir:2,hi:['Missões do dia no quadro! Elas renovam toda meia-noite.','Faça as três e ganhe um bônus extra.']}
};
const TPOR=[];for(let i=0;i<10;i++)TPOR.push({w:i+1,x:130+(i%5)*175,y:i<5?1210:1440});
const TQP={x:604,y:868};
// colisões (círculos) e caixas
const TCOL=[{x:480,y:660,r:70},{x:150,y:660,r:0,b:[70,590,230,690]},{x:810,y:660,r:0,b:[730,610,890,690]},{x:150,y:1060,r:0},{x:310,y:812,r:26}];
const TBOX=[[60,0,1300,410],[1170,880,1340,990],[1195,995,1315,1020],[1180,1150,1330,1240],[955,895,1085,970],[955,1165,1085,1240],[66,560,234,728],[724,570,896,694],[90,880,250,1016],[282,795,338,815],[690,860,890,1014],[160,1218,250,1240],[240,1272,272,1292],[166,1262,196,1282],[892,990,914,1024]];
let TTREES=[];
/* ----- missões ----- */
function qc(){return S.qc||(S.qc={})}
function qadd(k,n){const q=qc();q[k]=(q[k]||0)+(n==null?1:n)}
const eqMax=()=>{const o=CS();let m=-1;for(const sl in o.eq){const it=o.inv.find(i=>i.u===o.eq[sl]);if(it)m=Math.max(m,it.c)}return m};
const eqCount=()=>{const o=CS();let n=0;for(const sl in o.eq)if(o.inv.some(i=>i.u===o.eq[sl]))n++;return n};
const QV=k=>qc()[k]||0;
function QDEF(id){const N=NAMES[cls];
 if(id==='zona')return ZONE?zDef():[];
 if(id==='kiro')return wQuests(kiroW());
 if(id==='brok')return[{t:'Minere 20 minérios',v:()=>QV('ore'),n:20,r:{c:200,k:[1,0,0]}},{t:'Ache 3 cristais',v:()=>QV('gem'),n:3,r:{c:300,k:[0,1,0]}},{t:'Vença 2 masmorras',v:()=>QV('dungeon'),n:2,r:{c:500,k:[0,1,0],d:1}},{t:'Minere 150 minérios',v:()=>QV('ore'),n:150,r:{c:1000,k:[0,1,1]}},{t:'Ache 25 cristais',v:()=>QV('gem'),n:25,r:{c:2000,k:[0,0,2]}}];
 if(id==='rei'){const L=[{t:'Chegue à fase 3 do Mundo 1',v:()=>bestAll(1),n:3,r:{c:150,k:[1,0,0]}},{t:'Derrote o Golem (fase 5 do Mundo 1)',v:()=>bestAll(1),n:5,r:{c:300,k:[1,1,0]}}];for(let w=1;w<=10;w++)L.push({t:`Liberte o Mundo ${w}: ${WTH[w][0]}`,v:()=>bestAll(w),n:NPH(w),r:{c:400*w,k:[1,1,w>1?1:0],d:1}});return L}
 if(id==='ferreiro')return[{t:'Equipe 3 itens (arma, armadura, amuleto)',v:eqCount,n:3,r:{c:120,k:[1,0,0]}},{t:'Funda 1 item na forja',v:()=>QV('forge'),n:1,r:{c:200,k:[1,0,0]}},{t:'Equipe um item Raro (azul)',v:()=>eqMax()>=1?1:0,n:1,r:{c:250,k:[0,1,0]}},{t:'Funda 5 itens na forja',v:()=>QV('forge'),n:5,r:{c:500,k:[1,1,0]}},{t:'Equipe um item Épico (roxo)',v:()=>eqMax()>=2?1:0,n:1,r:{c:800,k:[0,1,1]}},{t:'Funda 15 itens na forja',v:()=>QV('forge'),n:15,r:{c:1500,k:[0,2,1]}},{t:'Equipe um item Lendário (dourado)',v:()=>eqMax()>=3?1:0,n:1,r:{c:3000,k:[0,0,2]}}];
 if(id==='mercador')return[{t:'Abra 1 baú na loja',v:()=>QV('buy'),n:1,r:{c:100,k:[1,0,0]}},{t:'Abra 5 baús (loja ou acampamento)',v:()=>QV('chest'),n:5,r:{c:300,k:[1,1,0]}},{t:'Junte 3.000 moedas nas aventuras',v:()=>QV('coins'),n:3000,r:{c:500,k:[0,1,0]}},{t:'Abra 15 baús na loja',v:()=>QV('buy'),n:15,r:{c:1000,k:[0,1,1]}},{t:'Junte 25.000 moedas nas aventuras',v:()=>QV('coins'),n:25000,r:{c:2500,k:[0,2,1]}}];
 if(id==='mestre'){const k='k_'+cls,b='b_'+cls;return[{t:`Derrote 60 inimigos de ${N}`,v:()=>QV(k),n:60,r:{c:150,tal:1}},{t:`Chegue ao nível 5 com o ${N}`,v:()=>charLvl(cls),n:5,r:{c:250,k:[1,0,0]}},{t:`Derrote 2 chefes de ${N}`,v:()=>QV(b),n:2,r:{c:400,tal:1}},{t:`Derrote 400 inimigos de ${N}`,v:()=>QV(k),n:400,r:{c:700,k:[0,1,0]}},{t:`Chegue ao nível 10 com o ${N}`,v:()=>charLvl(cls),n:10,r:{c:1000,tal:1}},{t:`Derrote 10 chefes de ${N}`,v:()=>QV(b),n:10,r:{c:1500,k:[0,1,1]}},{t:`Derrote 2.000 inimigos de ${N}`,v:()=>QV(k),n:2000,r:{c:3000,tal:2}}]}
 if(id==='arena')return[{t:'Vença 2 arenas',v:()=>QV('arena'),n:2,r:{c:150,d:1}},{t:'Saqueie 2 acampamentos (5 guardas + baú)',v:()=>QV('camp'),n:2,r:{c:250,k:[1,0,0]}},{t:'Derrote 15 elites (inimigos grandes)',v:()=>QV('elite'),n:15,r:{c:400,d:1}},{t:'Vença 10 arenas',v:()=>QV('arena'),n:10,r:{c:800,k:[0,1,0],d:1}},{t:'Saqueie 12 acampamentos',v:()=>QV('camp'),n:12,r:{c:1200,k:[0,1,1]}},{t:'Derrote 80 elites',v:()=>QV('elite'),n:80,r:{c:2000,d:2}},{t:'Derrote 15 chefes',v:()=>QV('boss'),n:15,r:{c:3000,k:[0,0,2]}}];
 return[]}
const qKey=id=>id==='kiro'?'zona'+kiroW():id==='mestre'?'mestre_'+cls:id==='zona'?'zona'+(ZONE?ZONE.w:0):id;
function qCur(id){S.qi=S.qi||{};const L=QDEF(id),i=S.qi[qKey(id)]||0;return{L,i,m:L[i]}}
function qDaily(){const d=new Date().toDateString(),q=qc();if(!S.qd||S.qd.d!==d||S.qd.got.length!==QDD.length)S.qd={d,b:{kill:q.kill||0,phase:q.phase||0,chest:q.chest||0,t_esq:q.t_esq||0},got:[0,0,0,0],all:0};return S.qd}
const QDD=[{t:'Derrote 25 Esqueletos hoje',k:'t_esq',n:25,r:{c:180,k:[1,0,0]}},{t:'Derrote 150 inimigos hoje',k:'kill',n:150,r:{c:200,k:[1,0,0]}},{t:'Complete 3 fases hoje',k:'phase',n:3,r:{c:250,k:[1,0,0]}},{t:'Abra 2 baús hoje',k:'chest',n:2,r:{c:200,d:1}}];
const dVal=i=>{const D=qDaily();return QV(QDD[i].k)-(D.b[QDD[i].k]||0)};
function qReady(id){if(id==='capitao'){const D=qDaily();return QDD.some((m,i)=>!D.got[i]&&dVal(i)>=m.n)||(!D.all&&D.got.every(x=>x))}const{m}=qCur(id);return !!m&&m.v()>=m.n}
const RWC=c=>Math.round(c*.5/10)*10;const rwXP=r=>r.x!=null?r.x:Math.round((r.c||60)*1.2/10)*10;function rwTxt(r){const a=[];if(r.c)a.push(`${RWC(r.c)} moedas`);a.push(`${rwXP(r)} XP`);if(r.k){['comum','rara','épica'].forEach((n,i)=>{if(r.k[i])a.push(`${r.k[i]} chave ${n}`)})}if(r.d)a.push(`${r.d} chave de masmorra`);if(r.tal)a.push(`+${r.tal} ponto de talento`);return a.join(' · ')}
function giveRw(r){const o=CS();if(r.c)o.coins+=RWC(r.c);{const L0=charLvl(cls);o.xp=(o.xp||0)+rwXP(r);const L1=charLvl(cls);if(L1>L0)setTimeout(()=>{try{tToast('Nível '+L1+'! +'+2*(L1-L0)+' pontos de atributo');atBadge()}catch(e){}},900)}if(r.k)r.k.forEach((n,i)=>{if(n)addCK(i,n)});if(r.d){S.keys=S.keys||{n:0,t:Date.now()};S.keys.n+=r.d}if(r.tal)o.btal=(o.btal||0)+r.tal;save();try{$('coins').textContent=Math.floor(o.coins)}catch(e){}}
/* ----- diálogo ----- */
let dlgId=null;
function qIco(t){t=t||'';return /chef|Lich|Golem|Rei |rei /i.test(t)?'👑':/masmorra|dungeon/i.test(t)?'🏰':/minér|cristal|mina|veio/i.test(t)?'⛏':/totem/i.test(t)?'🗿':/caçador|resgat/i.test(t)?'🏹':/baú|bau/i.test(t)?'🧰':/equip|item|forj|arma/i.test(t)?'🛡':/fase|mundo|portal|explor|liberte|chegue/i.test(t)?'🌀':/derrote|mate|elimine|abata|monstro|esquelet|ogro|goblin/i.test(t)?'⚔':/nível|nivel/i.test(t)?'⭐':'📜'}
function rwChips(r){const a=[];if(r.c)a.push(`<span class="rc coin"><img src="lpc/ui_coin.png" alt="">${RWC(r.c)}</span>`);const xp=rwXP(r);if(xp)a.push(`<span class="rc xp">✦ ${xp} XP</span>`);if(r.k)['comum','rara','épica'].forEach((n,i)=>{if(r.k[i])a.push(`<span class="rc key k${i}"><img src="lpc/ui_key.png" alt="">${r.k[i]} ${n}</span>`)});if(r.d)a.push(`<span class="rc key k2">🗝 ${r.d} masmorra</span>`);if(r.tal)a.push(`<span class="rc tal">✚ ${r.tal} talento</span>`);return a.join('')}
function qRow(t,v,n,r,state,btn,lock){const pc=Math.max(0,Math.min(1,v/n)),done=state==='done',ok=pc>=1&&!done;const vv=n>=1000?`${Math.min(v,n).toLocaleString('pt-BR')}/${n.toLocaleString('pt-BR')}`:`${Math.min(v,n)}/${n}`;
 return`<div class="tq2 ${done?'done':''} ${ok?'ok':''} ${lock?'lock':''}"><div class="tqi">${lock?'🔒':done?'✔':qIco(t)}</div><div class="tqb"><b>${t}</b>${lock?'<small>próxima missão</small>':`<div class="tqbar"><u style="width:${done?100:pc*100}%"></u><span>${done?'Concluída':vv}</span></div>`}<div class="tqr">${rwChips(r)}</div></div>${done||lock?'':`<button data-q="${btn}" ${ok?'':'disabled'}>${ok?'Pegar!':'Em andamento'}</button>`}</div>`}
function openDlg(id){const N=TN[id];dlgId=id;$('tdname').textContent=N.n;$('tdrole').textContent=N.r;$('tdtext').textContent=N.hi[(Math.random()*N.hi.length)|0];
 const g=$('tdpor').getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,128,128);g.imageSmoothingEnabled=false;const im=LI[N.spr+'_walk'];if(im)g.drawImage(im,0,128,64,64,-32,-8,192,192);
 fillDlg();$('tdlg').classList.add('on')}
function fillDlg(){const id=dlgId;if(!id)return;let h='';
 if(id==='capitao'){const D=qDaily();QDD.forEach((m,i)=>{h+=qRow(m.t,dVal(i),m.n,m.r,D.got[i]?'done':'',`d${i}`)});const all={c:300,k:[0,1,0]};h+=D.all?`<div class="tq done"><b>Bônus: as 3 do dia</b><small>Concluída ✔</small></div>`:qRow('Bônus: complete as 4 do dia',D.got.filter(x=>x).length,QDD.length,all,'','dall');h+=`<p class="tqnote">Renova à meia-noite.</p>`}
 else{const{L,i,m}=qCur(id);if(m){h+=`<div class="tqchain"><span>Missão <b>${i+1}</b> de ${L.length}${id==='mestre'?` · ${NAMES[cls]}`:''}</span><i>${L.map((_,k)=>`<u class="${k<i?'f':k===i?'c':''}"></u>`).join('')}</i></div>`;h+=qRow(m.t,m.v(),m.n,m.r,'','c');for(const nx of L.slice(i+1,i+3))h+=qRow(nx.t,0,nx.n,nx.r,'','',true)}else h+=`<p class="tqnote">Você completou todas as missões de ${TN[id].n}${id==='mestre'?' com o '+NAMES[cls]+'. Troque de classe para novas missões':''}. 🏆</p>`}
 $('tdq').innerHTML=h;$('tdact').innerHTML=(TN[id].act||[]).map((a,i)=>`<button data-a="${i}">${a[0]}</button>`).join('')}
function closeDlg(){$('tdlg').classList.remove('on');dlgId=null;townHud()}
$('tdclose').onclick=closeDlg;$('tdlg').addEventListener('click',e=>{if(e.target.id==='tdlg'){closeDlg();return}const a=e.target.closest('[data-a]');if(a){TN[dlgId].act[+a.dataset.a][1]();return}const b=e.target.closest('[data-q]');if(!b||b.disabled)return;const q=b.dataset.q,id=dlgId;
 if(id==='capitao'){const D=qDaily();if(q==='dall'){if(D.got.every(x=>x)&&!D.all){D.all=1;S.repCap=(S.repCap||0)+1;giveRw({c:300,k:[0,1,0]});tToast('Bônus do dia pego!')}}else{const i=+q.slice(1);if(!D.got[i]&&dVal(i)>=QDD[i].n){D.got[i]=1;giveRw(QDD[i].r);tToast('Recompensa: '+rwTxt(QDD[i].r))}}}
 else{const{i,m}=qCur(id);if(m&&m.v()>=m.n){S.qi[qKey(id)]=i+1;if(m.prog){S.prog=S.prog||{};const ww=m.w||1;S.prog[ww]=Math.max(S.prog[ww]||0,m.prog);if(m.prog>=NPH(ww)&&ww<10&&(S.mundo||1)<ww+1)S.mundo=ww+1}giveRw(m.r);tToast('Recompensa: '+rwTxt(m.r))}}
 save();fillDlg();townHud()});
function tToast(t){const el=document.createElement('div');el.className='ttoast';el.textContent=t;$('t-mapa').appendChild(el);setTimeout(()=>el.remove(),2400)}
/* ----- HUD do reino ----- */
function qCard(ic,kind,title,cur,max,tone,tgt,sub){let dist='';if(tgt&&typeof TP!=='undefined'){const dx=tgt.x-TP.x,dy=tgt.y+92-TP.y,d=Math.hypot(dx,dy);if(d>90){const a=Math.atan2(dy,dx)*180/Math.PI;dist=`<span class="qdir"><i style="transform:rotate(${a.toFixed(0)}deg)">➤</i>${Math.round(d/10)} m</span>`}else dist='<span class="qdir here">aqui!</span>'}
 const bar=max>0?`<div class="qbar"><u style="width:${Math.round(cur/max*100)}%"></u><span>${cur}/${max}</span></div>`:'';return`<div class="qcard q-${tone}"><div class="qic">${ic}</div><div class="qtx"><small>${kind}</small><b>${title}</b>${sub?`<em>${sub}</em>`:''}${bar}</div>${dist}</div>`}
setInterval(()=>{try{if(st==='menu'&&tab==='mapa'&&!ROOM&&!ZONE&&tutOn())townHud()}catch(e){}},700);
function townHud(){try{mountBtn();qplayLbl();if(ROOM){$('tquest').innerHTML=qCard('🏠','Você está em',TDOOR[ROOM.k].n,0,0,'blue',null,'saia pela porta de baixo');return}if(ZONE){const b=bestAll(ZONE.w);if(ZONE.gate){S.qi=S.qi||{};const L=zDef(),m=L[S.qi['zona1']||0];$('tquest').innerHTML=m?`<b>📜 ${m.t}</b>${Math.min(m.v(),m.n)}/${m.n} · fale com o Kiro`:'<b>📍 Mundo 1 libertado!</b>';return}$('tquest').innerHTML=`<b>📍 ${WTH[ZONE.w][0]}</b>fase ${Math.min(b,ZONE.n)}/${ZONE.n} · volte pelo portal azul`;return}const{m}=qCur('rei');let ready=0;for(const id in TN)if(qReady(id))ready++;
 $('tquest').innerHTML=(tutOn()&&tutStep()>0?qCard('📜','Tutorial',TUTL[tutStep()],tutStep()-1,5,'gold',tutTarget()):m?qCard('👑','Missão principal',m.t,Math.min(m.v(),m.n),m.n,'violet'):qCard('🏆','Reino','Reino libertado!',1,1,'green'))+(ready?`<div class="qrw"><i>🎁</i>${ready} recompensa${ready>1?'s':''} pra pegar<small>procure o ! amarelo</small></div>`:'');
 const nb=document.querySelector('#nav [data-t="mapa"]');if(nb){let d=nb.querySelector('.ndot');if(!d){d=document.createElement('i');d.className='ndot';(nb.querySelector('svg')&&getComputedStyle(nb).position==='static'?nb:nb).appendChild(d)}d.hidden=!(ready>0);if(getComputedStyle(nb).position==='static')nb.style.position='relative'}}catch(e){console.error(e)}}
/* ----- fundo estático ----- *//* ===== bairro leste do reino ===== */
const TLAKE={x:1160,y:530,rx:150,ry:70};
const TGUILD={x:1255,y:965},TPET={x:1255,y:1235},THOUSE2=[{x:1020,y:965,w:120,h:60,roof:'#8a4a8a',wall:'#c2a07a'},{x:1020,y:1235,w:120,h:60,roof:'#a8602f',wall:'#b98b5a'}];
function drawLake_old(g){const L=TLAKE;g.fillStyle='#8a7a5a';g.beginPath();g.ellipse(L.x,L.y,L.rx+8,L.ry+8,0,0,TAU);g.fill();g.fillStyle='#2e6fb0';g.beginPath();g.ellipse(L.x,L.y,L.rx,L.ry,0,0,TAU);g.fill();g.fillStyle='#3b8cd0';g.beginPath();g.ellipse(L.x-10,L.y-6,L.rx*.8,L.ry*.7,0,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.35)';for(let k=0;k<7;k++){const a=T*.6+k*1.3;g.fillRect(L.x+Math.cos(a)*L.rx*.6,L.y+Math.sin(a*1.2)*L.ry*.5,12,2)}
 g.fillStyle='#3f8a4a';for(let k=0;k<5;k++){const a=k*1.4+.3;g.beginPath();g.ellipse(L.x+Math.cos(a)*L.rx*.55,L.y+Math.sin(a)*L.ry*.5,9,5,0,0,TAU);g.fill()}g.fillStyle='#ff9ad5';g.fillRect(L.x+Math.cos(.3)*L.rx*.55-1,L.y+Math.sin(.3)*L.ry*.5-3,3,3);
 // píer
 g.fillStyle='#6a4428';for(let k=0;k<5;k++)g.fillRect(L.x-22+(k%2)*40,L.y+20+k*14,4,14);g.fillStyle='#9a6a3e';g.fillRect(L.x-24,L.y+10,48,L.ry+12);g.fillStyle='rgba(0,0,0,.2)';for(let k=0;k<8;k++)g.fillRect(L.x-24,L.y+12+k*10,48,2);
 // barquinho
 const bx=L.x+90,by=L.y-10+Math.sin(T*1.5)*2;g.fillStyle='#7a4a2a';g.beginPath();g.moveTo(bx-24,by);g.lineTo(bx+24,by);g.lineTo(bx+16,by+12);g.lineTo(bx-16,by+12);g.fill();g.fillStyle='#a8703a';g.fillRect(bx-22,by-2,44,4);
 tLabel(g,L.x,L.y-L.ry-14,'LAGO DA LUA','#9ad5ff',10)}
function drawGuild(g){const x=TGUILD.x,y=TGUILD.y;drawHouse(g,x,y,150,70,'#4a4652','#8a8792');g.fillStyle='#2a2430';g.fillRect(x-28,y-52,56,52);g.fillStyle='rgba(255,180,80,.22)';g.fillRect(x-24,y-48,48,44);
 // picaretas cruzadas na fachada
 g.strokeStyle='#c9ccd6';g.lineWidth=3;g.beginPath();g.moveTo(x-16,y-112);g.lineTo(x+16,y-84);g.moveTo(x+16,y-112);g.lineTo(x-16,y-84);g.stroke();g.fillStyle='#6a4428';g.fillRect(x-20,y-116,8,4);g.fillRect(x+12,y-116,8,4);
 // carrinho com minério
 g.fillStyle='#4a4652';g.fillRect(x+82,y-18,34,18);g.fillStyle='#e8b04a';g.fillRect(x+86,y-24,8,6);g.fillRect(x+98,y-22,9,5);g.fillStyle='#5ad1ff';g.fillRect(x+106,y-25,5,6);g.fillStyle='#222';g.beginPath();g.arc(x+88,y+2,4,0,TAU);g.arc(x+110,y+2,4,0,TAU);g.fill();
 tLabel(g,x,y-140,'GUILDA DOS MINERADORES','#e8b04a',10)}
function drawGuildFront(g){const x=TGUILD.x,y=TGUILD.y+50;g.fillStyle='#7a5232';g.fillRect(x-50,y-26,100,26);g.fillStyle='#5a3a22';g.fillRect(x-54,y-30,108,6);g.fillStyle='#e8b04a';g.fillRect(x-36,y-36,8,6);g.fillRect(x-26,y-34,7,4);g.fillStyle='#5ad1ff';g.beginPath();g.moveTo(x+22,y-44);g.lineTo(x+28,y-36);g.lineTo(x+22,y-30);g.lineTo(x+16,y-36);g.fill();propG(g,'barrel',x-70,y,.8)}
function drawPetShop(g){const x=TPET.x,y=TPET.y;drawHouse(g,x,y,140,64,'#3f8a4a','#e8d8b0');g.fillStyle='#4a2c18';g.fillRect(x-10,y-34,20,34);
 // patinhas
 for(const[px,py] of[[x-46,y-44],[x+40,y-44]]){g.fillStyle='#8a5a32';g.beginPath();g.arc(px,py,6,0,TAU);g.fill();for(let k=0;k<3;k++){g.beginPath();g.arc(px-5+k*5,py-8,2.5,0,TAU);g.fill()}}
 g.fillStyle='#9a6a3e';g.fillRect(x-50,y+6,100,20);g.strokeStyle='#5a3a22';g.lineWidth=2;g.strokeRect(x-50,y+6,100,20);tLabel(g,x,y+20,'PETS · EM BREVE','#ffd76b',9);tLabel(g,x,y-130,'CANIL DA VILA','#7dffb0',10)}

const TCH=new Map();let TDECO=null;
function makeTownBGAll(){if(!LI.m_grass||!LI.m_castle||!LI.m_dirt)return null;const rr=rng(4242),D={fl:[],rk:[],tf:[],bl:[]};const onRoad=townOnRoad;
 for(let i=0;i<420;i++)D.bl.push([TX0+rr()*(TW-TX0),rr()*TH,60+rr()*120,rr()<.5]);
 for(let i=0;i<2600;i++){const x=TX0+rr()*(TW-TX0),y=420+rr()*(TH-420);if(!onRoad(x,y))D.tf.push([x,y,rr()*3|0])}
 const FL=[[6,3,19,24],[136,7,16,16],[162,37,29,24],[38,39,20,15],[7,40,18,16],[13,98,18,16],[95,104,19,24],[9,72,15,14],[1,112,18,16]];
 for(let i=0;i<700;i++){const x=TX0+rr()*(TW-TX0),y=420+rr()*(TH-420),q=FL[rr()*FL.length|0];if(!onRoad(x,y))D.fl.push([x,y,q])}
 for(let i=0;i<45;i++){const x=TX0+rr()*(TW-TX0),y=440+rr()*(TH-440);if(!onRoad(x,y))D.rk.push([x,y])}
 TDECO=D;
 TTREES=[];const ok=(x,y)=>!onRoad(x,y)&&!TLAMP.some(l=>Math.hypot(x-l[0],y-l[1])<50)&&Math.hypot(x-480,y-480)>90&&!THOUSE.some(H=>Math.abs(x-H.x)<H.w/2+50&&y>H.y-H.h-60&&y<H.y+50)&&!THOUSE2.some(H=>Math.abs(x-H.x)<H.w/2+50&&y>H.y-H.h-60&&y<H.y+50)&&y>430&&!TPOR.some(p=>Math.hypot(x-p.x,y-p.y)<120)&&!TKEEP.some(k=>Math.hypot(x-k[0],y-k[1])<k[2])&&!(x>TFARM.x0-40&&x<TFARM.x1+40&&y>TFARM.y0-40&&y<TFARM.y1+60);
 for(let y=440;y<TH+60;y+=56){for(const x of[TX0+14+rr()*20,TW-14-rr()*20])if(!inSea(x,y))TTREES.push([x,y,rr()<.6])}
 for(let x=TX0+40;x<TW;x+=60){const xx=x+rr()*20;if(!inSea(xx,TH))TTREES.push([xx,TH+10,rr()<.6])}
 for(let i=0;i<260;i++){const x=TX0+60+rr()*(TW-TX0-120),y=440+rr()*(TH-480);if(ok(x,y)&&!TTREES.some(t=>Math.hypot(t[0]-x,t[1]-y)<70))TTREES.push([x,y,rr()<.6])}
 TCH.clear();return true}
function tChunk(cx,cy){const k=cx+','+cy;let c=TCH.get(k);if(c){TCH.delete(k);TCH.set(k,c);return c}c=makeTownBG(cx*512,cy*512,512,512);TCH.set(k,c);if(TCH.size>36)TCH.delete(TCH.keys().next().value);return c}
function makeTownBG(OX,OY,CW2,CH2){const c=document.createElement('canvas');c.width=CW2;c.height=CH2;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.translate(-OX,-OY);const D=TDECO,inB=(x,y,m)=>x>OX-m&&x<OX+CW2+m&&y>OY-m&&y<OY+CH2+m;
 for(let y=Math.floor(OY/32)*32;y<OY+CH2;y+=32)for(let x=Math.floor(OX/32)*32;x<OX+CW2;x+=32)g.drawImage(LI.m_grass,0,160,32,32,x,y,32,32);
 // manchas suaves de grama (claras e escuras)
 for(const b of D.bl){if(!inB(b[0],b[1],b[2]))continue;const gr=g.createRadialGradient(b[0],b[1],0,b[0],b[1],b[2]);gr.addColorStop(0,b[3]?'rgba(150,200,80,.16)':'rgba(10,50,20,.16)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(b[0]-b[2],b[1]-b[2],b[2]*2,b[2]*2)}
 // tufinhos
 for(const t of D.tf){if(!inB(t[0],t[1],10))continue;const x=t[0]|0,y=t[1]|0;g.fillStyle=['#2f6a26','#3f8a32','#4f9a3a'][t[2]];g.fillRect(x,y-5,2,5);g.fillRect(x+3,y-7,2,7);g.fillRect(x+6,y-4,2,4)}
 const pc=document.createElement('canvas');pc.width=pc.height=32;pc.getContext('2d').drawImage(LI.m_dirt,32,160,32,32,0,0,32,32);const pat=g.createPattern(pc,'repeat');
 g.lineCap=g.lineJoin='round';
 // ruas em duas passadas: borda de tudo primeiro, depois o miolo (sem risco cruzando)
 for(const r of TROADS){g.beginPath();g.moveTo(r[0],r[1]);g.lineTo(r[2],r[3]);g.strokeStyle='rgba(70,48,24,.55)';g.lineWidth=r[4]+12;g.stroke()}
 for(const d of TDISC){g.fillStyle='rgba(70,48,24,.55)';g.beginPath();g.ellipse(d[0],d[1],d[2]+7,d[3]+7,0,0,TAU);g.fill()}
 for(const r of TROADS){g.beginPath();g.moveTo(r[0],r[1]);g.lineTo(r[2],r[3]);g.strokeStyle=pat;g.lineWidth=r[4];g.stroke()}
 for(const d of TDISC){g.fillStyle=pat;g.beginPath();g.ellipse(d[0],d[1],d[2],d[3],0,0,TAU);g.fill()}
 // pedrinhas de calçamento
 const rr=rng(OX*7+OY*13+5);g.fillStyle='rgba(255,240,210,.10)';for(let i=0;i<120;i++){const x=OX+rr()*CW2,y=OY+rr()*CH2;if(townOnRoad2(x,y))g.fillRect(x|0,y|0,6,4)}
 townBGExtra(g,rng(4243));
 if(LI.m_flowers)for(const f of D.fl){if(!inB(f[0],f[1],30))continue;const q=f[2];g.drawImage(LI.m_flowers,q[0],q[1],q[2],q[3],f[0],f[1],q[2],q[3])}
 if(LI.m_rock)for(const r of D.rk)if(inB(r[0],r[1],40))g.drawImage(LI.m_rock,0,0,40,32,r[0],r[1],40,32);
 // muralha do castelo
 if(OY<420){g.fillStyle='#6d6a73';g.fillRect(TX0,300,TW-TX0,110);g.fillStyle='#8a8792';for(let x=TX0;x<TW;x+=40){g.fillRect(x,286,26,22)}g.fillStyle='#55525c';for(let y=318;y<410;y+=18)for(let x=TX0+(y/18%2)*20;x<TW;x+=40)g.fillRect(x,y,38,2);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(TX0,404,TW-TX0,10)}
 return c}
const TROADS=[[480,400,480,2150,64],[-950,900,1950,900,52],[-950,1450,1950,1450,52],[-950,2000,1950,2000,52],[1590,700,1590,2130,48],[-560,1950,-560,2000,44],[110,708,300,708,42],[680,708,850,708,42],[1250,1400,1250,1450,40],[1830,1395,1830,1450,36]];
const TDISC=[[480,700,230,140],[480,2500,650,380]];
function townOnRoad2(x,y){for(const r of TROADS){const dx=r[2]-r[0],dy=r[3]-r[1],L2=dx*dx+dy*dy,t=Math.max(0,Math.min(1,((x-r[0])*dx+(y-r[1])*dy)/L2));if(Math.hypot(x-(r[0]+dx*t),y-(r[1]+dy*t))<r[4]/2-4)return true}for(const d of TDISC)if(Math.hypot((x-d[0])/d[2],(y-d[1])/d[3])<.97)return true;return false}
function townOnRoad(x,y){for(const r of TROADS){const dx=r[2]-r[0],dy=r[3]-r[1],L2=dx*dx+dy*dy,t=Math.max(0,Math.min(1,((x-r[0])*dx+(y-r[1])*dy)/L2));if(Math.hypot(x-(r[0]+dx*t),y-(r[1]+dy*t))<r[4]/2+18)return true}
 for(const d of TDISC)if(Math.hypot((x-d[0])/(d[2]+20),(y-d[1])/(d[3]+20))<1)return true;
 if(Math.hypot((x-TLAKE.x)/(TLAKE.rx+50),(y-TLAKE.y)/(TLAKE.ry+50))<1)return true;
 if([TGUILD,TPET].some(B=>Math.abs(x-B.x)<110&&y>B.y-150&&y<B.y+70))return true;
 if(THOUSE2.some(H=>Math.abs(x-H.x)<H.w/2+30&&y>H.y-H.h-60&&y<H.y+40))return true;
 if(inSea(x,y)||inPoly(x,y,[[1200,3100],[1250,2320],[1380,2150],[1530,2090],[2250,2040],[2250,3100]]))return true;
 if(x>TFARM.x0-30&&x<TFARM.x1+30&&y>TFARM.y0-30&&y<TFARM.y1+30)return true;return false}
/* ----- desenhos ----- */
function tShadow(g,x,y,rx,ry,a){g.fillStyle=`rgba(0,0,0,${a||.3})`;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill()}
function tLabel(g,x,y,t,col,sz){g.font=`700 ${sz||11}px Fredoka,Nunito,sans-serif`;g.textAlign='center';g.lineWidth=3;g.strokeStyle='#0c0a2e';g.lineJoin='round';g.strokeText(t,x,y);g.fillStyle=col||'#fff';g.fillText(t,x,y)}
function drawCastle_old(g){const cx=480,by=420;tShadow(g,cx,by,240,18,.35);g.drawImage(LI.m_castle,160,32,192,224,cx-144,by-336,288,336);g.drawImage(LI.m_castle,32,0,96,352,cx-144-104,by-370,104,370);g.save();g.translate(cx+144+104,0);g.scale(-1,1);g.drawImage(LI.m_castle,32,0,96,352,0,by-370,104,370);g.restore();
 // bandeiras
 for(const s of[-1,1]){const x=cx+s*196,y=by-372;g.fillStyle='#3a2a20';g.fillRect(x-1,y-40,3,40);const w=Math.sin(T*3+s)*3;g.fillStyle='#c0303a';g.beginPath();g.moveTo(x+2,y-40);g.quadraticCurveTo(x+14,y-36+w,x+26,y-32);g.lineTo(x+2,y-22);g.fill();g.fillStyle='#ffd76b';g.fillRect(x+8,y-34,4,4)}}
function drawFountain(g){const x=480,y=660;tShadow(g,x,y+8,82,30,.3);g.fillStyle='#8f8a96';g.beginPath();g.ellipse(x,y,78,34,0,0,TAU);g.fill();g.fillStyle='#b7b2be';g.beginPath();g.ellipse(x,y-6,78,34,0,0,TAU);g.fill();g.fillStyle='#3d8fe0';g.beginPath();g.ellipse(x,y-6,66,26,0,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<6;i++){const a=T*.8+i;g.fillRect(x+Math.cos(a)*44|0,y-6+Math.sin(a)*16|0,8,2)}
 g.fillStyle='#b7b2be';g.fillRect(x-7,y-48,14,42);g.fillStyle='#d4d0da';g.beginPath();g.ellipse(x,y-48,24,9,0,0,TAU);g.fill();for(let i=0;i<14;i++){const q=(T*1.4+i/14)%1,a=i/14*TAU;g.fillStyle=`rgba(150,210,255,${1-q})`;g.fillRect(x+Math.cos(a)*q*40,y-56-Math.sin(q*Math.PI)*24+q*40*0+Math.sin(a)*q*12,3,3)}}
function drawWorkshop(g){const x=630,y=570;drawHouse(g,x,y,124,62,'#6a4a2a','#b98b5a');g.fillStyle='#3a2414';g.fillRect(x-40,y-50,80,50);g.fillStyle='rgba(255,200,120,.25)';g.fillRect(x-36,y-46,72,42);
 // prateleira com cadeiras/mesas de exposição
 propG(g,'chair',x-22,y-4,.9);propG(g,'table',x+12,y-2,.9);propG(g,'shelf',x-2,y-50,.5);
 // placa
 g.fillStyle='#6a4428';g.fillRect(x+66,y-82,3,40);g.fillStyle='#9a6a3e';g.fillRect(x+56,y-92,48,22);g.strokeStyle='#5a3a22';g.lineWidth=2;g.strokeRect(x+56,y-92,48,22);tLabel(g,x+80,y-77,'MÓVEIS','#ffd76b',9);tLabel(g,x,y-118,'MARCENARIA DO TIÃO','#ffd76b',10)}
function drawWorkshopFront(g){const x=630,y=600;
 // cavalete com tábua
 tShadow(g,x-58,y,20,5);g.fillStyle='#6a4428';g.fillRect(x-74,y-16,3,16);g.fillRect(x-46,y-16,3,16);g.fillStyle='#c9a06a';g.fillRect(x-80,y-20,40,6);g.fillStyle='#a8804a';g.fillRect(x-80,y-16,40,2);
 // pilha de tábuas
 tShadow(g,x+58,y,22,5);for(let k=0;k<4;k++){g.fillStyle=k%2?'#c9a06a':'#b8904a';g.fillRect(x+38,y-6-k*5,42,5)}g.fillStyle='#8a6a3a';for(let k=0;k<4;k++)g.fillRect(x+38,y-6-k*5,2,5)}

function drawHouse(g,x,y,w,h,roof,wall){tShadow(g,x,y+2,w/2+12,12,.35);g.fillStyle=wall||'#b98b5a';g.fillRect(x-w/2,y-h,w,h);g.fillStyle='rgba(0,0,0,.14)';for(let yy=y-h+10;yy<y;yy+=10)g.fillRect(x-w/2,yy,w,2);g.fillStyle='#5a3a22';g.fillRect(x-w/2,y-h,6,h);g.fillRect(x+w/2-6,y-h,6,h);
 g.fillStyle=roof;g.beginPath();g.moveTo(x-w/2-16,y-h+6);g.lineTo(x-w/2+14,y-h-44);g.lineTo(x+w/2-14,y-h-44);g.lineTo(x+w/2+16,y-h+6);g.fill();g.fillStyle='rgba(0,0,0,.2)';for(let k=0;k<4;k++){const yy=y-h-36+k*11;g.fillRect(x-w/2-10+k*-1,yy,w+20,2)}g.fillStyle='rgba(255,255,255,.12)';g.fillRect(x-w/2+14,y-h-44,w-28,4)}
function drawForge(g){const x=150,y=690;
 // estrutura de fundo
 tShadow(g,x,y+4,92,12,.35);g.fillStyle='#6d6a73';g.fillRect(x-78,y-60,156,60);g.fillStyle='#5a5662';for(let yy=y-58;yy<y;yy+=12)for(let xx=x-78+((yy/12)%2)*12;xx<x+78;xx+=24)g.fillRect(xx,yy,22,2);
 g.fillStyle='#8a5a32';g.fillRect(x-78,y-118,156,60);g.fillStyle='rgba(0,0,0,.18)';for(let yy=y-114;yy<y-58;yy+=10)g.fillRect(x-78,yy,156,2);
 g.fillStyle='#5a3a22';g.fillRect(x-82,y-120,8,120);g.fillRect(x+74,y-120,8,120);
 g.fillStyle='#4a2a22';g.beginPath();g.moveTo(x-96,y-112);g.lineTo(x-70,y-150);g.lineTo(x+70,y-150);g.lineTo(x+96,y-112);g.fill();g.fillStyle='rgba(0,0,0,.25)';for(let k=0;k<3;k++)g.fillRect(x-90+k*3,y-140+k*10,180-k*6,2);
 // chaminé + fumaça
 g.fillStyle='#6d6a73';g.fillRect(x-56,y-182,24,40);g.fillStyle='#8a8792';g.fillRect(x-59,y-186,30,7);for(let i=0;i<5;i++){const q=(T*.4+i/5)%1;g.fillStyle=`rgba(90,90,100,${.5*(1-q)})`;g.beginPath();g.arc(x-44+Math.sin(q*6+i)*8,y-192-q*70,6+q*12,0,TAU);g.fill()}
 // fornalha
 g.fillStyle='#57525e';g.fillRect(x-74,y-56,46,56);g.fillStyle='#2a1a12';g.beginPath();g.arc(x-51,y-24,15,Math.PI,0);g.lineTo(x-36,y-4);g.lineTo(x-66,y-4);g.fill();g.save();g.globalCompositeOperation='lighter';glowT(g,x-51,y-16,46,'255,140,40',.55+Math.sin(T*9)*.1);g.restore();fxdG(g,'fire',((T*10)|0)%(FXN.fire||4),x-51,y-12,.9);
 // ferramentas penduradas
 g.fillStyle='#3a3a44';g.fillRect(x-10,y-104,3,22);g.fillRect(x-15,y-106,13,7);g.fillRect(x+4,y-104,2,24);g.fillRect(x+9,y-104,2,24);g.fillRect(x+4,y-106,7,3);
 for(let k=0;k<3;k++){g.fillStyle='#c9ccd6';g.fillRect(x+30+k*14,y-108,4,40);g.fillStyle='#ffd76b';g.fillRect(x+27+k*14,y-72,10,3);g.fillStyle='#6a4428';g.fillRect(x+31+k*14,y-69,2,8)}
 // placa
 g.fillStyle='#6a4428';g.fillRect(x+86,y-110,3,40);g.fillStyle='#9a6a3e';g.fillRect(x+80,y-104,34,22);g.strokeStyle='#5a3a22';g.lineWidth=2;g.strokeRect(x+80,y-104,34,22);g.fillStyle='#3a3a44';g.fillRect(x+89,y-96,16,4);g.fillRect(x+94,y-92,6,6);
 tLabel(g,x,y-160,'FERRARIA DO BORIN','#ffd76b',11)}
function drawForgeFront(g){const x=150,y=690,ax=160,ay=722;
 tShadow(g,ax,ay,24,6);g.fillStyle='#3a3a44';g.fillRect(ax-8,ay-18,16,18);g.fillStyle='#5a5a66';g.beginPath();g.moveTo(ax-26,ay-26);g.lineTo(ax+20,ay-26);g.lineTo(ax+28,ay-20);g.lineTo(ax-18,ay-16);g.fill();g.fillStyle='#8a8a96';g.fillRect(ax-26,ay-28,46,3);
 const hit=(T*1.6)%1;if(hit<.12){g.save();g.globalCompositeOperation='lighter';for(let i=0;i<7;i++){g.fillStyle='#ffd76b';g.fillRect(ax+Math.cos(i)*hit*120,ay-30-Math.abs(Math.sin(i*2))*hit*90,2,2)}glowT(g,ax,ay-28,24,'255,200,80',.6);g.restore()}
 g.fillStyle='#ff9a3a';g.fillRect(ax-6,ay-31,14,3);
 propG(g,'bucketw',x+40,y+38,.9);
 // pedra de amolar
 const gx=x+76,gy=y+36;tShadow(g,gx,gy,16,5);g.fillStyle='#6a4428';g.fillRect(gx-14,gy-12,4,12);g.fillRect(gx+10,gy-12,4,12);g.save();g.translate(gx,gy-18);g.rotate(T*4);g.fillStyle='#9a96a4';g.beginPath();g.arc(0,0,11,0,TAU);g.fill();g.fillStyle='#7d7888';g.fillRect(-11,-1,22,2);g.restore();
 propG(g,'barrel',x-62,y+36,.85)}
function drawStall(g){const x=810,y=690;
 tShadow(g,x,y,90,12,.35);
 // fundo: parede de tecido e prateleiras
 g.fillStyle='#7a5232';g.fillRect(x-74,y-100,7,100);g.fillRect(x+67,y-100,7,100);g.fillStyle='#2f9a5e';g.fillRect(x-67,y-86,134,46);g.fillStyle='rgba(0,0,0,.18)';for(let k=0;k<6;k++)g.fillRect(x-67+k*24,y-86,2,46);
 g.fillStyle='#9a6a3e';g.fillRect(x-62,y-60,124,4);const PC=['#e5484d','#3b8cf0','#22c55e','#b07cff','#ffd76b','#ff9a3a'];for(let k=0;k<8;k++){g.fillStyle=PC[k%6];g.fillRect(x-56+k*15,y-72,7,11);g.fillStyle='#fff8';g.fillRect(x-55+k*15,y-70,2,4);g.fillStyle='#d4d0da';g.fillRect(x-55+k*15,y-75,5,3)}
 // toldo
 for(let i=0;i<8;i++){g.fillStyle=i%2?'#f4efe6':'#2f9a5e';g.beginPath();const x0=x-84+i*21;g.moveTo(x0,y-118);g.lineTo(x0+21,y-118);g.lineTo(x0+21,y-90);g.arc(x0+10.5,y-90,10.5,0,Math.PI);g.fill()}g.fillStyle='#1f6a40';g.fillRect(x-86,y-124,172,8);
 // lanternas
 for(const s of[-1,1]){const lx=x+s*60,ly=y-80+Math.sin(T*2+s)*1.5;g.fillStyle='#3a2a20';g.fillRect(lx,y-90,1,8);g.fillStyle='#ffb347';g.fillRect(lx-4,ly,9,10);g.save();g.globalCompositeOperation='lighter';glowT(g,lx,ly+5,26,'255,190,90',.35);g.restore()}
 // placa
 g.fillStyle='#9a6a3e';g.fillRect(x-44,y-146,88,20);g.strokeStyle='#5a3a22';g.lineWidth=2;g.strokeRect(x-44,y-146,88,20);g.fillStyle='#5a3a22';g.fillRect(x-30,y-126,2,8);g.fillRect(x+28,y-126,2,8);tLabel(g,x,y-132,'MERCADO DA ZARA','#ffd76b',9)}
function drawStallFront(g){const x=810,y=690;
 g.fillStyle='#9a6a3e';g.fillRect(x-78,y-32,156,32);for(let k=0;k<7;k++){g.fillStyle=k%2?'#c0303a':'#ffd76b';g.fillRect(x-78+k*22.3,y-24,22.3,14)}g.fillStyle='#7a5232';g.fillRect(x-82,y-36,164,7);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(x-78,y-4,156,4);
 // mercadorias no balcão
 g.fillStyle='#7a5232';g.fillRect(x-70,y-48,30,13);for(let k=0;k<6;k++){g.fillStyle=k%2?'#e5484d':'#ff9a3a';g.beginPath();g.arc(x-64+k*4.5,y-50,3,0,TAU);g.fill()}
 propG(g,'chest',x+48,y-34,.7);for(let k=0;k<3;k++){g.fillStyle=['#e5484d','#3b8cf0','#22c55e'][k];g.fillRect(x+6+k*10,y-48,7,12);g.fillStyle='#d4d0da';g.fillRect(x+7+k*10,y-51,5,3)}
 propG(g,'barrels',x+92,y+40,.75);propG(g,'vase',x-96,y+30,.8)}
function drawMagic(g){const x=170,y=985;
 tShadow(g,x,y+4,84,12,.35);
 // alcova de pedra com estantes
 g.fillStyle='#4a4652';g.fillRect(x-76,y-100,152,100);g.fillStyle='#3a3642';for(let yy=y-96;yy<y;yy+=14)for(let xx=x-76+((yy/14)%2)*14;xx<x+76;xx+=28)g.fillRect(xx,yy,26,2);
 for(const s of[-1,1]){const bx=x+s*48-18;g.fillStyle='#5a3a22';g.fillRect(bx,y-92,36,80);for(let k=0;k<3;k++){g.fillStyle='#3a2a20';g.fillRect(bx+2,y-90+k*26,32,22);const BC=['#c0303a','#3b8cf0','#b07cff','#22c55e','#ffd76b'];for(let b=0;b<5;b++){g.fillStyle=BC[(b+k)%5];g.fillRect(bx+4+b*6,y-86+k*26,5,18)}}}
 // arco + telhado roxo
 g.fillStyle='#5a2aa0';g.beginPath();g.moveTo(x-92,y-96);g.lineTo(x,y-160);g.lineTo(x+92,y-96);g.fill();g.fillStyle='#4a1f88';g.beginPath();g.moveTo(x,y-160);g.lineTo(x+92,y-96);g.lineTo(x+20,y-96);g.fill();g.fillStyle='#ffd76b';g.beginPath();g.arc(x,y-164,5,0,TAU);g.fill();
 // cristal flutuante
 const cy=y-120+Math.sin(T*2)*4;g.save();g.globalCompositeOperation='lighter';glowT(g,x,cy,40,'170,120,255',.55);g.restore();g.fillStyle='#c9a7ff';g.beginPath();g.moveTo(x,cy-12);g.lineTo(x+7,cy);g.lineTo(x,cy+12);g.lineTo(x-7,cy);g.fill();g.fillStyle='#fff';g.fillRect(x-2,cy-6,2,6);
 // círculo mágico no chão
 g.save();g.translate(x,y+4);g.scale(1,.38);g.globalCompositeOperation='lighter';g.strokeStyle=`rgba(150,110,255,${.5+Math.sin(T*2)*.15})`;g.lineWidth=3;g.beginPath();g.arc(0,0,50,0,TAU);g.stroke();g.rotate(T*.5);for(let i=0;i<6;i++){g.rotate(TAU/6);g.fillStyle='rgba(190,160,255,.8)';g.fillRect(42,-3,7,6)}g.restore();
 tLabel(g,x,y-176,'TORRE ARCANA','#c9b6ff',11)}
function drawMagicFront(g){const x=170,y=1012;tShadow(g,x,y,18,5);g.fillStyle='#5a3a22';g.fillRect(x-4,y-22,8,22);g.fillStyle='#7a5232';g.beginPath();g.moveTo(x-18,y-30);g.lineTo(x+18,y-26);g.lineTo(x+16,y-20);g.lineTo(x-16,y-24);g.fill();g.fillStyle='#f4efe6';g.fillRect(x-13,y-31,12,6);g.fillRect(x+1,y-30,12,6);g.fillStyle='#b07cff';g.fillRect(x-10,y-29,6,1);g.fillRect(x+4,y-28,6,1);
 for(let i=0;i<6;i++){const q=(T*.5+i/6)%1;g.fillStyle=`rgba(200,170,255,${1-q})`;g.fillRect(x-60+i*24,y-12-q*50,3,3)}}
function drawArenaFloor(g){const x=790,y=1040;g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(x,y+4,112,36,0,0,TAU);g.fill();g.fillStyle='#8a8792';g.beginPath();g.ellipse(x,y,108,34,0,0,TAU);g.fill();g.fillStyle='#d8b878';g.beginPath();g.ellipse(x,y,98,28,0,0,TAU);g.fill();g.fillStyle='#c9a86a';g.beginPath();g.ellipse(x+10,y+4,60,14,0,0,TAU);g.fill();g.fillStyle='rgba(140,30,30,.35)';g.save();g.translate(x,y);g.scale(1,.3);g.strokeStyle='rgba(160,40,40,.5)';g.lineWidth=5;g.beginPath();g.arc(0,0,48,0,TAU);g.stroke();g.beginPath();g.moveTo(-20,-20);g.lineTo(20,20);g.moveTo(20,-20);g.lineTo(-20,20);g.stroke();g.restore();for(let k=0;k<10;k++){const a=k/10*TAU;g.fillStyle='#6d6a73';g.fillRect(x+Math.cos(a)*104-3,y+Math.sin(a)*32-3,6,5)}}
function drawRack(g){const x=790,y=982;
 tShadow(g,x,y+4,96,12,.35);
 // muralha estilo coliseu
 g.fillStyle='#7d6a5a';g.fillRect(x-92,y-104,184,104);g.fillStyle='#6a5848';for(let yy=y-100;yy<y;yy+=14)for(let xx=x-92+((yy/14)%2)*16;xx<x+92;xx+=32)g.fillRect(xx,yy,30,2);
 g.fillStyle='#8f7a68';for(let k=0;k<10;k++)g.fillRect(x-92+k*19,y-116,12,14);g.fillStyle='#5a4838';g.fillRect(x-92,y-104,184,4);
 // arcos
 for(const ax of[-62,62]){g.fillStyle='#2a1a14';g.beginPath();g.arc(x+ax,y-58,14,Math.PI,0);g.lineTo(x+ax+14,y-30);g.lineTo(x+ax-14,y-30);g.fill();g.fillStyle='rgba(255,160,60,.25)';g.fillRect(x+ax-10,y-52,20,20)}
 // portão com grade atrás do Gruk
 g.fillStyle='#1a0e0a';g.beginPath();g.arc(x,y-60,28,Math.PI,0);g.lineTo(x+28,y);g.lineTo(x-28,y);g.fill();g.fillStyle='#4a4652';for(let k=0;k<6;k++)g.fillRect(x-24+k*9,y-84,3,84);g.fillRect(x-28,y-70,56,3);g.fillRect(x-28,y-40,56,3);
 g.fillStyle='#a89888';g.beginPath();g.arc(x,y-60,32,Math.PI,0);g.arc(x,y-60,28,0,Math.PI,true);g.fill();g.fillStyle='#ffd76b';g.fillRect(x-4,y-96,8,8);
 // estandartes
 for(const bx of[-34,34]){const w=Math.sin(T*2+bx)*1.5;g.fillStyle='#a8202a';g.beginPath();g.moveTo(x+bx-10,y-104);g.lineTo(x+bx+10,y-104);g.lineTo(x+bx+10+w,y-50);g.lineTo(x+bx+w,y-58);g.lineTo(x+bx-10+w,y-50);g.fill();g.fillStyle='#e8e0d0';g.beginPath();g.arc(x+bx+w/2,y-86,5,0,TAU);g.fill();g.fillStyle='#1a0a0a';g.fillRect(x+bx-3+w/2,y-88,2,2);g.fillRect(x+bx+1+w/2,y-88,2,2);g.fillStyle='#e8e0d0';g.fillRect(x+bx-7+w/2,y-78,14,2);g.save();g.translate(x+bx+w/2,y-74);g.rotate(.7);g.fillRect(-6,-1,12,2);g.restore()}
 // tochas
 for(const tx of[-96,96]){g.fillStyle='#3a2a20';g.fillRect(x+tx-2,y-126,4,22);fxdG(g,'fire',((T*10+tx)|0)%(FXN.fire||4),x+tx,y-130,.8);g.save();g.globalCompositeOperation='lighter';glowT(g,x+tx,y-136,46,'255,150,50',.45);g.restore()}
 // placa
 g.fillStyle='#5a3a22';g.fillRect(x-58,y-150,116,24);g.fillStyle='#8a5a32';g.fillRect(x-55,y-147,110,18);g.strokeStyle='#c9ccd6';g.lineWidth=3;g.beginPath();g.moveTo(x-50,y-146);g.lineTo(x-38,y-130);g.moveTo(x-38,y-146);g.lineTo(x-50,y-130);g.moveTo(x+38,y-146);g.lineTo(x+50,y-130);g.moveTo(x+50,y-146);g.lineTo(x+38,y-130);g.stroke();tLabel(g,x,y-134,'ARENA DO GRUK','#ffd76b',11)}
function drawRackFront(g){const x=790,y=1012;
 // suportes de armas nas laterais
 for(const s of[-1,1]){const rx=x+s*74;tShadow(g,rx,y,22,5);g.fillStyle='#6a4428';g.fillRect(rx-18,y-44,4,44);g.fillRect(rx+14,y-44,4,44);g.fillRect(rx-20,y-40,40,4);g.fillRect(rx-20,y-16,40,4);const W2=s<0?[['#c9ccd6',0],['#a77a4a',1],['#c9ccd6',2]]:[['#7a5a3a',0],['#c9ccd6',1],['#a77a4a',2]];W2.forEach(([c,k])=>{g.fillStyle=c;g.fillRect(rx-12+k*10,y-56,3,48);g.fillStyle='#ffd76b';g.fillRect(rx-14+k*10,y-26,7,2)});
  // escudo redondo
  g.fillStyle=s<0?'#a8202a':'#2f5fa8';g.beginPath();g.arc(rx+s*26,y-24,11,0,TAU);g.fill();g.strokeStyle='#c9a640';g.lineWidth=2;g.stroke();g.fillStyle='#c9a640';g.beginPath();g.arc(rx+s*26,y-24,3,0,TAU);g.fill()}
 // bonecos de treino
 for(const dx of[-40,44]){const bx=x+dx,by=y+44;tShadow(g,bx,by,12,4);g.fillStyle='#6a4428';g.fillRect(bx-2,by-40,4,40);g.fillStyle='#d8b878';g.fillRect(bx-9,by-36,18,20);g.fillRect(bx-15,by-32,30,4);g.beginPath();g.arc(bx,by-43,7,0,TAU);g.fill();g.fillStyle='#a8202a';g.beginPath();g.arc(bx,by-28,4,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(bx,by-28,1.5,0,TAU);g.fill()}
 propG(g,'chest',x+28,y+6,.7)}
function drawKiroCamp(g){const x=217,y=1262;
 // chão de terra
 g.fillStyle='rgba(110,80,45,.35)';g.beginPath();g.ellipse(x,y+6,62,22,0,0,TAU);g.fill();
 // barraca atrás
 const tx=x-4,ty=y-30;tShadow(g,tx,ty+2,34,8,.3);g.fillStyle='#3f7a3a';g.beginPath();g.moveTo(tx-32,ty);g.lineTo(tx,ty-44);g.lineTo(tx+32,ty);g.fill();g.fillStyle='#2f5a2c';g.beginPath();g.moveTo(tx,ty-44);g.lineTo(tx+32,ty);g.lineTo(tx+8,ty);g.fill();g.fillStyle='#16240e';g.beginPath();g.moveTo(tx-8,ty);g.lineTo(tx,ty-22);g.lineTo(tx+8,ty);g.fill();g.fillStyle='#6a4428';g.fillRect(tx-1,ty-52,2,10);g.fillStyle='#ffd76b';g.fillRect(tx+1,ty-52,8,5)}
function drawKiroFront(g){const x=217,y=1262;
 // fogueira
 const fx=x+34,fy=y+16;tShadow(g,fx,fy,14,4);for(let k=0;k<6;k++){const a=k/6*TAU;g.fillStyle='#6d6a73';g.beginPath();g.arc(fx+Math.cos(a)*12,fy+Math.sin(a)*5,3.5,0,TAU);g.fill()}g.fillStyle='#5a3a22';g.fillRect(fx-9,fy-3,18,4);fxdG(g,'fire',((T*10)|0)%(FXN.fire||4),fx,fy-4,.6);g.save();g.globalCompositeOperation='lighter';glowT(g,fx,fy-10,44,'255,150,50',.4+Math.sin(T*9)*.06);g.restore();
 // tronco pra sentar
 g.fillStyle='#6a4428';g.fillRect(fx-14,fy+12,30,8);g.fillStyle='#c9a06a';g.beginPath();g.ellipse(fx+16,fy+16,3,4,0,0,TAU);g.fill();
 // mesa com mapa
 const mx=x-36,my=y+14;tShadow(g,mx,my,16,4);g.fillStyle='#6a4428';g.fillRect(mx-12,my-12,3,12);g.fillRect(mx+9,my-12,3,12);g.fillStyle='#8a5a32';g.fillRect(mx-15,my-16,30,5);g.fillStyle='#f0e0b0';g.fillRect(mx-11,my-22,22,8);g.fillStyle='#c0303a';g.fillRect(mx-2,my-20,3,3);g.strokeStyle='#8a6a3a';g.lineWidth=1;g.beginPath();g.moveTo(mx-9,my-16);g.lineTo(mx+7,my-19);g.stroke();
 // placa
 g.fillStyle='#6a4428';g.fillRect(x-58,y-22,3,30);g.fillStyle='#9a6a3e';g.fillRect(x-74,y-30,34,14);tLabel(g,x-57,y-20,'MAPAS','#ffd76b',7)}

function drawBoard(g){const x=310,y=812;tShadow(g,x,y,30,7);g.fillStyle='#6a4428';g.fillRect(x-26,y-56,5,56);g.fillRect(x+21,y-56,5,56);g.fillStyle='#9a6a3e';g.fillRect(x-30,y-66,60,40);g.fillStyle='#5a3a22';g.strokeStyle='#5a3a22';g.lineWidth=3;g.strokeRect(x-30,y-66,60,40);const P=['#f4efe6','#ffe9a8','#f4efe6'];P.forEach((c,i)=>{g.fillStyle=c;g.fillRect(x-24+i*17,y-60+(i%2)*4,14,18);g.fillStyle='#c0303a';g.fillRect(x-18+i*17,y-61+(i%2)*4,3,3)});tLabel(g,x,y-72,'MISSÕES','#ffd76b',11)}
function drawPortal_old(g,P){g.save();g.translate(P.x,P.y);g.scale(.72,.72);g.translate(-P.x,-P.y);{const x=P.x,y=P.y+4;g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(x,y+4,70,22,0,0,TAU);g.fill();g.fillStyle='#8f8a96';g.beginPath();g.ellipse(x,y,66,20,0,0,TAU);g.fill();g.fillStyle='#b7b2be';g.beginPath();g.ellipse(x,y-4,60,17,0,0,TAU);g.fill();const unl=P.w<=Math.max(1,S.mundo||1);for(let k=0;k<8;k++){const a=k/8*TAU+T*.3;g.fillStyle=unl?WTH[P.w][3]:'#6a6672';g.globalAlpha=unl?.6+Math.sin(T*3+k)*.3:.5;g.fillRect(x+Math.cos(a)*48-2,y-4+Math.sin(a)*13-2,4,4)}g.globalAlpha=1}drawPortal0(g,P);g.restore()}
function drawPortal0(g,P){const w=P.w,mx=Math.max(1,S.mundo||1),lock=w>mx,col=WTH[w][3],x=P.x,y=P.y;tShadow(g,x,y+4,52,12,.35);
 if(!lock){g.save();g.globalCompositeOperation='lighter';glowT(g,x,y-44,74,hex2rgb(col),.35+Math.sin(T*3+w)*.08);g.restore()}
 g.fillStyle=lock?'#4a4652':'#7d7888';g.fillRect(x-46,y-86,16,86);g.fillRect(x+30,y-86,16,86);g.beginPath();g.arc(x,y-86,46,Math.PI,0);g.lineTo(x+30,y-86);g.arc(x,y-86,30,0,Math.PI,true);g.fill();
 g.fillStyle='rgba(0,0,0,.25)';for(let k=0;k<5;k++){g.fillRect(x-46,y-80+k*16,16,2);g.fillRect(x+30,y-80+k*16,16,2)}
 g.save();g.beginPath();g.arc(x,y-86,30,Math.PI,0);g.lineTo(x+30,y);g.lineTo(x-30,y);g.closePath();g.clip();
 if(lock){g.fillStyle='#16131f';g.fillRect(x-30,y-118,60,118);g.strokeStyle='#6a6672';g.lineWidth=3;for(let k=0;k<3;k++){g.beginPath();g.moveTo(x-30,y-90+k*28);g.lineTo(x+30,y-70+k*28);g.stroke()}}
 else{const gr=g.createRadialGradient(x,y-50,4,x,y-50,60);gr.addColorStop(0,'#fff');gr.addColorStop(.3,col);gr.addColorStop(1,'#1a1040');g.fillStyle=gr;g.fillRect(x-30,y-118,60,118);g.globalCompositeOperation='lighter';g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;for(let k=0;k<4;k++){g.beginPath();g.ellipse(x,y-50,8+k*7,14+k*12,0,T*2+k,T*2+k+3.5);g.stroke()}}
 g.restore();g.fillStyle=lock?'#5a5662':'#a8a3b3';g.fillRect(x-8,y-134,16,14);g.fillStyle=lock?'#888':col;g.fillRect(x-4,y-130,8,6);
 if(lock){g.fillStyle='#c9a640';g.fillRect(x-9,y-52,18,14);g.strokeStyle='#c9a640';g.lineWidth=3;g.beginPath();g.arc(x,y-52,6,Math.PI,0);g.stroke()}
 // placa
 g.fillStyle='#0c0a2ecc';const tw=86;g.fillRect(x-tw/2,y+8,tw,30);g.fillStyle=lock?'#555':col;g.fillRect(x-tw/2,y+8,tw,3);tLabel(g,x,y+22,`MUNDO ${w}`,lock?'#999':'#fff',11);const b=bestAll(w);tLabel(g,x,y+34,lock?'bloqueado':b>=NPH(w)?'✔ libertado':`fase ${b}/${NPH(w)}`,lock?'#888':b>=NPH(w)?'#7dffb0':'#ffd76b',9)}
function drawQuick(g){const x=TQP.x,y=TQP.y;tShadow(g,x,y+2,34,10);g.save();g.globalCompositeOperation='lighter';glowT(g,x,y-30,56,'255,200,80',.45+Math.sin(T*4)*.12);g.restore();g.fillStyle='#ffd76b';g.save();g.translate(x,y-30);g.scale(1,1.3);g.globalAlpha=.9;g.lineWidth=4;g.strokeStyle='#ffd76b';g.beginPath();g.arc(0,0,22,0,TAU);g.stroke();g.rotate(T*2);g.strokeStyle='#fff6';g.lineWidth=2;for(let i=0;i<3;i++){g.rotate(TAU/3);g.beginPath();g.arc(0,0,14,0,2);g.stroke()}g.restore();tLabel(g,x,y+16,'ATALHO','#ffd76b',10)}
function glowT(g,x,y,r,rgb,a){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${rgb},${a})`);gr.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
function hex2rgb(h){const n=parseInt(h.slice(1),16);return`${n>>16&255},${n>>8&255},${n&255}`}
function propG(g,k,x,y,s){const q=PRD[k];if(!q||!LI.props)return;s=s||1;g.drawImage(LI.props,q[0],q[1],q[2],q[3],x-q[2]*s/2,y-q[3]*s,q[2]*s,q[3]*s)}
function fxdG(g,n,fr,x,y,s){const o=X;X=g;const r=fxd(n,fr,x,y,s);X=o;return r}
function drawTree(g,x,y,pine){tShadow(g,x,y,26,9,.3);if(pine)g.drawImage(LI.m_tree,4,101,85,91,x-43,y-86,85,91);else g.drawImage(LI.m_tree,1,0,94,80,x-47,y-76,94,80)}
function drawNPC(g,id){const N=TN[id];tShadow(g,N.x,N.y,15,6);g.save();g.translate(N.x,N.y);const o=X;X=g;const d=Math.hypot(TP.x-N.x,TP.y-N.y)<110?dirOfA(Math.atan2(TP.y-N.y,TP.x-N.x)):N.dir;drawLPC(N.spr,d,false,0,1);X=o;g.restore();
 TOPL.push(()=>{tLabel(g,N.x,N.y-60,N.n,'#fff',10);if(qReady(id)){const b=Math.sin(T*5)*3;g.fillStyle='#ffd76b';g.strokeStyle='#0c0a2e';g.lineWidth=3;g.font='900 22px Fredoka,sans-serif';g.textAlign='center';g.strokeText('!',N.x,N.y-70+b);g.fillText('!',N.x,N.y-70+b)}});}
/* ----- loop ----- */
function townCollide(x,y){if(x<TX0+40||x>TW-40||y<430||y>TH-40)return true;if(inSea(x,y)&&!onDock(x,y))return true;if(Math.hypot((x-TPC.x)/40,(y-TPC.y)/16)<1)return true;for(const b of TBOX)if(x>b[0]&&x<b[2]&&y>b[1]&&y<b[3])return true;if(Math.hypot((x-480)/90,(y-660)/42)<1)return true;if(Math.hypot((x-TLAKE.x)/TLAKE.rx,(y-TLAKE.y)/TLAKE.ry)<1&&!(Math.abs(x-TLAKE.x)<22&&y>TLAKE.y+10))return true;for(const P of TPOR)if(Math.abs(x-P.x)<36&&y>P.y-12&&y<P.y+6)return true;for(const id in TN){const N=TN[id];if(Math.hypot(x-N.x,(y-N.y)*1.6)<16)return true}for(const t of TTREES)if(Math.hypot(x-t[0],(y-t[1])*1.5)<18)return true;return false}
function drawTown(t){const c=$('town');if(!c||!c.clientWidth)return;const dpr=Math.min(2,devicePixelRatio||1),cw=Math.round(c.clientWidth*dpr),ch=Math.round(c.clientHeight*dpr);if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}
 if(!TBG){TBG=makeTownBGAll();if(!TBG)return;townHud()}const dt=Math.min(.05,t-(tLast||t));tLast=t;T=t;if(ROOM){drawRoom(t,c,dt);return}if(ZONE){drawZone(t,c,dt);return}
 // movimento
 if(!$('tdlg').classList.contains('on')&&!$('psheet').classList.contains('on')){const dx=TP.tx-TP.x,dy=TP.ty-TP.y,d=Math.hypot(dx,dy);if(d>3){const sp=Math.min(d,175*spMul()*dt),nx=TP.x+dx/d*sp,ny=TP.y+dy/d*sp;let moved=false;if(!townCollide(nx,ny)){TP.x=nx;TP.y=ny;moved=true}else if(!townCollide(nx,TP.y)){TP.x=nx;moved=true}else if(!townCollide(TP.x,ny)){TP.y=ny;moved=true}if(!moved){const a0=Math.atan2(dy,dx);for(const da of[.6,-.6,1.2,-1.2,1.6,-1.6]){const ax=TP.x+Math.cos(a0+da)*sp,ay=TP.y+Math.sin(a0+da)*sp;if(!townCollide(ax,ay)){TP.x=ax;TP.y=ay;moved=true;break}}}if(!moved){TP.tx=TP.x;TP.ty=TP.y}TP.dir=dirOfA(Math.atan2(dy,dx));TP.wt+=dt;TP.mv=moved}else TP.mv=false}else TP.mv=false;
 // proximidade
 let near=null,bd=1e9;for(const id in TN){const N=TN[id],d=Math.hypot(TP.x-N.x,TP.y-N.y);if(d<78&&d<bd){bd=d;near={k:'npc',id}}}for(const P of TPOR){const d=Math.hypot(TP.x-P.x,TP.y-(P.y+30));if(d<75&&d<bd){bd=d;near={k:'por',w:P.w}}}{const d=Math.hypot(TP.x-TQP.x,TP.y-TQP.y);if(d<60&&d<bd){near={k:'quick'}}}for(const k in TDOOR){const D=TDOOR[k];if(Math.hypot(TP.x-D.x,TP.y-D.y-14)<44)near={k:'door',d:k}}
 const key=near?near.k+(near.id||near.w||near.d||''):'';if(key!==tNear){tNear=key;const b=$('tprompt');if(!near)b.hidden=true;else{b.hidden=false;const mx=Math.max(1,S.mundo||1);b.textContent=near.k==='door'?`🚪 Entrar: ${TDOOR[near.d].n}`:near.k==='npc'?`💬 Falar com ${TN[near.id].n}`:near.k==='quick'?`⚡ Atalho: Mundo ${Math.min(10,mx)}`:near.w>mx?`🔒 Mundo ${near.w} selado`:`🌀 Entrar no Mundo ${near.w}`;b.dataset.k=JSON.stringify(near)}}
 if(tPend&&!TP.mv&&near&&JSON.stringify(near)===JSON.stringify(tPend)){const q=tPend;tPend=null;townAct(q)}else if(tPend&&!TP.mv&&Math.hypot(TP.x-TP.tx,TP.y-TP.ty)<4)tPend=null;
 // câmera
 const Z=Math.max(.62,Math.min(1.15,c.clientWidth/560))*dpr,vw=cw/Z,vh=ch/Z;TCAM.x+=(TP.x-TCAM.x)*Math.min(1,dt*8);TCAM.y+=(TP.y-30-TCAM.y)*Math.min(1,dt*8);const camX=Math.max(TX0+vw/2,Math.min(TW-vw/2,TCAM.x)),camY=Math.max(vh/2,Math.min(TH-vh/2,TCAM.y));c._v={Z,camX,camY,vw,vh,dpr};
 const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.fillStyle='#1d3a14';g.fillRect(0,0,cw,ch);g.setTransform(Z,0,0,Z,-(camX-vw/2)*Z,-(camY-vh/2)*Z);g.imageSmoothingEnabled=false;
 const x0=camX-vw/2-120,x1=camX+vw/2+120,y0=camY-vh/2-160,y1=camY+vh/2+200;
 for(let cy=Math.floor(Math.max(0,y0)/512);cy*512<Math.min(TH+100,y1);cy++)for(let cx=Math.floor(Math.max(TX0,x0)/512);cx*512<Math.min(TW,x1);cx++)g.drawImage(tChunk(cx,cy),cx*512,cy*512);
 // alvo de toque
 if(Math.hypot(TP.x-TP.tx,TP.y-TP.ty)>6){g.strokeStyle=`rgba(255,230,140,${.5+Math.sin(T*8)*.2})`;g.lineWidth=2;g.beginPath();g.ellipse(TP.tx,TP.ty,10,4,0,0,TAU);g.stroke()}
 const O=[];const TR=(k,sy,fn)=>{const[dx,dy]=rlD(k);O.push([sy+dy,()=>{g.save();g.translate(dx,dy);fn(g);g.restore()}])};O.push([420,()=>drawCastle(g)]);O.push([664,()=>drawFountain(g)]);TR('forge',600,drawForge);TR('forge',722,drawForgeFront);TR('stall',600,drawStall);TR('stall',690,drawStallFront);TR('magic',900,drawMagic);TR('magic',1012,drawMagicFront);TR('rack',0,drawArenaFloor);O[O.length-1][0]=0;TR('rack',900,drawRack);TR('rack',1012,drawRackFront);TR('kiro',1200,drawKiroCamp);TR('kiro',1290,drawKiroFront);TR('board',812,drawBoard);TR('work',500,drawWorkshop);TR('work',600,drawWorkshopFront);O.push([TPOST.y,()=>drawPost(g)]);O.push([TARCH.y,()=>drawArch(g)]);O.push([0,()=>drawPlazaFloor(g)]);O.push([TPC.y,()=>drawObelisk(g)]);O.push([TMILL.y,()=>drawMill(g)]);O.push([TBARN.y,()=>drawBarn(g)]);O.push([1830,()=>drawScare(g)]);O.push([2350,()=>drawShip(g)]);O.push([2122,()=>drawDockFront(g)]);O.push([TWELL.y,()=>drawWell(g)]);
 for(const P of TPOR)if(P.y+60>y0&&P.y-160<y1)O.push([P.y,()=>drawPortal(g,P)]);
 for(const tr of TTREES)if(tr[1]>y0&&tr[1]-100<y1&&tr[0]>x0&&tr[0]<x1)O.push([tr[1],()=>drawTree(g,tr[0],tr[1],tr[2])]);
 for(const id in TN)O.push([TN[id].y,()=>drawNPC(g,id)]);townExtra(O,g,dt,y0,y1);try{netDrawTown(O,g)}catch(e){}
 O.push([TP.y,()=>heroDraw(g,TP.x,TP.y,TP.dir,TP.mv,TP.wt)]);
 O.sort((a,b)=>a[0]-b[0]);for(const o of O)o[1]();g.save();g.globalAlpha=.38;heroDraw(g,TP.x,TP.y,TP.dir,TP.mv,TP.wt);g.restore();townAmbient(g,dt,x0,y0,x1,y1);try{nightPass(g,c,townLights())}catch(e){}try{const v=c._v;g.setTransform(v.Z,0,0,v.Z,-(v.camX-v.vw/2)*v.Z,-(v.camY-v.vh/2)*v.Z);flushTop()}catch(e){TOPL.length=0}try{tutDraw(g,c)}catch(e){}
 // vinheta
 g.setTransform(1,0,0,1,0,0);const vg=g.createRadialGradient(cw/2,ch/2,Math.min(cw,ch)*.35,cw/2,ch/2,Math.max(cw,ch)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(10,8,40,.45)');g.fillStyle=vg;g.fillRect(0,0,cw,ch)}
/* ===== noite, tapete voador, amizade ===== */
function nightA(){const d=new Date(),h=(window.__hour!=null?window.__hour:d.getHours()+d.getMinutes()/60);if(h>=6.5&&h<17.5)return 0;if(h>=17.5&&h<19.5)return (h-17.5)/2*.58;if(h>=5&&h<6.5)return (6.5-h)/1.5*.58;return .58}
function nightPass(g,c,L){const a=nightA();if(a<=0)return;const v=c._v;g.setTransform(1,0,0,1,0,0);g.fillStyle=`rgba(14,18,70,${a})`;g.fillRect(0,0,c.width,c.height);g.setTransform(v.Z,0,0,v.Z,-(v.camX-v.vw/2)*v.Z,-(v.camY-v.vh/2)*v.Z);g.save();g.globalCompositeOperation='lighter';const k=a/.58;for(const l of L){const x=l[0],y=l[1];if(x<v.camX-v.vw/2-l[2]||x>v.camX+v.vw/2+l[2]||y<v.camY-v.vh/2-l[2]||y>v.camY+v.vh/2+l[2])continue;glowT(g,x,y,l[2],l[3],(l[4]||.32)*k)}g.restore()}
function townLights(){const L=[];for(const l of TLAMP)L.push([l[0],l[1]-51,80,'255,190,90',.4]);for(const H of[...THOUSE,...THOUSE2])for(const sd of[-1,1])L.push([H.x+sd*H.w/4,H.y-H.h+24,46,'255,200,110',.35]);const off=(k,x,y)=>{const[dx,dy]=rlD(k);return[x+dx,y+dy]};L.push([...off('forge',150,650),110,'255,130,40',.45],[...off('kiro',251,1268),80,'255,140,40',.45],[...off('rack',694,860),60,'255,150,50',.4],[...off('rack',886,860),60,'255,150,50',.4],[...off('work',630,530),60,'255,200,110',.35],[TGUILD.x,TGUILD.y-26,70,'255,180,80',.4],[TPET.x,TPET.y-30,50,'255,210,120',.3],[480,640,90,'120,180,255',.18],[TPOST.x,TPOST.y-30,60,'255,200,110',.3],[TARCH.x-58,TARCH.y-114,80,'255,140,40',.45],[TARCH.x+58,TARCH.y-114,80,'255,140,40',.45],[TPC.x,TPC.y-160,120,'170,120,255',.4],[1640,2100,70,'255,190,90',.35],[TBARN.x,TBARN.y-40,60,'255,200,110',.3],[TP.x,TP.y-20,110,'255,240,210',.16]);const mx=Math.max(1,S.mundo||1);for(const P of TPOR)if(P.w<=mx)L.push([P.x,P.y-50,110,hex2rgb(WTH[P.w][3]),.35]);for(const w of TWALK)if(w.g)L.push([w.x,w.y-30,60,'255,180,80',.3]);return L}
function townLights_old(){const L=[];for(const l of TLAMP)L.push([l[0],l[1]-51,80,'255,190,90',.4]);for(const H of THOUSE)for(const sd of[-1,1])L.push([H.x+sd*H.w/4,H.y-H.h+24,46,'255,200,110',.35]);L.push([1560,680,60,'255,200,110',.35],[TPOST.x,TPOST.y-30,60,'255,200,110',.3],[TARCH.x-58,TARCH.y-114,80,'255,140,40',.45],[TARCH.x+58,TARCH.y-114,80,'255,140,40',.45],[TPC.x,TPC.y-160,120,'170,120,255',.4],[1640,1700,70,'255,190,90',.35],[TMILL.x,TMILL.y-80,50,'255,200,110',.3],[TGUILD.x,TGUILD.y-26,70,'255,180,80',.4],[TPET.x,TPET.y-30,50,'255,210,120',.3],[364,1696,80,'255,140,40',.45],[694,860,60,'255,150,50',.4],[886,860,60,'255,150,50',.4],[150,650,110,'255,130,40',.45],[480,640,90,'120,180,255',.18],[TQP.x,TQP.y-30,80,'255,200,80',.35],[TP.x,TP.y-20,110,'255,240,210',.16]);const mx=Math.max(1,S.mundo||1);for(const P of TPOR)if(P.w<=mx)L.push([P.x,P.y-50,110,hex2rgb(WTH[P.w][3]),.35]);for(const w of TWALK)if(w.g)L.push([w.x,w.y-30,60,'255,180,80',.3]);return L}
function zoneLights(Z){const L=[[Z.camp.x+30,Z.camp.y+18,190,'255,140,40',.5],[Z.back.x,Z.back.y-30,90,'110,170,255',.4],[TP.x,TP.y-20,120,'255,240,210',.18]];const b=bestAll(Z.w);for(const q of Z.nodes)if(q.n<=b+1)L.push([q.x,q.y-20,90,q.n%5===0||q.n===Z.n?'255,60,40':'255,200,80',.3]);return L}
// tapete
const mountOn=()=>!!(S.mount&&S.mountOn);
function drawCarpet(g,x,y,dir){const b=Math.sin(T*3)*2,side=dir===1||dir===3,w=side?50:36,h=side?14:22;g.save();g.translate(x,y-8+b);g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(0,14-b,w*.5,5,0,0,TAU);g.fill();
 const N=8;for(let i=0;i<N;i++){const x0=-w/2+i*w/N,wy=Math.sin(T*6+i*.9)*1.6;g.fillStyle='#b8323a';g.fillRect(x0,-h/2+wy,w/N+.6,h);g.fillStyle='#ffd76b';g.fillRect(x0,-h/2+wy,w/N+.6,2);g.fillRect(x0,h/2-2+wy,w/N+.6,2);if(i%2)g.fillStyle='#6a1a40',g.fillRect(x0+1,-2+wy,w/N-1,4)}
 g.fillStyle='#ffd76b';for(const s of[-1,1])for(let k=0;k<3;k++)g.fillRect(s*(w/2+1)-(s<0?3:0),-h/2+2+k*(h/3),3,2);g.restore()}
function heroDraw(g,x,y,dir,mv,wt){const m=mountOn();tShadow(g,x,y,m?22:15,6);if(m)drawCarpet(g,x,y,dir);g.save();g.translate(x,y-(m?12+Math.sin(T*3)*2:0));const o=X;X=g;if(!drawHero(cls,dir,false,mv&&!m?1+((wt*11)|0)%8:0,1))SPR[cls](1,false,T);X=o;g.restore()}
const spMul=()=>mountOn()?1.7:1;
// amizade
function hearts(id){S.qi=S.qi||{};const B=(S.repB||{})[id]||0;if(id==='capitao')return Math.min(5,(S.repCap||0)+B);return Math.min(5,(S.qi[qKey(id)]||0)+B)}
const heartStr=n=>'♥'.repeat(n)+'♡'.repeat(5-n);
const discF=id=>1-.06*hearts(id);
const upCost=it=>Math.round((150+it.c*220)*(1+it.p)*(1+it.p*.6)*(dlgId==='ferreiro'?discF('ferreiro'):1)/10)*10;

function mountBtn(){const b=$('tmount');b.hidden=!S.mount;b.classList.toggle('on',!!S.mountOn);save()}
$('tmount').onclick=()=>{S.mountOn=S.mountOn?0:1;mountBtn();tToast(S.mountOn?'🧞 No tapete!':'Desceu do tapete')};
/* ===== ambientação do reino ===== */
const THOUSE=[{x:175,y:522,w:130,h:66,roof:'#2f5fa8',wall:'#c9a273'},{x:790,y:522,w:130,h:66,roof:'#3f8a4a',wall:'#b98b5a'}];
for(const H of THOUSE)TBOX.push([H.x-H.w/2-4,H.y-H.h-20,H.x+H.w/2+4,H.y+4]);
const TWELL={x:-999,y:-999};TBOX.push([566,500,694,572]);
const TLAMP=[[430,600],[530,600],[430,930],[530,930],[300,790],[660,790],[430,1130],[530,1130],[250,1030],[710,1030],[1100,790],[1200,790],[1100,1040],[1200,1100],[1100,1270]];
const TBAN=[120,300,660,840];
const TWALK=[];const WPG={0:[1,2],1:[0,12],2:[0,13],3:[12,13,6],4:[12],5:[13,14],6:[3,7,8,9],7:[6],8:[6,15],9:[6,10,11],10:[9],11:[9,16],12:[1,3,4],13:[2,3,5],14:[5,15,17],15:[14,16,8],16:[15,11],17:[14]};
{const pool=['arqueiro','curandeiro','guerreiro','necromante','assassino','mago'].filter(c=>c!==cls),NM=['Lia','Bruno','Kael','Duda','Rafa'],SAY=['Alguém pro Mundo 2?','Peguei um lendário!!','Esse Golem é chato demais','Bora arena?','O Borin cobrou caro hein','Cadê chave rara?','Partiu masmorra','Lich me matou de novo 😭','Alguém faz as diárias comigo?'];
 const WP=[[480,540],[360,600],[600,600],[480,770],[260,770],[700,770],[480,1000],[330,1000],[630,1000],[480,1300],[300,1300],[660,1300],[380,770],[580,770],[1150,770],[1150,1000],[1150,1300],[1150,660]];
 for(let i=0;i<4;i++){const ni=[3,6,9,0][i],p=WP[ni];TWALK.push({spr:pool[i%pool.length],n:NM[i],x:p[0],y:p[1],tx:p[0],ty:p[1],ni,wait:1+i*1.5,dir:2,wt:0,mv:false,say:'',sayT:0,nextSay:12+i*9,WP,SAY})}
 TWALK.push({spr:'npc_guarda',n:'Guarda',x:120,y:450,tx:120,ty:450,wait:0,dir:3,wt:0,patrol:[[100,450],[380,450]],pi:0,g:1});
 TWALK.push({spr:'npc_guarda',n:'Guarda',x:860,y:450,tx:860,ty:450,wait:2,dir:1,wt:0,patrol:[[860,450],[580,450]],pi:0,g:1})}
const TFLY=[];for(let i=0;i<10;i++)TFLY.push({x:Math.random()*TW,y:450+Math.random()*(TH-500),a:Math.random()*6,c:['#ffd76b','#ff9ad5','#9ad5ff','#fff'][i%4]});
const TCLOUD=[];for(let i=0;i<8;i++)TCLOUD.push({x:Math.random()*TW,y:Math.random()*TH,r:120+Math.random()*80,v:8+Math.random()*6});
/* ===== REINO v2: mapa maior, praça dos portais, lago, fazenda, porto ===== */
/* ---- planta do reino v3: tudo de frente pra rua ---- */
const TPC={x:480,y:2500};
TPOR.length=0;{const pt=a=>[TPC.x+Math.cos(a)*560,TPC.y+Math.sin(a)*300],A0=242*Math.PI/180,A1=-62*Math.PI/180,N=600,acc=[0];for(let i=1;i<=N;i++){const p0=pt(A0+(A1-A0)*(i-1)/N),p1=pt(A0+(A1-A0)*i/N);acc.push(acc[i-1]+Math.hypot(p1[0]-p0[0],p1[1]-p0[1]))}for(let k=0;k<10;k++){const tg=acc[N]*k/9;let i=0;while(i<N&&acc[i]<tg)i++;const p=pt(A0+(A1-A0)*i/N);TPOR.push({w:k+1,x:Math.round(p[0]),y:Math.round(p[1])})}}
TQP.x=-99999;TQP.y=-99999;
const TSEA=[[1250,3100],[1300,2350],[1420,2190],[1540,2140],[1800,2110],[2250,2100],[2250,3100]];
const TDOCK={x0:1560,x1:1620,y0:2120,y1:2440};
function inPoly(x,y,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
const onDock=(x,y)=>(x>TDOCK.x0&&x<TDOCK.x1&&y>TDOCK.y0-30&&y<TDOCK.y1)||(x>TDOCK.x0-60&&x<TDOCK.x1+60&&y>TDOCK.y1-40&&y<TDOCK.y1);
const inSea=(x,y)=>inPoly(x,y,TSEA);
// ruas: R2 y=900, R3 y=1450, R6 y=2000 (prédios sempre ao norte da rua)
const TFARM={x0:-1000,x1:-220,y0:1540,y1:1950,gx:-560};
const TMILL={x:-820,y:1905},TBARN={x:-830,y:1680},TPOST={x:300,y:845},TARCH={x:480,y:2130},TBOARD={x:185,y:858};
// relocações (desenho original -> lugar novo)
const RL={forge:[150,690,130,640],stall:[810,690,830,640],magic:[170,985,-170,845],rack:[790,982,1130,790],board:[310,812,TBOARD.x,TBOARD.y],work:[630,570,180,1380],kiro:[217,1262,480,2290]};
const rlD=k=>[RL[k][2]-RL[k][0],RL[k][3]-RL[k][1]];
const rlB=(k,b)=>{const[dx,dy]=rlD(k);return[b[0]+dx,b[1]+dy,b[2]+dx,b[3]+dy]};
THOUSE[0].x=-650;THOUSE[0].y=1400;THOUSE[0].w=150;THOUSE[0].h=70;
THOUSE[1].x=-250;THOUSE[1].y=1400;THOUSE[1].w=170;THOUSE[1].h=80;THOUSE[1].roof='#2f6a8a';THOUSE[1].wall='#d8c09a';
TGUILD.x=1250;TGUILD.y=1360;TPET.x=1830;TPET.y=1370;
THOUSE2[0].x=820;THOUSE2[0].y=1390;THOUSE2[1].x=150;THOUSE2[1].y=1940;
TLAKE.x=1590;TLAKE.y=600;TLAKE.rx=235;TLAKE.ry=98;
TWELL.x=-20;TWELL.y=1400;
TBOX.length=0;
TBOX.push([TX0,0,TW,410]);
TBOX.push(rlB('forge',[66,560,234,728]),rlB('stall',[724,570,896,694]),rlB('magic',[90,880,250,1016]),rlB('rack',[690,860,890,1014]),rlB('board',[282,795,338,815]),rlB('work',[566,505,694,572]));
for(const b of[[160,1218,250,1240],[240,1272,272,1292],[166,1262,196,1282]])TBOX.push(rlB('kiro',b));
for(const H of THOUSE)TBOX.push([H.x-H.w/2-4,H.y-H.h-20,H.x+H.w/2+4,H.y+4]);
for(const H of THOUSE2)TBOX.push([H.x-H.w/2-4,H.y-H.h-20,H.x+H.w/2+4,H.y+4]);
TBOX.push([TGUILD.x-85,TGUILD.y-85,TGUILD.x+85,TGUILD.y+25],[TPET.x-75,TPET.y-85,TPET.x+75,TPET.y+5]);
TBOX.push([TPOST.x-48,TPOST.y-46,TPOST.x+48,TPOST.y+2],[TWELL.x-28,TWELL.y-28,TWELL.x+28,TWELL.y+6],[TMILL.x-46,TMILL.y-60,TMILL.x+46,TMILL.y+4],[TBARN.x-90,TBARN.y-70,TBARN.x+90,TBARN.y+4],[TARCH.x-74,TARCH.y-18,TARCH.x-42,TARCH.y+4],[TARCH.x+42,TARCH.y-18,TARCH.x+74,TARCH.y+4]);

const NP={ferreiro:[140,650],mercador:[830,618],mestre:[-170,852],arena:[1130,796],kiro:[480,2290],pescador:[1590,664],marceneiro:[180,1395],capitao:[TPOST.x,TPOST.y+30],brok:[TGUILD.x,TGUILD.y+38]};
for(const k in NP){TN[k].x=NP[k][0];TN[k].y=NP[k][1]}
TN.kiro.hi=['Bem-vindo à Praça dos Portais! Cada portal leva a um mundo diferente.','O portal do Mundo 1 fica à esquerda da entrada. Os outros abrem conforme você liberta os mundos.','Cuidado com a Gangue dos Ogros. Se ver o ☠ no mapa, pense duas vezes.'];
TN.rei.hi=['Valdoria precisa de você, herói. Siga a avenida até a Praça dos Portais, lá no sul.','Cada mundo libertado devolve um pedaço do reino. Não desista!'];
TLAMP.length=0;for(const x of[-900,-450,-30,300,660,1050,1420,1880]){TLAMP.push([x,946],[x,1496])}for(const x of[-400,-60,300,660,1050,1400])TLAMP.push([x,2046]);for(const y of[1180,1730])TLAMP.push([430,y],[530,y]);for(const y of[1150,1750])TLAMP.push([1640,y]);TLAMP.push([370,606],[590,606]);
TBAN.length=0;TBAN.push(-1000,-820,-640,-460,-280,-100,1010,1190,1370,1550,1730,1910);
// caminhantes pelas ruas
{const WP2=[[480,560],[330,700],[630,700],[480,900],[-250,900],[-650,900],[880,900],[1200,900],[1590,900],[480,1450],[-250,1450],[-700,1450],[820,1450],[1250,1450],[1590,1450],[480,2000],[150,2000],[820,2000]];
 const E={0:[1,2],1:[0,3],2:[0,3],3:[1,2,4,6,9],4:[3,5],5:[4],6:[3,7],7:[6,8],8:[7,14],9:[3,10,12,15],10:[9,11],11:[10],12:[9,13],13:[12,14],14:[13,8],15:[9,16,17],16:[15],17:[15]};
 for(const k in WPG)delete WPG[k];Object.assign(WPG,E);
 TWALK.forEach((w,i)=>{if(w.WP){w.WP=WP2;w.ni=[3,6,9,10][i%4];const p=WP2[w.ni];w.x=w.tx=p[0];w.y=w.ty=p[1]}})}
TWALK.push({spr:'npc_tonho',n:'Fazendeiro',x:-400,y:1740,tx:-400,ty:1740,wait:1,dir:2,wt:0,patrol:[[-480,1740],[-260,1740],[-260,1620],[-480,1620]],pi:0});
TWALK.push({spr:'npc_bardo',n:'Marujo',x:1590,y:2160,tx:1590,ty:2160,wait:3,dir:0,wt:0,patrol:[[1590,2160],[1590,2400],[1650,2416],[1590,2400]],pi:0});
TWALK.push({spr:'npc_guarda',n:'Guarda',x:420,y:2170,tx:420,ty:2170,wait:2,dir:2,wt:0,patrol:[[420,2170],[540,2170]],pi:0,g:1});
const TKEEP=[[TMILL.x,TMILL.y,130],[TBARN.x,TBARN.y,150],[TPOST.x,TPOST.y,110],[TBOARD.x,TBOARD.y,60],[TARCH.x,TARCH.y,140],[TPC.x,TPC.y,140],[TWELL.x,TWELL.y,60],[1590,2120,130],[130,600,150],[830,600,150],[-170,790,140],[1130,770,170],[180,1340,150],[-650,1360,120],[-250,1360,130],[820,1360,110],[TGUILD.x,TGUILD.y-40,150],[TPET.x,TPET.y-40,130],[480,2300,110]];
for(const f of TFLY){f.x=TX0+Math.random()*(TW-TX0);f.y=450+Math.random()*(TH-500)}for(const c of TCLOUD){c.x=TX0+Math.random()*(TW-TX0);c.y=Math.random()*TH}

function drawCastle(g){const cx=480,by=420,s=1.25,WW=96*s,GW=64*s,TWd=96*s,left0=cx-GW-2*WW;tShadow(g,cx,by,470,22,.35);
 for(let k=0;k<2;k++)g.drawImage(LI.m_castle,160,32,96,224,left0+k*WW,by-224*s,WW,224*s);
 for(let k=0;k<2;k++){g.save();g.translate(cx+GW+(k+1)*WW,0);g.scale(-1,1);g.drawImage(LI.m_castle,160,32,96,224,0,by-224*s,WW,224*s);g.restore()}
 g.fillStyle='#bdc6a8';g.fillRect(cx-GW,by-232*s,GW*2,232*s-6);
 g.drawImage(LI.m_castle,256,0,64,256,cx-GW,by-256*s,GW,256*s);g.save();g.translate(cx+GW,0);g.scale(-1,1);g.drawImage(LI.m_castle,256,0,64,256,0,by-256*s,GW,256*s);g.restore();
 const tl=left0-TWd;g.drawImage(LI.m_castle,32,0,96,352,tl,by-352*s,TWd,352*s);g.save();g.translate(cx+GW+2*WW+TWd,0);g.scale(-1,1);g.drawImage(LI.m_castle,32,0,96,352,0,by-352*s,TWd,352*s);g.restore();
 // tapete vermelho na porta
 g.fillStyle='#8a1f2a';g.fillRect(cx-22,by-8,44,14);g.fillStyle='#ffd76b';g.fillRect(cx-22,by-8,44,2);
 for(const sd of[-1,1]){const x=cx+sd*(GW+2*WW+TWd/2),y=by-352*s+4;g.fillStyle='#3a2a20';g.fillRect(x-1,y-40,3,40);const w=Math.sin(T*3+sd)*3;g.fillStyle='#c0303a';g.beginPath();g.moveTo(x+2,y-40);g.quadraticCurveTo(x+14,y-36+w,x+26,y-32);g.lineTo(x+2,y-22);g.fill();g.fillStyle='#ffd76b';g.fillRect(x+8,y-34,4,4)}
 // estandartes na fachada
 for(const sd of[-1,1]){const x=cx+sd*(GW+WW),y=by-224*s+30,w=Math.sin(T*2+sd)*1.5;g.fillStyle='#a8202a';g.beginPath();g.moveTo(x-12,y);g.lineTo(x+12,y);g.lineTo(x+12+w,y+70);g.lineTo(x+w,y+60);g.lineTo(x-12+w,y+70);g.fill();g.fillStyle='#ffd76b';g.beginPath();g.arc(x+w/2,y+24,6,0,TAU);g.fill();g.fillStyle='#3a2a20';g.fillRect(x-14,y-3,28,4)}
 tLabel(g,cx,by-256*s-14,'CASTELO DE VALDORIA','#ffd76b',12)}

/* ---- lago ---- */
TLAKE.rx=235;TLAKE.ry=98;TLAKE.y=540;
function lakeBlob(g,k,dx,dy){const L=TLAKE;g.beginPath();for(let i=0;i<=48;i++){const a=i/48*TAU,r=1+.05*Math.sin(a*3+1)+.03*Math.sin(a*5+2);const px=L.x+(dx||0)+Math.cos(a)*L.rx*r*k,py=L.y+(dy||0)+Math.sin(a)*L.ry*r*k;i?g.lineTo(px,py):g.moveTo(px,py)}g.closePath()}
function drawLake(g){const L=TLAKE,x=L.x,y=L.y;
 lakeBlob(g,1.13,0,4);g.fillStyle='rgba(0,0,0,.18)';g.fill();lakeBlob(g,1.1);g.fillStyle='#cdb27a';g.fill();lakeBlob(g,1.04);g.fillStyle='#a8925e';g.fill();
 const gr=g.createRadialGradient(x-30,y-10,10,x,y,L.rx);gr.addColorStop(0,'#174a86');gr.addColorStop(.6,'#2a6fb4');gr.addColorStop(1,'#4aa6dc');lakeBlob(g,1);g.fillStyle=gr;g.fill();
 g.save();lakeBlob(g,1);g.clip();
 lakeBlob(g,.96);g.strokeStyle='rgba(170,230,255,.45)';g.lineWidth=5;g.stroke();
 g.fillStyle='rgba(255,255,255,.08)';g.beginPath();g.ellipse(x-60,y-30,L.rx*.5,L.ry*.25,-.1,0,TAU);g.fill();
 g.fillStyle='rgba(255,255,255,.4)';for(let k=0;k<14;k++){const a=k*2.4,ph=(T*.25+k*.13)%1,px=x+Math.cos(a)*L.rx*.75*((k%5)/5+.15),py=y+Math.sin(a*1.3)*L.ry*.7*((k%4)/4+.2);g.globalAlpha=Math.sin(ph*Math.PI)*.8;g.fillRect(px-7+ph*10,py,14,2)}g.globalAlpha=1;
 for(let k=0;k<3;k++){const ph=(T*.4+k/3)%1,px=x-120+k*110,py=y-20+k*22;g.strokeStyle=`rgba(220,245,255,${.5*(1-ph)})`;g.lineWidth=1.5;g.beginPath();g.ellipse(px,py,6+ph*30,2+ph*10,0,0,TAU);g.stroke()}
 g.restore();
 // pedras na margem
 for(let k=0;k<16;k++){const a=k/16*TAU+.2;if(Math.abs(Math.sin(a)-1)<.15&&Math.cos(a)>-.2&&Math.cos(a)<.2)continue;const px=x+Math.cos(a)*L.rx*1.06,py=y+Math.sin(a)*L.ry*1.08;g.fillStyle='#7d7888';g.beginPath();g.ellipse(px,py,7+(k%3)*2,5,0,0,TAU);g.fill();g.fillStyle='#a8a3b3';g.beginPath();g.ellipse(px-1,py-2,4+(k%3),2.5,0,0,TAU);g.fill()}
 // vitórias-régias
 const LP=[[-150,-30],[-110,20],[130,-40],[170,10],[60,40],[-40,-55],[200,-15]];LP.forEach(([dx,dy],i)=>{const px=x+dx,py=y+dy+Math.sin(T+i)*1;g.fillStyle='#3f8a4a';g.beginPath();g.ellipse(px,py,11,6,0,.3,TAU-.3+.3);g.lineTo(px,py);g.fill();g.fillStyle='#57a85e';g.beginPath();g.ellipse(px-2,py-1,6,3,0,0,TAU);g.fill();if(i%2===0){g.fillStyle='#ff9ad5';g.beginPath();g.arc(px+3,py-3,3,0,TAU);g.fill();g.fillStyle='#fff';g.fillRect(px+2,py-4,2,2)}});
 // juncos
 for(const[dx,dy]of[[-215,10],[-200,40],[205,30],[190,-50],[-180,-55],[120,80]]){for(let k=0;k<5;k++){const bx=x+dx+k*4-8,by=y+dy,sw=Math.sin(T*1.5+k+dx)*2.5;g.strokeStyle=k%2?'#4a7a2a':'#5a8f34';g.lineWidth=2;g.beginPath();g.moveTo(bx,by);g.quadraticCurveTo(bx+sw*.5,by-12,bx+sw,by-22-k%3*4);g.stroke();if(k===2){g.fillStyle='#6a4428';g.fillRect(bx+sw-2,by-30,4,9)}}}
 // patos
 for(let k=0;k<2;k++){const a=T*.12*(k?-1:1)+k*3,px=x+Math.cos(a)*L.rx*.55,py=y+Math.sin(a)*L.ry*.45,f=Math.sin(a)*(k?-1:1)>0?-1:1;g.save();g.translate(px,py);g.scale(f,1);g.fillStyle='rgba(255,255,255,.3)';g.beginPath();g.ellipse(0,4,12,3,0,0,TAU);g.fill();g.fillStyle='#f4efe6';g.beginPath();g.ellipse(0,0,9,5,0,0,TAU);g.fill();g.fillStyle='#2f7a3a';g.beginPath();g.arc(7,-5,4,0,TAU);g.fill();g.fillStyle='#ffb347';g.fillRect(10,-5,4,2);g.restore()}
 // peixe pulando
 {const ph=(T/5)%1;if(ph<.18){const q=ph/.18,fx=x+90-q*40,fy=y+30-Math.sin(q*Math.PI)*28;g.fillStyle='#ffb347';g.save();g.translate(fx,fy);g.rotate(-1+q*2);g.beginPath();g.ellipse(0,0,7,3,0,0,TAU);g.fill();g.beginPath();g.moveTo(6,0);g.lineTo(11,-4);g.lineTo(11,4);g.fill();g.restore();if(q>.85){g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2;g.beginPath();g.ellipse(x+50,y+30,10,3,0,0,TAU);g.stroke()}}}
 // píer
 const py0=y+L.ry*.2,py1=y+L.ry+14;g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x-24,py0+6,52,py1-py0);g.fillStyle='#5a3a22';for(let k=0;k<4;k++){g.fillRect(x-26,py0+8+k*20,5,16);g.fillRect(x+21,py0+8+k*20,5,16)}g.fillStyle='#9a6a3e';g.fillRect(x-24,py0,48,py1-py0);g.fillStyle='rgba(0,0,0,.22)';for(let yy=py0+8;yy<py1;yy+=9)g.fillRect(x-24,yy,48,2);g.fillStyle='#b8834a';g.fillRect(x-24,py0,48,3);
 g.fillStyle='#3a2a20';g.fillRect(x+20,py0-26,3,26);g.fillStyle='#ffb347';g.fillRect(x+16,py0-34,10,9);
 // barco
 const bx=x+100,bb=y-14+Math.sin(T*1.5)*2;g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.ellipse(bx,bb+12,30,5,0,0,TAU);g.fill();g.fillStyle='#6a3a1e';g.beginPath();g.moveTo(bx-30,bb);g.lineTo(bx+30,bb);g.lineTo(bx+20,bb+12);g.lineTo(bx-20,bb+12);g.fill();g.fillStyle='#a8703a';g.fillRect(bx-28,bb-2,56,4);g.fillStyle='#8a5a32';g.fillRect(bx-4,bb-1,8,5);g.strokeStyle='#5a3a22';g.lineWidth=2;g.beginPath();g.moveTo(bx-10,bb+2);g.lineTo(bx-34,bb+14);g.stroke();
 tLabel(g,x,y-L.ry-18,'LAGO DA LUA','#9ad5ff',11)}

/* ---- posto da guarda ---- */
function drawPost(g){const x=TPOST.x,y=TPOST.y;tShadow(g,x,y+2,56,10,.35);g.fillStyle='#7d7888';g.fillRect(x-46,y-46,92,46);g.fillStyle='#5a5662';for(let yy=y-42;yy<y;yy+=12)for(let xx=x-46+((yy/12|0)%2)*12;xx<x+46;xx+=24)g.fillRect(xx,yy,22,2);
 g.fillStyle='#2a1a12';g.beginPath();g.arc(x,y-24,13,Math.PI,0);g.lineTo(x+13,y);g.lineTo(x-13,y);g.fill();
 for(let i=0;i<6;i++){g.fillStyle=i%2?'#f4efe6':'#a8202a';g.beginPath();const x0=x-54+i*18;g.moveTo(x0,y-70);g.lineTo(x0+18,y-70);g.lineTo(x0+18,y-50);g.arc(x0+9,y-50,9,0,Math.PI);g.fill()}g.fillStyle='#6a1a1a';g.fillRect(x-56,y-74,112,6);
 g.fillStyle='#3a2a20';g.fillRect(x+40,y-110,3,40);const w=Math.sin(T*3)*3;g.fillStyle='#2f5fa8';g.beginPath();g.moveTo(x+43,y-110);g.quadraticCurveTo(x+56,y-106+w,x+68,y-102);g.lineTo(x+43,y-92);g.fill();g.fillStyle='#ffd76b';g.fillRect(x+50,y-104,4,4);
 // escudos pendurados
 for(const sx of[-30,30]){g.fillStyle=sx<0?'#a8202a':'#2f5fa8';g.beginPath();g.arc(x+sx,y-30,8,0,TAU);g.fill();g.strokeStyle='#c9a640';g.lineWidth=2;g.stroke()}
 // lanças
 for(let k=0;k<3;k++){g.fillStyle='#6a4428';g.fillRect(x-66+k*5,y-56,2,56);g.fillStyle='#c9ccd6';g.beginPath();g.moveTo(x-67+k*5,y-56);g.lineTo(x-65+k*5,y-64);g.lineTo(x-63+k*5,y-56);g.fill()}
 tLabel(g,x,y-86,'POSTO DA GUARDA','#9ad5ff',10)}

function drawCasaGarden(g,H){const x=H.x,y=H.y;
 // varanda e jardim da sua casa
 g.fillStyle='#8a5a32';g.fillRect(x-40,y-6,80,10);g.fillStyle='#6a4428';g.fillRect(x-40,y+2,80,3);
 for(const sd of[-1,1]){const bx=x+sd*62;g.fillStyle='#5a3a22';g.fillRect(bx-16,y-6,32,8);for(let k=0;k<4;k++){g.fillStyle=['#ff6a8a','#ffd76b','#b07cff','#ff9ad5'][(k+(sd>0?2:0))%4];g.beginPath();g.arc(bx-11+k*7,y-9,3.5,0,TAU);g.fill()}g.fillStyle='#3f8a4a';g.fillRect(bx-14,y-7,28,2)}
 // cerquinha branca
 const fy=y+30;for(let i=0;i<=12;i++){const fx=x-H.w/2-14+i*((H.w+28)/12);if(Math.abs(fx-x)<20)continue;g.fillStyle='#f4efe6';g.fillRect(fx-2,fy-16,5,16);g.beginPath();g.moveTo(fx-2,fy-16);g.lineTo(fx+.5,fy-20);g.lineTo(fx+3,fy-16);g.fill()}g.fillStyle='#e0d8c8';g.fillRect(x-H.w/2-14,fy-11,H.w/2-6,3);g.fillRect(x+20,fy-11,H.w/2-6,3);
 // caixa de correio
 g.fillStyle='#6a4428';g.fillRect(x+H.w/2+6,fy-26,3,26);g.fillStyle='#2f5fa8';g.fillRect(x+H.w/2,fy-34,16,10);g.fillStyle='#c0303a';g.fillRect(x+H.w/2+14,fy-40,2,8)}

/* ---- arco e praça dos portais ---- */
function drawArch(g){const x=TARCH.x,y=TARCH.y;for(const sd of[-1,1]){const px=x+sd*58;tShadow(g,px,y+2,20,6);g.fillStyle='#8f8a96';g.fillRect(px-16,y-96,32,96);g.fillStyle='#6d6a73';for(let yy=y-90;yy<y;yy+=14)g.fillRect(px-16,yy,32,2);g.fillStyle='#b7b2be';g.fillRect(px-19,y-104,38,10);fxdG(g,'fire',((T*10+sd*3)|0)%(FXN.fire||4),px,y-110,.7);g.save();g.globalCompositeOperation='lighter';glowT(g,px,y-116,40,'255,150,50',.4);g.restore()}
 g.fillStyle='#7d7888';g.fillRect(x-76,y-130,152,22);g.fillStyle='#a8a3b3';g.fillRect(x-76,y-134,152,6);g.fillStyle='#5a2aa0';g.fillRect(x-62,y-126,124,14);tLabel(g,x,y-115,'PRAÇA DOS PORTAIS','#e6d8ff',10);
 const w=Math.sin(T*2)*2;for(const sd of[-1,1]){g.fillStyle='#5a2aa0';g.beginPath();g.moveTo(x+sd*38-8,y-108);g.lineTo(x+sd*38+8,y-108);g.lineTo(x+sd*38+8+w,y-70);g.lineTo(x+sd*38+w,y-76);g.lineTo(x+sd*38-8+w,y-70);g.fill()}}
function drawPlazaFloor(g){const x=TPC.x,y=TPC.y;g.save();g.translate(x,y);g.scale(1,.5);g.globalCompositeOperation='lighter';g.strokeStyle=`rgba(160,120,255,${.35+Math.sin(T*1.5)*.1})`;g.lineWidth=4;g.beginPath();g.arc(0,0,170,0,TAU);g.stroke();g.lineWidth=2;g.beginPath();g.arc(0,0,140,0,TAU);g.stroke();g.rotate(T*.15);for(let i=0;i<10;i++){g.rotate(TAU/10);g.fillStyle='rgba(200,170,255,.55)';g.fillRect(148,-5,14,10)}g.rotate(-T*.3);g.beginPath();for(let i=0;i<5;i++){const a=i*TAU*2/5;g.lineTo(Math.cos(a)*130,Math.sin(a)*130)}g.closePath();g.strokeStyle='rgba(160,120,255,.25)';g.stroke();g.restore()}
function drawObelisk(g){const x=TPC.x,y=TPC.y;tShadow(g,x,y+2,40,12,.35);g.fillStyle='#6d6a73';g.fillRect(x-34,y-14,68,16);g.fillStyle='#8f8a96';g.fillRect(x-30,y-18,60,6);g.fillStyle='#3a3642';g.beginPath();g.moveTo(x-18,y-14);g.lineTo(x-10,y-120);g.lineTo(x,y-134);g.lineTo(x+10,y-120);g.lineTo(x+18,y-14);g.fill();g.fillStyle='#4a4652';g.beginPath();g.moveTo(x,y-134);g.lineTo(x+10,y-120);g.lineTo(x+18,y-14);g.lineTo(x+4,y-14);g.fill();
 const mx=Math.max(1,S.mundo||1);for(let k=0;k<10;k++){g.fillStyle=k<mx?WTH[k+1][3]:'#2a2632';g.fillRect(x-4,y-28-k*9,8,5)}
 const cy=y-160+Math.sin(T*2)*5;g.save();g.globalCompositeOperation='lighter';glowT(g,x,cy,50,'170,120,255',.55);g.restore();g.fillStyle='#c9a7ff';g.beginPath();g.moveTo(x,cy-16);g.lineTo(x+9,cy);g.lineTo(x,cy+16);g.lineTo(x-9,cy);g.fill();g.fillStyle='#fff';g.fillRect(x-2,cy-8,2,8)}

/* ---- portais com formato de cada mundo ---- */
function pOpen(g,x,cy,rx,ry,col,lock,w){g.save();g.beginPath();g.ellipse(x,cy,rx,ry,0,0,TAU);g.clip();
 if(lock){g.fillStyle='#120f1a';g.fillRect(x-rx,cy-ry,rx*2,ry*2);g.strokeStyle='#4a4652';g.lineWidth=3;for(let k=0;k<3;k++){g.beginPath();g.moveTo(x-rx,cy-ry*.6+k*ry*.55);g.lineTo(x+rx,cy-ry*.3+k*ry*.55);g.stroke()}}
 else{const gr=g.createRadialGradient(x,cy,3,x,cy,ry*1.2);gr.addColorStop(0,'#fff');gr.addColorStop(.35,col);gr.addColorStop(1,'#140c30');g.fillStyle=gr;g.fillRect(x-rx,cy-ry,rx*2,ry*2);g.globalCompositeOperation='lighter';g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;for(let k=0;k<4;k++){g.beginPath();g.ellipse(x,cy,6+k*6,10+k*10,0,T*2+k+w,T*2+k+w+3.5);g.stroke()}}
 g.restore();if(lock){g.fillStyle='#c9a640';g.fillRect(x-9,cy-2,18,14);g.strokeStyle='#c9a640';g.lineWidth=3;g.beginPath();g.arc(x,cy-2,6,Math.PI,0);g.stroke();g.fillStyle='#3a2a10';g.fillRect(x-1,cy+3,2,5)}}
function drawPortal(g,P){const w=P.w,mx=Math.max(1,S.mundo||1),lock=w>mx,col=WTH[w][3],x=P.x,y=P.y,cy=y-52,rx=26,ry=42;
 tShadow(g,x,y+2,54,13,.35);
 g.fillStyle='rgba(0,0,0,.18)';g.beginPath();g.ellipse(x,y,60,16,0,0,TAU);g.fill();
 if(!lock){g.save();g.globalCompositeOperation='lighter';glowT(g,x,cy,80,hex2rgb(col),.32+Math.sin(T*3+w)*.08);g.restore()}
 const st=(c1,c2)=>{g.fillStyle=lock?'#4a4652':c1;return lock?'#3a3642':c2};
 if(w===1){const d=st('#8f8a96','#6d6a73');g.fillRect(x-42,cy-14,14,y-cy+14);g.fillRect(x+28,cy-14,14,y-cy+14);g.beginPath();g.arc(x,cy-14,42,Math.PI,0);g.arc(x,cy-14,28,0,Math.PI,true);g.fill();g.fillStyle=d;for(let k=0;k<4;k++){g.fillRect(x-42,cy-6+k*14,14,2);g.fillRect(x+28,cy-6+k*14,14,2)}for(const sd of[-1,1])fxdG(g,'fire',((T*10+sd)|0)%(FXN.fire||4),x+sd*35,cy-22,.55)}
 else if(w===2){st('#3a3a4a');g.beginPath();g.moveTo(x-40,y);g.lineTo(x-40,cy-20);g.quadraticCurveTo(x-40,cy-64,x,cy-80);g.quadraticCurveTo(x+40,cy-64,x+40,cy-20);g.lineTo(x+40,y);g.lineTo(x+28,y);g.lineTo(x+28,cy);g.lineTo(x-28,cy);g.lineTo(x-28,y);g.fill();g.fillStyle=lock?'#888':'#e8eef5';g.beginPath();g.arc(x,cy-58,9,0,TAU);g.fill();g.fillStyle='#1a1a2a';g.fillRect(x-5,cy-60,3,3);g.fillRect(x+2,cy-60,3,3);for(const sd of[-1,1]){g.fillStyle='#e8e0d0';g.fillRect(x+sd*48-3,y-16,6,14);g.fillStyle='#9be7ff';g.beginPath();g.ellipse(x+sd*48,y-20+Math.sin(T*8+sd)*1,2.5,4,0,0,TAU);g.fill()}}
 else if(w===3){g.strokeStyle=lock?'#4a4652':'#4a6a2a';g.lineCap='round';for(let k=0;k<3;k++){g.lineWidth=9-k*2;g.beginPath();g.moveTo(x-34-k*4,y);g.bezierCurveTo(x-50+k*6,cy-30,x-20,cy-60-k*6,x+4*k,cy-56);g.stroke();g.beginPath();g.moveTo(x+34+k*4,y);g.bezierCurveTo(x+50-k*6,cy-30,x+20,cy-60-k*6,x-4*k,cy-56);g.stroke()}g.lineCap='butt';for(const[dx,dy,c]of[[-44,-6,'#c0303a'],[40,-4,'#e8b04a'],[-30,-30,'#c0303a']]){g.fillStyle='#e8e0d0';g.fillRect(x+dx-1,y+dy-6,3,7);g.fillStyle=c;g.beginPath();g.arc(x+dx,y+dy-7,6,Math.PI,0);g.fill()}for(let k=0;k<3;k++){const q=(T*.7+k/3)%1;g.fillStyle=`rgba(157,255,106,${.6*(1-q)})`;g.beginPath();g.arc(x-20+k*20,cy-60+q*40,2,0,TAU);g.fill()}}
 else if(w===4){g.strokeStyle=lock?'#6a6672':'#efe6d0';g.lineCap='round';for(let k=0;k<4;k++){const r=38-k*0;g.lineWidth=6;g.beginPath();g.arc(x,cy-10+k*0,r+k*3,Math.PI*(1.05+k*.02),Math.PI*(1.95-k*.02));g.stroke()}g.lineWidth=7;g.beginPath();g.moveTo(x-40,cy-10);g.lineTo(x-38,y);g.moveTo(x+40,cy-10);g.lineTo(x+38,y);g.stroke();g.lineCap='butt';g.fillStyle=lock?'#888':'#f4ecd8';g.beginPath();g.arc(x,cy-54,12,0,TAU);g.fill();g.fillRect(x-7,cy-46,14,8);g.fillStyle='#2a1a10';g.fillRect(x-6,cy-57,4,5);g.fillRect(x+2,cy-57,4,5);g.fillRect(x-1,cy-50,2,3)}
 else if(w===5){g.fillStyle=lock?'#3a3642':'#2a1a18';g.beginPath();g.moveTo(x-48,y);g.lineTo(x-44,cy-10);g.lineTo(x-52,cy-34);g.lineTo(x-30,cy-50);g.lineTo(x-26,cy-74);g.lineTo(x-8,cy-58);g.lineTo(x+4,cy-86);g.lineTo(x+16,cy-58);g.lineTo(x+34,cy-70);g.lineTo(x+32,cy-44);g.lineTo(x+52,cy-30);g.lineTo(x+44,cy-6);g.lineTo(x+48,y);g.lineTo(x+28,y);g.lineTo(x+28,cy);g.lineTo(x-28,cy);g.lineTo(x-28,y);g.fill();if(!lock){g.strokeStyle=`rgba(255,${120+Math.sin(T*5)*40|0},40,.9)`;g.lineWidth=2;g.beginPath();g.moveTo(x-40,y-4);g.lineTo(x-36,cy-12);g.lineTo(x-42,cy-30);g.moveTo(x+38,y-6);g.lineTo(x+40,cy-20);g.lineTo(x+30,cy-46);g.moveTo(x-6,cy-60);g.lineTo(x+4,cy-78);g.stroke();for(let k=0;k<5;k++){const q=(T*.6+k/5)%1;g.fillStyle=`rgba(255,150,40,${1-q})`;g.fillRect(x-30+k*15+Math.sin(q*6)*4,cy-70-q*40,3,3)}}}
 else if(w===6){for(const sd of[-1,1]){g.fillStyle=lock?'#3a3642':'#3a2a1e';g.beginPath();g.moveTo(x+sd*44,y);g.quadraticCurveTo(x+sd*30,cy,x+sd*36,cy-30);g.quadraticCurveTo(x+sd*14,cy-64,x,cy-62);g.lineTo(x,cy-52);g.quadraticCurveTo(x+sd*20,cy-50,x+sd*28,cy-20);g.quadraticCurveTo(x+sd*24,cy+10,x+sd*30,y);g.fill()}g.fillStyle=lock?'#3a3a44':'#1f4a30';for(const[dx,dy,r]of[[-34,-70,20],[0,-82,24],[34,-70,20],[-18,-90,16],[18,-92,16]]){g.beginPath();g.arc(x+dx,cy+dy+20,r,0,TAU);g.fill()}g.fillStyle=lock?'#4a4a54':'#2f6a44';for(const[dx,dy]of[[-30,-74],[6,-88],[30,-72]]){g.beginPath();g.arc(x+dx,cy+dy+18,9,0,TAU);g.fill()}if(!lock)for(let k=0;k<4;k++){const q=(T*.5+k/4)%1;g.fillStyle=`rgba(125,255,176,${.8*(1-q)})`;g.fillRect(x-40+k*26+Math.sin(T*2+k)*6,cy-40+q*30,3,3)}}
 else if(w===7){g.fillStyle=lock?'#3a3642':'#2a1a4a';g.beginPath();g.ellipse(x,y-2,46,10,0,0,TAU);g.fill();for(let k=0;k<7;k++){const a=k/7*TAU+T*.5,px=x+Math.cos(a)*44,py=cy+Math.sin(a)*58+Math.sin(T*2+k)*3;g.fillStyle=lock?'#4a4652':'#4a3a6a';g.beginPath();g.moveTo(px,py-9);g.lineTo(px+7,py);g.lineTo(px,py+9);g.lineTo(px-7,py);g.fill();if(!lock){g.fillStyle='#c9a7ff';g.fillRect(px-1,py-4,2,8);g.save();g.globalCompositeOperation='lighter';glowT(g,px,py,14,'170,120,255',.5);g.restore()}}}
 else if(w===8){const sh=[[-40,0,14,70],[-30,0,10,96],[-14,-30,8,40],[40,0,14,74],[30,0,10,92],[14,-30,8,40],[0,-60,10,40]];for(const[dx,oy,ww,hh]of sh){const bx=x+dx,by=(oy?cy+oy+30:y);g.fillStyle=lock?'#5a5662':'#bfe8ff';g.beginPath();g.moveTo(bx-ww/2,by);g.lineTo(bx,by-hh);g.lineTo(bx+ww/2,by);g.fill();g.fillStyle=lock?'#6a6672':'#e6fbff';g.beginPath();g.moveTo(bx-ww/2,by);g.lineTo(bx,by-hh);g.lineTo(bx-1,by);g.fill()}if(!lock)for(let k=0;k<5;k++){const q=(T*.4+k/5)%1;g.fillStyle=`rgba(255,255,255,${1-q})`;g.fillRect(x-40+k*20+Math.sin(q*8+k)*5,cy-80+q*90,2,2)}}
 else if(w===9){for(const sd of[-1,1]){g.fillStyle=lock?'#4a4652':'#9ab8b8';g.fillRect(x+sd*36-8,cy-50+(sd>0?14:0),16,y-cy+50-(sd>0?14:0));g.fillStyle=lock?'#3a3642':'#6a8a8a';for(let k=0;k<3;k++)g.fillRect(x+sd*36-4+k*4,cy-46+(sd>0?14:0),2,y-cy+40);g.fillStyle=lock?'#5a5662':'#c2dede';g.fillRect(x+sd*36-11,cy-54+(sd>0?14:0),22,6);g.fillStyle=lock?'#5a4a5a':'#ff7a8a';g.beginPath();g.arc(x+sd*48,y-10,5,0,TAU);g.arc(x+sd*52,y-18,4,0,TAU);g.fill();g.fillStyle=lock?'#5a5a4a':'#ffb347';g.fillRect(x+sd*44-1,y-26,3,20)}g.fillStyle=lock?'#4a4652':'#9ab8b8';g.fillRect(x-44,cy-60,60,8);if(!lock)for(let k=0;k<5;k++){const q=(T*.5+k/5)%1;g.strokeStyle=`rgba(200,250,255,${1-q})`;g.lineWidth=1;g.beginPath();g.arc(x-20+k*10,y-10-q*100,2+k%2,0,TAU);g.stroke()}}
 else{for(const sd of[-1,1]){g.fillStyle=lock?'#3a3642':'#1a0a1a';g.beginPath();g.moveTo(x+sd*30,y);g.lineTo(x+sd*36,cy-70);g.lineTo(x+sd*42,y);g.fill();g.beginPath();g.moveTo(x+sd*42,y);g.lineTo(x+sd*50,cy-30);g.lineTo(x+sd*56,y);g.fill();if(!lock){g.fillStyle=`rgba(255,106,208,${.6+Math.sin(T*4+sd)*.3})`;for(let k=0;k<4;k++)g.fillRect(x+sd*36-1,cy-50+k*16,3,6)}}g.fillStyle=lock?'#4a4652':'#2a0a2a';g.beginPath();g.moveTo(x-34,cy-62);g.lineTo(x-20,cy-74);g.lineTo(x-8,cy-66);g.lineTo(x,cy-84);g.lineTo(x+8,cy-66);g.lineTo(x+20,cy-74);g.lineTo(x+34,cy-62);g.lineTo(x+30,cy-54);g.lineTo(x-30,cy-54);g.fill();if(!lock){g.fillStyle='#ff6ad0';g.beginPath();g.arc(x,cy-66,3,0,TAU);g.fill()}}
 pOpen(g,x,cy,rx,ry,col,lock,w);
 g.fillStyle='#0c0a2ecc';const tw=96;g.fillRect(x-tw/2,y+8,tw,30);g.fillStyle=lock?'#555':col;g.fillRect(x-tw/2,y+8,tw,3);tLabel(g,x,y+22,`MUNDO ${w}`,lock?'#999':'#fff',11);const b=bestAll(w);tLabel(g,x,y+34,lock?'🔒 '+WTH[w][0]:b>=NPH(w)?'✔ libertado':WTH[w][0],lock?'#888':b>=NPH(w)?'#7dffb0':'#ffd76b',8)}

/* ---- fazenda ---- */
function drawMill(g){const x=TMILL.x,y=TMILL.y;tShadow(g,x,y+2,46,10,.35);g.fillStyle='#c9a273';g.beginPath();g.moveTo(x-40,y);g.lineTo(x-26,y-110);g.lineTo(x+26,y-110);g.lineTo(x+40,y);g.fill();g.fillStyle='rgba(0,0,0,.12)';for(let yy=y-104;yy<y;yy+=12)g.fillRect(x-40,yy,80,2);g.fillStyle='#8a3a2a';g.beginPath();g.moveTo(x-32,y-108);g.lineTo(x,y-140);g.lineTo(x+32,y-108);g.fill();g.fillStyle='#4a2c18';g.fillRect(x-10,y-30,20,30);g.fillStyle='#ffd76b';g.fillRect(x-6,y-80,12,12);
 g.save();g.translate(x,y-112);g.rotate(T*.8);for(let k=0;k<4;k++){g.rotate(TAU/4);g.fillStyle='#6a4428';g.fillRect(-2,0,4,70);g.fillStyle='#f4efe6';g.fillRect(3,14,16,54);g.strokeStyle='#8a6a3a';g.lineWidth=1;for(let j=0;j<4;j++){g.beginPath();g.moveTo(3,18+j*13);g.lineTo(19,18+j*13);g.stroke()}}g.fillStyle='#3a2a20';g.beginPath();g.arc(0,0,6,0,TAU);g.fill();g.restore();tLabel(g,x,y-190,'MOINHO','#ffd76b',10)}
function drawBarn(g){const x=TBARN.x,y=TBARN.y;drawHouse(g,x,y,170,70,'#7a2a22','#a8402f');g.fillStyle='#f4efe6';g.fillRect(x-24,y-56,48,56);g.fillStyle='#7a2a22';g.fillRect(x-20,y-52,40,52);g.strokeStyle='#f4efe6';g.lineWidth=3;g.beginPath();g.moveTo(x-20,y-52);g.lineTo(x+20,y);g.moveTo(x+20,y-52);g.lineTo(x-20,y);g.stroke();g.fillStyle='#e8c060';for(let k=0;k<3;k++)g.fillRect(x+60+k*6,y-14-k*4,22,14);tLabel(g,x,y-130,'FAZENDA DO TONHO','#ffd76b',11)}
function drawScare(g){const x=-380,y=1830,s=Math.sin(T*1.5)*.06;tShadow(g,x,y,12,4);g.save();g.translate(x,y);g.rotate(s);g.fillStyle='#6a4428';g.fillRect(-2,-56,4,56);g.fillRect(-22,-42,44,4);g.fillStyle='#4a6aa8';g.fillRect(-12,-44,24,24);g.fillStyle='#e8c060';g.beginPath();g.arc(0,-52,9,0,TAU);g.fill();g.fillStyle='#8a5a32';g.beginPath();g.moveTo(-14,-56);g.lineTo(14,-56);g.lineTo(0,-72);g.fill();g.restore()}

/* ---- porto ---- */
function drawShip(g){const x=1800,y=2370+Math.sin(T*1.2)*3,r=Math.sin(T*1.2)*.02;g.save();g.translate(x,y);g.rotate(r);g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(0,26,150,16,0,0,TAU);g.fill();
 g.fillStyle='#5a3418';g.beginPath();g.moveTo(-150,-20);g.lineTo(150,-26);g.lineTo(122,26);g.lineTo(-118,26);g.closePath();g.fill();g.fillStyle='#7a4a24';g.fillRect(-146,-24,292,10);g.fillStyle='#3a2010';for(let k=0;k<6;k++){g.beginPath();g.arc(-90+k*36,2,5,0,TAU);g.fill()}g.fillStyle='#c9a640';g.fillRect(-140,-12,280,3);
 g.fillStyle='#6a4428';g.fillRect(146,-60,24,36);g.fillStyle='#8a5a32';g.fillRect(-160,-44,30,22);
 for(const[mx,h]of[[-60,170],[50,200]]){g.fillStyle='#4a2c18';g.fillRect(mx-3,-24-h,6,h);const bw=Math.sin(T*1.6+mx)*4;g.fillStyle='#f4efe6';g.beginPath();g.moveTo(mx-52,-24-h+20);g.quadraticCurveTo(mx+bw,-24-h+10,mx+52,-24-h+20);g.lineTo(mx+46,-34-h*.35);g.quadraticCurveTo(mx+bw,-24-h*.3,mx-46,-34-h*.35);g.fill();g.fillStyle='rgba(0,0,0,.08)';g.fillRect(mx-46,-24-h*.6,92,3);g.fillStyle='#a8202a';g.beginPath();g.moveTo(mx+3,-24-h);g.lineTo(mx+26+bw,-24-h+6);g.lineTo(mx+3,-24-h+12);g.fill()}
 g.strokeStyle='#3a2a20';g.lineWidth=1;g.beginPath();g.moveTo(-150,-24);g.lineTo(-60,-194);g.lineTo(50,-224);g.lineTo(160,-30);g.stroke();g.restore();
 for(let k=0;k<3;k++){const ph=(T*.5+k/3)%1;g.strokeStyle=`rgba(255,255,255,${.4*(1-ph)})`;g.lineWidth=2;g.beginPath();g.ellipse(x,2400,150+ph*40,18+ph*8,0,.2,Math.PI-.2);g.stroke()}
 tLabel(g,x,y-250,'NAVIO · VIAGENS EM BREVE','#9ad5ff',11)}
function drawDockFront(g){const x=1590,y=2120;g.fillStyle='#6a4428';g.fillRect(x-60,y-50,3,50);g.fillStyle='#9a6a3e';g.fillRect(x-110,y-70,104,30);g.strokeStyle='#5a3a22';g.lineWidth=2;g.strokeRect(x-110,y-70,104,30);tLabel(g,x-58,y-58,'PORTO','#ffd76b',10);tLabel(g,x-58,y-46,'em breve','#fff',8);propG(g,'barrels',x+60,y-4,.8);propG(g,'barrel',x+44,y+40,.8);propG(g,'chest',x-50,y+30,.7)}

/* ---- desenhos extra no fundo estático ---- */
function townBGExtra(g,rr){
 // mar e praia
 g.save();g.beginPath();TSEA.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.strokeStyle='#e0cc8e';g.lineWidth=90;g.lineJoin='round';g.stroke();g.strokeStyle='#ead9a0';g.lineWidth=60;g.stroke();g.fillStyle='#2a6fb4';g.fill();g.clip();const sg=g.createLinearGradient(1300,1760,1700,2400);sg.addColorStop(0,'#4aa6dc');sg.addColorStop(1,'#174a86');g.fillStyle=sg;g.fillRect(1100,1700,1000,900);g.fillStyle='rgba(255,255,255,.18)';for(let i=0;i<120;i++)g.fillRect(1200+rr()*900,1760+rr()*760,10+rr()*14,2);g.restore();
 g.beginPath();TSEA.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=4;g.stroke();
 // cais
 const D=TDOCK;g.fillStyle='rgba(0,0,0,.25)';g.fillRect(D.x0+4,D.y0+6,D.x1-D.x0,D.y1-D.y0);g.fillRect(D.x0-56,D.y1-36,D.x1-D.x0+120,40);g.fillStyle='#5a3a22';for(let y=D.y0+20;y<D.y1;y+=40){g.fillRect(D.x0-4,y,6,18);g.fillRect(D.x1-2,y,6,18)}g.fillStyle='#9a6a3e';g.fillRect(D.x0,D.y0,D.x1-D.x0,D.y1-D.y0);g.fillRect(D.x0-60,D.y1-40,D.x1-D.x0+120,40);g.fillStyle='rgba(0,0,0,.2)';for(let y=D.y0+6;y<D.y1;y+=10)g.fillRect(D.x0,y,D.x1-D.x0,2);for(let x=D.x0-60;x<D.x1+60;x+=10)g.fillRect(x,D.y1-40,2,40);
 // fazenda cercada
 {const F=TFARM;g.fillStyle='rgba(120,90,50,.35)';g.fillRect(F.x0,F.y0,F.x1-F.x0,F.y1-F.y0);
  const plot=(x0,y0,x1,y1,kind)=>{g.fillStyle='#5a3c22';g.fillRect(x0-6,y0-6,x1-x0+12,y1-y0+12);for(let y=y0;y<y1;y+=22){g.fillStyle='#7a5432';g.fillRect(x0,y,x1-x0,14);g.fillStyle='#4a3018';g.fillRect(x0,y+14,x1-x0,8);for(let x=x0+8;x<x1-6;x+=kind?22:12){if(kind){g.fillStyle='#2f7a3a';g.beginPath();g.ellipse(x+4,y+3,9,5,0,0,TAU);g.fill();if((x*7+y)%3){g.fillStyle='#e8862a';g.beginPath();g.ellipse(x+5,y+8,8,6,0,0,TAU);g.fill();g.fillStyle='#c86a1a';g.fillRect(x+4,y+3,2,10);g.fillStyle='#3f6a2a';g.fillRect(x+4,y+1,2,4)}}else{g.fillStyle='#c9a640';g.fillRect(x,y-10,2,16);g.fillStyle='#e8c860';g.fillRect(x-1,y-14,4,7)}}}};
  plot(-480,1590,-250,1730,0);plot(-480,1780,-250,1920,1);
  // caminho interno
  g.fillStyle='#8a6a42';g.fillRect(F.gx-22,F.y0,44,F.y1-F.y0+50);g.fillStyle='rgba(255,240,210,.12)';for(let y=F.y0;y<F.y1+50;y+=14)g.fillRect(F.gx-16+(y%28?8:0),y,10,5);
  // cerca
  const fence=(x0,y0,x1,y1)=>{const L=Math.hypot(x1-x0,y1-y0),n=Math.max(1,Math.round(L/18));for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;g.fillStyle='#6a4428';g.fillRect(x-2,y-18,5,20);g.fillStyle='#8a5a32';g.fillRect(x-2,y-18,5,3)}g.strokeStyle='#9a6a3e';g.lineWidth=3;for(const o of[13,6]){g.beginPath();g.moveTo(x0,y0-o);g.lineTo(x1,y1-o);g.stroke()}};
  fence(F.x0,F.y0,F.x1,F.y0);fence(F.x0,F.y0,F.x0,F.y1);fence(F.x1,F.y0,F.x1,F.y1);fence(F.x0,F.y1,F.gx-34,F.y1);fence(F.gx+34,F.y1,F.x1,F.y1)}
}

for(const c in SKL)for(const sk of SKL[c])sk[5]*=3;

function walkStep(w,dt){if(w.sayT>0&&w.wait>0)w.sayT-=dt;if(w.wait>0){w.wait-=dt;w.mv=false;return}const dx=w.tx-w.x,dy=w.ty-w.y,d=Math.hypot(dx,dy);
 if(d<4){if(w.patrol){w.pi=(w.pi+1)%w.patrol.length;[w.tx,w.ty]=w.patrol[w.pi];w.wait=2+Math.random()*2}else{const nb=WPG[w.ni];w.ni=nb[Math.random()*nb.length|0];const p=w.WP[w.ni];w.tx=p[0]+Math.random()*16-8;w.ty=p[1]+Math.random()*10-5;w.wait=Math.random()<.4?2+Math.random()*5:.3}w.mv=false;return}
 const sp=Math.min(d,(w.g?45:62)*dt);w.x+=dx/d*sp;w.y+=dy/d*sp;w.mv=true;
 w.dir=dirOfA(Math.atan2(dy,dx));w.wt+=dt;
 if(w.sayT>0&&!w.SAY)w.sayT-=dt;if(w.SAY){w.nextSay-=dt;if(w.nextSay<0){w.say=w.SAY[Math.random()*w.SAY.length|0];w.sayT=3;w.nextSay=30+Math.random()*30}if(w.sayT>0)w.sayT-=dt}}
function bubble(g,x,y,t){g.font='800 10px Nunito,sans-serif';const w=g.measureText(t).width+14;g.fillStyle='#fffdf6';g.strokeStyle='#0c0a2e';g.lineWidth=2;g.beginPath();g.roundRect?g.roundRect(x-w/2,y-20,w,18,8):g.rect(x-w/2,y-20,w,18);g.fill();g.stroke();g.beginPath();g.moveTo(x-4,y-2);g.lineTo(x,y+4);g.lineTo(x+4,y-2);g.fill();g.fillStyle='#2b2140';g.textAlign='center';g.fillText(t,x,y-7)}
function drawLamp(g,x,y){tShadow(g,x,y,8,3);g.fillStyle='#2a2430';g.fillRect(x-2,y-46,4,46);g.fillRect(x-5,y-4,10,4);g.fillStyle='#3a3440';g.fillRect(x-7,y-58,14,13);g.fillStyle=`rgba(255,${200+Math.sin(T*7+x)*20|0},110,.95)`;g.fillRect(x-4,y-55,8,8);g.save();g.globalCompositeOperation='lighter';glowT(g,x,y-51,34,'255,190,90',.28+Math.sin(T*5+x)*.04);g.restore()}
function drawWell(g){const x=TWELL.x,y=TWELL.y;tShadow(g,x,y+4,30,9);g.fillStyle='#7d7888';g.fillRect(x-24,y-24,48,26);g.fillStyle='rgba(0,0,0,.25)';for(let k=0;k<3;k++)g.fillRect(x-24,y-18+k*8,48,2);g.fillStyle='#1b3a6a';g.beginPath();g.ellipse(x,y-24,20,6,0,0,TAU);g.fill();g.fillStyle='#5a3a22';g.fillRect(x-22,y-62,4,40);g.fillRect(x+18,y-62,4,40);g.fillStyle='#7a2f2a';g.beginPath();g.moveTo(x-30,y-58);g.lineTo(x,y-76);g.lineTo(x+30,y-58);g.fill();propG(g,'bucketw',x+30,y+6,.9)}
function drawFence(g,x0,y,n){for(let i=0;i<n;i++){const x=x0+i*16;g.fillStyle='#8a5a32';g.fillRect(x,y-18,4,18);g.fillStyle='#6a4428';g.fillRect(x,y-18,4,2)}g.fillStyle='#9a6a3e';g.fillRect(x0,y-14,n*16-12,3);g.fillRect(x0,y-7,n*16-12,3)}
function drawHouse2(g,H){drawHouse(g,H.x,H.y,H.w,H.h,H.roof,H.wall);const x=H.x,y=H.y;if(THOUSE.includes(H))tLabel(g,x,y-H.h-50,x<480?'TAVERNA':'SUA CASA','#ffd76b',11);g.fillStyle='#4a2c18';g.fillRect(x-10,y-34,20,34);g.fillStyle='#ffd76b';g.fillRect(x+5,y-18,3,3);
 for(const s of[-1,1]){const wx=x+s*H.w/4-9,wy=y-H.h+16;g.fillStyle='#3a2a20';g.fillRect(wx-2,wy-2,22,20);g.fillStyle=`rgba(255,${210+Math.sin(T*2+wx)*15|0},120,.9)`;g.fillRect(wx,wy,18,16);g.fillStyle='#3a2a20';g.fillRect(wx+8,wy,2,16);g.fillRect(wx,wy+7,18,2)}
 g.fillStyle='#6d6a73';g.fillRect(x-H.w/4-6,y-H.h-58,14,30);for(let i=0;i<3;i++){const q=((T*.35+i/3+H.x*.01)%1+1)%1;g.fillStyle=`rgba(120,120,130,${.45*(1-q)})`;g.beginPath();g.arc(x-H.w/4+1+Math.sin(q*5+i)*6,y-H.h-62-q*50,5+q*10,0,TAU);g.fill()}
 propG(g,'barrel',x+H.w/2+10,y+4,.8);propG(g,'bucket',x-H.w/2-8,y+4,.8)}
function townExtra(O,g,dt,y0,y1){for(const w of TWALK)walkStep(w,dt);
 for(const H of THOUSE)if(H.y>y0&&H.y-180<y1)O.push([H.y,()=>drawHouse2(g,H)]);
 O.push([0,()=>drawLake(g)]);O.push([TGUILD.y,()=>drawGuild(g)]);O.push([TGUILD.y+50,()=>drawGuildFront(g)]);O.push([TPET.y,()=>drawPetShop(g)]);for(const H of THOUSE2)O.push([H.y,()=>drawHouse2(g,H)]);for(const L of TLAMP)if(L[1]>y0&&L[1]-60<y1)O.push([L[1],()=>drawLamp(g,L[0],L[1])]);
 O.push([THOUSE[1].y,()=>drawCasaGarden(g,THOUSE[1])]);
 for(const w of TWALK)O.push([w.y,()=>{tShadow(g,w.x,w.y,14,5);g.save();g.translate(w.x,w.y);const o=X;X=g;drawLPC(w.spr,w.dir,false,w.mv?1+((w.wt*10)|0)%8:0,1);X=o;g.restore();{const wx=w.x,wy=w.y,wn=w.n,ws=w.say,st=w.sayT>0,gg=!w.g;TOPL.push(()=>{if(gg)tLabel(g,wx,wy-58,wn,'#9ad5ff',9);if(st)bubble(g,wx,wy-64,ws)})}}]);
 // bandeiras na muralha
 O.push([300,()=>{for(const bx of TBAN){const s=Math.sin(T*2+bx)*2;g.fillStyle='#c0303a';g.beginPath();g.moveTo(bx-12,318);g.lineTo(bx+12,318);g.lineTo(bx+12+s,370);g.lineTo(bx+s,360);g.lineTo(bx-12+s,370);g.fill();g.fillStyle='#ffd76b';g.fillRect(bx-4+s/2,334,8,8);g.fillStyle='#3a2a20';g.fillRect(bx-14,314,28,4)}}])}
function townAmbient(g,dt,x0,y0,x1,y1){for(const f of TFLY){f.a+=dt;f.x+=Math.cos(f.a*.7)*20*dt;f.y+=Math.sin(f.a*1.1)*14*dt;if(f.x<x0-40||f.x>x1+40||f.y<y0-40||f.y>y1+40){f.x=x0+Math.random()*(x1-x0);f.y=y0+Math.random()*(y1-y0)}const fl=Math.abs(Math.sin(f.a*14))*3+1;g.fillStyle=f.c;g.fillRect(f.x-fl,f.y,fl,3);g.fillRect(f.x+1,f.y,fl,3)}
 for(const c of TCLOUD){c.x+=c.v*dt;if(c.x-c.r>TW)c.x=-c.r;g.fillStyle='rgba(10,20,40,.09)';g.beginPath();g.ellipse(c.x,c.y,c.r,c.r*.5,0,0,TAU);g.ellipse(c.x+c.r*.6,c.y+10,c.r*.6,c.r*.35,0,0,TAU);g.fill()}}

/* ===================== ZONA ABERTA DO MUNDO ===================== */
let ZONE=null;
function zoneBuild(w){if(w===1)return zoneBuild1();const n=NPH(w),rows=Math.ceil(n/3),ZW=960,ZH=760+rows*250,rr=rng(w*131+7);const nodes=[];
 for(let i=0;i<n;i++){const r=i/3|0,k=i%3,xs=r%2?[760,480,200]:[200,480,760];nodes.push({n:i+1,x:xs[k]+(rr()*60-30),y:ZH-430-r*250-(k===1?40:0)})}
 const camp={x:300,y:ZH-180},back={x:110,y:ZH-110},sc={x:450,y:ZH-200};
 const mobs=[];const MT=['esq','arq','garq','skmago','ogro'];for(let i=0;i<Math.min(14,n+3);i++){const nd=nodes[(i*7)%n],a=rr()*6.28;mobs.push({spr:MT[(w+i)%MT.length],x:nd.x+Math.cos(a)*110,y:nd.y+60+Math.sin(a)*60,hx:nd.x,hy:nd.y+60,tx:0,ty:0,wait:rr()*3,dir:2,wt:0,mv:false,lv:1+(epiOf(w,nd.n)-1)*4,node:nd.n,ag:0});mobs[i].tx=mobs[i].x;mobs[i].ty=mobs[i].y}
 const trees=[];const near=(x,y,d)=>nodes.some(q=>Math.hypot(q.x-x,q.y-y)<d)||Math.hypot(camp.x-x,camp.y-y)<230;
 for(let i=0;i<ZH/14;i++){const x=20+rr()*(ZW-40),y=40+rr()*(ZH-80);if(near(x,y,150))continue;if(trees.some(t=>Math.hypot(t[0]-x,t[1]-y)<60))continue;trees.push([x,y,rr()<(w===6||w===2||w===8?.85:.45)])}
 return{w,n,ZW,ZH,nodes,camp,back,sc,mobs,trees,bg:null,px:camp.x,py:camp.y+80}}

function zoneBuild1(){const ZW=960,ZH=1100,rr=rng(131);const camp={x:300,y:ZH-180},back={x:110,y:ZH-110},sc={x:450,y:ZH-200},gate={x:520,y:420};const mobs=[];const MT=['esq','arq','garq'];for(let i=0;i<5;i++){const a=rr()*6.28;mobs.push({spr:MT[i%3],x:gate.x+Math.cos(a)*200,y:gate.y+120+Math.sin(a)*60,hx:gate.x+Math.cos(a)*200,hy:gate.y+120,tx:0,ty:0,wait:rr()*3,dir:2,wt:0,mv:false,lv:1+i,node:1,ag:0});mobs[i].tx=mobs[i].x;mobs[i].ty=mobs[i].y}
 const trees=[];for(let i=0;i<90;i++){const x=20+rr()*(ZW-40),y=40+rr()*(ZH-80);if(Math.hypot(x-gate.x,y-gate.y)<260||Math.hypot(x-camp.x,y-camp.y)<230||Math.abs(x-(camp.x+(gate.x-camp.x)*((ZH-180-y)/(ZH-600))))<70&&y>gate.y&&y<camp.y)continue;if(trees.some(t=>Math.hypot(t[0]-x,t[1]-y)<60))continue;trees.push([x,y,rr()<.5])}
 return{w:1,n:NPH(1),ZW,ZH,nodes:[],camp,back,sc,gate,mobs,trees,bg:null,open:true}}
function zDrawGate(g,Z){const x=Z.gate.x,y=Z.gate.y;tShadow(g,x,y+6,120,20,.4);g.save();g.globalCompositeOperation='lighter';glowT(g,x,y-70,130,'255,200,90',.3+Math.sin(T*3)*.08);g.restore();
 g.fillStyle='#5f5a66';g.fillRect(x-110,y-150,40,150);g.fillRect(x+70,y-150,40,150);g.fillStyle='#7d7888';g.fillRect(x-116,y-162,52,16);g.fillRect(x+64,y-162,52,16);g.fillStyle='rgba(0,0,0,.25)';for(let k=0;k<8;k++){g.fillRect(x-110,y-140+k*18,40,2);g.fillRect(x+70,y-140+k*18,40,2)}
 g.fillStyle='#4a2a18';g.fillRect(x-70,y-170,140,22);g.fillStyle='#ffd76b';g.fillRect(x-70,y-170,140,3);tLabel(g,x,y-154,'MUNDO ABERTO','#ffd76b',13);
 g.fillStyle='#6a4428';g.fillRect(x-70,y-130,140,130);g.fillStyle='#5a3a22';for(let k=0;k<7;k++)g.fillRect(x-70+k*20,y-130,2,130);g.fillStyle='#3a3a44';g.fillRect(x-70,y-100,140,6);g.fillRect(x-70,y-40,140,6);g.fillStyle='#ffd76b';g.beginPath();g.arc(x+20,y-64,5,0,TAU);g.fill();
 for(const s2 of[-1,1]){const tx=x+s2*90,ty=y-170;g.fillStyle='#3a2a20';g.fillRect(tx-2,ty-20,4,20);fxdG(g,'fire',((T*10)|0)%(FXN.fire||4),tx,ty-20,.7);g.save();g.globalCompositeOperation='lighter';glowT(g,tx,ty-28,40,'255,160,60',.4);g.restore()}
 tLabel(g,x,y+26,'Floresta, gangues e o covil do Rei Lich','#fff',10)}

function epiOf(w,ph){let e=ph;for(let k=1;k<w;k++)e+=NPH(k);return e}
function zoneBG(Z){const c=document.createElement('canvas');c.width=Z.ZW;c.height=Z.ZH;const g=c.getContext('2d');g.imageSmoothingEnabled=false;const rr=rng(Z.w*977);
 for(let y=0;y<Z.ZH;y+=32)for(let x=0;x<Z.ZW;x+=32)g.drawImage(LI.m_grass,0,160,32,32,x,y,32,32);
 for(let i=0;i<Z.ZH/12;i++){const x=rr()*Z.ZW,y=rr()*Z.ZH;g.drawImage(LI.m_grass,0,64,96,96,x-48,y-48,96,96)}
 const pc=document.createElement('canvas');pc.width=pc.height=32;pc.getContext('2d').drawImage(LI.m_dirt,32,160,32,32,0,0,32,32);const pat=g.createPattern(pc,'repeat');
 const pts=[[Z.camp.x,Z.ZH],[Z.camp.x,Z.camp.y],...Z.nodes.map(q=>[q.x,q.y+40]),...(Z.gate?[[Z.gate.x,Z.gate.y+20]]:[])];g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(...pts[0]);for(const q of pts.slice(1))g.lineTo(...q);g.strokeStyle='rgba(50,30,14,.6)';g.lineWidth=60;g.stroke();g.strokeStyle=pat;g.lineWidth=48;g.stroke();
 g.fillStyle='rgba(50,30,14,.6)';g.beginPath();g.ellipse(Z.camp.x,Z.camp.y+20,200,110,0,0,TAU);g.fill();g.fillStyle=pat;g.beginPath();g.ellipse(Z.camp.x,Z.camp.y+20,190,100,0,0,TAU);g.fill();
 const FL=[[6,3,19,24],[136,7,16,16],[162,37,29,24],[38,39,20,15],[7,40,18,16],[13,98,18,16]];if(LI.m_flowers)for(let i=0;i<Z.ZH/5;i++){const x=rr()*Z.ZW,y=rr()*Z.ZH;const q=FL[rr()*FL.length|0];g.drawImage(LI.m_flowers,q[0],q[1],q[2],q[3],x,y,q[2],q[3])}
 if(LI.m_rock)for(let i=0;i<Z.ZH/60;i++){g.drawImage(LI.m_rock,0,0,40,32,rr()*Z.ZW,rr()*Z.ZH,40,32)}
 // tema do mundo
 g.fillStyle=WTH[Z.w][1];g.fillRect(0,0,Z.ZW,Z.ZH);
 if(Z.w===3||Z.w===9)for(let i=0;i<Z.ZH/220;i++){const x=rr()*Z.ZW,y=rr()*Z.ZH;if(Z.nodes.some(q=>Math.hypot(q.x-x,q.y-y)<170))continue;g.fillStyle=Z.w===3?'rgba(60,110,30,.8)':'rgba(30,100,140,.8)';g.beginPath();g.ellipse(x,y,70+rr()*50,30+rr()*20,0,0,TAU);g.fill()}
 return c}
function zCollide(Z,x,y){if(x<30||x>Z.ZW-30||y<40||y>Z.ZH-30)return true;if(Z.gate&&Math.abs(x-Z.gate.x)<118&&y>Z.gate.y-60&&y<Z.gate.y+6)return true;for(const t of Z.trees)if(Math.hypot(x-t[0],(y-t[1])*1.5)<18)return true;for(const q of Z.nodes)if(Math.abs(x-q.x)<50&&y>q.y-30&&y<q.y+8)return true;return false}
function zDrawCave(g,Z,q){const best=bestAll(Z.w),open=q.n<=best+1,done=q.n<=best,boss=q.n%5===0||q.n===Z.n,nx=q.n===best+1,x=q.x,y=q.y;
 tShadow(g,x,y+4,70,16,.35);g.fillStyle='#5f5a66';g.beginPath();g.ellipse(x,y-30,72,46,0,Math.PI,0);g.lineTo(x+72,y);g.lineTo(x-72,y);g.fill();g.fillStyle='#7d7888';g.beginPath();g.ellipse(x-8,y-44,52,30,0,Math.PI,0);g.fill();
 g.fillStyle='rgba(0,0,0,.2)';for(let k=0;k<6;k++)g.fillRect(x-60+k*20,y-40+(k%2)*10,14,4);
 g.fillStyle=boss?'#2a0a0a':'#120e18';g.beginPath();g.ellipse(x,y-22,28,30,0,Math.PI,0);g.lineTo(x+28,y);g.lineTo(x-28,y);g.fill();
 if(open&&!done){g.save();g.globalCompositeOperation='lighter';glowT(g,x,y-20,46,boss?'255,60,40':'255,200,80',.35+Math.sin(T*4)*.1);g.restore()}
 if(boss){g.fillStyle='#e8e0d0';g.beginPath();g.arc(x,y-66,10,0,TAU);g.fill();g.fillRect(x-6,y-60,12,8);g.fillStyle='#2a0a0a';g.fillRect(x-6,y-69,4,4);g.fillRect(x+2,y-69,4,4)}
 if(!open){propG(g,'rockpile',x-12,y+4,1.1);propG(g,'rockbig',x+14,y+4,.9);g.fillStyle='#c9a640';g.fillRect(x-7,y-34,14,10);g.strokeStyle='#c9a640';g.lineWidth=2;g.beginPath();g.arc(x,y-34,5,Math.PI,0);g.stroke()}
 if(done){g.fillStyle='#3a2a20';g.fillRect(x+34,y-60,3,46);g.fillStyle='#22c55e';g.beginPath();g.moveTo(x+37,y-60);g.lineTo(x+56,y-54);g.lineTo(x+37,y-46);g.fill()}
 g.fillStyle='#0c0a2ecc';g.fillRect(x-48,y+8,96,26);g.fillStyle=boss?'#ff6a5a':open?WTH[Z.w][3]:'#555';g.fillRect(x-48,y+8,96,3);tLabel(g,x,y+21,`${boss?'☠ ':''}FASE ${q.n}`,open?'#fff':'#888',10);tLabel(g,x,y+31,done?'✔ concluída':open?'aberta':'bloqueada',done?'#7dffb0':open?'#ffd76b':'#777',8);
 if(nx){const b=Math.sin(T*6)*4;g.fillStyle='#ffd76b';g.strokeStyle='#0c0a2e';g.lineWidth=3;g.save();g.translate(x,y-96+b);g.beginPath();g.moveTo(-10,-12);g.lineTo(10,-12);g.lineTo(10,-2);g.lineTo(17,-2);g.lineTo(0,13);g.lineTo(-17,-2);g.lineTo(-10,-2);g.closePath();g.stroke();g.fill();g.restore()}}
function zDrawCamp(g,Z){const x=Z.camp.x,y=Z.camp.y;
 // barraca
 const tx=x-70,ty=y;tShadow(g,tx,ty+2,54,12,.35);g.fillStyle='#b0402e';g.beginPath();g.moveTo(tx-50,ty);g.lineTo(tx,ty-70);g.lineTo(tx+50,ty);g.fill();g.fillStyle='#8a2e20';g.beginPath();g.moveTo(tx,ty-70);g.lineTo(tx+50,ty);g.lineTo(tx+12,ty);g.fill();g.fillStyle='#2a1410';g.beginPath();g.moveTo(tx-12,ty);g.lineTo(tx,ty-34);g.lineTo(tx+12,ty);g.fill();g.fillStyle='#3a2a20';g.fillRect(tx-1,ty-80,3,12);
 // fogueira
 const fx=x+30,fy=y+30;tShadow(g,fx,fy,22,6);g.fillStyle='#5a3a22';g.fillRect(fx-16,fy-4,32,5);g.fillRect(fx-4,fy-10,8,14);g.save();g.globalCompositeOperation='lighter';glowT(g,fx,fy-12,70,'255,140,40',.35+Math.sin(T*9)*.06);g.restore();fxdG(g,'fire',((T*10)|0)%(FXN.fire||4),fx,fy-12,1);
 propG(g,'barrel',x+110,y+10,.8);propG(g,'chest',x+80,y+40,.8);tLabel(g,x,y-96,'ACAMPAMENTO','#ffd76b',12)}
function zDrawPortal(g,Z){const x=Z.back.x,y=Z.back.y;tShadow(g,x,y+2,30,9);g.save();g.globalCompositeOperation='lighter';glowT(g,x,y-30,50,'110,170,255',.45+Math.sin(T*4)*.1);g.restore();g.save();g.translate(x,y-30);g.scale(1,1.3);g.lineWidth=4;g.strokeStyle='#9ad5ff';g.beginPath();g.arc(0,0,20,0,TAU);g.stroke();g.rotate(-T*2);g.strokeStyle='#fff8';g.lineWidth=2;for(let i=0;i<3;i++){g.rotate(TAU/3);g.beginPath();g.arc(0,0,12,0,2);g.stroke()}g.restore();tLabel(g,x,y+14,'VOLTAR AO REINO','#9ad5ff',9)}
const ZSC={n:'Batedor Kiro',r:'Batedor do Reino',spr:'npc_guarda'};
function zMobStep(Z,m,dt){const d2=Math.hypot(TP.x-m.x,TP.y-m.y);if(d2<110&&m.ag<=0)m.ag=2.5;if(m.ag>0){m.ag-=dt;m.tx=TP.x;m.ty=TP.y;if(d2<34){m.tx=m.x;m.ty=m.y}}
 if(m.wait>0&&m.ag<=0){m.wait-=dt;m.mv=false;return}const dx=m.tx-m.x,dy=m.ty-m.y,d=Math.hypot(dx,dy);if(d<4){const a=Math.random()*6.28;m.tx=m.hx+Math.cos(a)*90;m.ty=m.hy+Math.sin(a)*50;m.wait=1+Math.random()*3;m.mv=false;return}
 const sp=(m.ag>0?75:35)*dt,nx=m.x+dx/d*sp,ny=m.y+dy/d*sp;if(!zCollide(Z,nx,ny)){m.x=nx;m.y=ny;m.mv=true}else{m.tx=m.x;m.ty=m.y}if(Math.hypot(m.x-m.hx,m.y-m.hy)>200){m.ag=0;m.tx=m.hx;m.ty=m.hy}m.dir=dirOfA(Math.atan2(dy,dx));m.wt+=dt}
function drawZone(t,c,dt){const Z=ZONE;if(!Z.bg)Z.bg=zoneBG(Z);const dpr=Math.min(2,devicePixelRatio||1),cw=c.width,ch=c.height;
 if(!$('tdlg').classList.contains('on')&&!$('psheet').classList.contains('on')){const dx=TP.tx-TP.x,dy=TP.ty-TP.y,d=Math.hypot(dx,dy);if(d>3){const sp=Math.min(d,175*spMul()*dt),nx=TP.x+dx/d*sp,ny=TP.y+dy/d*sp;let mv=false;if(!zCollide(Z,nx,ny)){TP.x=nx;TP.y=ny;mv=true}else if(!zCollide(Z,nx,TP.y)){TP.x=nx;mv=true}else if(!zCollide(Z,TP.x,ny)){TP.y=ny;mv=true}if(!mv){const a0=Math.atan2(dy,dx);for(const da of[.6,-.6,1.2,-1.2,1.6,-1.6]){const ax=TP.x+Math.cos(a0+da)*sp,ay=TP.y+Math.sin(a0+da)*sp;if(!zCollide(Z,ax,ay)){TP.x=ax;TP.y=ay;mv=true;break}}}if(!mv){TP.tx=TP.x;TP.ty=TP.y}TP.dir=dirOfA(Math.atan2(dy,dx));TP.wt+=dt;TP.mv=mv}else TP.mv=false;for(const m of Z.mobs)zMobStep(Z,m,dt)}else TP.mv=false;
 // proximidade
 let near=null,bd=1e9;if(Z.gate){const d=Math.hypot(TP.x-Z.gate.x,TP.y-Z.gate.y-40);if(d<90){bd=d;near={k:'gate'}}}for(const q of Z.nodes){const d=Math.hypot(TP.x-q.x,TP.y-(q.y+40));if(d<70&&d<bd){bd=d;near={k:'cave',n:q.n}}}{const d=Math.hypot(TP.x-Z.sc.x,TP.y-Z.sc.y);if(d<70&&d<bd){bd=d;near={k:'sc'}}}{const d=Math.hypot(TP.x-Z.back.x,TP.y-Z.back.y);if(d<55&&d<bd){near={k:'back'}}}
 const key=near?near.k+(near.n||''):'';if(key!==tNear){tNear=key;const b=$('tprompt');if(!near)b.hidden=true;else{b.hidden=false;const best=bestAll(Z.w);b.textContent=near.k==='gate'?'⚔ Explorar o Mundo Aberto':near.k==='sc'?`💬 Falar com ${ZSC.n}`:near.k==='back'?'🌀 Voltar ao reino':near.n>best+1?`🔒 Fase ${near.n} bloqueada`:`⚔ Entrar: Fase ${near.n} · ${STORY[Z.w].n[near.n-1]||''}`;b.dataset.k=JSON.stringify(near)}}
 if(tPend&&!TP.mv&&near&&JSON.stringify(near)===JSON.stringify(tPend)){const q=tPend;tPend=null;zoneAct(q)}else if(tPend&&!TP.mv&&Math.hypot(TP.x-TP.tx,TP.y-TP.ty)<4)tPend=null;
 const Zm=Math.max(.95,Math.min(1.6,c.clientWidth/410))*dpr,vw=cw/Zm,vh=ch/Zm;TCAM.x+=(TP.x-TCAM.x)*Math.min(1,dt*8);TCAM.y+=(TP.y-30-TCAM.y)*Math.min(1,dt*8);const camX=Math.max(vw/2,Math.min(Z.ZW-vw/2,TCAM.x)),camY=Math.max(vh/2,Math.min(Z.ZH-vh/2,TCAM.y));c._v={Z:Zm,camX,camY,vw,vh,dpr};
 const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.fillStyle='#0d1a0a';g.fillRect(0,0,cw,ch);g.setTransform(Zm,0,0,Zm,-(camX-vw/2)*Zm,-(camY-vh/2)*Zm);g.imageSmoothingEnabled=false;
 const x0=Math.max(0,camX-vw/2-120),y0=Math.max(0,camY-vh/2-160),x1=Math.min(Z.ZW,camX+vw/2+120),y1=Math.min(Z.ZH,camY+vh/2+200);g.drawImage(Z.bg,x0,y0,x1-x0,y1-y0,x0,y0,x1-x0,y1-y0);
 if(Math.hypot(TP.x-TP.tx,TP.y-TP.ty)>6){g.strokeStyle=`rgba(255,230,140,${.5+Math.sin(T*8)*.2})`;g.lineWidth=2;g.beginPath();g.ellipse(TP.tx,TP.ty,10,4,0,0,TAU);g.stroke()}
 const O=[];if(Z.gate)O.push([Z.gate.y,()=>zDrawGate(g,Z)]);for(const q of Z.nodes)if(q.y+40>y0&&q.y-120<y1)O.push([q.y,()=>zDrawCave(g,Z,q)]);O.push([Z.camp.y,()=>zDrawCamp(g,Z)]);O.push([Z.back.y,()=>zDrawPortal(g,Z)]);
 for(const tr of Z.trees)if(tr[1]>y0&&tr[1]-100<y1&&tr[0]>x0-60&&tr[0]<x1+60)O.push([tr[1],()=>drawTree(g,tr[0],tr[1],tr[2])]);
 O.push([Z.sc.y,()=>{tShadow(g,Z.sc.x,Z.sc.y,15,6);g.save();g.translate(Z.sc.x,Z.sc.y);const o=X;X=g;drawLPC(ZSC.spr,Math.hypot(TP.x-Z.sc.x,TP.y-Z.sc.y)<110?dirOfA(Math.atan2(TP.y-Z.sc.y,TP.x-Z.sc.x)):2,false,0,1);X=o;g.restore();tLabel(g,Z.sc.x,Z.sc.y-60,ZSC.n,'#fff',10);if(zReady()){g.fillStyle='#ffd76b';g.strokeStyle='#0c0a2e';g.lineWidth=3;g.font='900 22px Fredoka,sans-serif';g.textAlign='center';const b=Math.sin(T*5)*3;g.strokeText('!',Z.sc.x,Z.sc.y-70+b);g.fillText('!',Z.sc.x,Z.sc.y-70+b)}}]);
 for(const m of Z.mobs)if(m.y>y0&&m.y-80<y1)O.push([m.y,()=>{if(!LI[m.spr+'_walk'])return;tShadow(g,m.x,m.y,14,5);g.save();g.translate(m.x,m.y);const o=X;X=g;drawLPC(m.spr,m.dir,false,m.mv?1+((m.wt*10)|0)%8:0,m.spr==='ogro'?1.25:1);X=o;g.restore();tLabel(g,m.x,m.y-(m.spr==='ogro'?72:58),`Nv ${m.lv}`,'#ffb0a0',9);if(m.ag>0){g.fillStyle='#ff4a3a';g.font='900 16px Fredoka,sans-serif';g.textAlign='center';g.fillText('!',m.x,m.y-(m.spr==='ogro'?80:66))}}]);
 O.push([TP.y,()=>heroDraw(g,TP.x,TP.y,TP.dir,TP.mv,TP.wt)]);
 O.sort((a,b)=>a[0]-b[0]);for(const o of O)o[1]();g.save();g.globalAlpha=.38;heroDraw(g,TP.x,TP.y,TP.dir,TP.mv,TP.wt);g.restore();
 try{nightPass(g,c,zoneLights(Z))}catch(e){}try{const v=c._v;g.setTransform(v.Z,0,0,v.Z,-(v.camX-v.vw/2)*v.Z,-(v.camY-v.vh/2)*v.Z);flushTop()}catch(e){TOPL.length=0}
 // névoa do tema
 g.setTransform(1,0,0,1,0,0);const vg=g.createRadialGradient(cw/2,ch/2,Math.min(cw,ch)*.3,cw/2,ch/2,Math.max(cw,ch)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(5,4,20,.6)');g.fillStyle=vg;g.fillRect(0,0,cw,ch)}
function zKills(){return QV('kw'+ZONE.w)}
function wQuests(w){const sf=w===1?'':'_'+w,nm=WTH[w][0];return[{t:`Caçada: derrote 30 monstros em ${nm}`,v:()=>QV('okill'+sf),n:30,r:{c:150*w,k:[1,0,0]},prog:2,w},{t:'Derrote 20 Esqueletos',v:()=>QV('t_esq'),n:20*w,r:{c:120*w,k:[1,0,0]},prog:3,w},{t:'Destrua 3 totens de osso (◆ roxo no mapa)',v:()=>QV('totem'+sf),n:3,r:{c:250*w,k:[0,1,0]},prog:4,w},{t:'Resgate o caçador perdido (+ verde no mapa)',v:()=>QV('rescue'+sf),n:1,r:{c:300*w,k:[1,0,0]},prog:5,w},{t:'Derrote 8 Ogros',v:()=>QV('t_ogro'),n:8*w,r:{c:300*w,k:[0,1,0]},prog:6,w},{t:'Elimine uma Gangue dos Ogros (☠ vermelho)',v:()=>QV('gang'+sf),n:1,r:{c:500*w,k:[0,1,1]},prog:7,w},{t:`Derrote o chefe no covil de ${nm}`,v:()=>QV('oboss'+sf),n:1,r:{c:1000*w,k:[0,1,1],d:1},prog:NPH(w),w}]}
function w1Quests(){return wQuests(1)}
function kiroW(){S.qi=S.qi||{};const mx=Math.min(10,Math.max(1,S.mundo||1));for(let w=1;w<=mx;w++)if((S.qi['zona'+w]||0)<wQuests(w).length)return w;return mx}
function zDef(){const w=ZONE.w;if(w===1)return w1Quests();return[{t:`Derrote 40 monstros em ${WTH[w][0]}`,v:zKills,n:40,r:{c:100*w,k:[1,0,0]}},{t:`Derrote 150 monstros em ${WTH[w][0]}`,v:zKills,n:150,r:{c:250*w,k:[0,1,0]}},{t:`Derrote 500 monstros em ${WTH[w][0]}`,v:zKills,n:500,r:{c:600*w,k:[0,1,1],d:1}}]}
function zReady(){S.qi=S.qi||{};const L=zDef(),m=L[S.qi['zona'+ZONE.w]||0];return !!m&&m.v()>=m.n}
TN.zona={n:ZSC.n,r:ZSC.r,spr:ZSC.spr,x:-999,y:-999,dir:2,hi1:['Além daquele portão é tudo aberto. Ande, explore, e volte aqui pra me contar o que fez.','Cuidado com a Gangue dos Ogros. Se ver o ☠ no mapa, pense duas vezes.','O covil do Rei Lich fica no norte. Fique mais forte antes de ir.'],hi:['O acampamento é seguro. Lá fora, cada caverna é uma fase. A seta amarela mostra a próxima.','Os monstros por aqui guardam as cavernas. Quanto mais fundo, mais fortes.','Caverna com caveira é chefão. Vá preparado.']};
function enterZone(w){ZONE=zoneBuild(w);world=w;selNode=null;TP.x=TP.tx=ZONE.camp.x;TP.y=TP.ty=ZONE.camp.y+90;TCAM.x=TP.x;TCAM.y=TP.y;tNear=null;tPend=null;zoneFade(WTH[w][0]);townHud()}
function exitZone(){ZONE=null;TP.x=TP.tx=TPOR[0].x;TP.y=TP.ty=TPOR[0].y+50;const P=TPOR[(world||1)-1];if(P){TP.x=TP.tx=P.x;TP.y=TP.ty=P.y+50}TCAM.x=TP.x;TCAM.y=TP.y;tNear=null;tPend=null;zoneFade('Reino de Valdoria');townHud()}
function zoneFade(t){const el=document.createElement('div');el.className='zfade';el.innerHTML=`<b>${t}</b>`;$('t-mapa').appendChild(el);setTimeout(()=>el.remove(),1900)}
function zoneAct(q){const Z=ZONE;if(q.k==='gate'){world=1;startRun('open');return}if(q.k==='back'){exitZone();return}if(q.k==='sc'){openDlg('zona');return}const best=bestAll(Z.w);if(q.n>best+1){tToast(`🔒 Termine a fase ${best+1} primeiro`);return}selNode=q.n;world=Z.w;startRun('hist')}

function zoneDown(p2){const Z=ZONE;if(Z.gate&&Math.abs(p2.x-Z.gate.x)<120&&p2.y<Z.gate.y+30&&p2.y>Z.gate.y-180){TP.tx=Z.gate.x;TP.ty=Z.gate.y+40;tPend={k:'gate'};return}for(const q of Z.nodes){if(Math.abs(p2.x-q.x)<60&&p2.y<q.y+36&&p2.y>q.y-80){TP.tx=q.x;TP.ty=q.y+40;tPend={k:'cave',n:q.n};return}}
 if(Math.abs(p2.x-Z.sc.x)<22&&p2.y<Z.sc.y+8&&p2.y>Z.sc.y-62){TP.tx=Z.sc.x;TP.ty=Z.sc.y+36;tPend={k:'sc'};return}
 if(Math.hypot(p2.x-Z.back.x,p2.y-Z.back.y+20)<40){TP.tx=Z.back.x;TP.ty=Z.back.y+16;tPend={k:'back'};return}
 for(const m of Z.mobs)if(Math.abs(p2.x-m.x)<20&&p2.y<m.y+6&&p2.y>m.y-56){tToast(Z.gate?'Esses monstros vieram do Mundo Aberto. Entre pelo portão pra lutar!':`Esses monstros guardam a fase ${m.node}. Entre na caverna pra lutar!`);break}
 TP.tx=p2.x;TP.ty=p2.y}

/* ===================== INTERIORES (taverna e casa) ===================== */
let ROOM=null;const TOPL=[];function flushTop(){while(TOPL.length)TOPL.shift()()}
const TDOOR={taverna:{x:175,y:530,n:'Taverna do Javali'},casa:{x:790,y:530,n:'Sua casa'}};TDOOR.taverna.x=THOUSE[0].x;TDOOR.taverna.y=THOUSE[0].y+8;TDOOR.casa.x=THOUSE[1].x;TDOOR.casa.y=THOUSE[1].y+8;
const RN={
 rosa:{n:'Rosa',r:'Taberneira',spr:'npc_rosa',hi:['Senta aí, herói! Aqui todo mundo conta história.','Ouvi dizer que tem um baú esquisito no porão...','Cerveja de cevada ou suco de amora?']},
 tonho:{n:'Seu Tonho',r:'Fazendeiro',spr:'npc_tonho',hi:['Ai, meus joelhos... e minha fazenda...','Os monstros comeram metade da minha plantação!']},
 bardo:{n:'Lírio',r:'Bardo',spr:'npc_bardo',hi:['♪ Lá no castelo do Rei Lich, um herói vai chegar... ♪','Me dá uma moeda que eu canto sua história!']}};
function roomBuild(k){if(k==='taverna')return{k,W:440,H:560,door:{x:220,y:540},npc:[{id:'rosa',x:220,y:150,dir:2},{id:'tonho',x:90,y:380,dir:3},{id:'bardo',x:360,y:300,dir:1}],sit:[{spr:['arqueiro','guerreiro','curandeiro','mago'].find(c=>c!==cls),x:330,y:430,dir:1,n:'Lia'}],tables:[[120,300],[300,420],[110,460]],col:[[60,88,380,190],[0,0,440,96]]};
 return{k,W:420,H:520,door:{x:210,y:500},npc:[],sit:[],tables:[],col:[[0,0,420,96],[30,110,150,200]]}}
function enterRoom(k){ROOM=roomBuild(k);TP.x=TP.tx=ROOM.door.x;TP.y=TP.ty=ROOM.door.y-40;TCAM.x=TP.x;TCAM.y=TP.y;tNear=null;tPend=null;zoneFade(TDOOR[k].n);townHud()}
function exitRoom(){const d=TDOOR[ROOM.k];ROOM=null;TP.x=TP.tx=d.x;TP.y=TP.ty=d.y+30;TCAM.x=TP.x;TCAM.y=TP.y;tNear=null;tPend=null;townHud()}
function rCollide(x,y){const R=ROOM;if(x<26||x>R.W-26||y<110||y>R.H-14)return true;for(const b of R.col)if(x>b[0]&&x<b[2]&&y>b[1]&&y<b[3])return true;for(const t of R.tables)if(Math.abs(x-t[0])<40&&Math.abs(y-t[1])<16)return true;for(const n of R.npc)if(Math.hypot(x-n.x,(y-n.y)*1.6)<16)return true;if(R.k==='casa'&&x>300&&y<170)return true;return false}
function rFloor(g,R){for(let y=96;y<R.H;y+=16){g.fillStyle=(y/16)%2?'#7a4f2e':'#714829';g.fillRect(0,y,R.W,16);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,y+15,R.W,1);for(let x=((y/16)%3)*40;x<R.W;x+=120)g.fillRect(x,y,1,16)}
 g.fillStyle='#5f5a66';g.fillRect(0,0,R.W,96);g.fillStyle='#4a4652';for(let y=0;y<96;y+=16)for(let x=((y/16)%2)*20;x<R.W;x+=40){g.fillRect(x,y,38,2);g.fillRect(x,y,2,16)}g.fillStyle='#3a2a20';g.fillRect(0,90,R.W,8);
 for(const wx of[80,R.W-120]){g.fillStyle='#2a1a12';g.fillRect(wx,22,44,40);const a=nightA();g.fillStyle=a>.2?'#1a2350':'#8fc8ff';g.fillRect(wx+3,25,38,34);g.fillStyle='#2a1a12';g.fillRect(wx+20,25,3,34);g.fillRect(wx+3,40,38,3)}
 g.fillStyle='#3a2a20';g.fillRect(R.door.x-26,R.H-8,52,8);g.fillStyle='#ffd76b';g.fillRect(R.door.x-24,R.H-6,48,2)}
function rTable(g,x,y){tShadow(g,x,y+6,40,8);propG(g,'table',x,y+8,1.1);propG(g,'chair',x-44,y+10,.9);propG(g,'chair',x+44,y+10,.9);g.fillStyle='#f4efe6';g.fillRect(x-10,y-34,6,8);g.fillStyle='#e8b04a';g.fillRect(x+6,y-32,6,7)}
function drawRoom(t,c,dt){const R=ROOM,dpr=Math.min(2,devicePixelRatio||1),cw=c.width,ch=c.height;
 if(!$('tdlg').classList.contains('on')){const dx=TP.tx-TP.x,dy=TP.ty-TP.y,d=Math.hypot(dx,dy);if(d>3){const sp=Math.min(d,140*dt),nx=TP.x+dx/d*sp,ny=TP.y+dy/d*sp;let mv=false;if(!rCollide(nx,ny)){TP.x=nx;TP.y=ny;mv=true}else if(!rCollide(nx,TP.y)){TP.x=nx;mv=true}else if(!rCollide(TP.x,ny)){TP.y=ny;mv=true}if(!mv){TP.tx=TP.x;TP.ty=TP.y}TP.dir=dirOfA(Math.atan2(dy,dx));TP.wt+=dt;TP.mv=mv}else TP.mv=false}else TP.mv=false;
 let near=null,bd=1e9;for(const n of R.npc){const d=Math.hypot(TP.x-n.x,TP.y-n.y);if(d<70&&d<bd){bd=d;near={k:'rn',id:n.id}}}if(Math.hypot(TP.x-R.door.x,TP.y-R.door.y)<50)near={k:'out'};if(R.k==='casa'){if(Math.hypot(TP.x-90,TP.y-230)<70)near={k:'bed'};if(TP.y<200&&TP.x>150&&TP.x<300)near={k:'tro'}}
 const key=near?near.k+(near.id||''):'';if(key!==tNear){tNear=key;const b=$('tprompt');if(!near)b.hidden=true;else{b.hidden=false;b.textContent=near.k==='rn'?`💬 Falar com ${RN[near.id].n}`:near.k==='out'?'🚪 Sair':near.k==='bed'?(nightA()>.2?'🛏 Dormir até de manhã':'🛏 Cochilar até a noite'):'🏆 Ver troféus';b.dataset.k=JSON.stringify(near)}}
 if(tPend&&!TP.mv&&near&&JSON.stringify(near)===JSON.stringify(tPend)){const q=tPend;tPend=null;roomAct(q)}else if(tPend&&!TP.mv&&Math.hypot(TP.x-TP.tx,TP.y-TP.ty)<4)tPend=null;
 const Zm=Math.min(cw/(R.W+20),ch/(R.H+60)),ox=(cw-R.W*Zm)/2,oy=Math.max(10*dpr,(ch-R.H*Zm)/2-30*dpr);c._v={Z:Zm,camX:(cw/2-ox)/Zm,camY:(ch/2-oy)/Zm,vw:cw/Zm,vh:ch/Zm,dpr};
 const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.fillStyle='#0c0a1a';g.fillRect(0,0,cw,ch);g.setTransform(Zm,0,0,Zm,ox,oy);g.imageSmoothingEnabled=false;rFloor(g,R);
 const O=[];
 if(R.k==='taverna'){O.push([190,()=>{g.fillStyle='#5a3a22';g.fillRect(60,150,320,40);g.fillStyle='#7a5232';g.fillRect(56,146,328,10);for(let i=0;i<5;i++){g.fillStyle='#e8b04a';g.fillRect(90+i*60,136,7,10)}}]);O.push([96,()=>{propG(g,'shelf',220,96,1.4);propG(g,'barrels',50,150,.9);propG(g,'barrels',390,150,.9)}]);
  for(const tb of R.tables)O.push([tb[1],()=>rTable(g,tb[0],tb[1])]);
  for(const st of R.sit)O.push([st.y,()=>{tShadow(g,st.x,st.y,14,5);g.save();g.translate(st.x,st.y);const o=X;X=g;drawLPC(st.spr,st.dir,false,0,1);X=o;g.restore();TOPL.push(()=>{tLabel(g,st.x,st.y-58,st.n,'#9ad5ff',9);if((T%9)<3)bubble(g,st.x,st.y-64,['Esse Golem...','Saúde!','Bora pro Mundo 2?'][(T/9|0)%3])})}])}
 else{ // casa do herói
  drawHouseIn(g,O)}
 const N2=R.npc.map(n=>({...n,...RN[n.id]}));for(const n of N2)O.push([n.y,()=>{tShadow(g,n.x,n.y,15,6);g.save();g.translate(n.x,n.y);const o=X;X=g;drawLPC(n.spr,Math.hypot(TP.x-n.x,TP.y-n.y)<110?dirOfA(Math.atan2(TP.y-n.y,TP.x-n.x)):n.dir,false,0,1);X=o;g.restore();tLabel(g,n.x,n.y-60,n.n,'#fff',10);if(roomReady(n.id)){g.fillStyle='#ffd76b';g.strokeStyle='#0c0a2e';g.lineWidth=3;g.font='900 22px Fredoka,sans-serif';g.textAlign='center';const b=Math.sin(T*5)*3;g.strokeText('!',n.x,n.y-70+b);g.fillText('!',n.x,n.y-70+b)}}]);
 O.push([TP.y,()=>heroDraw(g,TP.x,TP.y,TP.dir,TP.mv,TP.wt)]);O.sort((a,b)=>a[0]-b[0]);for(const o of O)o&&o[1]&&o[1]();g.save();g.globalAlpha=.38;heroDraw(g,TP.x,TP.y,TP.dir,TP.mv,TP.wt);g.restore();flushTop();
 if(R.k==='taverna'){const fx=340;g.fillStyle='#4a4652';g.fillRect(fx-34,30,68,66);g.fillStyle='#120e18';g.fillRect(fx-22,56,44,40);fxdG(g,'fire',((T*10)|0)%(FXN.fire||4),fx,86,1);g.save();g.globalCompositeOperation='lighter';glowT(g,fx,80,110,'255,150,50',.32+Math.sin(T*9)*.05);for(const tb of R.tables)glowT(g,tb[0],tb[1]-30,50,'255,200,110',.2);g.restore()}
 g.setTransform(1,0,0,1,0,0);const vg=g.createRadialGradient(cw/2,ch/2,Math.min(cw,ch)*.3,cw/2,ch/2,Math.max(cw,ch)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(5,4,20,.55)');g.fillStyle=vg;g.fillRect(0,0,cw,ch)}
/* ----- missões com escolha ----- */
function CQ(){return S.cq||(S.cq={})}
function roomReady(id){const q=CQ();if(id==='tonho')return !q.farm||(q.farm.s==='on'&&QV('kill')-q.farm.b>=60);if(id==='rosa')return !!(q.farm&&q.farm.s==='done'&&!q.chest);if(id==='bardo')return !q.song;return false}
function choiceDlg(N,pages,choices){storyDlg(N,pages,null);story.choices=choices;storyPage()}

$('tdact').addEventListener('click',e=>{const b=e.target.closest('[data-ch]');if(!b||!story)return;e.stopPropagation();const f=story.choices[+b.dataset.ch][1];story=null;$('tdlg').classList.remove('on');f()},true);
function roomAct(q){if(q.k==='out'){exitRoom();return}if(q.k==='bed'){const night=nightA()>.2;window.__hour=night?9:22;S.tod=window.__hour;S.todU=Date.now()+2*3600e3;save();zoneFade(night?'☀ Bom dia!':'🌙 Boa noite...');tNear=null;return}if(q.k==='tro'){const n=[1,2,3,4,5,6,7,8,9,10].filter(w=>bestAll(w)>=NPH(w)).length;tToast(n?`🏆 ${n} chefe${n>1?'s':''} final${n>1?'is':''} derrotado${n>1?'s':''}`:'🏆 Nenhum troféu ainda. Derrote o chefe final de um mundo!');return}
 const N=RN[q.id],cq=CQ();
 if(q.id==='tonho'){if(!cq.farm){choiceDlg(N,['Ô herói! Ajuda um velho...','Os monstros invadiram minha fazenda e comeram toda a colheita de abóbora.','Se você derrotar 60 monstros por aí, eles vão pensar duas vezes antes de voltar. Mas eu sou pobre... o que você diz?'],[['🤝 Ajudo de graça',()=>{cq.farm={s:'on',b:QV('kill'),free:1};save();tToast('📜 Missão: derrote 60 monstros (por bondade)')}],['💰 Só por 200 moedas adiantado',()=>{cq.farm={s:'on',b:QV('kill'),free:0};CS().coins+=200;save();buildMenu();tToast('📜 Missão: derrote 60 monstros (+200 moedas)')}]]);return}
  if(cq.farm.s==='on'){const v=QV('kill')-cq.farm.b;if(v>=60){cq.farm.s='done';const r=cq.farm.free?{c:300,k:[0,1,0]}:{c:100};S.repB=S.repB||{};if(cq.farm.free){S.repB.rei=(S.repB.rei||0)+1;S.repCap=(S.repCap||0)+1}giveRw(r);storyDlg(N,cq.farm.free?['Você salvou minha fazenda... e não cobrou nada!','Toma, é a chave que meu avô guardava. E vou contar pro Rei e pro Capitão o que você fez.']:['Tá feito? Bom trabalho.','Toma o resto do pagamento. Negócio é negócio.'],()=>tToast('Recompensa: '+rwTxt(r)));return}storyDlg2(N,[`Ainda faltam ${60-v} monstros, herói. Força!`]);return}
  storyDlg2(N,['Graças a você, as abóboras voltaram a crescer!']);return}
 if(q.id==='rosa'){if(cq.farm&&cq.farm.s==='done'&&!cq.chest){choiceDlg(N,['Psiu... chega mais perto.','O Seu Tonho achou um baú trancado na fazenda depois que você espantou os monstros. Tem um símbolo do Rei Lich nele.','Você pode abrir agora... ou entregar pro Rei Aldric. Ele ia gostar.'],[['🗝 Abrir agora',()=>{cq.chest='open';const luck=Math.random()<.6;if(luck){addCK(2,1);tToast('✨ Dentro tinha 1 chave épica!')}else{CS().coins=Math.max(0,CS().coins-100);tToast('💀 Era uma armadilha! Você perdeu 100 moedas')}save();buildMenu()}],['👑 Entregar ao Rei',()=>{cq.chest='king';S.repB=S.repB||{};S.repB.rei=(S.repB.rei||0)+2;giveRw({c:250});tToast('👑 O Rei ficou grato: +250 moedas e mais amizade')}]]);return}
  storyDlg2(N,[N.hi[Math.random()*N.hi.length|0]]);return}
 if(q.id==='bardo'){if(!cq.song){choiceDlg(N,['Ei, herói! Que tal eu compor uma canção sobre você?','Por 100 moedas, toda a taverna vai saber seu nome. Fama atrai amigos... e desconto.'],[['🎵 Pagar 100 moedas',()=>{if(CS().coins<100){tToast('Moedas insuficientes');return}CS().coins-=100;cq.song=1;S.repB=S.repB||{};for(const k of['mercador','ferreiro','arena'])S.repB[k]=(S.repB[k]||0)+1;save();buildMenu();zoneFade('♪ A Balada de '+hname()+' ♪');tToast('💖 +1 amizade com Zara, Borin e Gruk')}],['Agora não',()=>{}]]);return}
  storyDlg2(N,[`♪ ${hname()}, ${hname()}, matou monstro sem parar... ♪`]);return}}
function storyDlg2(N,pages){storyDlg(N,pages,null)}

if(S.tod!=null&&Date.now()<(S.todU||0))window.__hour=S.tod;
function roomDown(p2){const R=ROOM;for(const n of R.npc){if(Math.abs(p2.x-n.x)<22&&p2.y<n.y+8&&p2.y>n.y-62){const a=Math.atan2(TP.y-n.y,TP.x-n.x);TP.tx=n.x+Math.cos(a)*40;TP.ty=n.y+Math.max(14,Math.sin(a)*40);tPend={k:'rn',id:n.id};return}}TP.tx=p2.x;TP.ty=p2.y}
/* ===== lote 3: loja da Zara, móveis, masmorras do Gruk ===== */
const RPRICE=[270,660,1650,3900,9600];
function zaraOffers(){const d=new Date().toDateString();if(!S.zo||S.zo.d!==d||S.zo.c!==cls){const L=[];const b=Math.max(1,1+(epBest()-1)*3);ILV=b;for(let i=0;i<4;i++){const col=i===3?Math.min(3,1+(R()*2|0)):rollCol(1);L.push({it:mkItem(SLOTS[i%3],col),sold:0})}ILV=1;S.zo={d,c:cls,L};save()}return S.zo}
const sellP=it=>Math.round(14*(it.c+1)*(it.c+1)*(1+.06*hearts('mercador'))*(1+(it.p||0)*.2));
const FURN=[['cama2','Cama real com dossel',900,'🛏'],['tapete','Tapete persa',300,'🟥'],['lareira','Lareira de pedra',1200,'🔥'],['estante','Estante de livros',500,'📚'],['planta','Vasos de planta',150,'🪴'],['quadro','Quadro do herói',400,'🖼'],['armadura','Armadura decorativa',900,'🛡'],['mesa','Mesa com cadeiras',350,'🪑'],['bau','Baú do tesouro',600,'🧰'],['lustre','Lustre de velas',700,'🕯']];FURN.forEach(f=>f[2]*=3);
const hasF=k=>!!(S.furn&&S.furn[k]);
function svcZara(tab,o){let h='';
 if(tab==='buy'){const Z=zaraOffers();h='<p class="svnote">Mercadoria nova todo dia, feita pro seu '+NAMES[cls]+'.</p>'+Z.L.map((x,i)=>{const it=x.it,pr=Math.round(RPRICE[it.c]*discF('mercador'));return`<div class="svrow ${x.sold?'sold':''}"><span>${icoH(cls,it.s,44,it.c)}</span><span class="svt"><b>${INAME[cls][it.s]}</b><small style="color:${COLS[it.c][1]}">${COLS[it.c][0]}</small></span>${x.sold?'<em class="soldt">vendido</em>':`<button data-sv="zbuy" data-i="${i}" ${o.coins>=pr?'':'disabled'}>${pr} 🪙</button>`}</div>`}).join('')}
 if(tab==='sell'){const L=o.inv.filter(i=>!Object.values(o.eq).includes(i.u));h=L.length?'<p class="svnote">Itens equipados não aparecem aqui.</p>'+L.map(it=>`<div class="svrow"><span>${icoH(cls,it.s,40,it.c)}</span><span class="svt"><b>${INAME[cls][it.s]}${it.p?' +'+it.p:''}</b><small style="color:${COLS[it.c][1]}">${COLS[it.c][0]}</small></span><button data-sv="zsell" data-u="${it.u}" class="alt">+${sellP(it)} 🪙</button></div>`).join(''):'<p class="svnote">Nada pra vender. Itens equipados ficam com você.</p>'}
 if(tab==='casa'){h='<p class="svnote">Móveis aparecem na sua casa assim que você compra.</p>'+FURN.map(f=>{const pr=Math.round(f[2]*discF('mercador'));return`<div class="svrow ${hasF(f[0])?'sold':''}"><span class="chi" style="--c:#9a6a3e">${f[3]}</span><span class="svt"><b>${f[1]}</b></span>${hasF(f[0])?'<em class="soldt">na sua casa</em>':`<button data-sv="furn" data-k="${f[0]}" ${o.coins>=pr?'':'disabled'}>${pr} 🪙</button>`}</div>`}).join('')}
 return h}
function svcGruk(o){keysNow();const k=S.keys.n,bi=((S.inf||{})[cls]||0);const M=[['gold','💰','Masmorra do ouro','Monstros soltam muito mais moedas.',1],['boss5','🗿','Desafio: Golem','Chefe reforçado. Prêmio: item épico+.',1],['boss10','💀','Desafio: Rei Lich','O chefão final, mais forte.',1],['inf','♾','Modo infinito',`Andares sem fim. ${bi?'Seu recorde: andar '+bi:'Vale ranking.'}`,0]];
 return`<p class="svnote">🗝 Chaves de masmorra: <b style="color:#ffd76b">${k}</b>/3 (recarrega 1 a cada 2h)</p>`+M.map(m=>`<div class="svrow"><span class="chi" style="--c:#c0303a">${m[1]}</span><span class="svt"><b>${m[2]}</b><small>${m[3]}</small></span><button data-sv="msm" data-m="${m[0]}" ${m[4]&&k<1?'disabled':''}>${m[4]?'1 🗝':'Grátis'}</button></div>`).join('')}

function drawBed(g,x,y,royal){// x,y = canto sup. esq.; 116x96
 const W=116,H=100;tShadow(g,x+W/2,y+H+4,W/2+6,8,.35);
 if(royal){g.fillStyle='#4a2a18';for(const px of[x-4,x+W-4]){g.fillRect(px,y-60,8,H+60)}g.fillStyle='#8a1f2a';g.fillRect(x-6,y-66,W+12,14);g.fillStyle='#ffd76b';g.fillRect(x-6,y-54,W+12,3);for(let k=0;k<6;k++){g.fillStyle='#a8303a';g.beginPath();g.arc(x+k*(W/5),y-52,10,0,Math.PI);g.fill()}
  g.fillStyle='rgba(168,48,58,.85)';g.fillRect(x-8,y-52,14,H+40);g.fillRect(x+W-6,y-52,14,H+40);g.fillStyle='rgba(0,0,0,.15)';for(let k=0;k<3;k++){g.fillRect(x-6+k*4,y-52,1,H+40);g.fillRect(x+W-4+k*4,y-52,1,H+40)}}
 // cabeceira
 g.fillStyle=royal?'#5a2e16':'#6a4428';g.fillRect(x,y-14,W,30);g.fillStyle=royal?'#7a4420':'#8a5a32';g.beginPath();g.moveTo(x,y-14);g.quadraticCurveTo(x+W/2,y-34,x+W,y-14);g.fill();g.fillStyle='rgba(255,255,255,.12)';g.fillRect(x+4,y-10,W-8,3);if(royal){g.fillStyle='#ffd76b';g.beginPath();g.arc(x+W/2,y-20,5,0,TAU);g.fill()}
 for(const px of[x-3,x+W-5]){g.fillStyle=royal?'#4a2410':'#5a3a22';g.fillRect(px,y-22,8,H+20);g.fillStyle=royal?'#ffd76b':'#9a6a3e';g.beginPath();g.arc(px+4,y-24,5,0,TAU);g.fill()}
 // colchão e lençol
 g.fillStyle='#e8e0d0';g.fillRect(x+3,y+12,W-6,H-12);
 // travesseiros
 for(const k of[0,1]){const px=x+10+k*50;g.fillStyle='#fffaf0';g.beginPath();g.ellipse(px+22,y+26,22,11,0,0,TAU);g.fill();g.fillStyle='rgba(0,0,0,.08)';g.beginPath();g.ellipse(px+22,y+30,20,6,0,0,Math.PI);g.fill()}
 // colcha
 const qc=royal?['#8a1f2a','#a8303a','#ffd76b']:['#2f5fa8','#3b78c8','#f4efe6'];g.fillStyle=qc[0];g.fillRect(x+3,y+40,W-6,H-40);for(let r=0;r<3;r++)for(let c=0;c<5;c++)if((r+c)%2){g.fillStyle=qc[1];g.fillRect(x+3+c*(W-6)/5,y+48+r*16,(W-6)/5,16)}
 g.fillStyle=qc[2];g.fillRect(x+3,y+40,W-6,4);g.fillStyle='rgba(255,255,255,.15)';g.fillRect(x+3,y+44,W-6,3);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x+3,y+H-4,W-6,4);
 // pé da cama
 g.fillStyle=royal?'#5a2e16':'#6a4428';g.fillRect(x-2,y+H-6,W+4,12);g.fillStyle='rgba(255,255,255,.12)';g.fillRect(x,y+H-4,W,2)}
function drawHouseIn(g,O){
 if(hasF('tapete'))O.push([0,()=>{const x=210,y=340;g.fillStyle='#7a1f2a';g.fillRect(x-100,y-60,200,120);g.fillStyle='#ffd76b';g.strokeStyle='#ffd76b';g.lineWidth=3;g.strokeRect(x-92,y-52,184,104);g.fillStyle='#2a3a7a';g.beginPath();g.moveTo(x,y-40);g.lineTo(x+60,y);g.lineTo(x,y+40);g.lineTo(x-60,y);g.fill();g.fillStyle='#c0303a';g.beginPath();g.moveTo(x,y-20);g.lineTo(x+28,y);g.lineTo(x,y+20);g.lineTo(x-28,y);g.fill();for(let k=0;k<12;k++){g.fillStyle='#e8d8a0';g.fillRect(x-100+k*17,y+60,3,6);g.fillRect(x-100+k*17,y-66,3,6)}}]);
 if(hasF('quadro'))O.push([1,()=>{g.fillStyle='#8a5a1a';g.fillRect(186,14,48,40);g.fillStyle='#ffd76b';g.fillRect(189,17,42,34);g.fillStyle='#3b6fb0';g.fillRect(192,20,36,28);g.save();g.translate(210,46);const o=X;X=g;drawLPC(cls,2,false,0,.45);X=o;g.restore()}]);
 if(hasF('lareira'))O.push([96,()=>{const x=355;g.fillStyle='#6d6a73';g.fillRect(x-40,20,80,80);g.fillStyle='#8a8792';g.fillRect(x-46,16,92,8);g.fillStyle='#57525e';for(let k=0;k<4;k++)g.fillRect(x-40,32+k*16,80,2);g.fillStyle='#120e18';g.beginPath();g.arc(x,74,22,Math.PI,0);g.lineTo(x+22,100);g.lineTo(x-22,100);g.fill();fxdG(g,'fire',((T*10)|0)%(FXN.fire||4),x,96,1);g.save();g.globalCompositeOperation='lighter';glowT(g,x,90,120,'255,140,40',.28+Math.sin(T*9)*.05);g.restore()}]);
 if(hasF('estante'))O.push([100,()=>propG(g,'shelf',90,100,.9)]);
 if(hasF('lustre'))O.push([999,()=>{const x=210,y=210;g.fillStyle='#3a2a20';g.fillRect(x-1,96,2,y-96-8);g.fillStyle='#8a6a2a';g.fillRect(x-26,y-8,52,4);for(let k=0;k<5;k++){const cx=x-22+k*11;g.fillStyle='#f4efe6';g.fillRect(cx-1,y-16,3,8);g.fillStyle='#ffb347';g.fillRect(cx-1,y-20+Math.sin(T*9+k),3,4)}g.save();g.globalCompositeOperation='lighter';glowT(g,x,y-14,110,'255,200,110',.22);g.restore()}]);
 O.push([215,()=>drawBed(g,32,112,hasF('cama2'))]);
 // troféus
 O.push([170,()=>{g.fillStyle='#6a4428';g.fillRect(150,156,150,10);g.fillStyle='#8a5a32';g.fillRect(146,152,158,5);for(let w=1;w<=5;w++){const x=162+(w-1)*31,y=150,ok=bestAll(w)>=NPH(w);if(ok){g.fillStyle='#ffd76b';g.fillRect(x-7,y-4,14,4);g.fillRect(x-2,y-10,4,6);g.fillStyle=WTH[w][3];g.beginPath();g.arc(x,y-18,9,0,TAU);g.fill();g.fillStyle='#0c0a2e';g.fillRect(x-4,y-21,3,3);g.fillRect(x+1,y-21,3,3);g.save();g.globalCompositeOperation='lighter';glowT(g,x,y-18,22,hex2rgb(WTH[w][3]),.4);g.restore()}else{g.fillStyle='#4a3a2a';g.fillRect(x-7,y-4,14,4);tLabel(g,x,y-10,'?','#777',12)}}tLabel(g,225,128,'TROFÉUS','#ffd76b',10)}]);
 if(hasF('armadura'))O.push([250,()=>{const x=380,y=250;tShadow(g,x,y,14,4);g.fillStyle='#5a3a22';g.fillRect(x-2,y-60,4,60);g.fillRect(x-12,y-2,24,4);g.fillStyle='#b8bcc8';g.fillRect(x-12,y-50,24,24);g.fillStyle='#8a8e9a';g.fillRect(x-12,y-30,24,4);g.fillStyle='#c9ccd6';g.beginPath();g.arc(x,y-58,9,Math.PI,0);g.fill();g.fillRect(x-9,y-58,18,8);g.fillStyle='#0c0a2e';g.fillRect(x-6,y-55,12,2);g.fillStyle='#c0303a';g.fillRect(x-1,y-72,3,8)}]);
 if(hasF('mesa'))O.push([392,()=>{tShadow(g,300,392,40,8);propG(g,'table',300,394,1.1);propG(g,'chair',256,396,.9);propG(g,'chair',344,396,.9);g.fillStyle='#e8b04a';g.fillRect(296,362,8,8)}]);
 if(hasF('bau'))O.push([300,()=>{propG(g,'chesto',70,300,1.3);g.save();g.globalCompositeOperation='lighter';glowT(g,70,284,30,'255,210,80',.3+Math.sin(T*3)*.1);g.restore()}]);
 if(hasF('planta'))for(const p of[[30,500],[392,500],[30,250]])O.push([p[1],()=>{const x=p[0],y=p[1];tShadow(g,x,y,12,4);g.fillStyle='#a8602f';g.fillRect(x-9,y-14,18,14);g.fillStyle='#8a4a22';g.fillRect(x-10,y-16,20,4);for(let k=0;k<7;k++){const a=-Math.PI/2+(k-3)*.4+Math.sin(T*1.5+k)*.05;g.fillStyle=k%2?'#3f8a4a':'#2f6a3a';g.beginPath();g.ellipse(x+Math.cos(a)*12,y-18+Math.sin(a)*14,4,9,a+Math.PI/2,0,TAU);g.fill()}}]);
 if(!Object.keys(S.furn||{}).length)O.push([480,()=>tLabel(g,210,470,'Compre móveis com a Zara (aba Casa)','#cfc8ff',9)])}

function townAct(q){if(q.k==='door'){enterRoom(q.d);return}if(q.k==='npc'){if(!tutTalk(q.id))openDlg(q.id)}else if(q.k==='quick'){const w=Math.min(10,Math.max(1,S.mundo||1));tutPortal(w);world=w;startRun('open')}else{tutPortal(q.w);if(q.w>Math.max(1,S.mundo||1))lockedWorld(q.w);else{world=q.w;startRun('open')}}}
function lockedWorld(w){storyDlg({n:`Mundo ${w}`,r:WTH[w][0],spr:'npc_kiro'},[`Esse portal pro ${WTH[w][0]} ainda está selado.`,`Pra abrir, derrote o chefe do Mundo ${w-1} no covil do mundo aberto. Os monstros daqui são bem mais fortes.`],null)}
function openSheet(w){world=w;selNode=null;$('psheet').classList.add('on');buildMenu();requestAnimationFrame(()=>buildMap())}
$('psclose').onclick=()=>{$('psheet').classList.remove('on');townHud()};
$('tabback').onclick=()=>setTab('mapa');$('tbHero').onclick=()=>{setTab('heroi');setH('heroi')};$('tbBag').onclick=()=>{setTab('heroi');setH('equip')};
$('qplay').onclick=()=>{const r=loadRun();if(r&&r.cls===cls){continueRun();return}if(ZONE){if(ZONE.gate){world=1;startRun('open');return}const b=bestAll(ZONE.w);selNode=Math.min(b+1,ZONE.n);world=ZONE.w;startRun('hist');return}{const w=Math.min(10,Math.max(1,S.mundo||1));world=w;startRun('open')}};
function qplayLbl(){const r=loadRun(),b=$('qplay');if(r&&r.cls===cls){b.innerHTML=`▶ Continuar<small>Mundo ${r.world} · fase ${r.ph}</small>`;return}if(ZONE){b.textContent=ZONE.gate?'EXPLORAR':`JOGAR · Fase ${Math.min(bestAll(ZONE.w)+1,ZONE.n)}`;return}b.textContent='JOGAR';}
$('tprompt').onclick=()=>{try{const q=JSON.parse($('tprompt').dataset.k);ROOM?roomAct(q):ZONE?zoneAct(q):townAct(q)}catch(e){console.error(e)}};
{const c=$('town');const w2=e=>{const r=c.getBoundingClientRect(),v=c._v;if(!v)return null;return{x:(e.clientX-r.left)*v.dpr/v.Z+v.camX-v.vw/2,y:(e.clientY-r.top)*v.dpr/v.Z+v.camY-v.vh/2}};
 const TJ={on:false,id:null,ox:0,oy:0,x:0,y:0,t:0,mv:false,p2:null},jb=$('tjoy'),jk=$('tjoyk');
 const tjShow=v=>{jb.style.display=v?'block':'none'};
 c.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){const p2=w2(e);TJ.on=true;TJ.id=e.pointerId;TJ.ox=TJ.x=e.clientX;TJ.oy=TJ.y=e.clientY;TJ.t=performance.now();TJ.mv=false;TJ.p2=p2;tPend=null;try{c.setPointerCapture(e.pointerId)}catch(_){}jb.style.left=(e.clientX-55)+'px';jb.style.top=(e.clientY-55)+'px';jk.style.transform='translate(0px,0px)';return}tapAt(e,w2(e),true)});
 c.addEventListener('pointermove',e=>{if(!TJ.on||e.pointerId!==TJ.id)return;TJ.x=e.clientX;TJ.y=e.clientY;const dx=TJ.x-TJ.ox,dy=TJ.y-TJ.oy,d=Math.hypot(dx,dy);if(d>10&&!TJ.mv){TJ.mv=true;tjShow(true)}const m=Math.min(d,45),a=Math.atan2(dy,dx);jk.style.transform=`translate(${Math.cos(a)*m}px,${Math.sin(a)*m}px)`});
 const tjEnd=e=>{if(!TJ.on||e.pointerId!==TJ.id)return;TJ.on=false;tjShow(false);if(!TJ.mv&&performance.now()-TJ.t<350&&TJ.p2){tapAt(e,TJ.p2,false)}else{TP.tx=TP.x;TP.ty=TP.y}};
 c.addEventListener('pointerup',tjEnd);c.addEventListener('pointercancel',tjEnd);
 (function tjTick(){if(TJ.on&&TJ.mv){const dx=TJ.x-TJ.ox,dy=TJ.y-TJ.oy,d=Math.hypot(dx,dy);if(d>10){TP.tx=TP.x+dx/d*40;TP.ty=TP.y+dy/d*40}}requestAnimationFrame(tjTick)})();
 function tapAt(e,p2,ground){if(!p2)return;tDown=!!ground;if(ground)try{c.setPointerCapture(e.pointerId)}catch(_){}tPend=null;if(ROOM){roomDown(p2);return}if(ZONE){zoneDown(p2);return}
  for(const id in TN){const N=TN[id];if(Math.abs(p2.x-N.x)<26&&p2.y<N.y+30&&p2.y>N.y-62){let tx=N.x,ty=N.y+46;if(townCollide(tx,ty)){const a=Math.atan2(TP.y-N.y,TP.x-N.x);tx=N.x+Math.cos(a)*44;ty=N.y+Math.max(12,Math.sin(a)*44)}TP.tx=tx;TP.ty=ty;tPend={k:'npc',id};return}}
  for(const P of TPOR){if(Math.abs(p2.x-P.x)<50&&p2.y<P.y+40&&p2.y>P.y-140){TP.tx=P.x;TP.ty=P.y+34;tPend={k:'por',w:P.w};return}}
  for(const w of TWALK){if(Math.abs(p2.x-w.x)<18&&p2.y<w.y+6&&p2.y>w.y-56){if(w.SAY){w.say=['E aí!','Bora jogar junto?','Boa sorte lá fora!','Vi o Golem ali no Mundo 1...'][Math.random()*4|0];w.sayT=3}else{w.say='Circulando!';w.sayT=2}return}}
  for(const k in TDOOR){const D=TDOOR[k];if(Math.abs(p2.x-D.x)<30&&p2.y<D.y+6&&p2.y>D.y-60){TP.tx=D.x;TP.ty=D.y+16;tPend={k:'door',d:k};return}}
  if(Math.hypot(p2.x-TQP.x,p2.y-TQP.y+20)<40){TP.tx=TQP.x;TP.ty=TQP.y+20;tPend={k:'quick'};return}
  if(ground){TP.tx=p2.x;TP.ty=p2.y}}
 c.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||!tDown||tPend)return;const p2=w2(e);if(p2){TP.tx=p2.x;TP.ty=p2.y}});
 const up=e=>{if(e.pointerType!=='touch')tDown=false};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up)}
addEventListener('keydown',e=>{if(st!=='menu'||tab!=='mapa'||$('tdlg').classList.contains('on'))return;const k=e.key.toLowerCase(),M={w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]}[k];if(M){TP.tx=TP.x+M[0]*60;TP.ty=TP.y+M[1]*60;tPend=null}if(k==='e'||k===' '||k==='enter'){const b=$('tprompt');if(!b.hidden)b.click()}});

/* ===================== PERSONAGENS ===================== */
const CORD=['mago','guerreiro','assassino','arqueiro','necromante','curandeiro'];
const CROLE={mago:'Dano mágico',guerreiro:'Tanque',assassino:'Dano rápido',arqueiro:'Distância',necromante:'Invocador',curandeiro:'Suporte'};
const CSTAT={mago:[2,5,3],guerreiro:[5,3,2],assassino:[2,4,5],arqueiro:[3,4,4],necromante:[3,4,3],curandeiro:[4,2,3]};
const slotPrice=n=>[0,3000,7500,15000,27000,45000][n]||60000;
let ccSel='mago',ccMode='create',ccPick=null;
function atHTML(){const a=atO(cls),n=atPts(cls);return`<div class="atbox"><div class="atpt">Atributos · <b>${n}</b> ponto${n===1?'':'s'} pra distribuir</div>`+ATR.map(r=>`<div class="atrow"><span><b>${r[2]} ${r[1]}</b><small>${a[r[0]]?r[3](atEff(a[r[0]])).replace(/\./g,','):ATP[r[0]]+' por ponto'}</small></span><em>${a[r[0]]}</em><button data-at="${r[0]}" ${n>0?'':'disabled'}>+</button></div>`).join('')+`<div class="atnote">Quanto mais pontos no mesmo atributo, menos cada ponto rende.</div></div>`}
function atLive(k){if(!p||st==='menu')return;const A=atO(cls),B=Object.assign({},A);B[k]--;const o=atFx(B),n=atFx(A);p.dmg*=(1+n.dmg)/(1+o.dmg);const r=(1+n.hp)/(1+o.hp);p.maxHp*=r;p.hp*=r;p.armor=Math.min(.75,p.armor+n.arm-o.arm);p.crit+=n.crit-o.crit;p.critMul+=n.crm-o.crm;p.cd*=(1+o.as)/(1+n.as);p.spd*=(1+n.ms)/(1+o.ms);p.regen+=n.reg-o.reg}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-at]');if(!b)return;e.stopPropagation();if(atPts(cls)<=0)return;atO(cls)[b.dataset.at]++;atLive(b.dataset.at);save();try{buildHero()}catch(_){}try{atRender()}catch(_){}atBadge()},true);
function atRender(){const el=$('atbody');if(el)el.innerHTML=atHTML()}
function atOpen(){$('atov').classList.add('show');atRender()}
function atClose(){$('atov').classList.remove('show');if(st==='atpause')st='play';atBadge()}
function atBadge(){try{const n=cls&&S.chars&&S.chars.length?atPts(cls):0;for(const id of['atHud','atTown']){const b=$(id);if(!b)continue;b.hidden=!n||(id==='atHud'&&st!=='play'&&st!=='atpause');b.querySelector('em').textContent=n}}catch(e){}}
setInterval(atBadge,1000);setInterval(()=>{try{skHud()}catch(e){}},300);
$('atx').onclick=atClose;$('atok').onclick=atClose;$('atHud').onclick=e=>{e.stopPropagation();atOpen()};$('atTown').onclick=e=>{e.stopPropagation();atOpen()};
function charsInit(){if(!S.chars){S.chars=[];for(const c of CORD){const o=S.cl[c];if(o&&((o.xp||0)>0||(o.inv&&o.inv.length)))S.chars.push({id:c,name:NAMES[c],cls:c})}if(S.chars.length)save()}}
const curChar=()=>(S.chars||[]).find(h=>h.cls===cls);
function ccOpen(mode){ccMode=mode;const ov=$('cc');ov.classList.add('on');ov.dataset.m=mode;
 if(mode==='select'){ccPick=(curChar()||S.chars[0]||{}).cls;ccList()}else{const free=CORD.filter(c=>!S.chars.some(h=>h.cls===c));ccSel=free[0]||'mago';$('ccname').value='';ccClasses();ccInfo()}}
function ccClose(){$('cc').classList.remove('on')}
function ccClasses(){$('ccls').innerHTML=CORD.map(c=>{const has=S.chars.some(h=>h.cls===c);return`<button data-cc="${c}" class="${c===ccSel?'sel':''} ${has?'has':''}" ${has?'disabled':''}><canvas width="80" height="80"></canvas><b>${NAMES[c]}</b>${has?'<i>criado</i>':''}</button>`}).join('');
 $('ccls').querySelectorAll('canvas').forEach(cv=>{const c=cv.parentNode.dataset.cc,g=cv.getContext('2d');g.imageSmoothingEnabled=false;const o=X;X=g;g.save();g.translate(40,76);drawLPC(c,2,false,0,1.15);g.restore();X=o})}
function ccInfo(){const c=ccSel;$('ccrole').textContent=CROLE[c];$('cctit').textContent=NAMES[c];$('ccdesc').textContent=CDESC[c];const L=['Vida','Dano','Velocidade'];$('ccbars').innerHTML=CSTAT[c].map((v,i)=>`<span><small>${L[i]}</small><em>${'<i></i>'.repeat(v)}${'<u></u>'.repeat(5-v)}</em></span>`).join('');
 const n=S.chars.length,pr=slotPrice(n),o=CS(curChar()?cls:c);$('ccgo').textContent=n===0?'Criar e entrar no reino':`Comprar personagem · ${pr.toLocaleString('pt-BR')} moedas`;$('ccgo').disabled=n>0&&(!curChar()||CS(cls).coins<pr);$('ccnote').textContent=n===0?'Seu primeiro personagem é grátis.':`Pago com as moedas do ${curChar()?curChar().name:''} (você tem ${Math.floor(CS(cls).coins).toLocaleString('pt-BR')}).`;$('ccback').hidden=n===0}
function ccList(){const cards=S.chars.map(h=>{const L=charLvl(h.cls);return`<button class="chc ${h.cls===ccPick?'sel':''}" data-pk="${h.cls}"><canvas width="96" height="96"></canvas><span><b>${esc(h.name)}</b><small>${(subDef(h.cls)||{}).n||NAMES[h.cls]} · nível ${L}</small><small class="w">Mundo ${Math.max(1,S.mundo||1)}</small></span></button>`});
 const n=S.chars.length;if(n<CORD.length)cards.push(`<button class="chc add" data-new="1"><span class="plus">+</span><span><b>Novo personagem</b><small>${slotPrice(n).toLocaleString('pt-BR')} moedas</small></span></button>`);
 $('chlist').innerHTML=cards.join('');csHero();$('chlist').querySelectorAll('.chc canvas').forEach(cv=>{const c=cv.parentNode.dataset.pk,g=cv.getContext('2d');g.imageSmoothingEnabled=false;const o=X;X=g;g.save();g.translate(48,92);if(!drawHero(c,2,false,0,1.35))drawLPC(c,2,false,0,1.35);g.restore();X=o})}
function csHero(){const c=ccPick||(S.chars[0]||{}).cls;if(!c)return;const h=S.chars.find(x=>x.cls===c)||{};let pw=0;try{const q=newPlayer(c);pw=Math.round(q.maxHp*2+q.dmg*300+q.crit*400+q.spd*.5+q.armor*500+q.area*80)}catch(e){}const o=CS(c),r=loadRun(),where=o.loc==='run'&&r&&r.cls===c?`No Mundo ${r.world}`:'No reino';$('csinfo').innerHTML=`<b>${esc(h.name||NAMES[c])}</b><small>${(subDef(c)||{}).n||NAMES[c]} · ${where}</small><div class="csst"><span><em>${charLvl(c)}</em>Nível</span><span><em>${pw}</em>Poder</span><span><em>${(o.coins||0).toLocaleString('pt-BR')}</em>Moedas</span></div>`;const cv=$('csbig'),g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,220,220);g.imageSmoothingEnabled=false;g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(110,200,46,10,0,0,TAU);g.fill();const ox=X;X=g;g.save();g.translate(110,204);if(!drawHero(c,2,false,((performance.now()/120)|0)%8+1,3.1))drawLPC(c,2,false,((performance.now()/120)|0)%8+1,3.1);g.restore();X=ox}
setInterval(()=>{try{if($('cc').classList.contains('on')&&ccMode==='select'){const c=ccPick||(S.chars[0]||{}).cls;if(!c)return;const cv=$('csbig'),g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,220,220);g.imageSmoothingEnabled=false;g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(110,200,46,10,0,0,TAU);g.fill();const ox=X;X=g;g.save();g.translate(110,204);const f=((performance.now()/120)|0)%8+1;if(!drawHero(c,2,false,f,3.1))drawLPC(c,2,false,f,3.1);g.restore();X=ox}}catch(e){}},120);
function esc(t){return String(t).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[m])}
function ccEnter(c){cls=c;S.lastCls=c;save();ccClose();tab='mapa';setTab('mapa');buildMenu();{const o=CS(c),tp=o.tpos;let x=TSP.x,y=TSP.y;if(tp&&tp.length===2&&!townCollide(tp[0],tp[1])){x=tp[0];y=tp[1]}TP.x=TP.tx=x;TP.y=TP.ty=y;TCAM.x=x;TCAM.y=y;const r=loadRun();if(o.loc==='run'&&r&&r.cls===c){setTimeout(()=>{try{continueRun()}catch(e){console.error(e)}},300);return}}if(tutOn())setTimeout(tutIntro,700);else if(!buildMenu.dc2){buildMenu.dc2=1;setTimeout(dailyCheck,600)}}
$('ccls').addEventListener('click',e=>{const b=e.target.closest('[data-cc]');if(!b||b.disabled)return;ccSel=b.dataset.cc;ccClasses();ccInfo()});
$('ccgo').onclick=()=>{const nm=($('ccname').value||'').trim().slice(0,14)||NAMES[ccSel];if(S.chars.some(h=>h.cls===ccSel))return;const n=S.chars.length;if(n>0){const pr=slotPrice(n),o=CS(cls);if(o.coins<pr){$('ccnote').textContent='Moedas insuficientes.';return}o.coins-=pr}S.chars.push({id:ccSel,name:nm,cls:ccSel});if(!S.gift1)try{giftTest()}catch(e){}save();ccEnter(ccSel)};
$('ccback').onclick=()=>{if(S.chars.length)ccOpen('select');else ccClose()};
$('chlist').addEventListener('click',e=>{const b=e.target.closest('.chc');if(!b)return;if(b.dataset.new){ccOpen('create');return}ccPick=b.dataset.pk;ccList()});
$('chgo').onclick=()=>{if(ccPick)ccEnter(ccPick)};
$('ccsw').onclick=()=>ccOpen('select');
function ccAnim(t){if($('cc').classList.contains('on')&&ccMode==='create'&&((t*2)|0)!==ccAnim.c){ccAnim.c=(t*2)|0;try{$('ccls').querySelectorAll('canvas').forEach(cv=>{const c=cv.parentNode.dataset.cc,g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,80,80);g.imageSmoothingEnabled=false;const o=X;X=g;g.save();g.translate(40,76);drawLPC(c,2,false,0,1.15);g.restore();X=o})}catch(e){}}if($('cc').classList.contains('on')&&ccMode==='select'&&((t*2)|0)!==ccAnim.k){ccAnim.k=(t*2)|0;try{$('chlist').querySelectorAll('.chc canvas').forEach(cv=>{const c=cv.parentNode.dataset.pk,g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,96,96);g.imageSmoothingEnabled=false;const o=X;X=g;g.save();g.translate(48,92);if(!drawHero(c,2,false,0,1.35))drawLPC(c,2,false,0,1.35);g.restore();X=o})}catch(e){}}if(!$('cc').classList.contains('on')||ccMode!=='create')return;const cv=$('ccbig');const w=cv.clientWidth,h=cv.clientHeight;if(!w)return;const dpr=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(w*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}const g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.imageSmoothingEnabled=false;const sc=Math.min(cv.width,cv.height)/64*.82;
 g.save();g.translate(cv.width/2,cv.height*.93);g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(0,0,16*sc,5*sc,0,0,TAU);g.fill();const o=X;X=g;const ph=(t*.35)%4,dir=[2,3,0,1][ph|0],atk=(t%5)>4;T=t;drawLPC(ccSel,dir,atk,atk?(t%1):1+((t*9)|0)%8,sc);X=o;g.restore()}

/* ===================== TUTORIAL / HISTÓRIA ===================== */
const TUTN=['','rei','ferreiro','mercador','mestre','portal'];
const TUTL=['','Fale com o Rei Aldric no castelo','Visite Borin, o ferreiro','Visite Zara, a mercadora','Fale com o Mestre Orin','Entre no portal do Mundo 1'];
const tutStep=()=>{S.tut=S.tut||{};return S.tut[cls]||0};
const tutSet=n=>{S.tut=S.tut||{};S.tut[cls]=n;save();townHud()};
const tutOn=()=>tutStep()<6;
const hname=()=>curChar()?curChar().name:NAMES[cls];
function TUTP(k){const N=hname(),C=NAMES[cls];return{
 intro:[`Ei, você aí! Então você é ${N}, o herói que acabou de chegar em Valdoria? Bem-vindo!`,'As coisas estão feias. O Rei Lich abriu portais para as trevas e os monstros tomaram os 10 mundos aqui em volta.','Pra andar, arraste o dedo na tela: aparece uma bolinha pra guiar. Chegando perto de alguém, toque no botão de baixo pra conversar.','Primeiro, vá falar com o Rei Aldric, lá no castelo ao norte. É só seguir a seta amarela!'],
 rei:[`Então você é ${N}... Os guardas falaram de você. Valdoria precisa de um herói.`,'Cada mundo tem várias fases. Você explora o mapa, derrota monstros, sobe de nível e distribui pontos de atributo. Na fase 5 e na última tem chefão.','Eu vou te passar as missões principais. Sempre que tiver um "!" amarelo em cima de alguém do reino, tem recompensa pra pegar.','Mas não vá despreparado. Passe no Borin, o ferreiro, aqui à esquerda da praça.'],
 ferreiro:['Opa! Cara nova por aqui. Eu sou o Borin.','Os monstros derrubam armas, armaduras e amuletos. Equipar deixa você mais forte e muda até a sua aparência.','Traga 3 itens iguais que eu fundo num de raridade melhor: comum, raro, épico, lendário...','Agora passa na Zara, a mercadora, do outro lado da praça.'],
 mercador:['Bem-vindo, freguês! Eu sou a Zara e abro baús de equipamento.','Cada baú precisa de uma chave (comum, rara ou épica) e umas moedas. Chave você ganha em missões, acampamentos e arenas.','Toma umas moedinhas de boas-vindas. Agora vá ver o Mestre Orin, na torre arcana, lá embaixo à esquerda.'],
 mestre:[`Ah, um ${C}. Senti o seu poder de longe.`,'A cada nível você ganha pontos de talento. Comigo você também aprende habilidades especiais: elas viram botões do lado do Dash.','O Gruk, na arena, paga em chaves de masmorra. E o Capitão Tor coloca missões novas no quadro todo dia.','Agora vá! Os portais ficam no sul do reino. Fale com o Batedor Kiro do lado do portal do Mundo 1 e entre na floresta!']}[k]}
let story=null;
function storyDlg(id,pages,done){const N=TN[id];story={id,pages,i:0,done};dlgId=null;$('tdname').textContent=N.n;$('tdrole').textContent=N.r;const g=$('tdpor').getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,128,128);g.imageSmoothingEnabled=false;const im=LI[N.spr+'_walk'];if(im)g.drawImage(im,0,128,64,64,-32,-8,192,192);$('tdq').innerHTML='';storyPage();$('tdlg').classList.add('on')}
function storyPage(){const s=story;$('tdtext').innerHTML=s.pages[s.i];$('tdact').innerHTML=`<button data-s="1">${s.i<s.pages.length-1?'Continuar ▶':'Vamos lá!'}</button><small class="tqnote" style="text-align:center">${s.i+1}/${s.pages.length}</small>`}
$('tdact').addEventListener('click',e=>{if(!e.target.closest('[data-s]')||!story)return;e.stopPropagation();if(e.isTrusted!==false&&sayDone())return;story.i++;if(story.i<story.pages.length){storyPage();return}const d=story.done;story=null;$('tdlg').classList.remove('on');if(d)d()},true);
function tutTalk(id){const s=tutStep();if(!tutOn()||TUTN[s]!==id)return false;storyDlg(id,TUTP(id),()=>{const o=CS();o.coins+=id==='mercador'?150:50;save();try{$('coins').textContent=Math.floor(o.coins)}catch(e){}tutSet(s+1);tToast(`✔ ${TUTL[s]} · +${id==='mercador'?150:50} moedas`)});return true}
function tutIntro(){if(tutStep()!==0||$('cc').classList.contains('on'))return;storyDlg('capitao',TUTP('intro'),()=>{tutSet(1);tToast('📜 Nova missão: '+TUTL[1])})}
function tutPortal(w){if(tutStep()===5&&w===1){tutSet(6);giveRw({c:300,k:[1,0,0]});tToast('🏆 Tutorial concluído! +300 moedas e 1 chave comum');setTimeout(()=>{if(!buildMenu.dc){buildMenu.dc=1;buildMenu.dc2=1}},0)}}
function tutTarget(){const s=tutStep();if(!tutOn()||s<1)return null;if(s===5){const P=TPOR[0];return{x:P.x,y:P.y-110}}const N=TN[TUTN[s]];return{x:N.x,y:N.y-92}}
function tutDraw(g,c){const t=tutTarget();if(!t)return;const v=c._v,b=Math.sin(T*6)*5;
 g.save();g.translate(t.x,t.y+b);g.fillStyle='#ffd76b';g.strokeStyle='#0c0a2e';g.lineWidth=3;g.beginPath();g.moveTo(-12,-14);g.lineTo(12,-14);g.lineTo(12,-2);g.lineTo(20,-2);g.lineTo(0,16);g.lineTo(-20,-2);g.lineTo(-12,-2);g.closePath();g.stroke();g.fill();g.restore();
 // seta na borda da tela quando o alvo está fora
 const sx=(t.x-(v.camX-v.vw/2))*v.Z,sy=(t.y+40-(v.camY-v.vh/2))*v.Z,W=c.width,H=c.height,m=40*v.dpr;if(sx>m&&sx<W-m&&sy>m&&sy<H-m)return;
 const cx=W/2,cy=H/2,a=Math.atan2(sy-cy,sx-cx),k=Math.min((W/2-m)/Math.abs(Math.cos(a)||1e-6),(H/2-m*2.2)/Math.abs(Math.sin(a)||1e-6)),ex=cx+Math.cos(a)*k,ey=cy+Math.sin(a)*k;
 g.setTransform(v.dpr,0,0,v.dpr,0,0);g.translate(ex/v.dpr,ey/v.dpr);g.rotate(a);const p=1+Math.sin(T*6)*.12;g.scale(p,p);g.fillStyle='#ffd76b';g.strokeStyle='#0c0a2e';g.lineWidth=3;g.beginPath();g.moveTo(18,0);g.lineTo(-10,-14);g.lineTo(-4,0);g.lineTo(-10,14);g.closePath();g.stroke();g.fill();g.setTransform(1,0,0,1,0,0)}

/* ===== diálogo v2: digitação, abas e serviços ===== */
let twT=null,sayCur='',dlgTab='q',DLGN=null;
/* ===== palco do diálogo ===== */
const DTHEME={brok:['#1a140e','#6a5a4a','232,176,74','ember'],pescador:['#081a30','#2e6fb0','150,210,255','leaf'],marceneiro:['#2a1a0a','#8a5a32','255,200,120','leaf'],ferreiro:['#2a0c04','#8a2e10','255,140,40','ember'],mercador:['#082a1e','#2f9a5e','255,215,107','coin'],mestre:['#120a3a','#5a2aa0','190,160,255','rune'],arena:['#2a0606','#a8303a','255,90,70','ember'],rei:['#2a1e06','#c9a640','255,230,150','ray'],capitao:['#081430','#3b5fa0','150,200,255','ray'],kiro:['#08200c','#3f8a4a','170,230,120','leaf'],zona:['#08200c','#3f8a4a','170,230,120','leaf'],_:['#1a0e2a','#7a4a3a','255,200,120','ember']};
let DST={t0:0,P:[]};
function dlgStageStart(){DST={t0:performance.now()/1000,P:[]}}
function dlgFig(t){if(!DLGN||!$('tdlg').classList.contains('on'))return;const c=$('tdstage');if(!c)return;{const L=$('tdlg'),bx=L.querySelector('.tdbox'),hh=Math.max(120,L.clientHeight-bx.offsetHeight+28);if(Math.abs(c.clientHeight-hh)>2)c.style.height=hh+'px'}const dpr=Math.min(2,devicePixelRatio||1),W2=Math.round(c.clientWidth*dpr),H2=Math.round(c.clientHeight*dpr);if(!W2)return;if(c.width!==W2||c.height!==H2){c.width=W2;c.height=H2}
 const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;const th=DTHEME[dlgId||Object.keys(TN).find(k=>TN[k]===DLGN)]||(DLGN.spr==='npc_kiro'?DTHEME.kiro:DTHEME._),now=performance.now()/1000,k=Math.min(1,(now-DST.t0)/.4),ease=1-Math.pow(1-k,3);
 const bg=g.createLinearGradient(0,0,0,H2);bg.addColorStop(0,th[0]);bg.addColorStop(1,th[1]);g.fillStyle=bg;g.fillRect(0,0,W2,H2);
 // raios de luz
 g.save();g.globalCompositeOperation='lighter';g.translate(W2*.3,H2*.35);g.rotate(now*.12);for(let i=0;i<10;i++){g.rotate(TAU/10);g.fillStyle=`rgba(${th[2]},.06)`;g.beginPath();g.moveTo(0,0);g.lineTo(W2,-W2*.12);g.lineTo(W2,W2*.12);g.fill()}g.restore();
 // brilho atrás
 const gl=g.createRadialGradient(W2*.3,H2*.45,10,W2*.3,H2*.45,H2*.7);gl.addColorStop(0,`rgba(${th[2]},.55)`);gl.addColorStop(1,`rgba(${th[2]},0)`);g.fillStyle=gl;g.fillRect(0,0,W2,H2);
 // partículas
 if(DST.P.length<40&&Math.random()<.5)DST.P.push({x:Math.random()*W2,y:H2+10,v:30+Math.random()*60,s:2+Math.random()*4,a:Math.random()*6,l:1});
 g.save();g.globalCompositeOperation='lighter';for(const q of DST.P){q.y-=q.v*dpr/60;q.a+=.05;q.x+=Math.sin(q.a)*dpr;const al=Math.max(0,Math.min(1,q.y/H2));if(th[3]==='coin'){g.fillStyle=`rgba(255,215,107,${al})`;g.fillRect(q.x,q.y,q.s*dpr,q.s*dpr*Math.abs(Math.cos(q.a)))}else if(th[3]==='rune'){g.fillStyle=`rgba(${th[2]},${al})`;g.fillRect(q.x,q.y,q.s*dpr,q.s*dpr);g.fillRect(q.x-q.s*dpr,q.y+q.s*dpr/2-1,q.s*dpr*3,2)}else if(th[3]==='leaf'){g.fillStyle=`rgba(${th[2]},${al*.8})`;g.beginPath();g.ellipse(q.x,q.y,q.s*dpr,q.s*dpr*.5,q.a,0,TAU);g.fill()}else{g.fillStyle=`rgba(${th[2]},${al})`;g.beginPath();g.arc(q.x,q.y,q.s*dpr*.6,0,TAU);g.fill()}}DST.P=DST.P.filter(q=>q.y>-20);g.restore();
 // chão
 g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.ellipse(W2*.3,H2-44*dpr,Math.min(H2*.92,230*dpr)/64*20,Math.min(H2*.92,230*dpr)/64*4,0,0,TAU);g.fill();
 // NPC grande
 const im=LI[DLGN.spr+'_walk'];if(im){const svc=$('tdlg').classList.contains('svc'),s=Math.min(H2*(svc?.74:.72),W2*(svc?.8:1.05),(svc?300:560)*dpr)/64,br=1+Math.sin(now*2.4)*.012,x=W2*(svc?.3:.5)-32*s+(ease-1)*W2*.5,y=H2-46*dpr-62*s*br;g.save();g.globalAlpha=ease;g.translate(x+32*s,y+62*s*br);g.scale(1,br);g.translate(-32*s,-62*s);
  // contorno de luz
  g.globalCompositeOperation='source-over';for(const[ox,oy] of[[-2,0],[2,0],[0,-2],[0,2]]){g.globalAlpha=ease*.5;g.drawImage(im,0,128,64,64,ox*dpr,oy*dpr,64*s,64*s)}
  g.globalAlpha=ease;g.drawImage(im,0,128,64,64,0,0,64*s,64*s);g.restore();
  // recolorir contorno com a cor do tema (overlay)
 }
 // vinheta
 const vg=g.createLinearGradient(0,H2*.6,0,H2);vg.addColorStop(0,'rgba(12,10,46,0)');vg.addColorStop(1,'rgba(12,10,46,.85)');g.fillStyle=vg;g.fillRect(0,H2*.6,W2,H2*.4)}

function say(t){sayCur=t;clearInterval(twT);const el=$('tdtext');el.textContent='';$('tdmore').style.visibility='hidden';let i=0;twT=setInterval(()=>{i+=2;el.textContent=t.slice(0,i);if(i>=t.length){clearInterval(twT);twT=null;$('tdmore').style.visibility='visible'}},16)}
function sayDone(){if(!twT)return false;clearInterval(twT);twT=null;$('tdtext').textContent=sayCur;$('tdmore').style.visibility='visible';return true}
function dlgPortrait(N){if(DLGN!==N)dlgStageStart();DLGN=N;const g=$('tdpor').getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,128,128);g.imageSmoothingEnabled=false;const im=LI[N.spr+'_walk'];if(im)g.drawImage(im,0,128,64,64,-44,-4,216,216)}
const SVC={mercador:[['q','Missões'],['buy','Comprar'],['sell','Vender'],['bau','Baús']],marceneiro:[['casa','Móveis']],brok:[['q','Missões'],['ore','Vender minério']],pescador:[['pz','Conversa']],ferreiro:[['q','Missões'],['forja','Forja'],['up','Melhorar'],['minf','Minério']],mestre:[['q','Missões'],['sub','Classe'],['sk','Habilidades'],['tal','Talentos']],arena:[['q','Missões'],['msm','Masmorras']],rei:[['q','Missões']],capitao:[['q','Diárias'],['rk','Ranking']]};
openDlg=function(id,tb){const N=TN[id];dlgId=id;story=null;dlgTab=tb||((SVC[id]||[['q']])[0][0]);if(id==='zona'&&ZONE&&ZONE.gate&&N.hi1){say(N.hi1[(Math.random()*N.hi1.length)|0]);$('tdname').textContent=N.n;$('tdrole').innerHTML=N.r;dlgPortrait(N);fillDlg();$('tdlg').classList.add('on');return}$('tdname').textContent=N.n;$('tdrole').innerHTML=`${N.r} <span class="hrt">${heartStr(hearts(id))}</span>`;dlgPortrait(N);say(N.hi[(Math.random()*N.hi.length)|0]);fillDlg();$('tdlg').classList.add('on')};
const fillDlg0=fillDlg;
fillDlg=function(){const id=dlgId;if(!id)return;$('tdlg').classList.add('svc');const T2=SVC[id]||[['q','Missões']];$('tdtabs').innerHTML=T2.length>1?T2.map(([k,n])=>`<button data-tb="${k}" class="${k===dlgTab?'on':''}">${n}${k==='q'&&qReady(id)?'<i class="ndot2"></i>':''}</button>`).join(''):'';
 if(dlgTab==='q'){fillDlg0();if(TN[id].act)$('tdact').innerHTML='';return}
 const o=CS();let h='';
 if(dlgTab==='forja'){const groups={};for(const it of o.inv){if(it.c>=COLS.length-1)continue;const k=it.s+'|'+it.c;groups[k]=(groups[k]||0)+1}const G2=Object.entries(groups).filter(g=>g[1]>=3);
  h=G2.length?G2.map(([k,n])=>{const[sl,cc]=k.split('|');return`<div class="svrow"><span class="fx3">${icoH(cls,sl,38,+cc)}<em>×3</em><b class="arr">➜</b>${icoH(cls,sl,44,+cc+1)}</span><span class="svt"><b>${ITYPE[cls][sl][+cc]}</b><small style="color:${COLS[+cc+1][1]}">vira ${COLS[+cc+1][0]}</small><small>você tem ${n}</small></span><button data-sv="forge" data-k="${k}">Fundir</button></div>`}).join(''):`<p class="svnote">🔥 A fornalha está acesa, mas você não tem 3 itens iguais (mesmo tipo e mesma cor).<br>Você tem ${o.inv.length} ${o.inv.length===1?'item':'itens'} na mochila.</p>`;
  const lixo=o.inv.filter(i=>i.c===0&&!Object.values(o.eq).includes(i.u));if(lixo.length)h+=`<div class="svrow"><span class="svt"><b>Vender itens comuns</b><small>${lixo.length} não equipados</small></span><button data-sv="sell" class="alt">+${lixo.length*8} 🪙</button></div>`}
 if(dlgTab==='up'){const hz0=hearts('ferreiro');const eqs=Object.values(o.eq).map(u=>o.inv.find(i=>i.u===u)).filter(Boolean);h=eqs.length?eqs.map(it=>{const cost=upCost(it);return`<div class="svrow"><span>${icoH(cls,it.s,44,it.c)}</span><span class="svt"><b>${ITYPE[cls][it.s][it.c]} <i style="color:${COLS[it.c][1]}">+${it.p}</i></b><small>${it.p<5?`próximo: +${it.p+1}`:'nível máximo'}</small></span>${it.p<5?`<button data-sv="up" data-u="${it.u}" ${o.coins>=cost?'':'disabled'}>${cost} 🪙</button>`:''}</div>`}).join('')+(hz0?`<p class="svnote">💖 Desconto de amizade do Borin: ${hz0*6}%</p>`:''):'<p class="svnote">Você não está usando nenhum equipamento. Equipe algo primeiro.</p>'}
 if(dlgTab==='bau'){const ck=ckeys(),df=discF('mercador'),hz=hearts('mercador');h=(hz?`<p class="svnote">💖 Desconto de amizade: ${Math.round((1-df)*100)}%</p>`:'')+CHESTS.map((c,i)=>{const pr=Math.round(c[1]*df);return`<div class="svrow"><span class="chi" style="--c:${c[3]}">🧰</span><span class="svt"><b style="color:${c[3]}">${c[0]}</b><small>${c[4]}</small><small>chaves: ${ck[i]}</small></span><button data-sv="bau" data-i="${i}" ${ck[i]>0&&o.coins>=pr?'':'disabled'}>${pr} 🪙</button></div>`}).join('')+(S.mount?`<div class="svrow"><span class="chi" style="--c:#b8323a">🧞</span><span class="svt"><b>Tapete voador</b><small>${S.mountOn?'em uso':'guardado'}</small></span><button data-sv="mt" class="alt">${S.mountOn?'Descer':'Usar'}</button></div>`:`<div class="svrow"><span class="chi" style="--c:#b8323a">🧞</span><span class="svt"><b>Tapete voador</b><small>montaria: anda 70% mais rápido no reino e nas zonas</small></span><button data-sv="buymt" ${o.coins>=1500?'':'disabled'}>1500 🪙</button></div>`)}
 if(dlgTab==='tal'){const n=talPts(cls);h=`<p class="svnote">Você tem <b style="color:#ffd76b">${n} ponto${n===1?'':'s'}</b> de talento livre${n===1?'':'s'} no ${NAMES[cls]}.</p><button class="svbig" data-sv="go" data-t="tal">Abrir talentos</button>`}
 if(dlgTab==='msm')h=svcGruk(o);
 if(dlgTab==='sk')h=svcSkills();
 if(dlgTab==='sub')h=svcSub();
 if(dlgTab==='ore'){const M=matO();h=`<p class="svnote">Você tem <b style="color:#e8b04a">⛏ ${M.ore}</b> minérios e <b style="color:#5ad1ff">💎 ${M.gem}</b> cristais.</p><div class="svrow"><span class="chi" style="--c:#e8b04a">⛏</span><span class="svt"><b>Vender todo minério</b><small>8 moedas cada</small></span><button data-sv="sellore" ${M.ore?'':'disabled'}>+${M.ore*8} 🪙</button></div><div class="svrow"><span class="chi" style="--c:#5ad1ff">💎</span><span class="svt"><b>Vender cristais</b><small>40 moedas cada</small></span><button data-sv="sellgem" ${M.gem?'':'disabled'}>+${M.gem*40} 🪙</button></div>`}
 if(dlgTab==='minf'){const M=matO();h=`<p class="svnote">Minério das minas vira equipamento novo. Você tem <b style="color:#e8b04a">⛏ ${M.ore}</b> e <b style="color:#5ad1ff">💎 ${M.gem}</b>.</p><div class="svrow"><span class="chi" style="--c:#3b8cf0">⚒</span><span class="svt"><b>Forjar item raro ou melhor</b><small>10 minérios</small></span><button data-sv="forge1" ${M.ore>=10?'':'disabled'}>10 ⛏</button></div><div class="svrow"><span class="chi" style="--c:#b07cff">⚒</span><span class="svt"><b>Forjar item épico ou melhor</b><small>25 minérios e 3 cristais</small></span><button data-sv="forge2" ${M.ore>=25&&M.gem>=3?'':'disabled'}>25 ⛏ 3 💎</button></div>`}
 if(dlgTab==='pz')h='<p class="svnote">🎣 Em breve dá pra pescar aqui com o Zé. Por enquanto ele só conta histórias do lago.</p>';
 if(dlgTab==='rk')h='<p class="svnote">O quadro mostra os melhores heróis do reino.</p><button class="svbig" data-sv="go" data-t="rank">Ver ranking</button>';
 if(dlgTab==='buy'||dlgTab==='sell'||dlgTab==='casa')h=svcZara(dlgTab,o);
 $('tdq').innerHTML=h;$('tdact').innerHTML=''};
$('tdtabs').addEventListener('click',e=>{const b=e.target.closest('[data-tb]');if(!b)return;dlgTab=b.dataset.tb;fillDlg()});
$('tdq').addEventListener('click',e=>{const b=e.target.closest('[data-sv]');if(!b||b.disabled)return;const o=CS(),a=b.dataset.sv;
 if(a==='forge'){const ni=doForge(b.dataset.k);if(ni){say(['Pronto! Saiu quentinho da bigorna.','Isso sim é trabalho de ferreiro!','Ficou bonito, hein? Cuidado que corta.'][Math.random()*3|0]);tToast(`🔥 Novo: ${INAME[cls][ni.s]} ${COLS[ni.c][0]}`)}}
 if(a==='sell'){const L=o.inv.filter(i=>i.c===0&&!Object.values(o.eq).includes(i.u));o.inv=o.inv.filter(i=>!L.includes(i));o.coins+=L.length*8;say('Ferro velho também vale alguma coisa. Toma aqui.')}
 if(a==='up'){const it=o.inv.find(i=>i.u===b.dataset.u);if(it){const cost=upCost(it);if(it.p<5&&o.coins>=cost){o.coins-=cost;it.p++;say(`+${it.p}! Bati até brilhar.`)}}}
 if(a==='bau'){const i=+b.dataset.i;closeDlg();buyChest(i,Math.round(CHESTS[i][1]*discF('mercador')));return}
 if(a==='buymt'&&o.coins>=1500){o.coins-=1500;S.mount=1;S.mountOn=1;say('Esse tapete é do oriente! Voa baixinho, mas voa rápido.');tToast('🧞 Tapete voador comprado!');mountBtn()}
 if(a==='mt'){S.mountOn=S.mountOn?0:1;mountBtn()}
 if(a==='sellore'){const M=matO();o.coins+=M.ore*8;M.ore=0;say('Negócio fechado! Volta com mais.')}
 if(a==='sellgem'){const M=matO();o.coins+=M.gem*40;M.gem=0;say('Cristais lindos! Pago bem.')}
 if(a==='forge1'||a==='forge2'){const M=matO(),hi=a==='forge2';if(M.ore>=(hi?25:10)&&(!hi||M.gem>=3)){M.ore-=hi?25:10;if(hi)M.gem-=3;const it=mkItem(SLOTS[R()*3|0],hi?Math.max(2,rollCol(2)):Math.max(1,rollCol(1)));if(addItem(it)){say('Saiu da bigorna agora! Material de primeira.');tToast(`⚒ ${INAME[cls][it.s]} ${COLS[it.c][0]}`)}}}
 if(a==='subpick'){const d=SUBC[cls].find(x=>x.id===b.dataset.k);if(d&&!o.sub&&charLvl(cls)>=SUBLV){o.sub={id:d.id,st:'quest',ch:0,b:QV(subChaps(d)[0].k)};say(`O caminho do ${d.n}! São 5 capítulos. ${subChaps(d)[0].s}`);tToast('📜 '+subChaps(d)[0].t)}}
 if(a==='subok'){const d=SUBC[cls].find(x=>x.id===(o.sub||{}).id);const C=d?subChaps(d):[],cc=C[o.sub?o.sub.ch||0:0];if(d&&o.sub.st==='quest'&&cc&&QV(cc.k)-o.sub.b>=cc.n&&(o.sub.ch||0)<C.length-1){o.sub.ch=(o.sub.ch||0)+1;o.sub.b=QV(C[o.sub.ch].k);say(C[o.sub.ch].s);tToast('📜 '+C[o.sub.ch].t)}else if(d&&o.sub.st==='quest'&&cc&&QV(cc.k)-o.sub.b>=cc.n){o.sub.st='done';say(`De hoje em diante você é ${d.n}. Sua arma agora é: ${d.w}.`);zoneFade(`⚔ ${d.n} ⚔`);tToast(`Nova arma: ${d.w}`)}}
 if(a==='skbuy'){const d=skDef(b.dataset.k),so=skO();if(d&&!so.own.includes(d[0])&&o.coins>=d[5]&&charLvl(cls)>=d[6]){o.coins-=d[5];so.own.push(d[0]);const fr=so.eq.indexOf(null);if(fr>=0)so.eq[fr]=d[0];say(`${d[1]}! Use com sabedoria.`);tToast(`${d[2]} Nova habilidade: ${d[1]}`)}}
 if(a==='skeq'){const so=skO(),k2=b.dataset.k;const fr=so.eq.indexOf(null);if(fr>=0)so.eq[fr]=k2;else{so.eq[2]=so.eq[1];so.eq[1]=so.eq[0];so.eq[0]=k2}}
 if(a==='skun'){const so=skO(),i=so.eq.indexOf(b.dataset.k);if(i>=0&&so.eq.filter(Boolean).length>1)so.eq[i]=null}
 if(a==='zbuy'){const Z=zaraOffers(),x=Z.L[+b.dataset.i],pr=Math.round(RPRICE[x.it.c]*discF('mercador'));if(!x.sold&&o.coins>=pr){if(addItem(x.it)){o.coins-=pr;x.sold=1;say('Ótima escolha! Já tá na sua mochila.');tToast(`🛒 ${INAME[cls][x.it.s]} ${COLS[x.it.c][0]}`)}else say('Sua mochila tá cheia, herói!')}}
 if(a==='zsell'){const it=o.inv.find(i=>i.u===b.dataset.u);if(it&&!Object.values(o.eq).includes(it.u)){o.inv=o.inv.filter(i=>i!==it);o.coins+=sellP(it);say(['Negócio fechado!','Isso eu revendo fácil.','Pago bem por coisa boa.'][Math.random()*3|0])}}
 if(a==='furn'){const F=FURN.find(f=>f[0]===b.dataset.k),pr=Math.round(F[2]*discF('mercador'));if(F&&!hasF(F[0])&&o.coins>=pr){o.coins-=pr;S.furn=S.furn||{};S.furn[F[0]]=1;say('Vou mandar entregar na sua casa hoje mesmo!');tToast(`🏠 ${F[1]} foi pra sua casa`)}}
 if(a==='msm'){const m=b.dataset.m,mode=m.startsWith('boss')?'boss':m,bb=m==='boss5'?5:m==='boss10'?10:0;if(mode!=='inf'&&!useKey())return;closeDlg();startRun(mode,bb);return}
 if(a==='go'){closeDlg();const t2=b.dataset.t;setTab(t2==='tal'?'heroi':t2);if(t2==='tal')setH('tal');return}
 save();buildMenu();fillDlg()});
$('tdsay').onclick=()=>{if(sayDone())return;if(story){$('tdact').querySelector('[data-s]')?.click()}};
storyDlg=function(id,pages,done){$('tdlg').classList.remove('svc');const N=typeof id==='object'?id:TN[id];story={id,pages,i:0,done};dlgId=null;$('tdname').textContent=N.n;$('tdrole').textContent=N.r;dlgPortrait(N);$('tdq').innerHTML='';$('tdtabs').innerHTML='';storyPage();$('tdlg').classList.add('on')};
storyPage=function(){const s=story;say(s.pages[s.i]);$('tdact').innerHTML=`<button data-s="1">${s.i<s.pages.length-1?'Continuar ▶':'Vamos lá!'}</button><small class="tdpg">${s.pages.map((_,k)=>`<i class="${k===s.i?'on':''}"></i>`).join('')}</small>`;if(s.choices&&s.i===s.pages.length-1){$('tdact').innerHTML=s.choices.map((c,k)=>`<button data-ch="${k}" class="${k?'alt2':''}">${c[0]}</button>`).join('')}};

function giftTest(){if(S.gift1||!(S.chars||[]).length)return;for(const h of S.chars||[]){const o=CS(h.cls);const c0=cls;cls=h.cls;for(let col=0;col<5;col++)for(const sl of SLOTS){if(o.inv.length>=60)break;ILV=1+col*2;o.inv.push(mkItem(sl,col,col===4))}ILV=1;cls=c0}S.gift1=1;save()}
charsInit();try{giftTest()}catch(e){console.error(e)}if(S.lastCls&&S.chars.some(h=>h.cls===S.lastCls))cls=S.lastCls;
buildMenu();if(!S.chars.length)ccOpen('create');else ccOpen('select');

/* ---------- loop ---------- */
let last=0,asT=2;
function loop(ts){const dt=Math.min(.05,(ts-last)/1000||0);last=ts;
 try{if(st==='play'){update(dt);asT-=dt;if(asT<=0&&st==='play'){asT=2;CS().loc='run';saveRun()}}else if(st==='menu'&&cls&&S.chars&&S.chars.length&&!$('cc').classList.contains('on')){asT-=dt;if(asT<=0){asT=3;const o=CS();if(tab==='mapa'&&!ROOM&&!ZONE){o.tpos=[TP.x|0,TP.y|0]}o.loc='town';save()}}draw(ts);if(st==='menu')portraits(ts/1000);hudT-=dt;if(hudT<=0){hudT=.06;hud()}}catch(err){console.error(err)}
 requestAnimationFrame(loop)}
requestAnimationFrame(loop);
/* ===== modo online (só quando o jogo roda pelo servidor do PC) ===== */
const NET={on:false,token:null,user:null,ws:null,P:{},chat:[],party:[],clan:null,ch:'all',st:0,bub:{}};
async function netPing(){if(!/^https?:$/.test(location.protocol))return false;try{const c=new AbortController();setTimeout(()=>c.abort(),2500);const r=await fetch('/api/ping',{signal:c.signal,cache:'no-store'});const j=await r.json();if(j&&j.game==='masmorra'){if(j.ver){if(NET.ver&&j.ver!==NET.ver)netReload();NET.ver=NET.ver||j.ver}return true}return false}catch(e){return false}}
function netReload(){if(NET.rl)return;NET.rl=1;const go=()=>{try{save();netPush()}catch(e){}const t=document.createElement('div');t.className='updov';t.innerHTML='<b>✨ Versão nova do jogo!</b><span>Atualizando…</span>';document.body.appendChild(t);setTimeout(()=>location.reload(),1600)};
 if(typeof st!=='undefined'&&(st==='play'||st==='atpause')){const t=document.createElement('div');t.className='updpill';t.innerHTML='<span>✨ <b>Versão nova do jogo!</b><small>Aperte pra atualizar (ou F5). Você volta de onde parou.</small></span><button>Atualizar</button>';document.body.appendChild(t);t.querySelector('button').onclick=()=>{try{saveRun()}catch(e){}clearInterval(iv);t.remove();go()};const iv=setInterval(()=>{if(st!=='play'&&st!=='atpause'){clearInterval(iv);t.remove();go()}},1500)}else go()}
setInterval(()=>{if(NET.on)netPing()},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&NET.on)try{netPing()}catch(e){}});
async function netApi(path,method,data){let r;try{r=await fetch(path,{method:method||'GET',headers:Object.assign({'Content-Type':'application/json'},NET.token?{Authorization:'Bearer '+NET.token}:{}),body:data?JSON.stringify(data):undefined,cache:'no-store'})}catch(e){throw new Error('Sem conexão com o servidor.')}const j=await r.json().catch(()=>({erro:'Resposta inválida do servidor.'}));if(!r.ok)throw new Error(j.erro||'Erro');return j}
const netEsc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function netApply(sv){const base={coins:0,up:{vida:0,dano:0,vel:0,ima:0},mundo:1,cl:{}};S=Object.assign(base,sv||{});S.cl=S.cl||{};S.up=Object.assign({vida:0,dano:0,vel:0,ima:0},S.up||{});try{localStorage.setItem('masmorra.v1',JSON.stringify(S))}catch(e){}try{clearRun()}catch(e){}charsInit();try{giftTest()}catch(e){}if(S.lastCls&&S.chars.some(h=>h.cls===S.lastCls))cls=S.lastCls;else if(S.chars[0])cls=S.chars[0].cls;try{buildMenu()}catch(e){}if(!S.chars.length)ccOpen('create');else ccOpen('select')}
function netPush(){if(!NET.token)return;try{fetch('/api/save',{method:'PUT',keepalive:true,headers:{'Content-Type':'application/json',Authorization:'Bearer '+NET.token},body:JSON.stringify({save:S,lv:cls?charLvl(cls):1})}).catch(()=>{})}catch(e){}}
{const _s0=save;save=function(){_s0();if(NET.on&&NET.token){clearTimeout(NET.st);NET.st=setTimeout(netPush,1500)}}}
addEventListener('pagehide',()=>{if(NET.token)netPush()});
function lgShow(){$('login').classList.add('on');$('lgerr').textContent='';$('lgmig').hidden=true;$('lgform').hidden=false;setTimeout(()=>$('lgu').focus(),100)}
function lgDone(j){NET.token=j.token;NET.user=j.user;try{localStorage.setItem('masmorra.tok',j.token)}catch(e){}
 let local=null;try{local=JSON.parse(localStorage.getItem('masmorra.v1'))}catch(e){}
 if(!j.save&&local&&local.chars&&local.chars.length&&!local.acc){$('lgform').hidden=true;$('lgmig').hidden=false;$('lgmigtxt').textContent=`Achei ${local.chars.length} personagem${local.chars.length>1?'s':''} salvo${local.chars.length>1?'s':''} neste aparelho. Quer levar pra conta "${j.user}"?`;
  $('lgmy').onclick=()=>{local.acc=j.user;netApply(local);netPush();lgEnd()};$('lgmn').onclick=()=>{netApply({acc:j.user});netPush();lgEnd()};return}
 const sv=j.save||{acc:j.user};sv.acc=j.user;netApply(sv);if(!j.save)netPush();lgEnd()}
function lgEnd(){$('login').classList.remove('on');netWS();netClan();$('netbar').hidden=false}
async function lgGo(reg){const u=$('lgu').value.trim(),p=$('lgp').value;if(!u||!p){$('lgerr').textContent='Preencha usuário e senha.';return}$('lgerr').textContent=reg?'Criando conta…':'Entrando…';try{const j=await netApi(reg?'/api/register':'/api/login','POST',{user:u,pass:p});lgDone(j)}catch(e){$('lgerr').textContent=e.message}}
$('lgin').onclick=()=>lgGo(false);$('lgnew').onclick=()=>lgGo(true);$('lgp').addEventListener('keydown',e=>{if(e.key==='Enter')lgGo(false)});
window.netAfterBoot=async()=>{if(!NET.on)return;let t=null;try{t=localStorage.getItem('masmorra.tok')}catch(e){}if(t){NET.token=t;try{const j=await netApi('/api/me');lgDone({token:t,user:j.user,save:j.save});return}catch(e){NET.token=null}}lgShow()};
netPing().then(ok=>{NET.on=ok;if(ok)document.body.classList.add('online')});
/* tempo real */
function netWS(){if(!NET.token||NET.ws)return;const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws?token='+encodeURIComponent(NET.token));NET.ws=ws;
 ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(_){return}
  if(m.t==='players'){const seen={};for(const q of m.list){seen[q.u]=1;const o=NET.P[q.u]||(NET.P[q.u]={x:q.x,y:q.y,wt:0});Object.assign(o,q);if(Math.hypot(o.x-q.x,o.y-q.y)>300){o.x=q.x;o.y=q.y}}for(const k in NET.P)if(!seen[k])delete NET.P[k];$('nbOn').textContent=m.list.length;if($('socp').classList.contains('on'))socRender(true)}
  else if(m.t==='reload'){if(m.ver!==NET.ver)netReload()}else if(m.t==='chat')netChat(m);else if(m.t==='pinv')netInvite(m);else if(m.t==='party'){NET.party=m.members||[];socRender()}};
 ws.onopen=()=>{netPing()};ws.onclose=()=>{NET.ws=null;setTimeout(()=>{if(NET.token)netWS()},3000)};ws.onerror=()=>{}}
const netSend=o=>{if(NET.ws&&NET.ws.readyState===1)NET.ws.send(JSON.stringify(o))};
setInterval(()=>{if(!NET.ws||NET.ws.readyState!==1||!cls||!S.chars||!S.chars.length)return;const town=st!=='play'&&tab==='mapa'&&!ROOM&&!ZONE&&!$('cc').classList.contains('on');const h=curChar();netSend({t:'pos',x:Math.round(TP.x),y:Math.round(TP.y),dir:TP.dir|0,mv:!!(town&&TP.mv),cls,name:h?h.name:NAMES[cls],lv:charLvl(cls),where:st==='play'?'run':town?'town':'menu',w:world})},200);
function netDrawTown(O,g){if(!NET.ws)return;const now=performance.now()/1000;for(const u in NET.P){const q=NET.P[u];if(u===NET.user||q.wh!=='town'||!q.c)continue;const k=.18;q.lx=q.lx==null?q.x:q.lx+(q.x-q.lx)*k;q.ly=q.ly==null?q.y:q.ly+(q.y-q.ly)*k;const x=q.lx,y=q.ly,mv=q.m||Math.hypot(q.x-x,q.y-y)>2;
 O.push([y,()=>{tShadow(g,x,y,15,6);g.save();g.translate(x,y);const o=X;X=g;try{drawLPC(q.c,q.d|0,false,mv?1+((now*11)|0)%8:0,1)}catch(e){}X=o;g.restore();
  const inP=NET.party.includes(u),lab=(q.tag?`[${q.tag}] `:'')+q.n+' · Nv '+q.l;TOPL.push(()=>{tLabel(g,x,y-64,lab,inP?'#7dffb0':'#9ad5ff',10);const b=NET.bub[u];if(b&&performance.now()-b.t<6000){g.font='600 11px Fredoka,sans-serif';const w=Math.min(200,g.measureText(b.m).width+16);g.fillStyle='#fffbe8';g.strokeStyle='#0c0a2e';g.lineWidth=2;g.beginPath();g.roundRect?g.roundRect(x-w/2,y-104,w,24,8):g.rect(x-w/2,y-104,w,24);g.fill();g.stroke();g.fillStyle='#2a1606';g.textAlign='center';g.fillText(b.m.length>30?b.m.slice(0,29)+'…':b.m,x,y-88)}})}])}}
/* chat */
const CHN={all:'Geral',clan:'Clã',party:'Grupo',sys:'Aviso'};
function netChat(m){NET.chat.push(m);if(m.ch==='clan'&&!m.from)netClan();if(NET.chat.length>120)NET.chat.shift();if(m.user&&m.ch!=='sys')NET.bub[m.user]={m:m.msg,t:performance.now()};chatRender();feedRender()}
function chatRender(){const el=$('chlog');if(!el)return;const L=NET.chat.filter(m=>m.ch===NET.ch||m.ch==='sys');el.innerHTML=L.slice(-60).map(m=>m.ch==='sys'?`<div class="cm sys">${netEsc(m.msg)}</div>`:`<div class="cm ${m.ch}">${m.from?`<b>${netEsc(m.from)}:</b> `:''}${netEsc(m.msg)}</div>`).join('')||'<div class="cm sys">Ninguém falou nada ainda.</div>';el.scrollTop=1e9;document.querySelectorAll('#chatp [data-ch]').forEach(b=>b.classList.toggle('sel',b.dataset.ch===NET.ch))}
function feedRender(){const el=$('chfeed');if(!el)return;const now=Date.now();const L=NET.chat.filter(m=>now-(m.ts||now)<9000).slice(-3);el.innerHTML=L.map(m=>`<div class="cm ${m.ch}">${m.ch==='sys'||!m.from?'':`<b>${netEsc(m.from)}:</b> `}${netEsc(m.msg)}</div>`).join('')}
setInterval(feedRender,1500);
function chatSend(){const i=$('chin'),v=i.value.trim();if(!v)return;netSend({t:'chat',ch:NET.ch,msg:v});i.value=''}
$('chsend').onclick=chatSend;$('chin').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')chatSend()});
document.querySelectorAll('#chatp [data-ch]').forEach(b=>b.onclick=()=>{NET.ch=b.dataset.ch;chatRender()});
$('nbChat').onclick=e=>{e.stopPropagation();$('socp').classList.remove('on');$('chatp').classList.toggle('on');chatRender();if($('chatp').classList.contains('on'))setTimeout(()=>$('chin').focus(),50)};
$('chx').onclick=()=>$('chatp').classList.remove('on');
/* grupo, clã e quem está online */
function netInvite(m){const t=$('pinv');t.hidden=false;$('pinvtxt').textContent=`${m.name} te chamou pro grupo!`;$('pinvy').onclick=()=>{netSend({t:'pacc',from:m.from});t.hidden=true};$('pinvn').onclick=()=>{t.hidden=true};clearTimeout(NET.pt);NET.pt=setTimeout(()=>t.hidden=true,20000)}
async function netClan(){try{const j=await netApi('/api/clan/list');NET.clan=j.mine;NET.clans=j.clans}catch(e){}socRender()}
const WHERE=q=>q.wh==='run'?`no Mundo ${q.w||1}`:q.wh==='town'?'no reino':'no menu';
function socRender(soft){const el=$('socbody');if(!el||!$('socp').classList.contains('on'))return;if(soft&&document.activeElement&&el.contains(document.activeElement))return;const me=NET.user,L=Object.values(NET.P).sort((a,b)=>(a.u===me)-(b.u===me)||a.n.localeCompare(b.n));
 let h=`<h4>🛡 Grupo ${NET.party.length?`<small>(${NET.party.length}/4 · +10% de XP)</small>`:''}</h4>`;
 h+=NET.party.length?NET.party.map(n=>{const q=NET.P[n];return`<div class="sr"><span><b>${netEsc(q?q.n:n)}</b>${n===NET.party[0]?' 👑':''}<small>${q?NAMES[q.c]+' · Nv '+q.l+' · '+WHERE(q):'offline'}</small></span></div>`}).join('')+`<button class="alt sm" id="soPl">Sair do grupo</button>`:`<p class="sh">Convide alguém da lista abaixo. Em grupo, todo mundo ganha +10% de XP.</p>`;
 h+=`<h4>🟢 Online agora <small>(${L.length})</small></h4>`+L.map(q=>`<div class="sr"><span><b>${netEsc((q.tag?`[${q.tag}] `:'')+q.n)}</b>${q.u===me?' (você)':''}<small>${q.c?NAMES[q.c]+' · Nv '+q.l+' · ':''}${WHERE(q)}</small></span>${q.u!==me&&!NET.party.includes(q.u)?`<button class="sm" data-inv="${netEsc(q.u)}">Convidar</button>`:''}</div>`).join('');
 const C=NET.clan;h+=`<h4>⚜ Clã</h4>`;
 if(C){h+=`<div class="clanbox"><b>[${netEsc(C.tag)}] ${netEsc(C.name)}</b><small>Líder: ${netEsc(C.owner)} · ${C.members.length} membro${C.members.length>1?'s':''}</small><div class="cml">${C.members.map(m=>`<span class="${NET.P[m]?'on':''}">${netEsc(m)}</span>`).join('')}</div><button class="alt sm" id="soCl">Sair do clã</button></div>`}
 else{h+=`<div class="clanbox"><p class="sh">Crie um clã ou entre num que já existe.</p><div class="cf"><input id="soCn" maxlength="20" placeholder="Nome do clã"><input id="soCt" maxlength="4" placeholder="Sigla"><button class="sm" id="soCc">Criar</button></div><div id="soCe" class="err"></div>${(NET.clans||[]).map(c=>`<div class="sr"><span><b>[${netEsc(c.tag)}] ${netEsc(c.name)}</b><small>${c.n} membro${c.n>1?'s':''} · líder ${netEsc(c.owner)}</small></span><button class="sm" data-join="${netEsc(c.name)}">Entrar</button></div>`).join('')}</div>`}
 h+=`<div class="soacc">Conta: <b>${netEsc(me)}</b> <button class="alt sm" id="soOut">Sair da conta</button></div>`;el.innerHTML=h;
 el.querySelectorAll('[data-inv]').forEach(b=>b.onclick=()=>{netSend({t:'pinv',to:b.dataset.inv});b.disabled=true;b.textContent='Enviado'});
 el.querySelectorAll('[data-join]').forEach(b=>b.onclick=async()=>{try{const j=await netApi('/api/clan/join','POST',{name:b.dataset.join});NET.clan=j.mine;socRender()}catch(e){$('soCe').textContent=e.message}});
 const q=id=>el.querySelector('#'+id);if(q('soPl'))q('soPl').onclick=()=>netSend({t:'pleave'});
 if(q('soCl'))q('soCl').onclick=async()=>{await netApi('/api/clan/leave','POST').catch(()=>{});netClan()};
 if(q('soCc'))q('soCc').onclick=async()=>{try{const j=await netApi('/api/clan/create','POST',{name:q('soCn').value,tag:q('soCt').value});NET.clan=j.mine;socRender()}catch(e){q('soCe').textContent=e.message}};
 q('soOut').onclick=async()=>{netPush();await netApi('/api/logout','POST').catch(()=>{});try{localStorage.removeItem('masmorra.tok')}catch(e){}location.reload()}}
$('nbSoc').onclick=e=>{e.stopPropagation();$('chatp').classList.remove('on');const o=$('socp').classList.toggle('on');if(o){netClan()}};
$('socx').onclick=()=>$('socp').classList.remove('on');
setInterval(()=>{const show=NET.token&&st!=='play'&&tab==='mapa'&&!$('cc').classList.contains('on');$('netbar').hidden=!show;$('chfeed').hidden=!show},500);

/* ===== tela de abertura ===== */
(function(){const bt=$('boot');if(!bt)return;const cv=$('bootcv'),g=cv.getContext('2d');let W=0,H=0,D=1,t0=performance.now(),run=true,ready=false;
 const rs=()=>{D=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;cv.style.width=W+'px';cv.style.height=H+'px'};rs();addEventListener('resize',rs);
 const rnd=rng(777),ST=[];for(let i=0;i<170;i++)ST.push([rnd(),rnd()*.62,rnd()*1.6+.4,rnd()*6]);
 const EM=[];for(let i=0;i<60;i++)EM.push([rnd(),rnd(),rnd()*.6+.2,rnd()*6,rnd()<.5]);
 const mtn=(seed,base,amp,n)=>{const r=rng(seed),P=[];for(let i=0;i<=n;i++)P.push([i/n,base-amp*(.4+r()*.6)*(i%2?1:.55)]);return P};
 const M1=mtn(11,.6,.2,12),M2=mtn(23,.66,.14,16),M3=mtn(37,.72,.09,22);
 function draw(now){if(!run)return;const T2=(now-t0)/1000;g.setTransform(D,0,0,D,0,0);
  // céu
  let gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#07041e');gr.addColorStop(.45,'#22125e');gr.addColorStop(.72,'#6a2a78');gr.addColorStop(1,'#1a0c2a');g.fillStyle=gr;g.fillRect(0,0,W,H);
  for(const s of ST){const a=.35+.65*Math.abs(Math.sin(T2*1.3+s[3]));g.globalAlpha=a;g.fillStyle='#fff';g.fillRect(s[0]*W,s[1]*H,s[2],s[2])}g.globalAlpha=1;
  // lua
  const mx=W*.82,my=H*.3,mr=Math.min(W,H)*.09;gr=g.createRadialGradient(mx,my,mr*.5,mx,my,mr*4);gr.addColorStop(0,'rgba(255,240,200,.35)');gr.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=gr;g.fillRect(mx-mr*4,my-mr*4,mr*8,mr*8);g.fillStyle='#fff3d6';g.beginPath();g.arc(mx,my,mr,0,TAU);g.fill();g.fillStyle='rgba(200,180,150,.35)';for(const[a,b,c]of[[-.3,-.2,.22],[.25,.1,.16],[-.05,.35,.12],[.35,-.35,.1]]){g.beginPath();g.arc(mx+a*mr,my+b*mr,c*mr,0,TAU);g.fill()}
  // nuvens finas
  g.fillStyle='rgba(180,140,220,.12)';for(let i=0;i<4;i++){const x=((T2*8*(i+1)+i*300)%(W+400))-200,y=H*(.12+i*.07);g.beginPath();g.ellipse(x,y,160,10,0,0,TAU);g.fill()}
  // montanhas
  const mt=(P,c,dx)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,H);for(const q of P)g.lineTo(q[0]*W+dx,q[1]*H);g.lineTo(W,H);g.fill()};mt(M1,'#1c0f48',Math.sin(T2*.1)*6);mt(M2,'#140a38',0);
  // castelo
  const cx=W/2,cb=H*.64,S2=Math.min(W/5.1,H/9.2);g.save();g.translate(cx,cb);g.scale(S2,S2);g.fillStyle='#0d0826';
  const tower=(x,w,h,roof)=>{g.fillRect(x-w/2,-h,w,h);for(let k=0;k<3;k++)g.fillRect(x-w/2+k*w/2.5,-h-.12,w/5,.12);if(roof){g.beginPath();g.moveTo(x-w/2-.06,-h);g.lineTo(x,-h-roof);g.lineTo(x+w/2+.06,-h);g.fill()}};
  g.fillRect(-2.2,-1.1,4.4,1.1);for(let k=-2.2;k<2.2;k+=.3)g.fillRect(k,-1.22,.16,.14);tower(-2.2,.6,1.9,.8);tower(2.2,.6,1.9,.8);tower(-1.1,.5,1.6,.6);tower(1.1,.5,1.6,.6);tower(0,.9,2.5,1.1);
  for(const[x,y,w,h,f]of[[0,-1.9,.16,.28,1],[-.2,-1.4,.1,.2,2],[.2,-1.4,.1,.2,3],[-2.2,-1.5,.1,.2,4],[2.2,-1.5,.1,.2,5],[-1.1,-1.2,.1,.18,6],[1.1,-1.2,.1,.18,7],[-1.6,-.7,.1,.16,8],[1.6,-.7,.1,.16,9]]){const fl=.75+.25*Math.sin(T2*7+f*2.3);g.fillStyle=`rgba(255,200,90,${fl})`;g.fillRect(x-w/2,y,w,h)}
  g.fillStyle='rgba(120,90,200,.10)';for(let yy=-2.4;yy<0;yy+=.16)g.fillRect(-2.5,yy,5,.02);g.fillStyle='rgba(255,220,160,.10)';g.fillRect(.3,-2.5,.15,2.5);g.fillRect(2.35,-1.9,.12,1.9);g.fillRect(1.25,-1.6,.1,1.6);
  g.save();g.globalCompositeOperation='lighter';for(const[x,y]of[[0,-1.76],[-.2,-1.3],[.2,-1.3],[-2.2,-1.4],[2.2,-1.4],[-1.1,-1.11],[1.1,-1.11]]){const gw=g.createRadialGradient(x,y,0,x,y,.45);gw.addColorStop(0,'rgba(255,190,90,.35)');gw.addColorStop(1,'rgba(255,190,90,0)');g.fillStyle=gw;g.fillRect(x-.45,y-.45,.9,.9)}g.restore();
  g.fillStyle='#0d0826';g.beginPath();g.arc(0,-.02,.28,Math.PI,0);g.fill();g.fillStyle='rgba(255,170,70,.55)';g.beginPath();g.arc(0,-.02,.2,Math.PI,0);g.fill();
  for(const sd of[-1,1]){const x=sd*2.2,y=-2.7,w=Math.sin(T2*3+sd);g.strokeStyle='#0d0826';g.lineWidth=.03;g.beginPath();g.moveTo(x,y);g.lineTo(x,y-.4);g.stroke();g.fillStyle='#a8202a';g.beginPath();g.moveTo(x,y-.4);g.quadraticCurveTo(x+.15,y-.36+w*.03,x+.3,y-.33);g.lineTo(x,y-.25);g.fill()}
  g.restore();
  for(let i=0;i<3;i++){const fy=H*(.56+i*.07),fx=Math.sin(T2*.15+i)*40;const fg=g.createLinearGradient(0,fy-30,0,fy+30);fg.addColorStop(0,'rgba(150,110,230,0)');fg.addColorStop(.5,`rgba(150,110,230,${.16-i*.03})`);fg.addColorStop(1,'rgba(150,110,230,0)');g.fillStyle=fg;g.fillRect(fx-60,fy-30,W+120,60)}
  mt(M3,'#0b0620',0);
  {const pine=(x,y,h)=>{g.fillStyle='#07041a';for(let k=0;k<4;k++){const w=h*(.5-k*.08),yy=y-k*h*.22;g.beginPath();g.moveTo(x-w/2,yy);g.lineTo(x,yy-h*.42);g.lineTo(x+w/2,yy);g.fill()}g.fillRect(x-h*.03,y,h*.06,h*.12)};const r2=rng(91);for(let i=0;i<9;i++){const side=i%2?1:-1,x=W/2+side*(W*.3+r2()*W*.25),y=H*(.78+r2()*.08),h=H*(.12+r2()*.08);pine(x,y,h)}}
  {const gx=W/2;g.fillStyle='rgba(200,170,255,.10)';g.beginPath();g.moveTo(gx-W*.03,H*.64);g.lineTo(gx+W*.03,H*.64);g.lineTo(gx+W*.16,H*.84);g.lineTo(gx-W*.16,H*.84);g.fill()}
  // portal
  const px=W/2,py=H*.83,pr=Math.min(W*.13,H*.09);g.save();g.globalCompositeOperation='lighter';gr=g.createRadialGradient(px,py-pr,0,px,py-pr,pr*3);gr.addColorStop(0,'rgba(190,140,255,.55)');gr.addColorStop(1,'rgba(120,60,255,0)');g.fillStyle=gr;g.fillRect(px-pr*3,py-pr*4,pr*6,pr*6);
  for(let i=0;i<9;i++){const a=-Math.PI/2+(i-4)*.16+Math.sin(T2*.6+i)*.03;g.strokeStyle=`rgba(200,170,255,${.07+.04*Math.sin(T2*2+i)})`;g.lineWidth=pr*.35;g.beginPath();g.moveTo(px,py-pr);g.lineTo(px+Math.cos(a)*H,py-pr+Math.sin(a)*H);g.stroke()}g.restore();
  g.save();g.translate(px,py-pr*.95);g.fillStyle='#1a1236';g.beginPath();g.ellipse(0,0,pr*.82,pr*1.12,0,0,TAU);g.fill();g.beginPath();g.ellipse(0,0,pr*.62,pr*.92,0,0,TAU);g.clip();gr=g.createRadialGradient(0,0,2,0,0,pr);gr.addColorStop(0,'#ffffff');gr.addColorStop(.3,'#c9a7ff');gr.addColorStop(.7,'#6a3ad8');gr.addColorStop(1,'#1a0c50');g.fillStyle=gr;g.fillRect(-pr,-pr*1.2,pr*2,pr*2.4);g.globalCompositeOperation='lighter';g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=2;for(let k=0;k<6;k++){g.beginPath();g.ellipse(0,0,pr*.1*(k+1),pr*.16*(k+1),0,T2*2+k,T2*2+k+3.6);g.stroke()}g.restore();
  for(let k=0;k<7;k++){const a=-Math.PI*.95+k/6*Math.PI*.9,bx=px+Math.cos(a)*pr*.98,by=py-pr*.95+Math.sin(a)*pr*1.28;g.fillStyle='#4a3a6a';g.beginPath();g.moveTo(bx,by-pr*.12);g.lineTo(bx+pr*.08,by);g.lineTo(bx,by+pr*.12);g.lineTo(bx-pr*.08,by);g.fill();g.fillStyle=`rgba(201,167,255,${.6+.4*Math.sin(T2*3+k)})`;g.fillRect(bx-1.5,by-pr*.05,3,pr*.1)}
  // chão
  gr=g.createLinearGradient(0,H*.8,0,H);gr.addColorStop(0,'#120a24');gr.addColorStop(1,'#06030e');g.fillStyle=gr;g.beginPath();g.moveTo(0,H);g.lineTo(0,H*.84);g.quadraticCurveTo(W/2,H*.78,W,H*.84);g.lineTo(W,H);g.fill();
  for(const sd of[-1,1]){const tx=px+sd*pr*2.3,ty=H*.86;g.fillStyle='#120a20';g.fillRect(tx-3,ty-pr*.9,6,pr*.9);g.fillStyle='#3a2a1a';g.fillRect(tx-6,ty-pr*.95,12,6);const fl=Math.sin(T2*12+sd)*2;g.save();g.globalCompositeOperation='lighter';const tg=g.createRadialGradient(tx,ty-pr*1.05,0,tx,ty-pr*1.05,pr*1.1);tg.addColorStop(0,'rgba(255,170,70,.55)');tg.addColorStop(1,'rgba(255,120,40,0)');g.fillStyle=tg;g.fillRect(tx-pr*1.1,ty-pr*2.2,pr*2.2,pr*2.2);g.fillStyle='#ffb347';g.beginPath();g.ellipse(tx,ty-pr*1.02,5,10+fl,0,0,TAU);g.fill();g.fillStyle='#fff3c0';g.beginPath();g.ellipse(tx,ty-pr*.99,2.5,5+fl*.5,0,0,TAU);g.fill();g.restore()}
  // heróis de costas olhando o portal
  if(typeof lpcReady!=='undefined'&&lpcReady){const hs=Math.max(1.6,Math.min(3,H/300)),ox=X;X=g;const HC=[['guerreiro',-1],['mago',0],['arqueiro',1]];for(const[c,i]of HC){const hx=px+i*pr*1.25,hy=H*.9-(i?0:pr*.1);g.save();g.translate(hx,hy);g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.ellipse(0,0,14*hs,4*hs,0,0,TAU);g.fill();try{if(!drawHero(c,0,false,0,hs))drawLPC(c,0,false,0,hs)}catch(e){}g.restore()}X=ox}
  // brasas e vaga-lumes
  g.save();g.globalCompositeOperation='lighter';for(const e of EM){const y=(e[1]-T2*e[2]*.08)%1,yy=(y<0?y+1:y)*H,xx=e[0]*W+Math.sin(T2+e[3])*14;g.fillStyle=e[4]?`rgba(255,170,80,${.5+.5*Math.sin(T2*4+e[3])})`:`rgba(190,160,255,${.5+.5*Math.sin(T2*3+e[3])})`;g.beginPath();g.arc(xx,yy,e[4]?1.6:2.2,0,TAU);g.fill()}g.restore();
  // vinheta
  gr=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.75);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=gr;g.fillRect(0,0,W,H);
  // progresso
  const tot=window.__ldT||1,got=Math.min(tot,Object.keys(LI).length),pc=lpcReady?1:got/tot;$('bootfill').style.width=Math.round(pc*100)+'%';
  if(!$('bootfill'))return;if(!ready){$('boottxt').textContent=pc<1?`Carregando o reino… ${Math.round(pc*100)}%`:'Pronto!';if(pc>=1&&T2>1.2){ready=true;bt.classList.add('ready')}}
  requestAnimationFrame(draw)}
 requestAnimationFrame(draw);
 const go=()=>{if(!ready)return;bt.classList.add('out');setTimeout(()=>{run=false;bt.remove()},650);try{window.netAfterBoot&&window.netAfterBoot()}catch(e){}};
 bt.addEventListener('pointerup',go);addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')go()},{once:false});
})();

}
}
