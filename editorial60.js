/* Editorial Premium shell: rearranges the real modules without replacing their state. */
(()=>{'use strict';
const D=id=>document.getElementById(id),Q=(s,r=document)=>r.querySelector(s),E=(tag,cl='',value)=>{const el=document.createElement(tag);if(cl)el.className=cl;if(value!==undefined)el.textContent=value;return el};
const icons={today:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',grammar:'<path d="M3 6h18M5 6v14h14V6M9 10h6m-6 4h6m-6 4h3M8 3h8"/>',words:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',read:'<path d="M12 6v14M12 6C8 3 4 4 2 5v14c4-2 7-1 10 1 3-2 6-3 10-1V5c-3-1-6-2-10 1z"/>',watch:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',progress:'<path d="M4 20h16M7 16v-5M12 16V5m5 11V8"/>',settings:'<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="17" r="2"/>'};
const labels={today:'Сьогодні',grammar:'Навчання',words:'Слова',read:'Книги',watch:'Відео',progress:'Прогрес',archive:'Архів'};
function icon(id){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.65');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');svg.innerHTML=icons[id];return svg}
function setIcon(b,id){b.replaceChildren(icon(id),E('span','ep30-nav-label',labels[id]||'Налаштування'));b.setAttribute('aria-label',labels[id]||'Налаштування')}
function button(id,text,fn){const b=E('button','ep60-shell-button');b.type='button';b.append(icon(id),E('span','',text));b.setAttribute('aria-label',text);b.addEventListener('click',fn);return b}
function sync(tab){document.body.dataset.ep60Tab=tab;const title=D('ep60SectionTitle');if(title)title.textContent=labels[tab]||'English Pocket';for(const b of document.querySelectorAll('[data-tab]')){const active=b.dataset.tab===tab;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}}
function init(){
 if(document.documentElement.dataset.ep60==='ready')return;
 const app=Q('.app'),top=Q('.topbar',app),desktop=Q('.nav',app),mobile=Q('.bottom');if(!app||!top||!desktop||!mobile)return;
 document.documentElement.dataset.ep60='ready';
 const order=['today','grammar','words','read','watch'];
 for(const n of [desktop,mobile])for(const id of order){const b=Q('[data-tab="'+id+'"]',n);if(b){setIcon(b,id);n.append(b)}}
 const brand=Q('.brand',top);if(brand){const mark=Q('.brand-mark',brand);if(mark)mark.textContent='Ep.';const text=Q('strong',brand);if(text)text.textContent='English Pocket';const subtitle=Q('.subtitle',brand);if(subtitle)subtitle.textContent='Editorial';}
 const rail=E('aside','ep60-rail');rail.id='ep60Rail';const railBrand=E('div','ep60-brand');railBrand.append(E('span','ep60-monogram','Ep.'),E('strong','','English Pocket'));rail.append(railBrand);
 desktop.before(rail);rail.append(desktop);
 const progress=button('progress','Прогрес',()=>nav('progress'));progress.dataset.tab='progress';desktop.append(progress);
 const bottom=E('div','ep60-rail-bottom');const target=E('div','ep60-target');target.append(E('span','','Твоя ціль'),E('strong','','A2 → B1'));bottom.append(target,button('settings','Налаштування',()=>D('settingsButton').click()));rail.append(bottom);
 const breadcrumb=E('div','ep60-breadcrumb');breadcrumb.append(E('span','','English Pocket'),E('span','','/'),E('strong','','Сьогодні'));breadcrumb.lastChild.id='ep60SectionTitle';top.prepend(breadcrumb);
 const settings=D('settingsButton');if(settings){settings.replaceChildren(icon('settings'));settings.setAttribute('aria-label','Налаштування')}
 const actions=E('div','ep60-top-actions');const p=button('progress','Прогрес',()=>nav('progress'));p.classList.add('ep60-mobile-progress');p.dataset.tab='progress';if(settings){settings.before(actions);actions.append(p,settings)}
 // Keep word tools discoverable, but do not put statistics between a learner and the next exercise.
 const words=D('wordsPane'),status=Q('.ep31-word-status',words),analysis=D('ep42Vocabulary'),tabs=Q('.ep31-word-tabs',words);
 if(status&&tabs){const overview=E('details','ep60-word-overview');const summary=E('summary','','Статистика словника');overview.append(summary);status.before(overview);overview.append(status);if(analysis)overview.append(analysis);const statsUpdate=()=>{const cards=Q('.ep41-vocab-stats',status);if(cards){const cells=cards.querySelectorAll('strong');summary.textContent='Статистика словника'+(cells.length>=4?' · '+cells[3].textContent+' карток · '+cells[2].textContent+' до повторення':'')}};statsUpdate();new MutationObserver(statsUpdate).observe(status,{childList:true,subtree:true});}
 const vocab=D('ep51Vocabulary'),list=D('wordListPane'),wordList=D('wordsList');if(vocab&&list&&wordList){const search=Q('.ep52-searchbar',list);if(search)search.after(vocab)}
 const lib=D('libraryView'),libTop=Q('.ep43-library-top',lib),toolbar=Q('.ep52-library-toolbar',lib);if(libTop&&toolbar){const header=E('div','ep60-library-header');libTop.before(header);header.append(libTop,toolbar)}
 const dlg=D('settingsDialog');if(dlg){const sections=[...dlg.querySelectorAll(':scope > .ep52-settings-group')];const tabs=E('div','ep60-settings-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Групи налаштувань');const names=['Вигляд','Дані','Навчання','Інше'];if(sections.length===4){sections[0].before(tabs);const buttons=sections.map((s,i)=>{const b=E('button','',names[i]);b.type='button';b.onclick=()=>select(i);tabs.append(b);return b});function select(i){sections.forEach((s,j)=>{s.hidden=j!==i;s.open=j===i;buttons[j].setAttribute('aria-pressed',String(j===i))})}select(0)}}
 const prior=nav;nav=function(tab){const result=prior(tab);sync(tab);return result};sync(activeTab);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
