/** Pause overlay toggle and live hero stats summary panel. */


import { playSfx, soundEngine } from '../audio/sound-engine';
import { getSkillLoadout } from '../combat/active-skills';
import { ABILITY_CARDS, ACTIVE_SKILLS_BY_CLASS, findActiveSkill } from '../data/abilities';
import { CLASS_NAMES, xpRequiredForLevel } from '../data/classes';
import { unspentAttributePoints } from '../game/attributes';
import { getCharacterLevel, getClassSave } from '../game/character-save';
import { currentRun } from '../game/current-run';
import { exportDamageLog } from '../game/run-end';
import { persistRun, persistSave } from '../game/save-storage';
import { session } from '../game/session';
import { openAttributePanel } from './attribute-panel';
import { getElement, requireElement } from './dom';
import { menuState } from './menu-state';
import { showOverlay } from './overlays';
import { isInLimbo } from '../limbo/limbo-session';
import { updateSkillButtons } from './skill-buttons';
import { EQUIP_SLOTS, ITEM_STAT_DEFS, RARITY_TIERS, itemIconHtml, itemStatValue, type ItemRecord, type ItemStatKey } from '../data/items';
import type { EquipSlot } from '@shared/types';
import { itemDisplayName } from '../game/equipment';
import { equipDuringRun, itemsForSlot } from '../game/midrun-equip';

const SLOT_LABELS: Record<EquipSlot, string> = { arma: '⚔ Arma', armadura: '🛡 Armadura', amuleto: '✦ Acessório' };

