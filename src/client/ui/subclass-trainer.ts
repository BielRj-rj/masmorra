/** Subclass trainer panel: chapters of the class trial and their progress. */


import { SUBCLASS_UNLOCK_LEVEL, SUBCLASSES_BY_CLASS } from '../data/abilities';
import { CLASS_NAMES } from '../data/classes';
import { getCharacterLevel, getClassSave } from '../game/character-save';
import { getQuestCounter } from '../game/quest-counters';
import { session } from '../game/session';
import { getUnlockedSubclass, subclassChapters } from '../game/subclasses';

export function subclassTrainerHtml(){const c=session.heroClass,o=getClassSave(),s=o.sub,L=SUBCLASSES_BY_CLASS[c],cl=getCharacterLevel(c);
 if(s&&s.st==='done'){const d=getUnlockedSubclass()!;return`<p class="svnote">Você já é <b style="color:#ffd76b">${d.n}</b>. A classe foi escolhida e não pode mudar.</p><div class="svrow"><span class="chi" style="--c:#ffd76b">⚔</span><span class="svt"><b>${d.n}</b><small>Arma: ${d.w} · ${d.d}</small></span></div>`}
 if(s&&s.st==='quest'){const d=L.find(x=>x.id===s.id)!,C=subclassChapters(d),ch=s.ch||0,cc=C[ch],v=Math.max(0,getQuestCounter(cc.k)-s.b),ok=v>=cc.n,last=ch===C.length-1;return`<p class="svnote">Prova do <b style="color:#ffd76b">${d.n}</b> · capítulo ${ch+1} de ${C.length}<br><i style="font-style:normal;color:#cfc8ff">${cc.s}</i></p><div class="tq"><b>${cc.t}</b><small>${Math.min(v,cc.n)}/${cc.n}</small><div class="bar"><i style="width:${Math.min(100,v/cc.n*100)}%"></i></div><span class="rw">${last?'⚔ Vira '+d.n+' com '+d.w:'📜 Libera o próximo capítulo'}</span><button data-sv="subok" ${ok?'':'disabled'}>${ok?(last?'Tornar-se':'Concluir'):'…'}</button></div>`+C.map((c,k)=>`<div class="svrow" style="opacity:${k<ch?.55:k===ch?1:.4}"><span class="svt"><b>${k<ch?'✔ ':k>ch?'🔒 ':'▶ '}${c.t}</b></span></div>`).join('')}
 const lock=cl<SUBCLASS_UNLOCK_LEVEL;return`<p class="svnote">${lock?`No nível <b style="color:#ffd76b">${SUBCLASS_UNLOCK_LEVEL}</b> do ${CLASS_NAMES[c]} você escolhe sua classe avançada (você está no nível ${cl}).`:'Escolha <b style="color:#ffd76b">uma</b> classe avançada. Cada uma tem uma prova em 5 capítulos. <b>Só dá pra escolher uma vez.</b>'}</p>`+L.map(d=>`<div class="svrow"><span class="chi" style="--c:#ffd76b">⚔</span><span class="svt"><b>${d.n}</b><small>Arma: ${d.w}</small><small>${d.d}</small><small style="color:#ffd76b">Prova: ${d.qd}</small></span><button data-sv="subpick" data-k="${d.id}" ${lock?'disabled':''}>Escolher</button></div>`).join('')}
