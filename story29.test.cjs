// Run: node story29.test.cjs. Pure story data/selection tests (not a phone or IndexedDB test).
const assert = require('node:assert/strict');
const {stories,occurrence,contextual,recommendedLevel,pick}=require('./story29.js');
assert.equal(stories.length,12);
assert.equal(new Set(stories.map(s=>s.id)).size,12);
for(const s of stories){
 assert.equal(s.questions.length,3);for(const q of s.questions)assert.equal(new Set(q.slice(1)).size,3);
 for(const [text,surface] of s.terms)assert(occurrence(s.text,surface),`${s.id}: ${surface}`);
 if(s.genre==='mystery'){assert(s.clue&&s.solution);assert.equal(s.clue+' '+s.solution,s.text);}
}
const story=stories.find(s=>s.id==='north-2');
const cards=[{id:'a',text:'come across'},{id:'b',text:'run out of'},{id:'c',text:'look forward to'}];
const hits=contextual(story,cards,story.terms.map(([text,surface])=>({text,surface})));
assert.equal(hits.length,2);assert(hits.find(h=>h.w.id==='a').masked.includes('______ her neighbour'));
assert.equal(occurrence('An interesting market.','art'),null);
const state={prefs:{genre:'serial'},done:{}};
assert.equal(pick(stories,state,'0-0').id,'north-1');state.done['north-1']={at:1};assert.equal(pick(stories,state,'north-1').id,'north-2');
const auto={prefs:{genre:'auto',level:'auto'},done:{}};
assert.equal(pick(stories,auto,'0-0',s=>s.id==='life-1'?10:0).id,'life-1');
assert.equal(recommendedLevel({old:{firstCorrect:3}}),'A2+');
const high={a:{total:3,firstCorrect:3,at:1},b:{total:3,firstCorrect:3,at:2},c:{total:3,firstCorrect:2,at:3}};
assert.equal(recommendedLevel(high),'B1');assert.equal(recommendedLevel({...high,d:{total:3,firstCorrect:0,at:4}}),'A2+');
assert.equal(pick(stories,{prefs:{genre:'mystery',level:'B1'},done:{}},'0-0').level,'B1');
console.log('Story Lab data, alias matching, rotation, personalization and adaptive level: OK.');
