'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP36Core=api})(globalThis,()=>{
 const DAY=86400000, intervals=[1,3,7,14,30];
 function evidence(history,module,q,now=Date.now()){
  const rows=history.filter(r=>r.module===module&&r.q===q&&typeof r.ok==='boolean'&&Number.isFinite(r.at)&&r.at<=now).sort((a,b)=>a.at-b.at);
  let streak=0,last=null,due=null;for(const r of rows){if(!r.ok){streak=0;last=null;due=r.at+DAY;continue;}if(last===null||r.at>=last+DAY){streak++;last=r.at;due=r.at+intervals[Math.min(streak-1,4)]*DAY;}}
  return {attempts:rows.length,streak,due,lastOK:rows.at(-1)?.ok??null,solid:streak>=2&&due>now};
 }
 function profile(items,history,modules,now=Date.now()){
  return modules.map((m,i)=>{const rows=m[5].map((_,j)=>{const r=items[`${i}:${j}`],e=evidence(history,i,j,now);return {module:i,q:j,...e,attempted:!!r||e.attempts>0,lastOK:e.attempts?e.lastOK:r?.lastOK??null,due:e.due??r?.due??null};});return {module:i,total:rows.length,attempted:rows.filter(x=>x.attempted).length,solid:rows.filter(x=>x.solid).length,due:rows.filter(x=>x.attempted&&x.due!==null&&x.due<=now).length,wrong:rows.filter(x=>x.lastOK===false).length,rows};});
 }
 function choose(p,mode='due',limit=12,now=Date.now()){const rows=p.flatMap(m=>m.rows);const eligible=rows.filter(r=>mode==='new'?!r.attempted:mode==='wrong'?r.lastOK===false:mode==='mixed'?true:r.attempted&&r.due!==null&&r.due<=now);const order=r=>r.lastOK===false?0:!r.attempted?1:2;return eligible.sort((a,b)=>order(a)-order(b)||(a.due??0)-(b.due??0)||a.q-b.q||a.module-b.module).slice(0,limit);}
 function week(history,now=Date.now(),offset=0){const end=new Date(now);end.setHours(0,0,0,0);end.setDate(end.getDate()+1-offset*7);const start=new Date(end);start.setDate(start.getDate()-7);const rows=history.filter(r=>typeof r.ok==='boolean'&&Number.isFinite(r.at)&&r.at>=+start&&r.at<+end&&r.at<=now);return {n:rows.length,correct:rows.filter(r=>r.ok).length,accuracy:rows.length?Math.round(100*rows.filter(r=>r.ok).length/rows.length):null,days:new Set(rows.map(r=>new Date(r.at).toDateString())).size};}
 return {evidence,profile,choose,week};
});
