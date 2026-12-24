/* English Pocket 42 — deterministic adaptive planner and modality evidence. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./review41-core.js'):root.EP41Review);if(typeof module==='object'&&module.exports)module.exports=api;else root.EP42Core=api})(globalThis,function(R){
'use strict';
const roles={recall:'production',context:'context',audio:'listening',reverse:'recognition'};
const day=t=>{const d=new Date(t);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
function events(w,now=Date.now()){return (Array.isArray(w.ep42Evidence)?w.ep42Evidence:[]).filter(e=>e&&Object.values(roles).includes(e.role)&&Number.isFinite(e.at)&&e.at<=now&&e.at>0&&typeof e.ok==='boolean')}
function recordCard(w,t,r,now,event){if(t.retry||r.skipped||!roles[t.kind]||!event)return false;const a=events(w,now);if(a.some(e=>e.id===event))return false;w.ep42Evidence=[...a,{id:event,role:roles[t.kind],at:now,ok:!!r.ok&&!r.assisted,scheduled:!!t.scheduled}].slice(-96);return true}
function profile(w,now=Date.now()){const a=events(w,now),m=R.memory(w,now),by={};for(const role of Object.values(roles)){const es=a.filter(e=>e.role===role),good=es.filter(e=>e.ok&&e.at>(es.filter(x=>!x.ok).at(-1)?.at||0));by[role]={attempts:es.length,days:new Set(good.map(e=>day(e.at))).size,last:es.at(-1)||null}}
const active=new Set(m.productionDays).size>=2;const category=active?'active':by.recognition.days>=2?'recognition':'unknown';
const recall=R.recall(Math.max(0,(now-m.at)/R.DAY),m.stability);
return {by,category,recall,due:Number(w.srs?.due)<=now,failed:a.at(-1)?.ok===false||m.lastGrade===1};}
function vocabSummary(words,now=Date.now()){const out={active:0,recognition:0,unknown:0,studied:0};for(const w of words.filter(R.studied)){out.studied++;out[profile(w,now).category]++}return out}
function focusQueue(words,now=Date.now()){return words.filter(R.studied).map(w=>{const p=profile(w,now);return {w,p,score:(p.due?5:0)+(p.failed?4:0)+(1-p.recall)*5+(p.category==='active'?0:1)}}).sort((a,b)=>b.score-a.score||Number(a.w.srs.due)-Number(b.w.srs.due))}
function chooseKind(w,context,audio,i=0,now=Date.now()){const p=profile(w,now),available=['recall',...(context?['context']:[]),...(audio?['audio']:[]),'reverse'];const failed=available.filter(k=>p.by[roles[k]].last?.ok===false).sort((a,b)=>p.by[roles[b]].last.at-p.by[roles[a]].last.at);
if(failed.length)return failed[0];if(p.category!=='active'&&(R.memory(w,now).reviews+i)%3!==2)return 'recall';
const offset=i%available.length,order=[...available.slice(offset),...available.slice(0,offset)];return order.sort((a,b)=>p.by[roles[a]].attempts-p.by[roles[b]].attempts)[0]}
function grammarCandidates(topics,state,now=Date.now()){const items=state?.items||{},all=topics.filter(t=>['A2','B1'].includes(t[1])).flatMap(t=>t[8].map((_,i)=>({id:t[0],i,level:t[1],title:t[3],record:items[t[0]+':'+i]})));
const attempted=all.filter(x=>x.level==='A2'&&x.record?.attempts>0),ready=attempted.length>=8&&attempted.filter(x=>x.record.lastOK===true).length/attempted.length>=.7;
for(const x of all){const r=x.record;x.due=!!r&&Number(r.due)<=now;x.error=r?.lastOK===false;x.score=(x.due?100:0)+(x.error?50:0)+(!r?20:0)+(x.level===(ready?'B1':'A2')?12:0)-(r?.streak||0)}
const eligible=all.filter(x=>x.due||x.error||!x.record);eligible.sort((a,b)=>b.score-a.score||Number(a.record?.due||0)-Number(b.record?.due||0)||a.i-b.i);
return {ready,items:eligible,due:all.filter(x=>x.due).length}}
function plan({words=[],newCount=0,topics=[],grammar={},duration=20,now=Date.now()}={}){duration=[10,20,35].includes(duration)?duration:20;const due=R.stats(words,now).due,g=grammarCandidates(topics,grammar,now),actions=[];let left=duration;
const n=Math.min(due, duration===10?6:duration===20?12:20);if(n){actions.push({kind:'review',count:n,minutes:n});left-=n}
const limit=Math.min(Math.floor(left/2),duration===10?2:duration===20?4:6),selected=[],per={};for(const x of g.items){if(selected.length>=limit)break;if((per[x.id]||0)>=2)continue;per[x.id]=(per[x.id]||0)+1;selected.push(x)}
if(selected.length){actions.push({kind:'grammar',count:selected.length,minutes:selected.length*2,tasks:selected.map(x=>[x.id,x.i]),titles:[...new Set(selected.map(x=>x.title))]});left-=selected.length*2}
const fresh=due<=n?Math.min(Math.floor(left/2),Math.max(0,newCount),5):0;if(fresh){actions.push({kind:'new',count:fresh,minutes:fresh*2});left-=fresh*2}
if(!actions.length){const focus=focusQueue(words,now).filter(x=>!x.p.due).slice(0,Math.min(6,left));if(focus.length)actions.push({kind:'extra',count:focus.length,minutes:focus.length,ids:focus.map(x=>x.w.id)})}
return {duration,due,remainingDue:Math.max(0,due-n),grammarDue:g.due,ready:g.ready,actions,minutes:actions.reduce((s,x)=>s+x.minutes,0)}}
return {recordCard,profile,vocabSummary,focusQueue,chooseKind,grammarCandidates,plan};
});
