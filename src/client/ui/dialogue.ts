/** NPC dialogue system: story pages, branching choices, service tabs and animated stage figure. */


import type { EquipSlot } from '@shared/types';
import { CLASS_NAMES } from '../data/classes';
import { RARITY_TIERS, itemIconHtml, CLASS_ITEM_NAMES, type ItemRecord } from '../data/items';
import type { DialogueSpeaker } from '../game/legacy-types';
import { DIALOGUE_THEMES, NPC_SERVICE_TABS } from '../data/npcs';
import { CHEST_TIERS, DAILY_QUESTS } from '../data/progression';
import { WORLD_THEMES } from '../data/story';
import { getChestKeys, getClassSave, getCraftingMaterials } from '../game/character-save';
import { currentNpcQuest, dailyQuestProgress, getDailyQuestState, hasQuestReady } from '../game/npc-quests';
import { formatHearts, reputationDiscountFactor, reputationHearts } from '../game/reputation';
import { session } from '../game/session';
import { unspentTalentPoints } from '../game/talents';
import { loadedImages } from '../render/sprites';
import { hubLocation } from '../world/hub-location';
import { TOWN_NPCS } from '../world/town-npcs';
import { showDialoguePortrait, showStoryPage, typeDialogueLine } from './dialogue-box';
import { dialogueState } from './dialogue-state';
import { getElement, requireElement } from './dom';
import { itemUpgradeCost } from './equipment-panel';
import { dungeonMasterHtml, skillTrainerHtml } from './npc-services';
import { questRowHtml } from './quest-cards';
import { subclassTrainerHtml } from './subclass-trainer';
import { zaraShopHtml } from './zara-shop';
import { TAU } from '@shared/math';

export function openNpcDialogue(id: string, tb?: string){const N=TOWN_NPCS[id];dialogueState.npcId=id;dialogueState.story=null;dialogueState.tab=tb||((NPC_SERVICE_TABS[id]||[['q']])[0][0]);if(id==='zona'&&hubLocation.zone&&hubLocation.zone.gate&&N.hi1){typeDialogueLine(N.hi1[(Math.random()*N.hi1.length)|0]);requireElement('tdname').textContent=N.n;requireElement('tdrole').innerHTML=N.r;showDialoguePortrait(N);renderNpcDialogue();requireElement('tdlg').classList.add('on');return}requireElement('tdname').textContent=N.n;requireElement('tdrole').innerHTML=`${N.r} <span class="hrt">${formatHearts(reputationHearts(id))}</span>`;showDialoguePortrait(N);typeDialogueLine(N.hi[(Math.random()*N.hi.length)|0]);renderNpcDialogue();requireElement('tdlg').classList.add('on')}

