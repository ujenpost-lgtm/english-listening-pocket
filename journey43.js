/* 43.0: connected lesson, on-device session and real shelf. */
'use strict';(()=>{
const D=id=>document.getElementById(id), E=(t,c='',v)=>node(t,c,v), B=(t,f,c='btn')=>BTN(t,f,c), P=t=>E('p','smallhint',t);
const lib=D('libraryView'), add=D('bookFile').closest('.box'), top=E('div','ep43-library-top');
const title=E('h1','','Книги');top.append(title);add.before(top);top.append(add);
lib.querySelector('.warm-library-hero')?.remove();
add.querySelector('strong')?.remove();add.querySelector('.smallhint')?.remove();
add.querySelector('label').textContent='＋ Додати';D('continueReading').hidden=true;
const extras=lib.querySelector('.ep31-library-extra');if(extras)extras.querySelector('summary').textContent='Інші джерела';
let shelfSeq=0;
drawShelf=async function(){
 const seq=++shelfSeq,list=D('booksList');try{
 const all=(await dbList()).sort((a,b)=>(b.readAt||b.created||0)-(a.readAt||a.created||0));if(seq!==shelfSeq)return;
 const query=keyText(D('bookSearch').value||''),available=window.EP51?.filterBooks(all)||all,shown=available.filter(b=>keyText(b.title||'').includes(query)),order=D('ep40BookSort')?.value;
 if(order==='title')shown.sort((a,b)=>(a.title||'').localeCompare(b.title||''));if(order==='progress')shown.sort((a,b)=>fractionOf(b)-fractionOf(a));
 list.replaceChildren();D('continueReading').hidden=true;
 if(!shown.length){list.append(E('div','ep43-empty',all.length?'Книг не знайдено':'Додай свою першу книгу'));return}
 for(const b of shown){
 const card=E('article','ep43-book'),cover=B('',async()=>openBook(await dbGet(b.id)),'ep43-cover');
 cover.setAttribute('aria-label','Читати '+b.title);cover.title=b.title||'Без назви';
 const fallback=E('span','ep43-cover-title',b.title?.replace(/_/g,' ')||'Без назви');
 let hash=0;for(const c of (b.title||''))hash=(hash*31+c.charCodeAt(0))|0;cover.dataset.palette=String((hash>>>0)%5);
 cover.append(fallback);if(b.cover){const img=E('img','ep43-jacket');img.alt=b.title||'Обкладинка';img.loading='lazy';img.onerror=()=>img.remove();img.src=b.cover;cover.append(img)}
 if(b.id===savedBookId){const ribbon=E('span','ep43-ribbon');ribbon.title='Остання прочитана книга';cover.append(ribbon)}
 const menu=E('details','ep43-book-menu'),summary=E('summary','','⋯');summary.setAttribute('aria-label','Дії з книгою '+b.title);
 menu.append(summary,B('Видалити',async()=>{if(!confirm('Видалити книгу «'+b.title+'»? Картки залишаться.'))return;await dbDelete(b.id);if(book?.id===b.id){book=null;document.body.classList.remove('book-reading','reader-focus');show('libraryView');show('bookview',false)}drawShelf()},'btn danger small'));
 window.EP51?.bookActions(b,menu);card.append(cover,menu);list.append(card);
 }
 for(const cols of [3,4])for(let i=0;i<(cols-shown.length%cols)%cols;i++){const slot=E('div','ep43-shelf-slot ep43-slot-'+cols);slot.setAttribute('aria-hidden','true');list.append(slot)}
 }catch(e){if(seq===shelfSeq)list.replaceChildren(E('div','empty','Не вдалося відкрити бібліотеку: '+e.message))}
};
// Migrate presentation preferences only once; original positions remain fractions.
if(!parseLS('elp-43-reader-ready',false)){settings.layout='pages';if(settings.family!=='dyslexic')settings.family='serif';applySettings();putLS('elp-43-reader-ready',true)}
drawShelf();
const key='elp-43-journey',planRoot=D('ep42Plan'),navRoot=D('ep322LearningNav');
let duration=Number(parseLS('elp-42-duration',20)),session=parseLS(key,null),active=false,moved=null,observer=null,stageHost=null,transition=null;
if(![10,20,35].includes(duration))duration=20;
const names={review:'Повторення',extra:'Повторення',grammar:'Граматика',new:'Нові фрази',reading:'Читання',studio:'Практика'};
const save=()=>putLS(key,session);
const unfinished=()=>session&&Array.isArray(session.steps)&&session.index<session.steps.length;
function actions(){
 const p=EP42Core.plan({words,newCount:newCandidates().length,topics:window.EP31GrammarTopics,grammar:EP31Grammar.read(),duration});
 const r=parseLS('elp-28-repeat',null),g=EP31Grammar.read().session,l=lessonForToday();
 const steps=p.actions.map(a=>({...a}));
 if(r&&!r.finished&&r.tasks?.length){const old=steps.findIndex(a=>a.kind==='review'||a.kind==='extra');if(old>=0)steps.splice(old,1);steps.unshift({kind:r.extra?'extra':'review',count:r.tasks.length-r.index,minutes:Math.max(1,r.tasks.length-r.index)})}
 if(g&&!g.done&&g.tasks?.length){const old=steps.findIndex(a=>a.kind==='grammar');const a={kind:'grammar',count:g.tasks.length-g.index,tasks:[],minutes:2*(g.tasks.length-g.index)};if(old>=0)steps.splice(old,1,a);else steps.splice(steps[0]?.kind==='review'?1:0,0,a)}
 if(l&&l.stage!=='done'&&l.ids?.length&&!steps.some(a=>a.kind==='new'))steps.push({kind:'new',count:l.ids.length,minutes:l.ids.length*2});
 if(window.EP51&&(duration>10||!steps.length)){steps.push(...EP51.routeStages(duration))}
 else if(duration>10||!steps.length){const pool=EP28.storyPool.filter(x=>!x.solution&&x.questions?.length);const count=Number(parseLS('elp-43-reading-count',0))||0;if(pool.length)steps.push({kind:'reading',storyId:pool[count%pool.length].id,minutes:3,count:pool[count%pool.length].questions.length})}
 return steps;
}
function detail(a){return a.kind==='studio'?(a.titleDetail||a.title):a.kind==='grammar'?(a.titles?.join(' · ')||a.count+' вправ'):a.kind==='reading'?'Коротка історія та запитання':a.count+' '+(a.kind==='new'?'нових фраз':'карток')}
function restore(){observer?.disconnect();observer=null;if(moved){const {el,parent,next,hidden}=moved;parent.insertBefore(el,next?.parentNode===parent?next:null);el.hidden=hidden;moved=null}stageHost=null;transition=null;navRoot.hidden=false;planRoot.classList.remove('ep43-running')}
function mount(el){moved={el,parent:el.parentNode,next:el.nextSibling,hidden:el.hidden};stageHost.append(el);el.hidden=false}
function pause(){stopSpeech();active=false;restore();renderPlan(planRoot)}
function begin(steps){if(!steps.length)return;session={id:uuid(),duration,steps,index:0,created:Date.now()};if(!save())return;active=true;renderRun()}
function renderPlan(root){
 if(active&&unfinished()){renderRun();return}
 restore();root.replaceChildren();const steps=unfinished()?session.steps:actions();
 const layout=E('div','a70-lesson-layout');const hero=E('section','ep43-lesson-hero a70-lesson-card');const art=E('img','a70-lesson-art');art.src='./atelier-assets/desk.png';art.alt='';hero.append(E('div','ep43-level','A2 → B1'),E('h1','',unfinished()?'Продовжимо урок':'Твій урок'),art,P(unfinished()?'Збережено поточний етап.':'Обери тривалість заняття.'));
 const dur=E('div','ep43-duration');for(const n of [10,20,35]){const b=B(n+' хв',()=>{duration=n;putLS('elp-42-duration',n);renderPlan(root)},'ep42-choice');b.disabled=unfinished();b.setAttribute('aria-pressed',String(n===(unfinished()?session.duration:duration)));dur.append(b)}hero.append(dur,P('≈ '+steps.reduce((n,a)=>n+(a.minutes||0),0)+' хв за поточним маршрутом'));
 hero.append(B(unfinished()?'Продовжити урок →':'Почати урок →',()=>{if(unfinished()){active=true;renderRun()}else begin(steps)},'btn ep43-main'));layout.append(hero);
 const list=E('section','ep43-route a70-route');list.append(E('h2','','Маршрут'));steps.forEach((a,i)=>{const row=E('div','ep43-step');row.dataset.state=unfinished()&&i<session.index?'done':unfinished()&&i===session.index?'current':'next';row.append(E('span','ep43-step-dot',row.dataset.state==='done'?'✓':String(i+1)));const text=E('div');text.append(E('strong','',(a.title||names[a.kind])),P(detail(a)));row.append(text,E('span','ep43-step-time','≈ '+a.minutes+' хв'));list.append(row)});layout.append(list);root.append(layout);
 if(!unfinished()&&session?.index===session?.steps?.length)root.append(P('Попередній урок завершено. Новий маршрут враховує оновлений прогрес.'));
 if(unfinished())root.append(B('Закрити маршрут (вправи збережено)',()=>{if(confirm('Закрити цей маршрут? Результати вправ і незавершені тренажери залишаться.')){session=null;save();renderPlan(root)}},'btn ghost small'));
}
function doneStage(a){
 if(a.completed)return true;if(!a.started)return false;
 if(a.kind==='review'||a.kind==='extra'){const r=parseLS('elp-28-repeat',null);return !r||r.finished||!r.tasks?.length}
 if(a.kind==='grammar'){const s=EP31Grammar.read().session;return !s||s.done}
 if(a.kind==='new'){const s=lessonForToday();return !s||s.stage==='done'}
 return !!a.done;
}
function result(a){
 if(a.kind==='studio')return a.result||'Практику завершено';
 if(a.kind==='review'||a.kind==='extra'){const r=parseLS('elp-28-repeat',null),xs=(a.empty?[]:r?.results||[]).filter(x=>!x.retry&&!x.skipped);return xs.length?xs.filter(x=>x.ok&&!x.assisted).length+' / '+xs.length+' самостійно':'Немає доступних карток'}
 if(a.kind==='grammar'){const xs=a.empty?[]:EP31Grammar.read().session?.results||[];return xs.length?xs.filter(x=>x.ok).length+' / '+xs.length+' правильно':'Немає доступних вправ'}
 if(a.kind==='new'){const l=lessonForToday();return l?.stage==='done'?'Цикл вивчення завершено':'Немає доступних нових фраз'}
 return (a.answers||[]).filter(x=>x===1).length+' / '+a.count+' правильно з першої спроби';
}
function sync(){const a=session?.steps?.[session.index];if(!active||!a||!transition||!doneStage(a))return;
 if(!a.completed){a.completed=true;a.result=result(a);save()}
 observer?.disconnect();stageHost.hidden=true;transition.replaceChildren(E('div','ep43-done-icon','✓'),E('h2','',(a.title||names[a.kind])+' — готово'),P(a.result),B(session.index+1===session.steps.length?'Завершити урок →':'Далі: '+(session.steps[session.index+1].title||names[session.steps[session.index+1].kind])+' →',()=>{session.index++;save();renderRun()},'btn ep43-main'));transition.hidden=false;
}
function reading(a){const s=EP28.storyPool.find(x=>x.id===a.storyId);if(!s){a.done=true;save();return}
 const panel=E('section','ep43-reading');panel.append(E('h2','',s.title),B('▶ Прослухати',()=>speakEnglish(s.text),'btn alt small'),B('Стоп',()=>stopSpeech(),'btn ghost small'));const t=E('p','ep43-reading-text',s.text);t.lang='en';panel.append(t);a.answers=a.answers||[];a.corrected=a.corrected||[];
 s.questions.forEach((q,i)=>{const item=E('div','ep28-question');item.append(E('strong','',q[0]));const feedback=P('');const options=[];for(const j of [2,1,3].map((_,k)=>[1,2,3][(k+i+1)%3])){const b=B(q[j],()=>{if(a.answers[i]==null)a.answers[i]=j;a.corrected[i]=j;save();paint();},'btn alt ep28-answer');options.push([j,b]);item.append(b)}function paint(){for(const [j,b] of options){b.setAttribute('aria-pressed',String(a.corrected[i]===j));b.disabled=a.corrected[i]===1}feedback.textContent=a.corrected[i]===1?'✓ Правильно':a.corrected[i]!=null?'Перечитай і спробуй ще раз.':'';finish.disabled=!s.questions.every((_,k)=>a.corrected[k]===1)}item.append(feedback);panel.append(item);queueMicrotask(paint)});
 const finish=B('Завершити читання',()=>{a.done=true;putLS('elp-43-reading-count',(Number(parseLS('elp-43-reading-count',0))||0)+1);save();stopSpeech();sync()});finish.disabled=true;panel.append(finish);stageHost.append(panel)
}
function renderRun(){
 restore();planRoot.replaceChildren();navRoot.hidden=true;planRoot.classList.add('ep43-running');
 const a=session.steps[session.index];
 if(!a){active=false;navRoot.hidden=false;const box=E('section','ep43-lesson-hero');box.append(E('div','ep43-done-icon','✓'),E('h1','','Урок завершено'),P('Результати збережено на пристрої.'));for(const step of session.steps){const row=E('div','ep43-step');row.append(E('strong','',step.title||names[step.kind]),P(step.result||'Завершено'));box.append(row)}box.append(B('До навчання',()=>renderPlan(planRoot)));planRoot.append(box);return}
 const head=E('section','ep43-session-head');const row=E('div','row between');row.append(B('← Пауза',pause,'btn ghost small'),E('span','smallhint',(session.index+1)+' / '+session.steps.length));head.append(row,E('h1','',a.title||names[a.kind]));const bars=E('div','ep43-segments');session.steps.forEach((_,i)=>{const seg=E('span');seg.dataset.state=i<session.index?'done':i===session.index?'current':'next';bars.append(seg)});head.append(bars);planRoot.append(head);
 stageHost=E('div','ep43-stage');transition=E('section','ep43-transition');transition.hidden=true;planRoot.append(stageHost,transition);
 if(a.completed){a.started=true;sync();return}
 if(a.started&&doneStage(a)){sync();return}
 if(a.kind==='review'||a.kind==='extra'){mount(D('ep28Repeat'));const before=parseLS('elp-28-repeat',null);EP28.startSmart(a.count,a.kind==='extra',a.ids||null);const after=parseLS('elp-28-repeat',null);if(!after||after.finished&&before?.id===after.id)a.empty=true}
 else if(a.kind==='grammar'){mount(D('ep322Grammar'));EP31Grammar.startAdaptive(a.tasks||[]);if(!EP31Grammar.read().session||EP31Grammar.read().session.done)a.empty=true}
 else if(a.kind==='new'){mount(D('lessonFlow'));EP28.selectMode('learn');if(!a.started&&lessonForToday()?.stage==='done'){lessonState=null;persistLesson()}if(!lessonForToday())startLesson(a.count);else renderLesson()}
 else if(a.kind==='studio'&&window.EP51)EP51.renderRoute(stageHost,a,save,sync);
 else reading(a);
 a.started=true;save();observer=new MutationObserver(()=>sync());observer.observe(stageHost,{childList:true,subtree:true});sync();window.scrollTo(0,0)
}
EP42.renderPlan=renderPlan;
const oldNav=nav;nav=function(tab){if(active){stopSpeech();active=false;restore()}const r=oldNav(tab);if(tab==='grammar')EP322Learning.showPlan();return r};
EP322Learning.showPlan();
})();
