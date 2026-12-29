/* Real studio controller with an in-memory DOM and host APIs. No visual claims. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),C=require('./elite51-core'),DATA=require('./elite51-data'),R=require('./review41-core'),A=require('./adaptive42-core');
class N{
 constructor(t,c='',v=''){this.tag=t;this.cls=c;this.textContent=v;this.children=[];this.hidden=false;this.dataset={};this.parentNode=null;this.attrs={};this.classList={toggle(){},add(){},remove(){}};this.value='';}
 append(...xs){for(const x of xs){if(x.parentNode)x.remove();x.parentNode=this;this.children.push(x)}}
 prepend(...xs){for(const x of xs.reverse()){if(x.parentNode)x.remove();x.parentNode=this;this.children.unshift(x)}}
 replaceChildren(...xs){for(const x of this.children)x.parentNode=null;this.children=[];this.append(...xs)}
 before(x){if(this.parentNode){x.parentNode=this.parentNode;this.parentNode.children.splice(this.parentNode.children.indexOf(this),0,x)}}
 remove(){if(this.parentNode){const p=this.parentNode;p.children.splice(p.children.indexOf(this),1);this.parentNode=null}}
 setAttribute(k,v){this.attrs[k]=v}add(x){this.append(x)}addEventListener(){}querySelector(q){return this.children.find(x=>x.cls===q.replace(/^\./,''))||null}scrollIntoView(){}
}
const memory=new Map(),ids={},root=new N('body');for(const k of ['ep51Studio','wordListPane','booksList','readerMore','readerTools','settingsDialog','pageText','readerProgress','pageCount','todayPane','progressPane']){ids[k]=new N('div');root.append(ids[k])}ids.readerTools.append(new N('div','row'));const topics=[['a','A2',null,'Grammar',null,null,null,null,[[],[],[]]]];let counter=0;const copy=x=>JSON.parse(JSON.stringify(x));
const ctx={console,Date,Math,Number,String,Array,Promise,Set,Map,Intl,EP51Core:C,EP51Data:DATA,EP41Review:R,EP42Core:{...A},EP31GrammarTopics:topics,EP31Grammar:{read:()=>({items:{},history:[]})},EP322Learning:{showPlan(){},showStudio(){},showGrammar(){}},document:{getElementById:id=>ids[id],body:root},node:(...args)=>new N(...args),BTN:(t,fn,c)=>{const n=new N('button',c,t);n.click=fn;return n},Option:class extends N{constructor(t,v){super('option','',t);this.value=v}},parseLS:(k,d)=>memory.has(k)?copy(memory.get(k)):d,putLS:(k,v)=>{memory.set(k,copy(v));return true},uuid:()=>String(++counter),words:[],book:null,settings:{},applySettings(){},readerLabels(){},drawShelf(){},nav(){},stopSpeech(){},show(){},toast(){},activeTab:'read',wordMatch:()=>null,dbList:async()=>[],savedBookId:null,dbGet:async()=>null,mergeWords(){},window:null,addEventListener(){},scrollTo(){}};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync('elite51.js','utf8'),ctx);
function find(el,text){if(el.textContent===text)return el;return el.children.map(x=>find(x,text)).find(Boolean)}
const host=new N('div'),d=DATA.find(x=>x.id==='living-01'),a={contentId:d.id},persisted=[];let complete=false;ctx.EP51.renderRoute(host,a,()=>persisted.push(copy(a)),()=>complete=true);
assert.equal(host.children[0].cls,'a70-studio-workspace');const question=host.children[0].children.find(x=>x.cls.includes('a70-question'));assert(question);assert.equal(question.children.find(x=>x.tag==='progress').max,d.questions.length);assert.equal(question.children.filter(x=>x.cls==='ep51-option').length,3);assert(question.children.filter(x=>x.cls==='ep51-option').every(x=>x.dataset.letter));
const click=text=>{const x=find(host,text);assert(x,text);assert(!x.disabled,text+' disabled');x.click()};
click(d.questions[0][2]);click(d.questions[0][1]);click('Далі →');
assert.equal(a.run.answers[0],2);assert.equal(a.run.index,1);
// Resume the same exercise without resetting its first attempt.
ctx.EP51.renderRoute(host,a,()=>persisted.push(copy(a)),()=>complete=true);
for(let i=1;i<3;i++){click(d.questions[i][1]);click('Далі →')}
click('Завершити практику →');assert(complete);assert.equal(a.result,'2 / 3 з першої спроби');assert.equal(memory.get('elp-51-studio').events.length,3);
const listening=DATA.find(x=>x.track==='listening'),b={contentId:listening.id};ctx.EP51.renderRoute(host,b,()=>{},()=>{});
assert(find(host,listening.questions[0][1]).disabled);click('Показати текст (з підказкою)');click(listening.questions[0][1]);assert.equal(memory.get('elp-51-studio').events.at(-1).skill,'reading');
assert(ctx.EP51.routeStages(35).length===2);assert.notEqual(ctx.EP51.routeStages(35)[0].contentId,ctx.EP51.routeStages(35)[1].contentId);
console.log('Elite 51 studio controller: retries, first-attempt evidence, pause/resume, listening gate and adaptive route passed');

;(async()=>{await ctx.EP51.dashboard();assert(find(ids.todayPane,'Hello, Ujen!'));assert(find(ids.todayPane,'Книги'));assert(find(ids.todayPane,'Відео'));ctx.EP51.renderProgress();assert(find(ids.progressPane,'Твій прогрес'));assert(find(ids.progressPane,'До повторення'));assert(find(ids.progressPane,'Мовний профіль'));console.log('Editorial dashboard and dedicated progress controller passed')})().catch(e=>{console.error(e);process.exitCode=1});