export function renderNpcDialogue(){const id=dialogueState.npcId;if(!id)return;requireElement('tdlg').classList.add('svc');const T2=NPC_SERVICE_TABS[id]||[['q','Missões']];requireElement('tdtabs').innerHTML=T2.length>1?T2.map(([k,n])=>`<button data-tb="${k}" class="${k===dialogueState.tab?'on':''}">${n}${k==='q'&&hasQuestReady(id)?'<i class="ndot2"></i>':''}</button>`).join(''):'';
 if(dialogueState.tab==='q'){renderNpcQuestTab();if(TOWN_NPCS[id].act)requireElement('tdact').innerHTML='';return}
 const o=getClassSave();let h='';
 if(dialogueState.tab==='forja'){const groups: Record<string, number>={};for(const it of o.inv as ItemRecord[]){if(it.c>=RARITY_TIERS.length-1)continue;const k=it.s+'|'+it.c;groups[k]=(groups[k]||0)+1}const G2=Object.entries(groups).filter(g=>g[1]>=3);
  h=G2.length?G2.map(([k,n])=>{const[slRaw,cc]=k.split('|'),sl=slRaw as EquipSlot;return`<div class="svrow"><span class="fx3">${itemIconHtml(session.heroClass,sl,38,+cc)}<em>×3</em><b class="arr">➜</b>${itemIconHtml(session.heroClass,sl,44,+cc+1)}</span><span class="svt"><b>${CLASS_ITEM_NAMES[session.heroClass][sl][+cc]}</b><small style="color:${RARITY_TIERS[+cc+1][1]}">vira ${RARITY_TIERS[+cc+1][0]}</small><small>você tem ${n}</small></span><button data-sv="forge" data-k="${k}">Fundir</button></div>`}).join(''):`<p class="svnote">🔥 A fornalha está acesa, mas você não tem 3 itens iguais (mesmo tipo e mesma cor).<br>Você tem ${o.inv.length} ${o.inv.length===1?'item':'itens'} na mochila.</p>`;
  const lixo=(o.inv as ItemRecord[]).filter(i=>i.c===0&&!Object.values(o.eq).includes(i.u));if(lixo.length)h+=`<div class="svrow"><span class="svt"><b>Vender itens comuns</b><small>${lixo.length} não equipados</small></span><button data-sv="sell" class="alt">+${lixo.length*8} 🪙</button></div>`}
 if(dialogueState.tab==='up'){const hz0=reputationHearts('ferreiro');const eqs=(Object.values(o.eq) as (string|null)[]).map(u=>(o.inv as ItemRecord[]).find(i=>i.u===u)).filter((it): it is ItemRecord => Boolean(it));h=eqs.length?eqs.map(it=>{const cost=itemUpgradeCost(it);return`<div class="svrow"><span>${itemIconHtml(session.heroClass,it.s,44,it.c)}</span><span class="svt"><b>${CLASS_ITEM_NAMES[session.heroClass][it.s][it.c]} <i style="color:${RARITY_TIERS[it.c][1]}">+${it.p}</i></b><small>${it.p<5?`próximo: +${it.p+1}`:'nível máximo'}</small></span>${it.p<5?`<button data-sv="up" data-u="${it.u}" ${o.coins>=cost?'':'disabled'}>${cost} 🪙</button>`:''}</div>`}).join('')+(hz0?`<p class="svnote">💖 Desconto de amizade do Borin: ${hz0*6}%</p>`:''):'<p class="svnote">Você não está usando nenhum equipamento. Equipe algo primeiro.</p>'}
 if(dialogueState.tab==='bau'){const ck=getChestKeys(),df=reputationDiscountFactor('mercador'),hz=reputationHearts('mercador');h=(hz?`<p class="svnote">💖 Desconto de amizade: ${Math.round((1-df)*100)}%</p>`:'')+CHEST_TIERS.map((c,i)=>{const pr=Math.round(c[1]*df);return`<div class="svrow"><span class="chi" style="--c:${c[3]}">🧰</span><span class="svt"><b style="color:${c[3]}">${c[0]}</b><small>${c[4]}</small><small>chaves: ${ck[i]}</small></span><button data-sv="bau" data-i="${i}" ${ck[i]>0&&o.coins>=pr?'':'disabled'}>${pr} 🪙</button></div>`}).join('')+(session.save.mount?`<div class="svrow"><span class="chi" style="--c:#b8323a">🧞</span><span class="svt"><b>Tapete voador</b><small>${session.save.mountOn?'em uso':'guardado'}</small></span><button data-sv="mt" class="alt">${session.save.mountOn?'Descer':'Usar'}</button></div>`:`<div class="svrow"><span class="chi" style="--c:#b8323a">🧞</span><span class="svt"><b>Tapete voador</b><small>montaria: anda 70% mais rápido no reino e nas zonas</small></span><button data-sv="buymt" ${o.coins>=1500?'':'disabled'}>1500 🪙</button></div>`)}
 if(dialogueState.tab==='tal'){const n=unspentTalentPoints(session.heroClass);h=`<p class="svnote">Você tem <b style="color:#ffd76b">${n} ponto${n===1?'':'s'}</b> de talento livre${n===1?'':'s'} no ${CLASS_NAMES[session.heroClass]}.</p><button class="svbig" data-sv="go" data-t="tal">Abrir talentos</button>`}
 if(dialogueState.tab==='msm')h=dungeonMasterHtml();
 if(dialogueState.tab==='sk')h=skillTrainerHtml();
 if(dialogueState.tab==='sub')h=subclassTrainerHtml();
 if(dialogueState.tab==='ore'){const M=getCraftingMaterials();h=`<p class="svnote">Você tem <b style="color:#e8b04a">⛏ ${M.ore}</b> minérios e <b style="color:#5ad1ff">💎 ${M.gem}</b> cristais.</p><div class="svrow"><span class="chi" style="--c:#e8b04a">⛏</span><span class="svt"><b>Vender todo minério</b><small>8 moedas cada</small></span><button data-sv="sellore" ${M.ore?'':'disabled'}>+${M.ore*8} 🪙</button></div><div class="svrow"><span class="chi" style="--c:#5ad1ff">💎</span><span class="svt"><b>Vender cristais</b><small>40 moedas cada</small></span><button data-sv="sellgem" ${M.gem?'':'disabled'}>+${M.gem*40} 🪙</button></div>`}
 if(dialogueState.tab==='minf'){const M=getCraftingMaterials();h=`<p class="svnote">Minério das minas vira equipamento novo. Você tem <b style="color:#e8b04a">⛏ ${M.ore}</b> e <b style="color:#5ad1ff">💎 ${M.gem}</b>.</p><div class="svrow"><span class="chi" style="--c:#3b8cf0">⚒</span><span class="svt"><b>Forjar item raro ou melhor</b><small>10 minérios</small></span><button data-sv="forge1" ${M.ore>=10?'':'disabled'}>10 ⛏</button></div><div class="svrow"><span class="chi" style="--c:#b07cff">⚒</span><span class="svt"><b>Forjar item épico ou melhor</b><small>25 minérios e 3 cristais</small></span><button data-sv="forge2" ${M.ore>=25&&M.gem>=3?'':'disabled'}>25 ⛏ 3 💎</button></div>`}
 if(dialogueState.tab==='pz')h='<p class="svnote">🎣 Em breve dá pra pescar aqui com o Zé. Por enquanto ele só conta histórias do lago.</p>';
 if(dialogueState.tab==='rk')h='<p class="svnote">O quadro mostra os melhores heróis do reino.</p><button class="svbig" data-sv="go" data-t="rank">Ver ranking</button>';
 if(dialogueState.tab==='buy'||dialogueState.tab==='sell'||dialogueState.tab==='casa')h=zaraShopHtml(dialogueState.tab,o);
 requireElement('tdq').innerHTML=h;requireElement('tdact').innerHTML=''}

