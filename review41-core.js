/* Vocabulary scheduler: FSRS-4.5 memory equations (default weights), with
   English Pocket learning steps, due-only promotion and conservative legacy
   migration. Reference: https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm/259410b810c39a3bd46f5a2f96e89a4110246813 */
'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP41Review=api})(globalThis,()=>{
 const DAY=86400000, MIN=60000, target=.9, factor=19/81;
 const W=[.4872,1.4003,3.7145,13.8206,5.1618,1.2298,.8975,.031,1.6474,.1367,1.0461,2.1072,.0793,.3246,1.587,.2272,2.8755];
 const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
 const finite=(x,otherwise=0)=>Number.isFinite(Number(x))?Number(x):otherwise;
 const d0=g=>clamp(W[4]-(g-3)*W[5],1,10);
 const recall=(days,s)=>Math.pow(1+factor*Math.max(0,days)/Math.max(.01,s),-.5);
 const daysFor=(s,r=target)=>s/factor*(Math.pow(clamp(r,.7,.99),-2)-1);
 const studied=w=>!!(w?.meaning&&w.srs&&(finite(w.srs.reps)>0||finite(w.srs.last)>0||w.recallHistory?.length));
 const isState=s=>s?.v===1&&Number.isFinite(s.stability)&&s.stability>0&&Number.isFinite(s.difficulty)&&s.difficulty>=1&&s.difficulty<=10&&Number.isFinite(s.at)&&s.at>0&&Array.isArray(s.successDays)&&Array.isArray(s.productionDays)&&Number.isFinite(s.reviews);
 const date=at=>{const d=new Date(at);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 function evidence(w,now=Date.now()){
  const h=Array.isArray(w?.recallHistory)?w.recallHistory:[], good=new Set(), prod=new Set();
  for(const r of h){if(!r||typeof r.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.day)||r.day>date(now))continue;
   if(!r.ok){good.clear();prod.clear();continue}
   if(['test','srs','context','ep24-recall','review41-production','review41-context'].includes(r.kind)){good.add(r.day);if(['test','context','ep24-recall','review41-production','review41-context'].includes(r.kind))prod.add(r.day)}
  }return {successDays:[...good].sort().slice(-24),productionDays:[...prod].sort().slice(-24)};
 }
 function memory(w,now=Date.now()){
  const legacy=w?.srs||{},s=legacy.fsrs41;if(isState(s)&&s.at<=now)return {...s,successDays:[...s.successDays],productionDays:[...s.productionDays]};
  // Old due date stays unchanged; no fictitious historical ratings are created.
  const interval=finite(legacy.interval,1),stability=clamp(interval>0?interval:1,.05,36500),difficulty=clamp(finite(w?.p20Memory?.difficulty,5.5),1,10),at=clamp(finite(legacy.last,now)||now,1,now);
  return {v:1,stability,difficulty,at,reviews:0,...evidence(w,now)};
 }
 function status(w,now=Date.now()){
  if(!studied(w))return 'new';
  const s=memory(w,now),days=[...new Set(s.successDays)].sort(),span=days.length>1?(Date.parse(days.at(-1))-Date.parse(days[0]))/DAY:0;
  // A learned card needs recall on three dates, over at least four days,
  // with independently produced English on at least two of those dates.
  return days.length>=3&&span>=4&&new Set(s.productionDays.filter(d=>days.includes(d))).size>=2?'mastered':'learning';
 }
 function stats(words,now=Date.now()){
  let newCount=0,learning=0,mastered=0,due=0,missing=0,reviewedToday=0;
  for(const w of words){if(!w.meaning)missing++;const st=status(w,now);if(st==='new')newCount++;else if(st==='mastered')mastered++;else learning++;
   if(studied(w)&&finite(w.srs.due)<=now)due++;
   if(studied(w)&&finite(w.srs.last)>0&&finite(w.srs.last)<=now&&date(finite(w.srs.last))===date(now))reviewedToday++;
  }return {total:words.length,newCount,learning,mastered,due,missing,reviewedToday};
 }
 function rate(w,g,now=Date.now(),opt={}){
  if(!studied(w)||!Number.isInteger(g)||g<1||g>4)return null;
  const prev=w.srs,s=memory(w,now),oldDue=finite(opt.dueAt,finite(prev.due)),scheduled=opt.scheduled===true&&oldDue<=now;
  if(opt.retry||(!scheduled&&g>1))return {...prev,fsrs41:s}; // early success and same-session retries are practice only.
  const elapsed=Math.max(0,(now-s.at)/DAY),r=recall(elapsed,s.stability),d=s.difficulty,S=s.stability;
  let nextS;
  if(g===1)nextS=Math.min(S,W[11]*Math.pow(d,-W[12])*(Math.pow(S+1,W[13])-1)*Math.exp(W[14]*(1-r)));
  else nextS=S*(1+Math.exp(W[8])*(11-d)*Math.pow(S,-W[9])*Math.expm1(W[10]*(1-r))*(g===2?W[15]:1)*(g===4?W[16]:1));
  nextS=clamp(nextS,.05,36500);
  const nextD=clamp(W[7]*d0(3)+(1-W[7])*(d-W[6]*(g-3)),1,10);
  let minutes=g===1?10:Math.max(1,Math.round(daysFor(nextS)))*1440;
  if(g===2)minutes=Math.min(minutes,Math.max(1440,Math.round(daysFor(S))*1440));
  // Hard is successful, but never grants a longer interval than Good.
  if(g===1&&!scheduled)minutes=Math.min(minutes,Math.max(0,(oldDue-now)/MIN));
  const stamp=date(now),good=g===1?[]:[...new Set([...s.successDays,stamp])].slice(-24),prod=g===1?[]:opt.production?[...new Set([...s.productionDays,stamp])].slice(-24):s.productionDays;
  return {...prev,interval:minutes/1440,due:now+minutes*MIN,last:now,reps:finite(prev.reps)+1,streak:g===1?0:finite(prev.streak)+1,step:g===1?0:finite(prev.streak)+1,lapses:finite(prev.lapses)+(g===1?1:0),fsrs41:{v:1,stability:nextS,difficulty:nextD,at:now,reviews:s.reviews+1,successDays:good,productionDays:prod,lastGrade:g}};
 }
 function initial(w,grade,now=Date.now()){
  const g=clamp(Math.round(grade),1,4),S=W[g-1],minutes=g===1?10:g===2?360:1440,day=date(now);
  return {...w.srs,interval:minutes/1440,due:now+minutes*MIN,last:now,fsrs41:{v:1,stability:S,difficulty:d0(g),at:now,reviews:0,successDays:g===1?[]:[day],productionDays:g===1?[]:[day],lastGrade:g}};
 }
 function queue(words,size=12,now=Date.now(),extra=false){
  const valid=words.filter(studied),due=valid.filter(w=>finite(w.srs.due)<=now).sort((a,b)=>finite(a.srs.due)-finite(b.srs.due)||memory(b,now).difficulty-memory(a,now).difficulty);
  const dueIds=new Set(due.map(w=>w.id));
  const optional=valid.filter(w=>!dueIds.has(w.id)).sort((a,b)=>recall((now-memory(a,now).at)/DAY,memory(a,now).stability)-recall((now-memory(b,now).at)/DAY,memory(b,now).stability)||finite(a.srs.last)-finite(b.srs.last));
  return (extra?optional:due).slice(0,clamp(size,1,30));
 }
 function forecast(words,now=Date.now()){return Array.from({length:7},(_,i)=>{const d=new Date(now);d.setHours(0,0,0,0);d.setDate(d.getDate()+i);const end=new Date(d);end.setDate(end.getDate()+1);return {day:date(+d),count:words.filter(w=>studied(w)&&finite(w.srs.due)>now&&finite(w.srs.due)>=+d&&finite(w.srs.due)<+end).length}})}
 return {DAY,MIN,target,recall,daysFor,studied,memory,status,stats,rate,initial,queue,forecast};
});
