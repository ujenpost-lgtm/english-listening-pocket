'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP36Core=api})(globalThis,()=>{
 const DAY=86400000, intervals=[1,3,7,14,30];
 const initial=()=>({v:1,streak:0,due:null,lastOK:null,lastAt:null,attempts:0});
 function advance(old,ok,at){const s={...old}; if(!Number.isFinite(at)||typeof ok!=='boolean'||(s.lastAt!==null&&at<s.lastAt))return s;
  s.lastAt=at;s.lastOK=ok;s.attempts++;
  if(!ok){s.streak=0;s.due=at+DAY;return s}
  if(s.due===null||at>=s.due){s.streak++;s.due=at+intervals[Math.min(s.streak-1,intervals.length-1)]*DAY}
  return s;
 }
 function stateFrom(history,module,q,now=Date.now()){let s=initial();for(const r of history.filter(r=>r&&r.module===module&&r.q===q&&typeof r.ok==='boolean'&&Number.isFinite(r.at)&&r.at<=now).sort((a,b)=>a.at-b.at))s=advance(s,r.ok,r.at);return s;}
 function valid(s){return s&&s.v===1&&Number.isInteger(s.streak)&&s.streak>=0&&Number.isInteger(s.attempts)&&s.attempts>=0&&(s.due===null||Number.isFinite(s.due))&&(s.lastAt===null||Number.isFinite(s.lastAt))&&(s.lastOK===null||typeof s.lastOK==='boolean');}
 function checkpoint(items,history,now=Date.now()){
  // One-time conservative migration: derive from retained evidence only. Never infer mastery from old same-day streaks.
  const groups=new Map();for(const r of history){if(!r||!Number.isInteger(r.module)||!Number.isInteger(r.q)||typeof r.ok!=='boolean'||!Number.isFinite(r.at)||r.at>now)continue;const k=`${r.module}:${r.q}`;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
  for(const [k,old] of Object.entries(items)){if(!old||typeof old!=='object')continue;if(valid(old.mastery40))continue;let s=initial();for(const r of (groups.get(k)||[]).sort((a,b)=>a.at-b.at))s=advance(s,r.ok,r.at);if(!s.attempts){s.due=now;s.lastOK=typeof old.lastOK==='boolean'?old.lastOK:null;}items[k]={...old,mastery40:s};}
  return items;
 }
 function record(old,ok,at=Date.now()){
  const s=advance(valid(old?.mastery40)?old.mastery40:initial(),ok,at);
  return {...old,attempts:(old?.attempts||0)+1,correct:(old?.correct||0)+Number(ok),streak:s.streak,lastOK:s.lastOK,last:at,due:s.due,mastery40:s};
 }
 function evidence(history,module,q,now=Date.now()){const s=stateFrom(history,module,q,now);return {...s,solid:s.streak>=2&&s.due>now};}
 function profile(items,history,modules,now=Date.now()){
  return modules.map((m,i)=>{const rows=m[5].map((_,j)=>{const r=items[`${i}:${j}`],s=valid(r?.mastery40)?r.mastery40:stateFrom(history,i,j,now);const attempted=!!r||s.attempts>0;const due=s.due??(attempted?now:null);return {module:i,q:j,...s,attempted,lastOK:s.lastOK??r?.lastOK??null,due,solid:s.streak>=2&&due>now&&s.lastAt<=now};});return {module:i,total:rows.length,attempted:rows.filter(x=>x.attempted).length,solid:rows.filter(x=>x.solid).length,due:rows.filter(x=>x.attempted&&x.due!==null&&x.due<=now).length,wrong:rows.filter(x=>x.lastOK===false).length,rows};});
 }
 function choose(p,mode='due',limit=12,now=Date.now()){
  const rows=p.flatMap(m=>m.rows),sort=(a,b)=>(a.due??0)-(b.due??0)||a.module-b.module||a.q-b.q, due=rows.filter(r=>r.attempted&&r.due!==null&&r.due<=now).sort(sort),wrong=rows.filter(r=>r.lastOK===false).sort(sort),fresh=rows.filter(r=>!r.attempted).sort(sort);
  if(mode==='due')return due.slice(0,limit);if(mode==='wrong')return wrong.slice(0,limit);if(mode==='new')return fresh.slice(0,limit);if(mode!=='mixed')return [];
  const result=[],seen=new Set();function add(arr,n){let count=0;for(const r of arr){if(count>=n||result.length>=limit)break;const k=`${r.module}:${r.q}`;if(!seen.has(k)){seen.add(k);result.push(r);count++}}}
  add(due,Math.ceil(limit/2));add(wrong,Math.floor(limit/4));add(fresh,Math.floor(limit/4));add(due,limit);add(wrong,limit);add(fresh,limit);add(rows.filter(x=>x.attempted).sort(sort),limit);return result;
 }
 function week(history,now=Date.now(),offset=0){const end=new Date(now);end.setHours(0,0,0,0);end.setDate(end.getDate()+1-offset*7);const start=new Date(end);start.setDate(start.getDate()-7);const rows=history.filter(r=>r&&typeof r.ok==='boolean'&&Number.isFinite(r.at)&&r.at>=+start&&r.at<+end&&r.at<=now);return {n:rows.length,correct:rows.filter(r=>r.ok).length,accuracy:rows.length?Math.round(100*rows.filter(r=>r.ok).length/rows.length):null,days:new Set(rows.map(r=>new Date(r.at).toDateString())).size};}
 function seed(){return globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`;}
 function choices(q,seed,module,index){const a=[...new Set([q[1],...q[2].split('|')])];let h=2166136261;for(const c of `${seed}:${module}:${index}`){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}for(let i=a.length-1;i>0;i--){h^=h<<13;h^=h>>>17;h^=h<<5;const j=(h>>>0)%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
 return {DAY,advance,checkpoint,record,evidence,profile,choose,week,seed,choices};
});
