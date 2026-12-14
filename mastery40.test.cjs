const assert=require('node:assert/strict'),C=require('./mastery36-core.js'),D=C.DAY;
const make=(at,ok=true)=>({module:0,q:0,at,ok});const modules=[['a',0,0,0,0,[['Q','A','B|C','rule']]]];
let items={'0:0':{streak:7,lastOK:true,due:99*D}},h=[make(0),make(D)];C.checkpoint(items,h,D);assert.equal(items['0:0'].mastery40.streak,2);assert.equal(C.profile(items,[],modules,D)[0].solid,1); // survives truncation
items['0:0']=C.record(items['0:0'],true,2*D);assert.equal(items['0:0'].mastery40.streak,2);assert.equal(items['0:0'].due,4*D);
items['0:0']=C.record(items['0:0'],true,4*D);assert.equal(items['0:0'].streak,3);assert.equal(items['0:0'].due,11*D);
items['0:0']=C.record(items['0:0'],false,5*D);assert.equal(items['0:0'].streak,0);assert.equal(C.profile(items,[],modules,5*D)[0].solid,0);
items['0:0']=C.record(items['0:0'],true,5*D+1);assert.equal(items['0:0'].streak,0);assert.equal(items['0:0'].due,6*D);
assert.equal(C.evidence([make(0),make(1000)],0,0,1000).streak,1);
let unknown={'0:0':{streak:9,lastOK:true,due:20*D}};C.checkpoint(unknown,[],D);assert.equal(C.profile(unknown,[],modules,D)[0].solid,0);
const rows=[...Array.from({length:9},(_,q)=>({module:0,q,attempted:true,due:1,lastOK:true})),...Array.from({length:25},(_,q)=>({module:1,q,attempted:false,due:null,lastOK:null})),...Array.from({length:5},(_,q)=>({module:2,q,attempted:true,due:999,lastOK:false}))];const sel=C.choose([{rows}],'mixed',12,100);assert(sel.filter(r=>r.module===0).length>=6);assert(sel.some(r=>r.module===1));assert(sel.some(r=>r.module===2));assert.equal(new Set(sel.map(r=>`${r.module}:${r.q}`)).size,12);
const q=['Q','A','B|C|D','why'];assert.deepEqual(C.choices(q,'seed',0,0),C.choices(q,'seed',0,0));assert.equal(new Set(Array.from({length:30},(_,i)=>C.choices(q,String(i),0,0).join(''))).size>1,true);
console.log('Mastery: retention, migration, due dates, failure, mixed queue and shuffle passed');
