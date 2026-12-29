const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
class N{
 constructor(tag,cls='',text=''){this.tag=tag;this.className=cls;this.textContent=text;this.children=[];this.parentNode=null;this.dataset={};this.attrs={};this.events={};this.hidden=false;this.open=false;this.classList={add:(c)=>{if(!this.className.split(' ').includes(c))this.className+=' '+c},toggle:(c,on)=>{const s=new Set(this.className.split(' ').filter(Boolean));on?s.add(c):s.delete(c);this.className=[...s].join(' ')}}}
 append(...xs){for(const x of xs){x.remove();x.parentNode=this;this.children.push(x)}}
 prepend(...xs){for(const x of xs.reverse()){x.remove();x.parentNode=this;this.children.unshift(x)}}
 remove(){if(this.parentNode){const p=this.parentNode;p.children.splice(p.children.indexOf(this),1);this.parentNode=null}}
 before(x){const p=this.parentNode;if(!p)return;x.remove();p.children.splice(p.children.indexOf(this),0,x);x.parentNode=p}
 after(x){const p=this.parentNode;if(!p)return;x.remove();p.children.splice(p.children.indexOf(this)+1,0,x);x.parentNode=p}
 replaceChildren(...xs){for(const c of this.children)c.parentNode=null;this.children=[];this.append(...xs)}
 setAttribute(k,v){this.attrs[k]=v}removeAttribute(k){delete this.attrs[k]}addEventListener(k,f){this.events[k]=f}
 click(){this.events.click?.();this.onclick?.()}
 get lastChild(){return this.children.at(-1)}
 matches(s){if(s.startsWith('.'))return this.className.split(' ').includes(s.slice(1));if(s==='[data-tab]')return this.dataset.tab!==undefined;const m=s.match(/^\[data-tab="([^"]+)"\]$/);if(m)return this.dataset.tab===m[1];return this.tag===s}
 querySelectorAll(s){if(s.startsWith(':scope > '))return this.children.filter(n=>n.matches(s.slice(9)));return this.children.flatMap(n=>[...(n.matches(s)?[n]:[]),...n.querySelectorAll(s)])}
 querySelector(s){return this.querySelectorAll(s)[0]||null}
}
const body=new N('body'),app=new N('div','app'),top=new N('header','topbar'),brand=new N('div','brand'),settings=new N('button'),desktop=new N('nav','nav'),mobile=new N('nav','bottom');settings.id='settingsButton';brand.append(new N('strong'),new N('span','subtitle'));top.append(brand,settings);body.append(app,mobile);app.append(top,desktop);
for(const n of [desktop,mobile])for(const id of ['today','read','words','watch','grammar']){const b=new N('button');b.dataset.tab=id;n.append(b)}
const words=new N('section');words.id='wordsPane';const status=new N('div','ep31-word-status'),tabs=new N('div','ep31-word-tabs');words.append(tabs,status);app.append(words);
const dialog=new N('dialog');dialog.id='settingsDialog';for(let i=0;i<4;i++)dialog.append(new N('details','ep52-settings-group'));body.append(dialog);
const findId=(e,id)=>e.id===id?e:e.children.map(x=>findId(x,id)).find(Boolean);
const doc={body,documentElement:{dataset:{}},readyState:'complete',querySelector:s=>body.querySelector(s),querySelectorAll:s=>body.querySelectorAll(s),getElementById:id=>findId(body,id),createElement:t=>new N(t),createElementNS:(_,t)=>new N(t)};
const selected=[];const ctx={document:doc,activeTab:'today',MutationObserver:class{observe(){}},nav:t=>selected.push(t),console};vm.createContext(ctx);vm.runInContext(fs.readFileSync('atelier70.js','utf8'),ctx);
assert.equal(doc.documentElement.dataset.a70,'ready');assert.equal(desktop.parentNode,top);assert.deepEqual(desktop.children.map(x=>x.dataset.tab),['today','grammar','words','read','watch']);assert.deepEqual(mobile.children.map(x=>x.dataset.tab),['today','grammar','words','read','watch']);
const progress=top.querySelector('.a70-profile-button');progress.click();assert.equal(selected.at(-1),'progress');assert.equal(body.dataset.a70Tab,'progress');assert.equal(progress.attrs['aria-current'],'page');assert.equal(status.parentNode.className,'a70-word-stats');
const groupTabs=dialog.querySelector('.a70-settings-tabs');groupTabs.children[1].click();assert.equal(dialog.querySelectorAll('.ep52-settings-group')[1].hidden,false);assert.equal(dialog.querySelectorAll('.ep52-settings-group')[0].hidden,true);console.log('Atelier shell: top nav/dock, progress, vocabulary layout and settings tabs passed');
