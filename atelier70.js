/* New presentation shell. Existing controllers remain the sole owners of learning data. */
(()=>{'use strict';
const D=id=>document.getElementById(id),Q=(s,r=document)=>r.querySelector(s),E=(t,c='',v)=>{const x=document.createElement(t);if(c)x.className=c;if(v!==undefined)x.textContent=v;return x};
const labels={today:'Сьогодні',grammar:'Навчання',words:'Слова',read:'Книги',watch:'Відео',progress:'Прогрес',archive:'Архів'};
const icons={today:'<path d="m3 10 9-7 9 7v10H15v-6H9v6H3z"/>',grammar:'<path d="M4 5h16v14H4zM8 9h8M8 13h8M8 17h4"/>',words:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h4"/>',read:'<path d="M12 6v14M12 6C8 3 4 4 2 5v14c4-2 7-1 10 1 3-2 6-3 10-1V5c-3-1-6-2-10 1z"/>',watch:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',progress:'<path d="M3 20h18M6 16v-5M12 16V4M18 16V8"/>',settings:'<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="17" r="2"/>'};
function icon(k){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','1.7');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');s.setAttribute('aria-hidden','true');s.innerHTML=icons[k];return s}
function decorate(btn,k){btn.replaceChildren(icon(k),E('span','a70-nav-label',labels[k]||'Налаштування'));btn.setAttribute('aria-label',labels[k]||'Налаштування')}
function sync(tab){document.body.dataset.a70Tab=tab;for(const b of document.querySelectorAll('[data-tab]')){const active=b.dataset.tab===tab;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}}
function init(){
 if(document.documentElement.dataset.a70==='ready')return;
 const app=Q('.app'),top=Q('.topbar',app),desktop=Q('.nav',app),mobile=Q('.bottom');if(!app||!top||!desktop||!mobile)return;document.documentElement.dataset.a70='ready';
 const order=['today','grammar','words','read','watch'];for(const n of [desktop,mobile])for(const k of order){const b=Q('[data-tab="'+k+'"]',n);if(b){decorate(b,k);n.append(b)}}
 const brand=Q('.brand',top);if(brand){const mark=Q('.brand-mark',brand);if(mark){mark.textContent='ep';mark.setAttribute('aria-hidden','true')}const t=Q('strong',brand);if(t)t.textContent='English Pocket'}
 const settings=D('settingsButton');settings.replaceChildren(icon('settings'));settings.setAttribute('aria-label','Налаштування');
 const actions=E('div','a70-header-actions');const progress=E('button','a70-profile-button');progress.type='button';decorate(progress,'progress');progress.dataset.tab='progress';progress.addEventListener('click',()=>nav('progress'));actions.append(progress,settings);
 top.append(desktop,actions);top.classList.add('a70-header');mobile.classList.add('a70-dock');
 // Move detailed word statistics off the main path without replacing the live nodes.
 const wordsPane=D('wordsPane'),tabs=Q('.ep31-word-tabs',wordsPane),status=Q('.ep31-word-status',wordsPane),analysis=D('ep42Vocabulary');
 if(tabs&&status){const details=E('details','a70-word-stats'),summary=E('summary','','Статистика словника');details.append(summary);status.before(details);details.append(status);if(analysis)details.append(analysis);function update(){const c=status.querySelectorAll('.ep41-vocab-stats strong');summary.textContent='Статистика словника'+(c.length>=4?' · '+c[3].textContent+' карток':'')}update();new MutationObserver(update).observe(status,{childList:true,subtree:true})}
 const list=D('wordListPane'),term=D('ep51Vocabulary'),search=list?Q('.ep52-searchbar',list):null;if(term&&search)search.after(term);
 const library=D('libraryView'),toolbar=library?Q('.ep52-library-toolbar',library):null,libHead=library?Q('.ep43-library-top',library):null;if(toolbar&&libHead){const header=E('header','a70-library-header');libHead.before(header);header.append(libHead,toolbar)}
 const settingsDialog=D('settingsDialog'),sections=settingsDialog?[...settingsDialog.querySelectorAll(':scope > .ep52-settings-group')]:[];if(sections.length===4){const tabs=E('div','a70-settings-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Налаштування');sections[0].before(tabs);const buttons=['Вигляд','Дані','Навчання','Інше'].map((text,i)=>{const b=E('button','',text);b.type='button';b.onclick=()=>select(i);tabs.append(b);return b});function select(i){sections.forEach((s,j)=>{s.hidden=i!==j;s.open=i===j;buttons[j].setAttribute('aria-pressed',String(i===j))})}select(0)}
 const old=nav;nav=function(tab){const r=old(tab);sync(tab);return r};sync(activeTab);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