export function openChoiceDialogue(N: string | DialogueSpeaker, pages: string[], choices: [string, () => void][]){openStoryDialogue(N,pages,null);dialogueState.story!.choices=choices;showStoryPage()}

export function openSimpleStoryDialogue(N: string | DialogueSpeaker, pages: string[]){openStoryDialogue(N,pages,null)}

export function showLockedWorldDialogue(w: number){openStoryDialogue({n:`Mundo ${w}`,r:WORLD_THEMES[w][0],spr:'npc_kiro'},[`Esse portal pro ${WORLD_THEMES[w][0]} ainda está selado.`,`Pra abrir, derrote o chefe do Mundo ${w-1} no covil do mundo aberto. Os monstros daqui são bem mais fortes.`],null)}

export function openStoryDialogue(id: string | DialogueSpeaker, pages: string[], done?: (() => void) | null){requireElement('tdlg').classList.remove('svc');const N=typeof id==='object'?id:TOWN_NPCS[id];dialogueState.story={id,pages,i:0,done:done||null};dialogueState.npcId=null;requireElement('tdname').textContent=N.n;requireElement('tdrole').textContent=N.r;showDialoguePortrait(N);requireElement('tdq').innerHTML='';requireElement('tdtabs').innerHTML='';showStoryPage();requireElement('tdlg').classList.add('on')}

