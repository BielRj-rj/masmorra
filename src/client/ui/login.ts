/** The login form. */


import { getElement, requireElement } from './dom';

export function showLoginForm(){requireElement('login').classList.add('on');requireElement('lgerr').textContent='';requireElement('lgmig').hidden=true;requireElement('lgform').hidden=false;setTimeout(()=>requireElement('lgu').focus(),100)}
