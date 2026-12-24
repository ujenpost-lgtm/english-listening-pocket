const assert=require('node:assert/strict'),C=require('./adaptive42-core.js'),R=require('./review41-core.js');
const n=Date.UTC(2026,11,24,12),D=R.DAY;
const card=(id,due=n-1)=>({id,text:id,meaning:'значення',srs:{due,last:n-D,reps:1,interval:1}});
const ws=Array.from({length:30},(_,i)=>card('w'+i));
const t=(id,level)=>[id,level,'','Topic '+id,null,null,null,null,Array.from({length:5},()=>['c'])];
const topics=[t('a','A2'),t('b','A2'),t('c','B1'),t('d','B2')];
for(const duration of [10,20,35]){const p=C.plan({words:ws,newCount:50,topics,duration,now:n});assert(p.minutes<=duration);assert.equal(p.actions[0].kind,'review');assert(!p.actions.some(x=>x.kind==='new'));assert(p.remainingDue>0);assert(p.actions.flatMap(x=>x.tasks||[]).every(x=>x[0]!=='d'))}
const p=C.plan({words:[],newCount:6,topics,duration:20,now:n});assert(p.actions.some(x=>x.kind==='new'));assert(p.actions.find(x=>x.kind==='grammar').tasks.every(x=>x[0]==='a'||x[0]==='b'));
const items={};for(const id of ['a','b'])for(let i=0;i<5;i++)items[id+':'+i]={attempts:1,lastOK:true,due:n+D};
assert.equal(C.grammarCandidates(topics,{items},n).ready,true);assert.equal(C.grammarCandidates(topics,{items},n).items[0].id,'c');
items['a:0']={attempts:1,lastOK:false,due:n-1};assert.equal(C.grammarCandidates(topics,{items},n).items[0].id,'a');
const w=card('one'),r={ok:true,assisted:false};assert.equal(C.vocabSummary([w],n).unknown,1);
assert(C.recordCard(w,{kind:'reverse'},r,n-D,'one'));assert(!C.recordCard(w,{kind:'reverse'},r,n-D,'one'));assert(C.recordCard(w,{kind:'reverse'},r,n,'two'));assert.equal(C.profile(w,n).category,'recognition');assert(!C.recordCard(w,{kind:'recall',retry:true},r,n,'retry'));
assert(C.recordCard(w,{kind:'reverse'},{ok:true,assisted:true},n+1,'fail'));assert.equal(C.profile(w,n+2).category,'unknown');assert.equal(C.chooseKind(w,false,false,0,n+2),'reverse');assert.equal(C.chooseKind(w,false,false,1,n+2),'reverse');
const active=card('active');active.srs=R.initial(active,3,n-2*D);active.srs=R.rate(active,3,n,{scheduled:true,production:true});assert.equal(C.profile(active,n).category,'active');
assert.equal(C.vocabSummary([active,w,{id:'new'}],n+2).studied,2);
const before=JSON.stringify(ws);C.plan({words:ws,topics,now:n});assert.equal(JSON.stringify(ws),before);
const extra=C.plan({words:[card('future',n+D)],topics:[],duration:10,now:n});assert.equal(extra.actions[0].kind,'extra');
console.log('Adaptive 42: time budgets, A2→B1, due-first, evidence, uniqueness, non-mutation passed');