export function drawDialogueStage(_t?: number){if(!dialogueState.npc||!requireElement('tdlg').classList.contains('on'))return;const c=getElement<HTMLCanvasElement>('tdstage');if(!c)return;{const L=requireElement('tdlg'),bx=L.querySelector<HTMLElement>('.tdbox')!,hh=Math.max(120,L.clientHeight-bx.offsetHeight+28);if(Math.abs(c.clientHeight-hh)>2)c.style.height=hh+'px'}const dpr=Math.min(2,devicePixelRatio||1),W2=Math.round(c.clientWidth*dpr),H2=Math.round(c.clientHeight*dpr);if(!W2)return;if(c.width!==W2||c.height!==H2){c.width=W2;c.height=H2}
 const g=c.getContext('2d')!;g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;const themeKey=dialogueState.npcId||Object.keys(TOWN_NPCS).find(k=>TOWN_NPCS[k]===dialogueState.npc)||'';const th=DIALOGUE_THEMES[themeKey]||(dialogueState.npc.spr==='npc_kiro'?DIALOGUE_THEMES.kiro:DIALOGUE_THEMES._),now=performance.now()/1000,k=Math.min(1,(now-dialogueState.stage.t0)/.4),ease=1-Math.pow(1-k,3);
 const bg=g.createLinearGradient(0,0,0,H2);bg.addColorStop(0,th[0]);bg.addColorStop(1,th[1]);g.fillStyle=bg;g.fillRect(0,0,W2,H2);
 // raios de luz
 g.save();g.globalCompositeOperation='lighter';g.translate(W2*.3,H2*.35);g.rotate(now*.12);for(let i=0;i<10;i++){g.rotate(TAU/10);g.fillStyle=`rgba(${th[2]},.06)`;g.beginPath();g.moveTo(0,0);g.lineTo(W2,-W2*.12);g.lineTo(W2,W2*.12);g.fill()}g.restore();
 // brilho atrás
 const gl=g.createRadialGradient(W2*.3,H2*.45,10,W2*.3,H2*.45,H2*.7);gl.addColorStop(0,`rgba(${th[2]},.55)`);gl.addColorStop(1,`rgba(${th[2]},0)`);g.fillStyle=gl;g.fillRect(0,0,W2,H2);
 // partículas
 if(dialogueState.stage.P.length<40&&Math.random()<.5)dialogueState.stage.P.push({x:Math.random()*W2,y:H2+10,v:30+Math.random()*60,s:2+Math.random()*4,a:Math.random()*6,l:1});
 g.save();g.globalCompositeOperation='lighter';for(const q of dialogueState.stage.P){q.y-=q.v*dpr/60;q.a+=.05;q.x+=Math.sin(q.a)*dpr;const al=Math.max(0,Math.min(1,q.y/H2));if(th[3]==='coin'){g.fillStyle=`rgba(255,215,107,${al})`;g.fillRect(q.x,q.y,q.s*dpr,q.s*dpr*Math.abs(Math.cos(q.a)))}else if(th[3]==='rune'){g.fillStyle=`rgba(${th[2]},${al})`;g.fillRect(q.x,q.y,q.s*dpr,q.s*dpr);g.fillRect(q.x-q.s*dpr,q.y+q.s*dpr/2-1,q.s*dpr*3,2)}else if(th[3]==='leaf'){g.fillStyle=`rgba(${th[2]},${al*.8})`;g.beginPath();g.ellipse(q.x,q.y,q.s*dpr,q.s*dpr*.5,q.a,0,TAU);g.fill()}else{g.fillStyle=`rgba(${th[2]},${al})`;g.beginPath();g.arc(q.x,q.y,q.s*dpr*.6,0,TAU);g.fill()}}dialogueState.stage.P=dialogueState.stage.P.filter(q=>q.y>-20);g.restore();
 // chão
 g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.ellipse(W2*.3,H2-44*dpr,Math.min(H2*.92,230*dpr)/64*20,Math.min(H2*.92,230*dpr)/64*4,0,0,TAU);g.fill();
 // NPC grande
 const im=loadedImages[dialogueState.npc.spr+'_walk'];if(im){const svc=requireElement('tdlg').classList.contains('svc'),s=Math.min(H2*(svc?.74:.72),W2*(svc?.8:1.05),(svc?300:560)*dpr)/64,br=1+Math.sin(now*2.4)*.012,x=W2*(svc?.3:.5)-32*s+(ease-1)*W2*.5,y=H2-46*dpr-62*s*br;g.save();g.globalAlpha=ease;g.translate(x+32*s,y+62*s*br);g.scale(1,br);g.translate(-32*s,-62*s);
  // contorno de luz
  g.globalCompositeOperation='source-over';for(const[ox,oy] of[[-2,0],[2,0],[0,-2],[0,2]]){g.globalAlpha=ease*.5;g.drawImage(im,0,128,64,64,ox*dpr,oy*dpr,64*s,64*s)}
  g.globalAlpha=ease;g.drawImage(im,0,128,64,64,0,0,64*s,64*s);g.restore();
  // recolorir contorno com a cor do tema (overlay)
 }
 // vinheta
 const vg=g.createLinearGradient(0,H2*.6,0,H2);vg.addColorStop(0,'rgba(12,10,46,0)');vg.addColorStop(1,'rgba(12,10,46,.85)');g.fillStyle=vg;g.fillRect(0,H2*.6,W2,H2*.4)}

export function renderNpcQuestTab(){const id=dialogueState.npcId;if(!id)return;let h='';
 if(id==='capitao'){const D=getDailyQuestState();DAILY_QUESTS.forEach((m,i)=>{h+=questRowHtml(m.t,dailyQuestProgress(i),m.n,m.r,D.got[i]?'done':'',`d${i}`)});const all={c:300,k:[0,1,0]};h+=D.all?`<div class="tq done"><b>Bônus: as 3 do dia</b><small>Concluída ✔</small></div>`:questRowHtml('Bônus: complete as 4 do dia',D.got.filter((x: unknown)=>Boolean(x)).length,DAILY_QUESTS.length,all,'','dall');h+=`<p class="tqnote">Renova à meia-noite.</p>`}
 else{const{L,i,m}=currentNpcQuest(id);if(m){h+=`<div class="tqchain"><span>Missão <b>${i+1}</b> de ${L.length}${id==='mestre'?` · ${CLASS_NAMES[session.heroClass]}`:''}</span><i>${L.map((_,k)=>`<u class="${k<i?'f':k===i?'c':''}"></u>`).join('')}</i></div>`;h+=questRowHtml(m.t,m.v(),m.n,m.r,'','c');for(const nx of L.slice(i+1,i+3))h+=questRowHtml(nx.t,0,nx.n,nx.r,'','',true)}else h+=`<p class="tqnote">Você completou todas as missões de ${TOWN_NPCS[id].n}${id==='mestre'?' com o '+CLASS_NAMES[session.heroClass]+'. Troque de classe para novas missões':''}. 🏆</p>`}
 requireElement('tdq').innerHTML=h;requireElement('tdact').innerHTML=(TOWN_NPCS[id].act||[]).map((a,i)=>`<button data-a="${i}">${a[0]}</button>`).join('')}
