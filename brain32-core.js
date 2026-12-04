/* English Pocket 32 — pure, inspectable analytics and context/Coach Bridge contracts. */
'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP32Core=api;})(typeof globalThis==='object'?globalThis:this,()=>{
 const arr=x=>Array.isArray(x)?x:[], norm=x=>String(x??'').normalize('NFKC').replace(/[’‘ʼ]/g,"'").trim().toLowerCase().replace(/\s+/g,' '), clip=(x,n)=>typeof x==='string'?x.trim().slice(0,n):'', stamp=x=>Number.isFinite(x)&&x>0;
 function bounds(now=Date.now()){const end=new Date(now);end.setHours(0,0,0,0);end.setDate(end.getDate()+1);const start=new Date(end);start.setDate(start.getDate()-7);const prev=new Date(start);prev.setDate(prev.getDate()-7);return {start:+start,end:+end,prev:+prev};}
 const valid=r=>r&&stamp(r.at)&&typeof r.ok==='boolean';
 const score=rows=>({n:rows.length,correct:rows.filter(x=>x.ok).length,accuracy:rows.length?Math.round(100*rows.filter(x=>x.ok).length/rows.length):null});
 function model({grammar={},topics=[],words=[],context=[],vocabLog=[],coach=[],now=Date.now()}={}){
  const topicMap=new Map(topics.map(t=>[t[0],t])), history=arr(grammar.history).filter(r=>valid(r)&&topicMap.get(r.id)?.[8]?.[r.i]&&r.at<=now), c=arr(context).filter(r=>r&&stamp(r.at)&&r.at<=now), b=bounds(now), within=(rows,lo,hi)=>rows.filter(r=>r.at>=lo&&r.at<hi);
  const errors=topics.map(t=>{const h=history.filter(r=>r.id===t[0]), recent=within(h,b.prev,b.end), unresolved=t[8].flatMap((q,i)=>{const x=grammar.items?.[t[0]+':'+i];return x?.lastOK===false?[{i,prompt:q[1],expected:q[2].split('|')[0],answer:clip(x.lastAnswer,300),explanation:q[4],at:x.last}]:[]});return {id:t[0],level:t[1],title:t[3],...score(recent),wrong:recent.filter(r=>!r.ok).length,unresolved,recurring:recent.filter(r=>!r.ok).length>=2};}).filter(t=>t.n||t.unresolved.length).sort((a,b)=>b.unresolved.length-a.unresolved.length||b.wrong-a.wrong||b.n-a.n);
  const vocab=arr(words).filter(w=>w&&typeof w.id==='string'&&clip(w.text,300)).map(w=>({id:w.id,text:w.text,meaning:w.meaning||'',example:w.example||'',source:w.source||'',studied:!!w.studied,due:!!w.studied&&Number(w.srs?.due||0)<=now,skills:Object.fromEntries(['recall','listening','usage'].map(s=>{const events=arr(w.ep25Brain?.events).filter(e=>valid(e)&&e.at<=now&&e.skill===s), r=events.slice(-8);return [s,{n:r.length,independent:r.filter(e=>e.ok&&!e.assisted).length,misses:r.filter(e=>!e.ok||e.assisted).length}]}))}));
  const focus=vocab.filter(w=>w.studied).sort((a,b)=>rank(b)-rank(a)||a.id.localeCompare(b.id));
  function rank(w){return (w.due?20:0)+Object.values(w.skills).reduce((n,x)=>n+x.misses*4+(x.n===0?2:0),0);}
  const logs=arr(vocabLog).filter(x=>x&&stamp(x.at)&&x.at<=now&&typeof x.correct==='boolean');
  const events=vocab.flatMap(w=>Object.entries(w.skills).filter(([,s])=>s.n).map(([skill,s])=>({id:w.id,skill,...s})));
  const recent=within(history,b.start,b.end), previous=within(history,b.prev,b.start), ctx=within(c,b.start,b.end), self=within(logs,b.start,b.end);
  const days=[];for(let d=new Date(b.start);+d<b.end;d.setDate(d.getDate()+1)){const next=new Date(d);next.setDate(next.getDate()+1);days.push({at:+d,grammar:within(recent,+d,+next).length,vocab:within(self,+d,+next).length,context:within(ctx,+d,+next).length});}
  return {bounds:b,errors,focus,vocab,skills:events,coach:arr(coach),week:{grammar:score(recent),previous:score(previous),vocab:score(self.map(x=>({...x,ok:x.correct}))),context:score(ctx.filter(valid)),free:ctx.filter(x=>x.kind==='free').length,activeDays:days.filter(x=>x.grammar+x.vocab+x.context>0).length,days},context:c};
 }
 // Curated natural sentences; accepted answers test the grammatical blank, not free text.
 const patterns=[
 ['get carried away','present-simple','I sometimes ___ (get) carried away when I talk about books.','get','Present Simple: I + base verb.'],
 ['get along with','questions','How well ___ (do) you get along with your colleagues?','do','Questions: do + you + base verb.'],
 ['put up with','modals','You don’t have to ___ (put) up with rude behaviour.','put','After have to, use the base form.'],
 ['come across','present-perfect','I have ___ (come) across this phrase before.','come','Present Perfect: have + past participle.'],
 ['came across','past-simple','Yesterday I ___ (come) across an interesting article.','came','Past Simple: come → came.'],
 ['bring up','past-simple','She ___ (bring) up an important point yesterday.','brought','Past Simple: bring → brought.'],
 ['ever since','present-perfect','I ___ (have / live) here ever since I moved to Canada.','have lived|have been living','Ever since marks a period continuing to now.'],
 ['keep up with','modals','You should ___ (keep) up with the news.','keep','After should, use the base form.'],
 ['get to the bottom of it','future','I will ___ (get) to the bottom of it.','get','Will + base form.'],
 ['go off on a tangent','present-simple','He often ___ (go) off on a tangent.','goes','Present Simple: he + goes.'],
 ['look forward to','gerund-inf','I look forward to ___ (meet) you.','meeting','To is a preposition here; use -ing.'],
 ['make a decision','present-perfect','We have ___ (make) a decision already.','made','Have + past participle: made.'],
 ['be used to','gerund-inf','I am used to ___ (work) late.','working','Be used to + noun or -ing.'],
 ['run out of patience','past-simple','I ___ (run) out of patience yesterday.','ran','Past Simple: run → ran.'],
 ['out and about','present-simple','I ___ (be) out and about today. (Use am/is/are.)','am','I + am.'],
 ['so far','present-perfect','So far, we ___ (have / finish) three tasks.','have finished','So far links a period to now.'],
 ['as a consequence','linkers','It rained all night. ___ a consequence, the road was flooded.','as','As a consequence introduces a result.'],
 ['at that point','past-cont','At that point, I ___ (be / wait) for the bus.','was waiting','Past Continuous: was + -ing.']
 ];
 function makeTasks(m,topics,limit=6){const out=[], used=new Set(), ids=new Set(topics.map(t=>t[0]));const focus=m.focus.slice(0,100);const prior=new Map(),last=new Map();for(const x of m.context){prior.set(x.cardId,Math.max(prior.get(x.cardId)||0,x.at));if(!last.has(x.cardId)||x.at>=last.get(x.cardId).at)last.set(x.cardId,x);}const rank=new Map(focus.map((w,i)=>[w.id,i]));focus.sort((a,b)=>Number(last.get(b.id)?.ok===false)-Number(last.get(a.id)?.ok===false)||(prior.get(a.id)||0)-(prior.get(b.id)||0)||rank.get(a.id)-rank.get(b.id));
 for(const w of focus){const p=patterns.find(p=>norm(p[0])===norm(w.text));if(!p||!ids.has(p[1]))continue;out.push({kind:'closed',cardId:w.id,phrase:w.text,meaning:w.meaning,topicId:p[1],prompt:p[2],expected:p[3],explanation:p[4]});used.add(w.id);if(out.length>=Math.min(4,limit))break;}
 const grammarIds=[...m.errors.filter(x=>x.unresolved.length||x.wrong).map(x=>x.id),...m.context.filter(x=>x.ok===false&&ids.has(x.topicId)).slice(-12).reverse().map(x=>x.topicId)];const fallback=topics.filter(t=>t[1]==='B1').map(t=>t[0]);const choices=[...new Set([...grammarIds,...fallback])];
 for(const w of [...focus.filter(w=>!used.has(w.id)),...focus.filter(w=>used.has(w.id))]){if(out.length>=limit||!choices.length)break;const id=choices[out.filter(x=>x.kind==='free').length%choices.length],t=topics.find(t=>t[0]===id);out.push({kind:'free',cardId:w.id,phrase:w.text,meaning:w.meaning,topicId:id,prompt:'Склади власне речення з цією фразою та зазначеною граматичною конструкцією. За потреби зміни форму фрази.',example:w.example,rule:t[4],guide:t[5]});if(out.filter(x=>x.kind==='free').length>=2&&out.length>=Math.min(limit,focus.length))break;}
 return out.slice(0,limit);}
 function check(task,answer){return task.kind==='closed'&&task.expected.split('|').some(x=>norm(x)===norm(answer).replace(/[.!?]$/,''));}
 function validateImport(data,knownPacks=[],seen=[]){if(!data||data.schema!=='english-pocket-coach-result/1'||typeof data.packId!=='string'||!knownPacks.includes(data.packId)||typeof data.resultId!=='string'||!data.resultId.trim()||data.resultId.length>120||seen.includes(data.packId+'|'+data.resultId)||!Array.isArray(data.corrections)||data.corrections.length>30)throw Error('Невідомий пакет, повторний імпорт або неправильний формат.');const corrections=data.corrections.map(x=>{if(!x||!clip(x.original,500)||!clip(x.better,500))throw Error('Кожне виправлення потребує original і better.');return {original:clip(x.original,500),better:clip(x.better,500),reason:clip(x.reason,500),topic:clip(x.topic,100)};});return {packId:data.packId,resultId:data.resultId,corrections,summary:clip(data.summary,1500),at:Date.now()};}
 return {model,bounds,makeTasks,check,validateImport,patterns};
});
