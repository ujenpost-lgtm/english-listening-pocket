'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP33Core=api})(globalThis,()=>{
 const DAY=86400000, norm=x=>String(x??'').normalize('NFKC').replace(/[’‘]/g,"'").trim().toLowerCase().replace(/\s+/g,' ').replace(/[.!?]$/,'');
 const check=(q,a)=>norm(q[1])===norm(a);
 function record(old,ok,at=Date.now()){const streak=ok?(old?.streak||0)+1:0;const days=ok?[1,3,7,14,30][Math.min(streak-1,4)]:1;return {attempts:(old?.attempts||0)+1,correct:(old?.correct||0)+Number(ok),streak,lastOK:ok,last:at,due:at+days*DAY};}
 function status(items,i,n,now=Date.now()){const rows=Array.from({length:n},(_,j)=>items[`${i}:${j}`]);return {attempted:rows.filter(Boolean).length,solid:rows.filter(r=>r?.streak>=2&&r.due>now).length,due:rows.filter(r=>r&&r.due<=now).length,wrong:rows.filter(r=>r?.lastOK===false).length};}
 function queue(items,i,n,now=Date.now()){return Array.from({length:n},(_,j)=>j).sort((a,b)=>{const x=items[`${i}:${a}`],y=items[`${i}:${b}`];const rank=r=>!r?1:r.lastOK===false?0:r.due<=now?2:3;return rank(x)-rank(y)||(x?.last||0)-(y?.last||0)||a-b});}
 function stats(history,now=Date.now()){const end=new Date(now);end.setHours(0,0,0,0);end.setDate(end.getDate()+1);const start=new Date(end);start.setDate(start.getDate()-7);const rows=history.filter(r=>r&&Number.isFinite(r.at)&&r.at>=+start&&r.at<=now&&typeof r.ok==='boolean');return {n:rows.length,correct:rows.filter(r=>r.ok).length,accuracy:rows.length?Math.round(rows.filter(r=>r.ok).length/rows.length*100):null,days:new Set(rows.map(r=>new Date(r.at).toDateString())).size};}
 return {check,record,status,queue,stats};
});
