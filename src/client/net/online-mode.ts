/** Realtime connection: WebSocket ticket, connect and what happens after login. */


import { applyAdminDebugAction } from '../game/admin-debug';
import { session } from '../game/session';
import { receiveChatMessage, showPartyInvite } from '../ui/chat';
import { refreshMainMenu } from '../ui/menu';
import { getElement, requireElement } from '../ui/dom';
import { refreshClanList, renderSocialPanel } from '../ui/social-panel';
import { netSession, type RemotePlayer } from './net-session';
import { callServerApi, pingServer, reloadForNewVersion } from './server-api';

export function enterOnlineMode(){requireElement('login').classList.remove('on');connectRealtime();refreshClanList();requireElement('netbar').hidden=false}

export async function connectRealtime(){if(!netSession.token||netSession.ws||netSession.connecting)return;netSession.connecting=true;
 let qs='token='+encodeURIComponent(netSession.token);
 try{const tk=await callServerApi('/api/ws-ticket','POST');if(tk&&tk.ticket)qs='ticket='+encodeURIComponent(tk.ticket)}catch(_){}
 netSession.connecting=false;if(!netSession.token||netSession.ws)return;
 const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws?'+qs);netSession.ws=ws;
 ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(_){return}
  if(m.t==='players'){const seen: Record<string, number>={};for(const q of m.list){seen[q.u]=1;const o=netSession.P[q.u]||(netSession.P[q.u]={x:q.x,y:q.y,wt:0} as RemotePlayer);Object.assign(o,q);if(Math.hypot(o.x-q.x,o.y-q.y)>300){o.x=q.x;o.y=q.y}}for(const k in netSession.P)if(!seen[k])delete netSession.P[k];requireElement('nbOn').textContent=m.list.length;if(requireElement('socp').classList.contains('on'))renderSocialPanel(true)}
  else if(m.t==='reload'){if(m.ver!==netSession.ver)reloadForNewVersion()}else if(m.t==='chat')receiveChatMessage(m);else if(m.t==='pinv')showPartyInvite(m);else if(m.t==='party'){netSession.party=m.members||[];renderSocialPanel()}
  else if(m.t==='kicked'){netSession.kickedReason=m.reason;receiveChatMessage({ch:'sys',msg:m.reason});window.alert(m.reason)}
  else if(m.t==='admin'){receiveChatMessage({ch:'sys',msg:applyAdminDebugAction(m)});if(session.screen==='menu')refreshMainMenu()}};
 ws.onopen=()=>{pingServer()};ws.onclose=()=>{netSession.ws=null;if(netSession.kickedReason)return;setTimeout(()=>{if(netSession.token)connectRealtime()},3000)};ws.onerror=()=>{}}
