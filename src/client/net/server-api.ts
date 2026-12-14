/** HTTP calls to the game server: health ping, JSON API, save upload and reload on new versions. */


import { getCharacterLevel } from '../game/character-save';
import { persistRun, persistSave } from '../game/save-storage';
import { session } from '../game/session';
import { netSession } from './net-session';

export async function pingServer(){if(!/^https?:$/.test(location.protocol))return false;try{const c=new AbortController();setTimeout(()=>c.abort(),2500);const r=await fetch('/api/ping',{signal:c.signal,cache:'no-store'});const j=await r.json();if(j&&j.game==='masmorra'){if(j.ver){if(netSession.ver&&j.ver!==netSession.ver)reloadForNewVersion();netSession.ver=netSession.ver||j.ver}return true}return false}catch(e){return false}}

export function reloadForNewVersion(){if(netSession.rl)return;netSession.rl=1;const go=()=>{try{persistSave();pushSaveToServer()}catch(e){}const t=document.createElement('div');t.className='updov';t.innerHTML='<b>✨ Versão nova do jogo!</b><span>Atualizando…</span>';document.body.appendChild(t);setTimeout(()=>location.reload(),1600)};
 if(typeof session.screen!=='undefined'&&(session.screen==='play'||session.screen==='atpause')){const t=document.createElement('div');t.className='updpill';t.innerHTML='<span>✨ <b>Versão nova do jogo!</b><small>Aperte pra atualizar (ou F5). Você volta de onde parou.</small></span><button>Atualizar</button>';document.body.appendChild(t);t.querySelector('button')!.onclick=()=>{try{persistRun()}catch(e){}clearInterval(iv);t.remove();go()};const iv=setInterval(()=>{if(session.screen!=='play'&&session.screen!=='atpause'){clearInterval(iv);t.remove();go()}},1500)}else go()}

/** JSON request to the game server; rejects with the server's `erro` message. Callers state the response shape. */
export async function callServerApi<TResponse = any>(path: string, method?: string, data?: unknown): Promise<TResponse> {let r;try{r=await fetch(path,{method:method||'GET',headers:{'Content-Type':'application/json',...(netSession.token?{Authorization:'Bearer '+netSession.token}:{})},body:data?JSON.stringify(data):undefined,cache:'no-store'})}catch(e){throw new Error('Sem conexão com o servidor.')}const j=await r.json().catch(()=>({erro:'Resposta inválida do servidor.'}));if(!r.ok)throw new Error(j.erro||'Erro');return j}

export function pushSaveToServer(){if(!netSession.token)return;try{fetch('/api/save',{method:'PUT',keepalive:true,headers:{'Content-Type':'application/json',Authorization:'Bearer '+netSession.token},body:JSON.stringify({save:session.save,lv:session.heroClass?getCharacterLevel(session.heroClass):1})}).catch(()=>{})}catch(e){}}
