/* Local evidence-based learning tools. Never fabricate proficiency scores. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP51Core=api})(globalThis,()=>{
'use strict';
const DAY=86400000, norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[\p{P}\p{S}]/gu,' ').replace(/\s+/g,' ').trim();
const date=n=>{const d=new Date(n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const roles=['reading','grammar','vocabulary','listening','production','situations','analyst'];
const labels={reading:'Читання',grammar:'Граматика',vocabulary:'Лексика',listening:'Аудіювання',production:'Активне відтворення',situations:'Життєві ситуації',analyst:'Професійна англійська'};
const categories=[['analyst','Медіа та аналітика',/\b(news|report|source|evidence|data|analys\w*|trend|audience|claim|survey|media|research|sample|finding|monitor|verify|headline|bias|dataset|coverage)\b/i],['work','Робота й комунікація',/\b(meeting|office|team|work|deadline|colleague|client|email|task|manager|project|schedule|feedback)\b/i],['travel','Транспорт і подорожі',/\b(bus|train|airport|travel|ticket|trip|flight|station|drive|route|hotel|get off|get on)\b/i],['daily','Побут і послуги',/\b(shop|buy|food|coffee|house|flat|home|rent|bill|doctor|appointment|order|price|grocery|clinic)\b/i],['social','Спілкування та емоції',/\b(friend|talk|feel|happy|sorry|thank|agree|help|meet|look forward|worr\w*|hope|love|chat)\b/i],['phrases','Сталі вирази',/\s/],['other','Інші слова',/.*/]];
const cleanEvent=(r,now)=>r&&roles.includes(r.skill)&&typeof r.ok==='boolean'&&typeof r.id==='string'&&r.id.length<=220&&Number.isFinite(r.at)&&r.at>0&&r.at<=now;
function events(state,now=Date.now()){return (Array.isArray(state?.events)?state.events:[]).filter(r=>cleanEvent(r,now))}
function addEvent(state,event,now=Date.now()){if(!cleanEvent(event,now))return false;const es=events(state,now);if(es.some(x=>x.id===event.id))return false;state.events=[...es,event].slice(-2000);return true}
function profile({words=[],grammar={},state={},now=Date.now()}={}){
 const min=now-30*DAY, by=Object.fromEntries(roles.map(k=>[k,[]]));const es=events(state,now).filter(e=>e.at>=min);
 for(const e of es)by[e.skill].push(e);
 for(const w of words)for(const e of (Array.isArray(w.ep42Evidence)?w.ep42Evidence:[])){if(!e||typeof e.ok!=='boolean'||!(e.at>=min&&e.at<=now))continue;const k=e.role==='listening'?'listening':e.role==='production'||e.role==='context'?'production':e.role==='recognition'?'vocabulary':null;if(k)by[k].push(e);if(k==='production')by.vocabulary.push(e)}
 for(const r of grammar.history||[])if(typeof r.ok==='boolean'&&r.at>=min&&r.at<=now)by.grammar.push(r);
 return roles.map(skill=>{const xs=by[skill],n=xs.length,ok=xs.filter(x=>x.ok).length;return {skill,label:labels[skill],attempts:n,correct:ok,percent:n>=3?Math.round(ok/n*100):null}})
}
function weakGrammar(topics,grammar={},now=Date.now()){
 return topics.filter(t=>['A2','B1'].includes(t[1])).map(t=>{const xs=(grammar.history||[]).filter(x=>x.id===t[0]&&x.at>=now-30*DAY&&x.at<=now&&typeof x.ok==='boolean');const records=t[8].map((_,i)=>grammar.items?.[t[0]+':'+i]);const errors=records.filter(x=>x?.lastOK===false).length, due=records.filter(x=>x&&x.due<=now).length;return {id:t[0],title:t[3],level:t[1],attempts:xs.length,errors,due,recentErrors:xs.filter(x=>!x.ok).length,score:errors*8+due*3+xs.filter(x=>!x.ok).length}}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))
}
function rerankGrammar(plan,topics,grammar,focus=[],now=Date.now()){
 const weak=new Map(weakGrammar(topics,grammar,now).map(x=>[x.id,x.score])),f=new Set(focus),items=grammar.items||{};
 const a=plan.actions.find(x=>x.kind==='grammar');if(!a)return plan;
 const eligible=topics.filter(t=>['A2','B1'].includes(t[1])).flatMap(t=>t[8].map((_,i)=>({id:t[0],i,title:t[3],level:t[1],r:items[t[0]+':'+i]}))).filter(x=>!x.r||x.r.lastOK===false||x.r.due<=now);
 const previous=new Set(a.tasks.map(x=>x.join(':')));const score=x=>(x.r?.due<=now?1000:0)+(x.r?.lastOK===false?300:0)+Math.min(100,weak.get(x.id)||0)+(f.has(x.id)?35:0)+(previous.has(x.id+':'+x.i)?20:0)+(x.level==='A2'?3:0);
 eligible.sort((x,y)=>score(y)-score(x)||x.i-y.i||x.id.localeCompare(y.id));const selected=[],counts={};for(const x of eligible){if(selected.length>=a.count)break;if((counts[x.id]||0)>=2)continue;counts[x.id]=(counts[x.id]||0)+1;selected.push(x)}
 if(selected.length!==a.count)return plan;
 return {...plan,actions:plan.actions.map(x=>x===a?{...a,tasks:selected.map(x=>[x.id,x.i]),titles:[...new Set(selected.map(x=>x.title))]}:x)}
}
function category(word,tags={}){const set=tags[word.id];if(categories.some(c=>c[0]===set))return set;const text=String(word.text||'')+' '+String(word.example||'')+' '+String(word.source||'');return categories.slice(0,5).find(c=>c[2].test(text))?.[0]||(/\s/.test(String(word.text||'').trim())?'phrases':'other')}
function groups(words,tags={},review,now=Date.now()){return categories.map(([id,name])=>({id,name,words:words.filter(w=>category(w,tags)===id)})).map(g=>({...g,total:g.words.length,due:g.words.filter(w=>review.studied(w)&&(Number(w.srs.due)||0)<=now).length,mastered:g.words.filter(w=>review.status(w,now)==='mastered').length}))}
function chooseContent(content,state,profile,track='auto',level='all',focusWords=[]){
 const chosen=content.filter(x=>(track==='auto'||x.track===track)&&(level==='all'||x.level===level));if(!chosen.length)return null;
 const stats=new Map(profile.map(x=>[x.skill,x]));const e=Array.isArray(state?.events)?state.events:[],records=state?.records||{};
 const nextSerial=chosen.filter(x=>x.track==='story'&&x.episode).sort((a,b)=>a.episode-b.episode).find(x=>!records[x.id]?.completed);
 const termKeys=focusWords.map(norm).filter(Boolean);const score=x=>{const r=records[x.id]||{},trackDone=chosen.filter(y=>y.track===x.track&&records[y.id]?.completed).length,skill=x.track==='listening'?'listening':x.track==='living'?'situations':x.track==='analyst'?'analyst':'reading',m=stats.get(skill),recent=e.filter(y=>y.contentId===x.id).length,match=termKeys.filter(t=>(' '+norm(x.text)+' ').includes(' '+t+' ')).length;
 return (!r.completed?70:0)+(m?.percent==null?10:Math.round((100-m.percent)/3))+Math.min(match,4)*10-Math.min(recent,12)*3-Math.min(trackDone,12)*6+(x.id===nextSerial?.id?15:0)-(x.episode&&nextSerial&&x.episode>nextSerial.episode?100:0)};
 return [...chosen].sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id))[0]
}
function streak(times,now=Date.now()){const days=new Set(times.filter(t=>Number.isFinite(t)&&t<=now&&t>0).map(date));const d=new Date(now);if(!days.has(date(+d)))d.setDate(d.getDate()-1);let n=0;while(days.has(date(+d))){n++;d.setDate(d.getDate()-1)}return n}
function validateCoach(raw,topics=[]){if(!raw||raw.schema!=='english-pocket-coach-plan/1')throw Error('Потрібна схема english-pocket-coach-plan/1');
 const validIds=new Set(topics.filter(t=>['A2','B1'].includes(t[1])).map(t=>t[0]));const strings=(a,n,max)=>Array.isArray(a)?a.filter(s=>typeof s==='string'&&s.trim()&&s.length<=max).map(s=>s.trim()).slice(0,n):[];
 const grammarIds=[...new Set(strings(raw.grammarIds,12,80).filter(s=>validIds.has(s)))];const tracks=['living','story','listening','analyst','auto'];const track=tracks.includes(raw.track)?raw.track:'auto';
 const phrases=(Array.isArray(raw.phrases)?raw.phrases:[]).filter(p=>p&&typeof p.text==='string'&&p.text.trim()&&p.text.length<=300&&typeof p.meaning==='string'&&p.meaning.trim()&&p.meaning.length<=500).slice(0,30).map(p=>({text:p.text.trim(),meaning:p.meaning.trim(),example:typeof p.example==='string'?p.example.slice(0,600):''}));
 return {grammarIds,track,phrases,note:typeof raw.note==='string'?raw.note.slice(0,2000):''}
}
function spreadGeometry(width,margin,wide){const w=Math.max(1,width),m=Math.max(0,margin),gap=m*2,cols=wide&&w>=700?2:1;return {cols,columnWidth:Math.max(30,(w-gap-(cols-1)*gap)/cols),gap,step:w}}
function minutesLeft(text,fraction,wpm=140){const words=String(text||'').trim().split(/\s+/).filter(Boolean).length;return Math.ceil(words*Math.max(0,Math.min(1,1-(Number(fraction)||0)))/wpm)}
return {norm,date,roles,labels,categories,events,addEvent,profile,weakGrammar,rerankGrammar,category,groups,chooseContent,streak,validateCoach,spreadGeometry,minutesLeft}
});
