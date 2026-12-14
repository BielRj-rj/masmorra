/** Online login/register flow, cloud save hydration and local character migration prompt. */


import type { AuthSuccessResponse } from '@shared/protocol';
import type { SaveData } from '../game/legacy-types';
import { grantTesterGiftOnce, initCharacterRoster } from '../game/characters';
import { clearSavedRun } from '../game/save-storage';
import { session } from '../game/session';
import { openCharacterSelect } from '../ui/character-flow';
import { getElement, requireElement } from '../ui/dom';
import { refreshMainMenu } from '../ui/menu';
import { netSession } from './net-session';
import { enterOnlineMode } from './online-mode';
import { callServerApi, pushSaveToServer } from './server-api';

export function applyCloudSave(sv: SaveData){const base={coins:0,up:{vida:0,dano:0,vel:0,ima:0},mundo:1,cl:{}};session.save=Object.assign(base,sv||{});session.save.cl=session.save.cl||{};session.save.up=Object.assign({vida:0,dano:0,vel:0,ima:0},session.save.up||{});try{localStorage.setItem('masmorra.v1',JSON.stringify(session.save))}catch(e){}try{clearSavedRun()}catch(e){}initCharacterRoster();try{grantTesterGiftOnce()}catch(e){}if(session.save.lastCls&&session.save.chars.some((h: { cls: string })=>h.cls===session.save.lastCls))session.heroClass=session.save.lastCls;else if(session.save.chars[0])session.heroClass=session.save.chars[0].cls;try{refreshMainMenu()}catch(e){}if(!session.save.chars.length)openCharacterSelect('create');else openCharacterSelect('select')}

export function completeLogin(j: AuthSuccessResponse){netSession.token=j.token;netSession.user=j.user;netSession.role=j.role??'player';try{localStorage.setItem('masmorra.tok',j.token)}catch(e){}
 let local: SaveData=null;try{const raw=localStorage.getItem('masmorra.v1');if(raw)local=JSON.parse(raw)}catch(e){}
 if(!j.save&&local&&local.chars&&local.chars.length&&!local.acc){requireElement('lgform').hidden=true;requireElement('lgmig').hidden=false;requireElement('lgmigtxt').textContent=`Achei ${local.chars.length} personagem${local.chars.length>1?'s':''} salvo${local.chars.length>1?'s':''} neste aparelho. Quer levar pra conta "${j.user}"?`;
  requireElement('lgmy').onclick=()=>{local.acc=j.user;applyCloudSave(local);pushSaveToServer();enterOnlineMode()};requireElement('lgmn').onclick=()=>{applyCloudSave({acc:j.user});pushSaveToServer();enterOnlineMode()};return}
 const sv: SaveData=j.save||{acc:j.user};sv.acc=j.user;applyCloudSave(sv);if(!j.save)pushSaveToServer();enterOnlineMode()}

export async function submitLoginForm(reg: boolean){const u=requireElement<HTMLInputElement>('lgu').value.trim(),p=requireElement<HTMLInputElement>('lgp').value;if(!u||!p){requireElement('lgerr').textContent='Preencha usuário e senha.';return}requireElement('lgerr').textContent=reg?'Criando conta…':'Entrando…';try{const j=await callServerApi(reg?'/api/register':'/api/login','POST',{user:u,pass:p}) as AuthSuccessResponse;completeLogin(j)}catch(e){requireElement('lgerr').textContent=(e as Error).message}}
