/* 28.0 — Simple Learning / Paper Reader. No migration or deletion of old data. */
'use strict';
(()=>{
const D=id=>document.getElementById(id), E=(tag,cl='',text)=>node(tag,cl,text), B=(label,fn,cl='btn')=>BTN(label,fn,cl), P=t=>E('p','smallhint',t);
const get=(k,d)=>parseLS(k,d), set=(k,v)=>putLS(k,v), RK='elp-28-repeat', SK='elp-28-stories', AK='elp-28-advanced', OK='elp-28-online-permission';
const review=D('reviewPane'), flow=D('lessonFlow'), oldBox=D('oldReviewBox'), known=()=>words.filter(w=>ep181Studied(w)&&clean(w.text)&&clean(w.meaning));
const header=E('div','ep28-home');header.id='ep28Home';review.prepend(header);
const modes=E('div','ep28-tabs');modes.setAttribute('role','group');modes.setAttribute('aria-label','Режим навчання');header.append(modes);
const counts=E('div','ep28-counts');const countRow=E('div','ep28-count-row');countRow.append(counts,B('Мої картки',()=>chooseWordTab('list'),'btn ghost small'));header.append(countRow);
const repeat=E('div','box ep28-main');repeat.id='ep28Repeat';review.append(repeat);
const stories=E('div','box ep28-main');stories.id='ep28Stories';review.append(stories);
let mode='learn', advanced=get(AK,false)===true;
const buttons={};for(const [id,label] of [['learn','Вчити'],['repeat','Повторювати'],['stories','Історії']]){const b=B(label,()=>selectMode(id),'btn alt');buttons[id]=b;modes.append(b)}
function paint(){const n=newCandidates().length,due=availableReview().length;counts.textContent=`Нові: ${n}  ·  До повторення: ${due}  ·  Вивчені: ${known().length}`;}
function applyMode(){review.dataset.ep28Mode=mode;review.classList.toggle('ep28-simple',!advanced);D('wordsPane').dataset.ep28List=wordTab==='list'?'yes':'no';for(const [id,b] of Object.entries(buttons))b.setAttribute('aria-pressed',String(mode===id));paint();}
function selectMode(id){if(id!=='stories')stopStory();mode=id;dueView=false;applyMode();if(id==='learn')renderLesson();if(id==='repeat')drawRepeat();if(id==='stories')drawStory();drawWordStats();}
// Keep legacy components attached for course links, old progress and optional advanced mode.
const switchRow=E('div','box');switchRow.append(E('strong','','Навчальний інтерфейс'),P('Основний режим: Вчити, Повторювати, Історії. Старі тренажери не видалені.'));
const adv=E('input');adv.type='checkbox';adv.checked=advanced;const lab=E('label','ep28-check','');lab.append(adv,document.createTextNode(' Показувати додаткові інструменти'));switchRow.append(lab);adv.onchange=()=>{advanced=adv.checked;set(AK,advanced);applyMode()};D('settingsDialog').prepend(switchRow);
// Explicit course/speaking navigation can still open a legacy panel without enabling all tools.
const hub=D('ep21Hub');hub?.addEventListener('toggle',()=>{if(hub.open&&!advanced&&mode!=='legacy'){mode='legacy';applyMode()}});
const speaking=D('ep25Speaking');const training=D('ep18TrainingDetails');if(window.EnglishPocket25?.openSpeaking){const open=window.EnglishPocket25.openSpeaking;window.EnglishPocket25.openSpeaking=function(...a){const r=open(...a);mode='speaking';applyMode();return r}}
const prevLesson=renderLesson;renderLesson=function(...args){const r=prevLesson(...args);paint();if(!advanced&&mode==='learn'&&!dueView){for(const b of flow.querySelectorAll('button')){if(/^(Спочатку повторити|Повторити ·)/u.test(b.textContent.trim())){b.hidden=true;if(!flow.querySelector('.ep41-due-link')){const next=B('Спочатку повторити · '+availableReview().length,()=>selectMode('repeat'),'btn alt ep41-due-link');b.after(next)}}else if(/^Мої картки/u.test(b.textContent.trim()))b.hidden=true;}const s=lessonForToday();if(s?.stage==='done'&&newCandidates().length){const x=B('Ще 5 нових фраз',()=>{lessonState=null;persistLesson();startLesson(5)});flow.append(x);} }return r};
const priorChoose=chooseWordTab;chooseWordTab=function(next){if(next==='list')stopStory();const r=priorChoose(next);D('wordsPane').dataset.ep28List=next==='list'?'yes':'no';if(next==='review'){applyMode();if(mode==='repeat')drawRepeat();if(mode==='stories')drawStory()}return r};
// Smart review: strictly scheduled sessions and separately labelled voluntary practice.
// The previous unfinished queue is retained and safely resumed rather than discarded.
const RC=window.EP41Review;
let reviewSize=12;
function makeTask(w,scheduled=false,i=0){const c=ep201Context(w),s=RC.memory(w),g=window.EnglishPocket25?.grade(w);
 let kind=EP42Core.chooseKind(w,!!c.masked,'speechSynthesis'in window,i);
 return {id:w.id,text:w.text,meaning:w.meaning,example:c.example||'',surface:c.surface||w.text,masked:kind==='context'?c.masked:'',kind,scheduled,dueAt:Number(w.srs?.due)||0,retry:false};
}
function newRepeat(size=reviewSize,extra=false,ids=null){const now=Date.now(),pool=extra&&ids?words.filter(w=>ids.includes(w.id)):words,selected=RC.queue(pool,size,now,extra);return {v:41,id:uuid(),tasks:selected.map((w,i)=>makeTask(w,!extra,i)),index:0,results:[],retry:[],finished:false,extra,created:now}}
function scheduledResult(w,t,r){if(!w?.srs||t.retry||r.skipped)return;const now=Date.now(),grade=r.grade||(!r.ok||r.assisted?1:3);
 const next=RC.rate(w,grade,now,{scheduled:!!t.scheduled,dueAt:t.dueAt??w.srs.due,production:!!r.production});
 if(next)w.srs=next;
}
function intervalLabel(due,now=Date.now()){const minutes=Math.max(1,Math.round((due-now)/60000));return minutes<60?minutes+' хв':minutes<1440?Math.round(minutes/60)+' год':Math.round(minutes/1440)+' дн.';}
function taskView(host,t,w,commit){
 const isReverse=t.kind==='reverse',audio=t.kind==='audio',context=t.kind==='context'||t.kind==='recall'&&!!t.masked,expected=context?t.surface:w.text,now=Date.now();
 host.classList.add('a70-recall-task');const prompt=E('div','a70-recall-prompt');host.append(prompt);prompt.append(E('h3','',isReverse?'Пригадай значення':audio?'Послухай і запиши':context?'Віднови пропущену фразу':'Пригадай англійську фразу'));
 if(audio){prompt.append(B('Прослухати',()=>speakEnglish(w.text),'btn alt'),P('Голос пристрою. Введи почуте англійською.'))}
 else if(isReverse)prompt.append(E('div','ep41-cue',w.text));
 else{if(context)prompt.append(E('div','ep41-cue',t.masked));const meaning=P(w.meaning);prompt.append(meaning);if(!context)meaning.classList.add('ep41-cue')}
 const input=E('input','input ep41-answer');input.placeholder=isReverse?'Переклад або значення':'Відповідь англійською';input.autocomplete='off';input.autocapitalize='off';input.spellcheck=false;input.setAttribute('aria-label',input.placeholder);host.append(input);
 const actions=E('div','row wrap a70-recall-actions'),feedback=E('div','ep41-feedback');feedback.setAttribute('aria-live','polite');host.append(actions,feedback);let revealed=false,done=false,hinted=false,typo=false;
 const hint=B('Підказка',()=>{hinted=true;hint.disabled=true;feedback.textContent='Перші літери: '+expected.split(/\s+/).map(x=>x[0]+'…').join(' ')},'btn alt small');
 function reveal(force=false){if(revealed||done)return;const val=clean(input.value);if(!force&&!val){feedback.textContent='Спочатку спробуй пригадати.';return}
  let exact=false;
  if(!isReverse&&!force){const result=EnglishPocket24.judge(val,{...t,kind:context?'recall':'audio',masked:context?t.masked:'',surface:expected},w);if(result==='typo'&&!typo){typo=true;feedback.textContent='Можлива описка. Перевір написання ще раз.';return}exact=result==='correct';}
  revealed=true;input.disabled=true;actions.replaceChildren();feedback.replaceChildren(E('strong','',isReverse?'Звір значення самостійно':exact&&!hinted?'Правильно!':'Еталонна відповідь'),E('div','ep41-cue',isReverse?w.meaning:expected));
  if(t.example)feedback.append(P(t.example));
  if(isReverse)feedback.append(P('Допускаються інші правильні формулювання: оціни, чи самостійно пригадав значення.'));
  const row=E('div','ep41-rating');const allowed=!force&&!hinted&&(isReverse||exact)?[1,2,3,4]:[1];
  for(const [grade,label] of [[1,'Не згадав'],[2,'Важко'],[3,'Добре'],[4,'Легко']]){
   const candidate=RC.rate(w,grade,now,{scheduled:t.scheduled,dueAt:t.dueAt??w.srs.due,retry:t.retry,production:!isReverse&&!audio&&exact&&!hinted});
   const button=B('',()=>{if(done)return;done=true;row.querySelectorAll('button').forEach(b=>b.disabled=true);commit({grade,ok:grade>1,assisted:hinted||force,production:grade>1&&!isReverse&&!audio&&exact&&!hinted});},'btn '+(grade===1?'alt':''));
   button.append(E('strong','',label),E('small','',t.retry?'Практика':!t.scheduled&&grade>1?'Без переносу':intervalLabel(candidate?.due||now)));
   button.disabled=!allowed.includes(grade);row.append(button);
  }feedback.append(row);
 }
 actions.append(B('Перевірити',()=>reveal(false),'btn'),B('Не пам’ятаю',()=>reveal(true),'btn ghost small'));if(!isReverse&&!audio)actions.append(hint);
 input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();reveal(false)}})
}
function drawRepeat(){
 repeat.replaceChildren(E('h2','','Розумне повторення'));let s=get(RK,null);
 if(!known().length){repeat.append(P('Спочатку вивчи кілька карток із перекладом.'),B('До навчання',()=>selectMode('learn')));return}
 if(!s||s.finished||!Array.isArray(s.tasks)){
  const stats=RC.stats(words);const plan=E('div','ep41-review-plan');plan.append(E('strong','',stats.due?stats.due+' до повторення':'На зараз усе повторено'),P('Система планує повторення за міцністю пам’яті та складністю кожної фрази. Помилки повертаються наприкінці сесії та за розкладом.'));repeat.append(plan);
  if(s?.finished){const initial=(s.results||[]).filter(x=>!x.retry&&!x.skipped);repeat.append(E('strong','',`Остання сесія: ${initial.filter(x=>x.ok&&!x.assisted).length} / ${initial.length} самостійно`));}
  const size=E('select','input');size.setAttribute('aria-label','Кількість карток на сесію');for(const n of [6,12,20])size.add(new Option(n+' карток',String(n)));size.value=String(reviewSize);size.onchange=()=>reviewSize=Number(size.value);const start=B('Почати планове повторення',()=>{const n=newRepeat(reviewSize);if(n.tasks.length&&set(RK,n))drawRepeat()});start.disabled=!stats.due;repeat.append(size,start);
  const extra=B('Додаткова практика · без переносу термінів',()=>{const n=newRepeat(reviewSize,true);if(n.tasks.length&&set(RK,n))drawRepeat()},'btn alt');extra.disabled=known().length<=stats.due;repeat.append(extra);
  const d=E('details','ep41-forecast');d.append(E('summary','','Заплановано на 7 днів'));for(const x of RC.forecast(words)){const row=E('div','row between');row.append(E('span','',x.day.slice(5)),E('strong','',String(x.count)));d.append(row)}d.append(P('Без майбутніх нових карток та результатів ще не виконаних повторень.'));repeat.append(d);return;
 }
 s.id=s.id||uuid();s.results=Array.isArray(s.results)?s.results:[];s.retry=Array.isArray(s.retry)?s.retry:[];s.index=Math.max(0,Number(s.index)||0);
 // Skip a removed/edited card without losing the rest of the session.
 while(s.index<s.tasks.length&&!words.some(w=>w.id===s.tasks[s.index]?.id&&ep181Studied(w)&&w.text===s.tasks[s.index]?.text))s.index++;
 if(s.index>=s.tasks.length&&s.retry.length){s.tasks.push(...s.retry);s.retry=[];set(RK,s);drawRepeat();return}
 if(s.index>=s.tasks.length){s.finished=true;set(RK,s);drawRepeat();return}
 const t=s.tasks[s.index],w=words.find(x=>x.id===t.id);if(!['recall','context','audio','reverse'].includes(t.kind))t.kind='recall';
 if(t.kind==='audio'&&!('speechSynthesis'in window))t.kind='recall';
 if(t.dueAt==null)t.dueAt=Number(w.srs.due)||0;set(RK,s);
 const info=E('div','ep28-progress',`${s.index+1} / ${s.tasks.length} · ${t.retry?'Ще одна спроба':t.scheduled?'Планове повторення':'Додаткова практика'}`);
 const prog=E('progress','ep31-bar');prog.max=s.tasks.length;prog.value=s.index;prog.setAttribute('aria-label','Прогрес повторення');repeat.append(info,prog);
 const host=E('div','ep24-task-inner');repeat.append(host);
 taskView(host,t,w,r=>{
  const fresh=get(RK,null);if(!fresh||fresh.index!==s.index||fresh.tasks[fresh.index]?.id!==t.id)return;
  const now=Date.now(),event=(fresh.id||('legacy-'+(fresh.created||'queue')))+':'+fresh.index+':'+t.id;
  if(w.srs.fsrs41?.lastEvent!==event){scheduledResult(w,t,r);if(!t.retry&&w.srs.fsrs41)w.srs.fsrs41.lastEvent=event;}else r=w.srs.fsrs41.lastResult||r;
  if(!t.retry&&w.srs.fsrs41)w.srs.fsrs41.lastResult={...r};
  EP42Core.recordCard(w,t,r,now,event);
  // Persist the card first; the session cursor only advances after that succeeds.
  if(!putLS(K.words,words)){toast('Не вдалося зберегти відповідь. Відкрий повторення знову.');return}
  if(!t.retry){ep17Recall(w,r.ok&&!r.assisted,r.production?'review41-production':'review41-self');trackPractice(r.ok&&!r.assisted,'srs');}
  fresh.results=(fresh.results||[]).concat({...r,id:t.id,retry:!!t.retry,at:now});
  fresh.retry=fresh.retry||[];if(!t.retry&&(!r.ok||r.assisted))fresh.retry.push({...makeTask(w,false,0),kind:'recall',masked:'',retry:true,scheduled:false});
  fresh.index++;if(fresh.index>=fresh.tasks.length&&fresh.retry.length){fresh.tasks.push(...fresh.retry);fresh.retry=[]}if(fresh.index>=fresh.tasks.length)fresh.finished=true;
  if(!set(RK,fresh)){toast('Картку збережено, але чергу не вдалося оновити.');return}
  saveWords();paint();drawRepeat();
 });
}
// Legacy flashcard screen (advanced mode) shares the due-only scheduler.
rateReview=function(grade){const w=words.find(x=>x.id===currentReviewId);if(!w||!answerVisible||!RC.studied(w))return;const now=Date.now(),due=Number(w.srs.due)||0;
 w.srs=RC.rate(w,grade+1,now,{scheduled:due<=now,dueAt:due,production:false})||w.srs;
 ep17Recall(w,grade>0,'srs');trackPractice(grade>0,'srs');currentReviewId=null;answerVisible=false;saveWords();drawReview();
};
// Story generator: authored coherent templates, not randomly concatenated sentences.
// Variants vary characters, places and activities consistently, including answer keys.
const scenarios=[
 {title:'A Small Change',variants:[['Maya','the library','a book','a bus'],['Daniel','the supermarket','some groceries','a bus'],['Olivia','the post office','a parcel','a bus']],text:(n,p,o,t)=>`${n} planned to go to ${p} on Saturday. The weather was cold, so ${n} decided to take ${t} instead of walking. On the way, the driver explained that the usual stop was closed. ${n} asked for help and got off near the main entrance. After picking up ${o}, ${n} went home and made a cup of tea. It was a small change of plan, but everything worked out in the end.`,q:(n,p,o,t)=>[['Where was '+n+' going?',p,'the airport','the bank'],['Why did '+n+' take transport?','It was cold.','The shops were closed.','It was late.'],['What did '+n+' do at home?','Made tea.','Called a doctor.','Went to work.']]},
 {title:'A New Skill',variants:[['Leo','cooking','a simple soup','his neighbour'],['Anna','photography','a photo exhibition','her friend'],['Sam','English','a short presentation','his colleague']],text:(n,p,o,t)=>`${n} wanted to try something new and decided to learn ${p}. At first, it was difficult to find time after work. ${n} set a goal to practise for fifteen minutes every evening. One day, ${t} offered to help. Together they prepared ${o}. ${n} made a few mistakes, but did not give up. After a month, ${n} could see real progress and felt proud of the effort.`,q:(n,p,o,t)=>[['What did '+n+' want to learn?',p,'driving','swimming'],['How long did '+n+' plan to practise each evening?','15 minutes','5 minutes','one hour'],['Who offered to help?',t,'a bus driver','a doctor']]},
 {title:'An Unexpected Meeting',variants:[['Nora','a café','a former colleague','a new job'],['Alex','a park','an old classmate','a new course'],['Kate','a bookstore','a neighbour','a new hobby']],text:(n,p,o,t)=>`Last Sunday, ${n} went to ${p} to relax. While looking around, ${n} came across ${o}. They had not seen each other for a long time. They talked about ${t} and shared news about their families. Before leaving, they decided to meet up again the following week. ${n} was glad to have gone out that day. Sometimes a simple visit can turn into a lovely surprise.`,q:(n,p,o,t)=>[['Where did '+n+' go?',p,'a hospital','an airport'],['Who did '+n+' meet?',o,'a stranger','a manager'],['When did they plan to meet again?','the following week','that evening','next year']]},
 {title:'Getting Ready',variants:[['Maya','a job interview','a clean shirt','a friend'],['Eric','an English lesson','a notebook','a colleague'],['Sofia','a weekend trip','a warm jacket','a neighbour']],text:(n,p,o,t)=>`${n} was looking forward to ${p}, but there was a lot to do. The night before, ${n} put ${o} by the door and checked the time. In the morning, the alarm did not go off. ${n} got ready quickly and called ${t} to explain the delay. Luckily, there was still enough time to arrive. After that experience, ${n} decided to plan ahead and check the alarm every evening.`,q:(n,p,o,t)=>[['What was '+n+' preparing for?',p,'a birthday party','a visit to the dentist'],['What went wrong?','The alarm did not go off.','The door was locked.','The train was cancelled.'],['What did '+n+' decide to do?','Check the alarm every evening.','Stop making plans.','Buy a car.']]},
 {title:'A Helpful Neighbour',variants:[['Ben','a chair','the living room','a screwdriver'],['Lily','a shelf','the kitchen','a drill'],['Max','a small table','the bedroom','a hammer']],text:(n,p,o,t)=>`${n} bought ${p} for ${o} but did not know how to put it together. The instructions were not clear, and ${n} needed ${t}. Instead of spending hours trying alone, ${n} knocked on the neighbour’s door and asked for help. The neighbour brought the right tool and explained each step. They finished the job in less than an hour. ${n} thanked the neighbour and offered to help next time.`,q:(n,p,o,t)=>[['What did '+n+' buy?',p,'a bicycle','a phone'],['What tool was needed?',t,'a spoon','a pencil'],['Who helped?', 'the neighbour','a cashier','a teacher']]},
 {title:'A Better Evening',variants:[['Iris','a walk','the river','a podcast'],['Tom','a bike ride','the park','a book'],['Eva','a short walk','the neighbourhood','some music']],text:(n,p,o,t)=>`After a busy day, ${n} felt tired and needed to wind down. Instead of looking at a phone all evening, ${n} went for ${p} near ${o}. The fresh air helped, and the streets were quiet. When ${n} got back home, there was time to enjoy ${t}. By ten o’clock, ${n} felt much more relaxed. The next day, ${n} decided to make time for this simple routine again.`,q:(n,p,o,t)=>[['How did '+n+' feel after work?','tired','excited about a party','hungry for lunch'],['Where did '+n+' go?',o,'the airport','a shopping centre'],['What did '+n+' enjoy at home?',t,'a football match','a meeting']]}
];
const storyPool=Array.from({length:3},(_,j)=>scenarios.map((s,i)=>({id:`${i}-${j}`,title:s.title,text:s.text(...s.variants[j]),questions:s.q(...s.variants[j]),theme:i,genre:'daily',level:'A2+'}))).flat().concat(window.EP29Story.stories);
function state(){const a=get(SK,{});return {...a,current:a.current||storyPool[0].id,done:a.done||{},records:a.records||{},prefs:{genre:'auto',level:'auto',...(a.prefs||{})}}}
function strength(w){const g=window.EnglishPocket25?.grade(w);const miss=(g?.recall?.errors||0)+(g?.listening?.errors||0)+(g?.usage?.errors||0);return 1+Math.min(5,miss)+(ep202Hard(w)?3:0)+(Number(w.srs?.due||0)>0&&w.srs.due<=Date.now()?2:0)+(w.text.includes(' ')?2:0);}
function matches(story,pool=known()){return EP29Story.contextual(story,pool,vocabFor(story)).sort((a,b)=>strength(b.w)-strength(a.w)).slice(0,4);}
const vocab=[
 [['ask for help','asked for help','просити допомоги'],['get off','got off','виходити з транспорту'],['work out','worked out','вдало закінчуватися']],
 [['try something new','try something new','спробувати щось нове'],['set a goal','set a goal','поставити мету'],['give up','give up','здаватися']],
 [['come across','came across','випадково натрапити'],['meet up','meet up','зустрітися'],['share news','shared news','ділитися новинами']],
 [['look forward to','looking forward to','з нетерпінням чекати'],['go off','go off','задзвонити (про будильник)'],['plan ahead','plan ahead','планувати заздалегідь']],
 [['put together','put it together','збирати (предмет)'],['ask for help','asked for help','просити допомоги'],['knock on the door','knocked on the neighbour’s door','постукати у двері']],
 [['wind down','wind down','розслабитися'],['get back home','got back home','повернутися додому'],['make time for','make time for','знайти час для']]
];
function vocabFor(story){return (story.terms||vocab[story.theme]||[]).map(([text,surface,meaning])=>({text,surface,meaning,example:(story.text.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[]).find(x=>EP29Story.occurrence(x,surface))?.trim()||''})).filter(x=>x.example)}
function nextStory(s,cur){const pool=known(),scores=new Map(pool.map(w=>[w.id,strength(w)]));return EP29Story.pick(storyPool,s,cur,x=>EP29Story.contextual(x,pool,vocabFor(x)).map(m=>scores.get(m.w.id)||0).sort((a,b)=>b-a).slice(0,4).reduce((n,v)=>n+v,0));}
let storySpeaking=false,storyReadMode='read';
function stopStory(){if(storySpeaking){window.speechSynthesis?.cancel();storySpeaking=false}}
const navBeforeStory=nav;nav=function(tab){if(tab!=='words')stopStory();return navBeforeStory(tab)};
function drawStory(){
 stories.replaceChildren();const s=state(),story=storyPool.find(x=>x.id===s.current)||storyPool[0],r=s.records[story.id]||{answers:{},retell:'',cloze:[]};r.answers=r.answers||{};s.records[story.id]=r;
 const persist=()=>set(SK,s), target=EP29Story.recommendedLevel(s.done), matched=matches(story), genre=story.genre==='mystery'?'Детектив':story.genre==='serial'?'Серіал':'Повсякденна історія';
 const stats=E('div','ep28-progress',`${genre} · ${story.level||'A2+'} · ${storyPool.filter(x=>s.done[x.id]).length}/${storyPool.length} завершено`);const cover=E('img','ep30-cover');cover.alt='';cover.src='./signature-assets/'+(story.genre==='mystery'?'mystery':story.genre==='serial'?'serial':'daily')+'.svg';stories.append(E('div','ep30-kicker','STORY LAB · ENGLISH THROUGH STORIES'),cover,stats,E('h2','ep30-story-heading',story.title));const start=B('До тексту історії',()=>{if(storyReadMode==='listen'){stopStory();storyReadMode='read';r.mode='read';persist();text.hidden=false}text.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})},'btn ep30-reading-start');stories.append(start);
 if(matched.length&&(!story.solution||r.revealed))stories.append(P(`У цьому тексті знайдено ${matched.length} твоїх вивчених фраз. Складні — у пріоритеті.`));
 const text=E('div','ep28-story',story.clue&&!r.revealed?story.clue:story.text);text.lang='en';text.hidden=storyReadMode==='listen';const actions=E('div','row wrap');
 actions.append(B('Читати',()=>{stopStory();storyReadMode='read';r.mode='read';persist();text.hidden=false},'btn alt'),B('Слухати без тексту',()=>{if(!('speechSynthesis'in window)){toast('Озвучування недоступне у цьому браузері.');return}storyReadMode='listen';r.mode='listen';persist();text.hidden=true;storySpeaking=true;speakEnglish(story.clue&&!r.revealed?story.clue:story.text)},'btn alt'),B('Стоп',stopStory,'btn ghost small'));stories.append(actions,text,P('Після читання або слухання відповідай англійською. Першу відповідь збережемо окремо від повторної.'));
 let revealButton=null;const qs=E('div','ep28-questions');story.questions.forEach((q,i)=>{const item=E('div','ep28-question');item.append(E('strong','',`${i+1}. ${q[0]}`));const order=[1,2,3].sort((a,b)=>((a+i)%3)-((b+i)%3)),opts=[];for(const j of order){const btn=B(q[j],()=>{const first=r.answers[i]?.first??j;const attempts=(r.answers[i]?.attempts||0)+1;r.answers[i]={first,last:j,attempts};persist();for(const [k,option] of opts)option.setAttribute('aria-pressed',String(k===j));feedback.textContent=j===1?'✓ Правильно.':'Спробуй ще раз, можна перечитати текст.';updateSummary();if(revealButton)revealButton.disabled=story.questions.some((_,k)=>!r.answers[k])},'btn alt ep28-answer');btn.setAttribute('aria-pressed',String(r.answers[i]?.last===j));item.append(btn);opts.push([j,btn]);}const feedback=P(r.answers[i]?(r.answers[i].last===1?'✓ Правильно.':'Спробуй ще раз, можна перечитати текст.'):'');feedback.setAttribute('aria-live','polite');item.append(feedback);qs.append(item);
 function updateSummary(){summary.textContent=`Правильно зараз: ${story.questions.filter((_,k)=>r.answers[k]?.last===1).length}/${story.questions.length} · З першої спроби: ${story.questions.filter((_,k)=>r.answers[k]?.first===1).length}/${story.questions.length}`;}
 });
 const summary=P(`Правильно зараз: ${story.questions.filter((_,k)=>r.answers[k]?.last===1).length}/${story.questions.length} · З першої спроби: ${story.questions.filter((_,k)=>r.answers[k]?.first===1).length}/${story.questions.length}`);stories.append(qs,summary);
 if(story.solution&&!r.revealed){const mystery=E('div','ep28-question');mystery.append(E('strong','','Розкрий загадку'),P('Спершу відповідай на три запитання. Потім прочитай справжнє завершення.'));revealButton=B('Відкрити розгадку',()=>{stopStory();r.revealed=true;persist();storyReadMode='read';drawStory()},'btn alt');revealButton.disabled=story.questions.some((_,k)=>!r.answers[k]);mystery.append(revealButton);stories.append(mystery)}
 if(!story.solution||r.revealed){
 const terms=E('details','ep28-story-library');terms.append(E('summary','','Корисні фрази з історії'));for(const v of vocabFor(story)){const row=E('div','ep28-vocab-row');row.append(E('strong','',v.text),P(v.meaning),P(v.example));const existing=wordMatch(v.text);const b=B(existing?'У словнику ✓':'Додати до словника',()=>{if(wordMatch(v.text))return;mergeWords([{text:v.text,meaning:v.meaning,example:v.example,source:'story:'+story.title}]);if(wordMatch(v.text)){b.textContent='У словнику ✓';b.disabled=true;paint()}},'btn ghost small');b.disabled=!!existing;row.append(b);terms.append(row)}stories.append(terms);
 // Persist a fixed context queue and one retry per error. Only studied cards are eligible, including after reload.
 const section=E('div','ep28-question');section.append(E('strong','','Фрази в контексті'));const host=E('div');section.append(host);
 function renderCloze(){host.replaceChildren();const c=r.contextSession;if(!c){if(!matched.length){host.append(P('У цьому тексті поки немає збігів із вивченими картками. Нові вирази можна додати до словника.'));return}host.append(P('Пригадай вивчені фрази без підглядання.'),B('Почати пропуски',()=>{r.contextSession={tasks:matched.map(({w,example,surface,masked})=>({id:w.id,text:w.text,meaning:w.meaning,kind:'recall',example,surface,masked})),index:0,results:[],retry:[]};persist();renderCloze()},'btn alt small'));return}
  if(c.index>=c.tasks.length){host.append(P(`Практику завершено · самостійно ${c.results.filter(x=>!x.retry&&x.ok&&!x.assisted&&!x.skipped).length}/${c.results.filter(x=>!x.retry&&!x.skipped).length}`));return}
  const t=c.tasks[c.index],w=known().find(x=>x.id===t.id&&x.text===t.text);if(!w){c.index++;if(c.index===c.tasks.length&&c.retry.length){c.tasks.push(...c.retry);c.retry=[]}persist();renderCloze();return}
  host.append(P(`Фраза ${c.index+1}/${c.tasks.length}${t.retry?' · повтор помилки':''}`));const inner=E('div');host.append(inner);let committed=false;window.EnglishPocket24.renderTask(inner,t,res=>{if(committed)return ()=>renderCloze();committed=true;c.results.push({id:t.id,...res,retry:!!t.retry});r.cloze=[...(r.cloze||[]),{id:t.id,...res,at:Date.now()}].slice(-40);if(!t.retry&&!res.skipped&&(!res.ok||res.assisted))c.retry.push({...t,retry:true});c.index++;if(c.index===c.tasks.length&&c.retry.length){c.tasks.push(...c.retry);c.retry=[]}persist();return ()=>renderCloze()});
 }
 renderCloze();stories.append(section);
 }
 const ret=E('textarea','input');ret.rows=3;ret.value=r.retell||'';ret.placeholder=story.genre==='mystery'?'Explain the solution in 2–4 sentences. Which clue helped you?':'Retell the story in 2–4 sentences. What would you do?';ret.oninput=()=>{r.retell=ret.value.slice(0,8000);persist()};stories.append(E('strong','',story.genre==='mystery'?'Розгадка своїми словами':'Короткий переказ'),ret,P('Самоперевірка: хто, що сталося, чим закінчилося? Автоматичної оцінки граматики немає.'));
 const end=B('Завершити й відкрити нову історію',()=>{if(story.questions.some((_,i)=>r.answers[i]?.last!==1)||!clean(ret.value)||story.solution&&!r.revealed){toast('Дай правильні відповіді, відкрий розгадку (для детективів) та напиши короткий переказ');return}stopStory();s.done[story.id]={at:Date.now(),firstCorrect:story.questions.filter((_,i)=>r.answers[i]?.first===1).length,total:story.questions.length,mode:r.mode||'read'};r.completedAt=Date.now();s.current=nextStory(s,story.id).id;if(persist()===false)return;storyReadMode='read';drawStory();stories.scrollIntoView({block:'start',behavior:'instant'})});stories.append(end);
 const other=E('details','ep28-story-library');other.append(E('summary','','Історії та налаштування підбору'));
 const pref=E('div','ep29-story-prefs');const genreSel=E('select','input');for(const [v,l] of [['auto','Авто · мої фрази'],['daily','Повсякденні'],['mystery','Детективи'],['serial','Серіал Maya']])genreSel.add(new Option(l,v));genreSel.value=s.prefs.genre;const levelSel=E('select','input');for(const [v,l] of [['auto',`Авто · зараз ${target}`],['A2+','A2+'],['B1','B1']])levelSel.add(new Option(l,v));levelSel.value=s.prefs.level;const gl=E('label','','Жанр'),ll=E('label','','Складність');gl.append(genreSel);ll.append(levelSel);pref.append(gl,ll);const gallery=E('div','ep30-genre-grid');for(const [id,label] of [['daily','Повсякденні'],['mystery','Детективи'],['serial','Серіал Maya']]){const tile=B('',()=>{stopStory();s.prefs.genre=id;const pool=storyPool.filter(x=>x.genre===id);const chosen=pool.find(x=>!s.done[x.id])||pool[0];if(!chosen)return;s.current=chosen.id;persist();storyReadMode='read';drawStory();stories.scrollIntoView({block:'start'})},'ep30-genre');const im=E('img');im.alt='';im.src='./signature-assets/'+id+'.svg';tile.append(im,E('span','',label));tile.setAttribute('aria-pressed',String(s.prefs.genre===id));gallery.append(tile)}other.append(gallery);other.append(pref,P('Автопідбір враховує збіги з вивченими фразами та останні результати розуміння. Серіал іде послідовно. Це не визначення рівня CEFR.'));
 function savePrefs(){s.prefs={genre:genreSel.value,level:levelSel.value};persist();}genreSel.onchange=savePrefs;levelSel.onchange=savePrefs;
 other.append(B('Підібрати іншу історію',()=>{savePrefs();stopStory();s.current=nextStory(s,story.id).id;persist();storyReadMode='read';drawStory()},'btn alt small'));
 const select=E('select','input');storyPool.forEach((x,i)=>select.add(new Option(`${i+1}. ${x.title}${s.done[x.id]?' ✓':''}`,x.id)));select.value=story.id;select.onchange=()=>{stopStory();s.current=select.value;persist();storyReadMode='read';drawStory()};other.append(select,B('Історії курсу та Living Stories',()=>{stopStory();mode='legacy';applyMode();hub.open=true;ep21Mode='stories';ep21DrawHub();hub.scrollIntoView({block:'start'})},'btn ghost small'));stories.append(other);const browse=B('Переглянути жанри та історії',()=>{other.open=true;other.scrollIntoView({block:'start'})},'btn ghost small');start.after(browse);
}
// Reader: one persisted explicit opt-in, no browser confirm on each online click.
const online=E('div','box');online.append(E('strong','','Онлайн-переклад у читалці'),P('MyMemory отримує лише вибраний фрагмент після натискання «Онлайн». Не надсилай приватні тексти. Переклад зберігається локально.'));const check=E('input');check.type='checkbox';check.checked=EPStore.getItem(OK)==='yes';const ol=E('label','ep28-check');ol.append(check,document.createTextNode(' Дозволити онлайн-переклад без повторних запитів'));online.append(ol);check.onchange=()=>{if(check.checked)EPStore.setItem(OK,'yes');else EPStore.removeItem(OK)};D('settingsDialog').prepend(online);
const permission=E('div','ep28-consent');permission.id='ep28Consent';permission.hidden=true;permission.append(P('Для перекладу цей фрагмент буде надіслано до MyMemory. Дозвіл запам’ятається на цьому пристрої; його можна вимкнути у ⚙.'),B('Дозволити й перекласти',()=>{EPStore.setItem(OK,'yes');check.checked=true;permission.hidden=true;window.EP243.translate(true)},'btn small'),B('Не зараз',()=>permission.hidden=true,'btn ghost small'));D('trayStatus').parentElement.before(permission);
const priorLookup=readerLookup;readerLookup=function(...a){permission.hidden=true;return priorLookup(...a)};
D('trayClose').addEventListener('click',()=>permission.hidden=true);D('ep181Translate').textContent='Онлайн';D('traySave').textContent='У словник';const memory=[...D('translationTray').querySelectorAll('button')].find(b=>b.textContent.includes('Запам’ятати переклад'));if(memory)D('translationTray').querySelector('.ep28-translate-more')?.append(memory);
const prior=applySettings;applySettings=function(...args){const r=prior(...args);D('bookview').dataset.ep28Paper=settings.theme;return r};D('bookview').dataset.ep28Paper=settings.theme;
const foot=document.querySelector('.app>footer');if(foot)foot.textContent='English Pocket 30.0.0 · Warm Paper · A2+ → B1 · Дані на цьому пристрої';
applyMode();window.EP28={get mode(){return mode},selectMode,newRepeat,startSmart:(size,extra=false,ids=null)=>{const old=get(RK,null);if(!old||old.finished||!Array.isArray(old.tasks)){const due=RC.stats(words).due;const plan=newRepeat(size,extra&&!due,ids);if(plan.tasks.length)set(RK,plan)}selectMode("repeat")},storyPool,nextStory,makeTask,scheduledResult,drawRepeat,drawStory};
})();
