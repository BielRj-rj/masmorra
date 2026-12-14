/** Chat: incoming messages, the chat log, the floating feed, sending and party invites. */


import { netSession, type ChatMessage } from '../net/net-session';
import { sendSocketMessage } from '../net/socket';
import { getElement, requireElement } from './dom';
import { escapeUserText } from './escape';
import { refreshClanList } from './social-panel';

export const CHAT_CHANNEL_NAMES: Record<string, string> = {all:'Geral',clan:'Clã',party:'Grupo',whisper:'Sussurro',sys:'Aviso'};

function formatChatLine(m: ChatMessage): string {
  if (m.ch === 'sys') return `<div class="cm sys">${escapeUserText(m.msg)}</div>`;
  if (m.ch === 'whisper') {
    const outgoing = Boolean(m.user && m.user === netSession.user);
    const label = outgoing ? `Para ${escapeUserText(m.toName || m.to || '')}` : `De ${escapeUserText(m.from || m.user || '')}`;
    return `<div class="cm whisper"><b>[${label}]:</b> ${escapeUserText(m.msg)}</div>`;
  }
  return `<div class="cm ${m.ch}">${m.from ? `<b>${escapeUserText(m.from)}:</b> ` : ''}${escapeUserText(m.msg)}</div>`;
}

export function receiveChatMessage(m: ChatMessage){netSession.chat.push(m);if(m.ch==='clan'&&!m.from)refreshClanList();if(netSession.chat.length>120)netSession.chat.shift();if(m.user&&m.ch!=='sys'&&m.ch!=='whisper')netSession.bub[m.user]={m:m.msg,t:performance.now()};renderChatLog();renderChatFeed()}

export function renderChatLog(){const el=getElement('chlog');if(!el)return;const L=netSession.chat.filter(m=>m.ch===netSession.ch||m.ch==='sys'||m.ch==='whisper');el.innerHTML=L.slice(-60).map(formatChatLine).join('')||'<div class="cm sys">Ninguém falou nada ainda.</div>';el.scrollTop=1e9;document.querySelectorAll<HTMLElement>('#chatp [data-ch]').forEach(b=>b.classList.toggle('sel',b.dataset.ch===netSession.ch))}

export function renderChatFeed(){const el=getElement('chfeed');if(!el)return;const now=Date.now();const L=netSession.chat.filter(m=>now-(m.ts||now)<9000).slice(-3);el.innerHTML=L.map(formatChatLine).join('')}

export function sendChatInput(){const i=requireElement<HTMLInputElement>('chin'),v=i.value.trim();if(!v)return;const wm=/^\/[ws]\s+(\S+)\s+(.+)$/i.exec(v);if(wm){sendSocketMessage({t:'whisper',to:wm[1],msg:wm[2]});i.value='';return}sendSocketMessage({t:'chat',ch:netSession.ch,msg:v});i.value=''}

/** Opens the chat drawer pre-filled with a private whisper command to the given username. */
export function openWhisperTo(username: string): void {
  const soc = getElement('socp');
  if (soc) soc.classList.remove('on');
  requireElement('chatp').classList.add('on');
  renderChatLog();
  const input = requireElement<HTMLInputElement>('chin');
  input.value = `/w ${username} `;
  setTimeout(() => {
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, 30);
}

export function showPartyInvite(m: {name: string; from: string}){const t=requireElement('pinv');t.hidden=false;requireElement('pinvtxt').textContent=`${m.name} te chamou pro grupo!`;requireElement('pinvy').onclick=()=>{sendSocketMessage({t:'pacc',from:m.from});t.hidden=true};requireElement('pinvn').onclick=()=>{t.hidden=true};clearTimeout(netSession.pt);netSession.pt=setTimeout(()=>t.hidden=true,20000)}
