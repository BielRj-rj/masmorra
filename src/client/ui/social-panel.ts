/** Players, party and clan panel. */


import type { HeroClassId } from '@shared/types';
import { CLASS_NAMES } from '../data/classes';
import { netSession, type ClanInfo, type ClanListing, type RemotePlayer } from '../net/net-session';
import { callServerApi, pushSaveToServer } from '../net/server-api';
import { sendSocketMessage } from '../net/socket';
import { getElement, requireElement } from './dom';
import { escapeUserText } from './escape';

interface ClanResponse {
  mine: ClanInfo | null;
  clans?: ClanListing[];
}

export async function refreshClanList(){try{const j=await callServerApi<ClanResponse>('/api/clan/list');netSession.clan=j.mine;netSession.clans=j.clans}catch(e){}renderSocialPanel()}

export const describePlayerLocation=(q: RemotePlayer)=>q.wh==='run'?`no Mundo ${q.w||1}`:q.wh==='town'?'no reino':'no menu';

export function renderSocialPanel(soft?: boolean){const el=getElement('socbody');if(!el||!requireElement('socp').classList.contains('on'))return;if(soft&&document.activeElement&&el.contains(document.activeElement))return;const me=netSession.user,L=Object.values(netSession.P).sort((a,b)=>Number(a.u===me)-Number(b.u===me)||a.n.localeCompare(b.n));
 let h=`<h4>🛡 Grupo ${netSession.party.length?`<small>(${netSession.party.length}/4 · +10% de XP)</small>`:''}</h4>`;
 h+=netSession.party.length?netSession.party.map(n=>{const q=netSession.P[n];return`<div class="sr"><span><b>${escapeUserText(q?q.n:n)}</b>${n===netSession.party[0]?' 👑':''}<small>${q?CLASS_NAMES[q.c as HeroClassId]+' · Nv '+q.l+' · '+describePlayerLocation(q):'offline'}</small></span></div>`}).join('')+`<button class="alt sm" id="soPl">Sair do grupo</button>`:`<p class="sh">Convide alguém da lista abaixo. Em grupo, todo mundo ganha +10% de XP.</p>`;
 h+=`<h4>🟢 Online agora <small>(${L.length})</small></h4>`+L.map(q=>`<div class="sr"><span><b>${escapeUserText((q.tag?`[${q.tag}] `:'')+q.n)}</b>${q.u===me?' (você)':''}<small>${q.c?CLASS_NAMES[q.c]+' · Nv '+q.l+' · ':''}${describePlayerLocation(q)}</small></span>${q.u!==me&&!netSession.party.includes(q.u)?`<button class="sm" data-inv="${escapeUserText(q.u)}">Convidar</button>`:''}</div>`).join('');
 const C=netSession.clan;h+=`<h4>⚜ Clã</h4>`;
 if(C){h+=`<div class="clanbox"><b>[${escapeUserText(C.tag)}] ${escapeUserText(C.name)}</b><small>Líder: ${escapeUserText(C.owner)} · ${C.members.length} membro${C.members.length>1?'s':''}</small><div class="cml">${C.members.map(m=>`<span class="${netSession.P[m]?'on':''}">${escapeUserText(m)}</span>`).join('')}</div><button class="alt sm" id="soCl">Sair do clã</button></div>`}
 else{h+=`<div class="clanbox"><p class="sh">Crie um clã ou entre num que já existe.</p><div class="cf"><input id="soCn" maxlength="20" placeholder="Nome do clã"><input id="soCt" maxlength="4" placeholder="Sigla"><button class="sm" id="soCc">Criar</button></div><div id="soCe" class="err"></div>${(netSession.clans||[]).map(c=>`<div class="sr"><span><b>[${escapeUserText(c.tag)}] ${escapeUserText(c.name)}</b><small>${c.n} membro${c.n>1?'s':''} · líder ${escapeUserText(c.owner)}</small></span><button class="sm" data-join="${escapeUserText(c.name)}">Entrar</button></div>`).join('')}</div>`}
 h+=`<div class="soacc">Conta: <b>${escapeUserText(me)}</b> <button class="alt sm" id="soOut">Sair da conta</button></div>`;el.innerHTML=h;
 el.querySelectorAll<HTMLButtonElement>('[data-inv]').forEach(b=>b.onclick=()=>{sendSocketMessage({t:'pinv',to:b.dataset.inv});b.disabled=true;b.textContent='Enviado'});
 el.querySelectorAll<HTMLButtonElement>('[data-join]').forEach(b=>b.onclick=async()=>{try{const j=await callServerApi<ClanResponse>('/api/clan/join','POST',{name:b.dataset.join});netSession.clan=j.mine;renderSocialPanel()}catch(e){requireElement('soCe').textContent=(e as Error).message}});
 const q=(id: string)=>el.querySelector<HTMLInputElement>('#'+id);
 const leavePartyButton=q('soPl'),leaveClanButton=q('soCl'),createClanButton=q('soCc');
 if(leavePartyButton)leavePartyButton.onclick=()=>sendSocketMessage({t:'pleave'});
 if(leaveClanButton)leaveClanButton.onclick=async()=>{await callServerApi('/api/clan/leave','POST').catch(()=>{});refreshClanList()};
 if(createClanButton)createClanButton.onclick=async()=>{try{const j=await callServerApi<ClanResponse>('/api/clan/create','POST',{name:q('soCn')!.value,tag:q('soCt')!.value});netSession.clan=j.mine;renderSocialPanel()}catch(e){q('soCe')!.textContent=(e as Error).message}};
 q('soOut')!.onclick=async()=>{pushSaveToServer();await callServerApi('/api/logout','POST').catch(()=>{});try{localStorage.removeItem('masmorra.tok')}catch(e){}location.reload()}}
