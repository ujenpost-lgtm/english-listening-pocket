/* A single presentation layer. Existing state, events, and learning engines remain intact. */
(()=>{'use strict';
const D=id=>document.getElementById(id),Q=(s,r=document)=>r.querySelector(s),E=(t,c,txt)=>{const n=document.createElement(t);if(c)n.className=c;if(txt)n.textContent=txt;return n};
function init(){
 if(document.documentElement.dataset.ep52==='ready')return;
 const wordPane=D('wordsPane'),status=Q('.ep31-word-status',wordPane),tabs=Q('.ep31-word-tabs',wordPane),head=Q('.warm-words-hero',wordPane);
 if(!status||!tabs||!head)return;
 document.documentElement.dataset.ep52='ready';
 // The metrics are always visible; detailed explanations are on demand.
 const subtitle=Q('.explain',head);if(subtitle)subtitle.textContent='Твій особистий словник';
 const evidence=D('ep42Vocabulary');if(evidence){evidence.classList.add('ep52-disclosure');status.after(evidence)}
 const list=D('wordListPane'),search=D('wordSearch'),filter=D('wordFilter'),bookFilter=D('wordBookFilter'),total=D('wordTotal');
 if(list&&search&&filter&&bookFilter&&total){
  const searchRow=search.parentElement,filterRow=filter.parentElement;
  searchRow.classList.add('ep52-searchbar');filterRow.classList.add('ep52-filter-row');
  const f=E('details','ep52-disclosure ep52-filters');f.append(E('summary','','Фільтри'));filterRow.before(f);
  filterRow.before(total);f.append(filterRow);f.after(total);
  filter.addEventListener('change',()=>{f.open=filter.value!=='all'||bookFilter.value!=='all'});
  bookFilter.addEventListener('change',()=>{f.open=filter.value!=='all'||bookFilter.value!=='all'});
 }
 // Keep the shelves free of metadata; put search/collection controls in one toolbar.
 const library=D('libraryView'),libSearch=Q('.library-top',library),collections=Q('.ep51-library-filters',library);
 if(libSearch){libSearch.classList.add('ep52-library-search');if(collections){const toolbar=E('div','ep52-library-toolbar');libSearch.before(toolbar);toolbar.append(libSearch,collections)}}
 // Settings groups use original nodes (and their listeners), never regenerated forms.
 const settings=D('settingsDialog');
 if(settings){
  const h=Q('h2',settings),actions=Q(':scope > .actions',settings);if(h&&actions){
   const intro=E('div','ep52-settings-head');intro.append(E('h2','','Налаштування'));const close=E('button','ep52-close','×');close.type='button';close.setAttribute('aria-label','Закрити налаштування');close.onclick=()=>settings.close();intro.append(close);
   const original=[...settings.children];h.remove();intro.querySelector('h2').id='ep52SettingsTitle';settings.setAttribute('aria-labelledby','ep52SettingsTitle');settings.prepend(intro);
   const groups=[['appearance','Вигляд і доступність'],['data','Дані та резервні копії'],['coach','Навчання й викладач'],['other','Додаткові інструменти']];
   const buckets={};for(const [key,title] of groups){const d=E('details','ep52-settings-group');d.append(E('summary','',title));actions.before(d);buckets[key]=d}
   for(const el of original){if(el===h||el===actions||el.id==='settingsStatus'||el.tagName==='P')continue;const title=(Q('summary,strong',el)?.textContent||'').toLowerCase();let key=/оформлення|вигляд|тема|голос|шрифт|анім|доступн|читання/.test(title)?'appearance':/резерв|віднов|vault|надійн|пристр|даних|копі|версі|офлайн-режим/.test(title)?'data':/coach|викладач|досягнен|архів|з чого почати|результат|фраз/.test(title)?'coach':'other';buckets[key].append(el)}
   buckets.appearance.open=true;
  }
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
