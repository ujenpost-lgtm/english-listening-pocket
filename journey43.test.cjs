// Exercise the actual journey controller against deterministic in-memory widget doubles.
// Browser geometry, IndexedDB and native gestures are covered by tests/browser43.py.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const memory=new Map();
class N{
 constructor(t,c='',v=''){this.tag=t;this.cls=c;this.textContent=v;this.children=[];this.hidden=false;this.dataset={};this.parentNode=null;this.classList={remove(){},add(){}};this.attrs={}}
 append(...xs){for(const x of xs){if(x.parentNode)x.remove();x.parentNode=this;this.children.push(x)}}
 replaceChildren(...xs){for(const x of this.children)x.parentNode=null;this.children=[];this.append(...xs)}
 before(x){this.parentNode.insertBefore(x,this)}
 insertBefore(x,next){if(x.parentNode)x.remove();const i=this.children.indexOf(next);x.parentNode=this;if(i<0)this.children.push(x);else this.children.splice(i,0,x)}
 remove(){if(this.parentNode){const p=this.parentNode;p.children.splice(p.children.indexOf(this),1);this.parentNode=null}}
 get nextSibling(){return this.parentNode?.children[this.parentNode.children.indexOf(this)+1]||null}
 querySelector(){return null}setAttribute(k,v){this.attrs[k]=v}closest(){return this.parentNode}
}
const clone=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
function build(withStudio=false){
 const ids={};const n=(id,par)=>{const el=new N('div');ids[id]=el;if(par)par.append(el);return el};
 const lib=n('libraryView'),add=n('add',lib),file=n('bookFile',add),label=new N('label');add.querySelector=q=>q==='label'?label:null;
 for(const k of ['booksList','bookSearch','continueReading','ep40BookSort'])n(k,lib);ids.bookSearch.value='';
 const grammar=n('grammarPane'),nav=n('ep322LearningNav',grammar),plan=n('ep42Plan',grammar),gram=n('ep322Grammar',grammar);gram.hidden=true;
 const w=n('wordsPane'),review=n('reviewPane',w),repeat=n('ep28Repeat',review),lesson=n('lessonFlow',review);let observer;
 const c={console,Date,Math,Number,String,Array,Promise,queueMicrotask,document:{getElementById:k=>ids[k]},node:(...args)=>new N(...args),BTN:(t,f,cl)=>{const b=new N('button',cl,t);b.click=f;return b},parseLS:(k,d)=>memory.has(k)?clone(memory.get(k)):d,putLS:(k,v)=>{memory.set(k,clone(v));return true},settings:{},applySettings(){},drawShelf(){},dbList:async()=>[],keyText:x=>x.toLowerCase(),savedBookId:null,words:[],newCandidates:()=>[],lessonForToday:()=>null,EP42Core:{plan:()=>({actions:[{kind:'review',count:1,minutes:1},{kind:'grammar',count:1,minutes:2,tasks:[['a',0]]}]})},
 EP31GrammarTopics:[],EP31Grammar:{read:()=>({session:clone(memory.get('g'))}),startAdaptive(){if(!memory.get('g')||memory.get('g').done)memory.set('g',{done:false,tasks:[{}],results:[]})}},
 EP28:{startSmart(){if(!memory.get('elp-28-repeat')||memory.get('elp-28-repeat').finished)memory.set('elp-28-repeat',{id:'r',tasks:[{}],index:0,finished:false,results:[]})},storyPool:[{id:'s',text:'A story.',title:'Story',questions:[['Question','Yes','No','Maybe']]}]},
 EP42:{},EP322Learning:{showPlan(){c.EP42.renderPlan(plan)}},nav(){},stopSpeech(){},speakEnglish(){},uuid:()=>Math.random().toString(),MutationObserver:class{constructor(cb){this.cb=cb}observe(){observer=this}disconnect(){if(observer===this)observer=null}},window:null,scrollTo(){},confirm:()=>true};if(withStudio)c.EP51={routeStages:()=>[{kind:'studio',title:'Living English',titleDetail:'Example',contentId:'x',count:1,minutes:4}],renderRoute(host,a,persist,done){host.append(c.BTN('Finish studio',()=>{a.done=true;a.result='1 / 1';persist();done()}))}};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('journey43.js','utf8'),c);
 const find=(text,el=plan)=>el.textContent===text?el:el.children.map(x=>find(text,x)).find(Boolean);return {ids,c,find,click:t=>{const b=find(t);assert(b,t);b.click()},changed:()=>observer?.cb()}
}
memory.set('elp-42-duration',10);
let a=build();a.click('Почати урок →');assert.notEqual(a.ids.ep28Repeat.parentNode,a.ids.reviewPane);
memory.set('elp-28-repeat',{id:'r',tasks:[{}],index:1,finished:true,results:[{ok:true}]});a.changed();a.click('Далі: Граматика →');assert.equal(a.ids.ep28Repeat.parentNode,a.ids.reviewPane);assert.notEqual(a.ids.ep322Grammar.parentNode,a.ids.grammarPane);
a.click('← Пауза');assert.equal(a.ids.ep322Grammar.parentNode,a.ids.grammarPane);
a=build();a.click('Продовжити урок →');assert.equal(memory.get('elp-43-journey').index,1);
memory.set('g',{done:true,tasks:[{}],results:[{ok:true}]});a.changed();a.click('Завершити урок →');assert(a.find('Урок завершено'));assert.equal(memory.get('elp-43-journey').index,2);
assert.equal(memory.get('elp-43-journey').steps[0].result,'1 / 1 самостійно');assert.equal(memory.get('elp-43-journey').steps[1].result,'1 / 1 правильно');
console.log('Journey 43 controller: review, grammar, pause, reload, restore and summary passed');

memory.clear();memory.set('elp-42-duration',20);a=build(true);a.click('Почати урок →');
memory.set('elp-28-repeat',{id:'r',tasks:[{}],index:1,finished:true,results:[{ok:true}]});a.changed();a.click('Далі: Граматика →');
memory.set('g',{done:true,tasks:[{}],results:[{ok:true}]});a.changed();a.click('Далі: Living English →');a.click('Finish studio');a.click('Завершити урок →');assert(a.find('Урок завершено'));assert.equal(memory.get('elp-43-journey').steps[2].result,'1 / 1');
console.log('Journey: new Studio stage integration passed');
