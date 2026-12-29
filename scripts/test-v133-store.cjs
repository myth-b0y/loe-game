const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const key='sr_mobile_v2',bytes=new Map();
let fail='',denied=false;
const localStorage={
  getItem(k){if(denied)throw Error('denied');return bytes.get(k)??null},
  setItem(k,v){if(fail===k)throw Error('quota');bytes.set(k,v)}
};
const SR={HULLS:[{}],migrate(s){
  s.migrated=true;
  if(s.throw)throw Error('failed migration');
  return s;
}};
vm.runInNewContext(fs.readFileSync('starship/save-store.js','utf8'),{window:{SR},localStorage});
const fresh=slot=>({slot,hull:0,salvage:900,crew:[]});
const seed=second=>JSON.stringify({slots:{1:fresh(1),2:second,3:fresh(3)},last:2,extra:'keep'},null,2);
const saved=()=>JSON.parse(bytes.get(key));
const healthy=seed(fresh(2));
bytes.set(key,healthy);
assert.equal(SR.loadAll().last,2);
assert.equal(SR.save(fresh(1),'new'),false);
assert(SR.save({...fresh(1),salvage:333}));
assert.equal(bytes.get(key+'_previous'),healthy);
assert.deepEqual(saved().slots[2],fresh(2));
assert.deepEqual(saved().slots[3],fresh(3));
assert.equal(saved().extra,'keep');
assert.equal(SR.getSlot(1).salvage,333);
for(const bad of [null,'invalid',{...fresh(2),crew:[null]},{...fresh(2),tactical:{}},{...fresh(2),throw:true},fresh(3),{...fresh(2),saveSchema:99}]){
  const raw=seed(bad);bytes.set(key,raw);bytes.delete(key+'_recovery');
  assert.deepEqual(Object.keys(SR.loadAll().slots),['1','3']);
  assert.equal(SR.getSlot(2),null);
  assert.equal(SR.deleteSlot(2),false);
  assert.equal(SR.save(fresh(2),'replace'),false);
  assert.equal(bytes.get(key),raw);
  assert(SR.save({...fresh(1),salvage:55}));
  assert.equal(bytes.get(key+'_recovery'),raw);
  assert.equal(bytes.get(key+'_previous'),healthy);
  assert.deepEqual(saved().slots[2],bad);
  assert(SR.deleteSlot(1));
  assert.equal(saved().last,3);
  assert.deepEqual(saved().slots[3],fresh(3));
  assert.deepEqual(saved().slots[2],bad);
}
for(const raw of ['','{bad','null','[]','{}','{"slots":null}','{"slots":[]}']){
  bytes.set(key,raw);
  assert(SR.loadAll().blocked);
  assert.equal(SR.save(fresh(1)),false);
  assert.equal(SR.deleteSlot(1),false);
  assert.equal(bytes.get(key),raw);
}
bytes.set(key,healthy);
for(fail of [key,key+'_previous']){
  assert.equal(SR.save(fresh(1)),false);
  assert.equal(SR.deleteSlot(2),false);
  assert.equal(bytes.get(key),healthy);
}
fail='';denied=true;
assert(SR.loadAll().blocked);
assert.equal(SR.save(fresh(1)),false);
assert.equal(bytes.get(key),healthy);
console.log('v1.3.3 save protection passed for healthy, damaged, unreadable and quota-limited archives');