export function renderPauseStatsPanel(){const pc=(v: number)=>(v>=0?'+':'')+Math.round(v*100)+'%',o=getClassSave(),L=getCharacterLevel(session.heroClass),x0=xpRequiredForLevel(L),x1=xpRequiredForLevel(L+1),xp=o.xp||0,pr=Math.max(0,Math.min(1,(xp-x0)/Math.max(1,x1-x0))),ap=unspentAttributePoints(session.heroClass);
 const rows:[string,string,string|number,string][]=[['❤','Vida',`${Math.ceil(currentRun.player.hp)} / ${Math.round(currentRun.player.maxHp)}`,'#ff6b7a'],['⚔','Dano',pc(currentRun.player.dmg-1),'#ffb84a'],['🛡','Defesa',Math.round(currentRun.player.armor*100)+'%','#8fc6ff'],['✦','Crítico',`${Math.round(currentRun.player.crit*100)}% · x${(currentRun.player.critMul||2).toFixed(1)}`,'#ffd76b'],['⏱','Vel. ataque',pc(1/currentRun.player.cd-1),'#b6f07a'],['➤','Movimento',Math.round(currentRun.player.spd),'#7ae0d0'],['✚','Regeneração',(+currentRun.player.regen).toFixed(1)+'/s','#7aff9a'],['♥','Roubo de vida',Math.round(currentRun.player.ls*100)+'%','#ff7ab0']];
 if(currentRun.player.area>1.001)rows.push(['◎','Área',pc(currentRun.player.area-1),'#c9a0ff']);if(currentRun.player.proj>0)rows.push(['⇶','Projéteis','+'+currentRun.player.proj,'#c9a0ff']);
 let h='';
 const head=`<div class="psh"><div class="psl"><b>${L}</b><small>NÍVEL</small></div><div class="psm"><div class="psn">${CLASS_NAMES[session.heroClass]}<span>${currentRun.kills} abates · ${currentRun.coins} 🪙</span></div><div class="psx"><i style="width:${(pr*100).toFixed(1)}%"></i><em>${Math.round(xp-x0)} / ${x1-x0} XP</em></div></div></div>`;
 if(menuState.pauseStatsTab==='st')h=head+(ap?`<button class="psap" id="psap">⭐ Você tem ${ap} ponto${ap>1?'s':''} de atributo — distribuir</button>`:'')+`<div class="psr">${rows.map(r=>`<div style="--c:${r[3]}"><i>${r[0]}</i><span>${r[1]}</span><b>${r[2]}</b></div>`).join('')}</div>`;
 else if(menuState.pauseStatsTab==='ab'){const so=getSkillLoadout(),SL=ACTIVE_SKILLS_BY_CLASS[session.heroClass],cl=L;
  const slots=[0,1,2].map(i=>{const id=so.eq[i],d=id&&findActiveSkill(id);return`<div class="pss${d?'':' em'}"><kbd>${'QER'[i]}</kbd>${d?`<i>${d[2]}</i><b>${d[1]}</b><small>${d[4]}s de recarga</small>`:`<i>＋</i><b>Vazio</b><small>equipe uma abaixo</small>`}</div>`}).join('');
  const list=SL.map(sk=>{const own=so.own.includes(sk[0]),slot=so.eq.indexOf(sk[0]);let tag;
   if(own)tag=slot>=0?`<button class="pk on" data-pk="un" data-k="${sk[0]}">Tecla ${'QER'[slot]} ✓</button>`:`<button class="pk" data-pk="eq" data-k="${sk[0]}">Equipar</button>`;
   else if(cl<sk[6])tag=`<span class="plk">🔒 Nível ${sk[6]}</span>`;else tag=`<span class="plk ok">🪙 ${sk[5]} no Mestre Orin</span>`;
   return`<div class="psk${own?'':' lk'}"><i>${sk[2]}</i><div><b>${sk[1]}</b><small>${sk[3]} · ${sk[4]}s</small></div>${tag}</div>`}).join('');
  h=`<div class="pssl">${slots}</div><div class="psk-l">${list}</div><p class="pshint">📜 Novas habilidades são <b>liberadas pelo nível</b> e compradas com o <b>Mestre Orin</b> (Mestre das Classes) no reino. Toque em Equipar pra pôr no Q, E ou R.</p>`}
 else if(menuState.pauseStatsTab==='mi'){const o=getClassSave(),slots=EQUIP_SLOTS;
  h=slots.map(sl=>{const cur=o.inv.find(i=>i.u===o.eq[sl]),items=itemsForSlot(sl);
   const row=(it: ItemRecord,on: boolean)=>`<div class="pmi${on?' on':''}" style="--rc:${RARITY_TIERS[it.c][1]}">${itemIconHtml(session.heroClass,sl,40,it.c)}<div><b>${itemDisplayName(it)}${it.p?` +${it.p}`:''}</b><small>${(Object.keys(it.st) as ItemStatKey[]).map(k=>{const d=ITEM_STAT_DEFS[k],v=itemStatValue(it,k);return`${d[0]} +${d[1]?Math.round(v*100)+'%':Math.round(v)}`}).join(' · ')}</small></div>${on?'<span class="plk ok">Equipado</span>':`<button class="pk" data-mi="${sl}" data-u="${it.u}">Equipar</button>`}</div>`;
   return`<h4 class="pmh">${SLOT_LABELS[sl]}</h4>${items.length?items.map(it=>row(it,!!cur&&it.u===cur.u)).join(''):'<p class="pshint">Nada nessa parte ainda.</p>'}`}).join('')+'<p class="pshint">🎒 Atalho no PC: tecla <b>I</b>. Trocar aqui já muda seus atributos na hora.</p>'}
 else{const tot=Object.values(currentRun.damageBySource).reduce((a,b)=>a+b,0)||1,ks=Object.keys(currentRun.damageBySource).sort((a,b)=>currentRun.damageBySource[b]-currentRun.damageBySource[a]),nm=(k: string)=>ABILITY_CARDS[k]?ABILITY_CARDS[k].n:k==='brasas'?'Brasas':k==='outros'?'Outros':k;h=`<div class="dl">${ks.map(k=>`<div><span>${nm(k)}</span><i style="width:${Math.round(currentRun.damageBySource[k]/tot*100)}%"></i><b>${Math.round(currentRun.damageBySource[k]/tot*100)}%</b></div>`).join('')||'<p>Nenhum dano ainda.</p>'}</div><p class="dps">Dano por segundo: <b>${Math.round(tot/Math.max(1,currentRun.damageLogSeconds))}</b></p><button class="pcopy" id="pcopy">Copiar registro pra mandar pro Claude</button>`}
 requireElement('pstats').innerHTML=h;{const ap=getElement('psap');if(ap)ap.onclick=()=>openAttributePanel();requireElement('pstats').querySelectorAll<HTMLElement>('[data-mi]').forEach(b=>b.onclick=()=>{equipDuringRun(b.dataset.mi as EquipSlot,b.dataset.u!);persistSave();renderPauseStatsPanel()});requireElement('pstats').querySelectorAll<HTMLElement>('[data-pk]').forEach(b=>b.onclick=()=>{const so=getSkillLoadout(),k=b.dataset.k!;if(b.dataset.pk==='un'){const i=so.eq.indexOf(k);if(i>=0)so.eq[i]=null}else{let i=so.eq.indexOf(null);if(i<0)i=2;so.eq[i]=k}persistSave();try{updateSkillButtons()}catch(e){}renderPauseStatsPanel()})}document.querySelectorAll<HTMLElement>('.ptabs button').forEach(b=>b.classList.toggle('on',b.dataset.p===menuState.pauseStatsTab));const cp=getElement('pcopy');if(cp)cp.onclick=()=>{const txt=exportDamageLog();(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>{cp.textContent='Copiado! Cola no chat'},()=>{cp.textContent='Não deu pra copiar';const ta=document.createElement('textarea');ta.value=txt;ta.style.cssText='width:100%;height:120px;font-size:11px';cp.after(ta);ta.select()})}}

let audioControlsWired = false;

function syncPauseAudioControls(): void {
  const muteBtn = getElement<HTMLButtonElement>('paMute');
  const volInput = getElement<HTMLInputElement>('paVol');
  const pctEl = getElement('paPct');
  if (!muteBtn || !volInput || !pctEl) return;

  const muted = soundEngine.isMuted();
  const pct = Math.round(soundEngine.getVolume() * 100);
  muteBtn.textContent = muted || pct === 0 ? '🔇' : '🔊';
  muteBtn.setAttribute('aria-pressed', String(muted));
  muteBtn.classList.toggle('muted', muted || pct === 0);
  volInput.value = String(pct);
  pctEl.textContent = muted || pct === 0 ? 'Mudo' : `${pct}%`;

  if (!audioControlsWired) {
    audioControlsWired = true;
    muteBtn.onclick = () => {
      soundEngine.unlock();
      soundEngine.setMuted(!soundEngine.isMuted());
      syncPauseAudioControls();
      if (!soundEngine.isMuted()) playSfx('ui_click');
    };
    volInput.oninput = () => {
      soundEngine.unlock();
      const next = Number(volInput.value) / 100;
      soundEngine.setVolume(next);
      if (next > 0 && soundEngine.isMuted()) soundEngine.setMuted(false);
      syncPauseAudioControls();
    };
    volInput.onchange = () => {
      playSfx('ui_click');
    };
  }
}

export function togglePause(){if(session.screen==='pause'){session.screen='play';menuState.isPauseMenuOpen=false;showOverlay(null)}else if(session.screen==='play'){menuState.isPauseMenuOpen=!requireElement('pause').classList.contains('show');if(menuState.isPauseMenuOpen){if(!isInLimbo())persistRun();syncPauseAudioControls();renderPauseStatsPanel();showOverlay('pause')}else showOverlay(null)}try{updateSkillButtons()}catch(e){}}

/** Opens the pause menu straight on the Mochila (inventory) tab, or closes it if already there. */
export function toggleBag(){const open=requireElement('pause').classList.contains('show');if(open&&menuState.pauseStatsTab==='mi'){togglePause();return}menuState.pauseStatsTab='mi';if(open)renderPauseStatsPanel();else togglePause()}
