const fs=require('fs');
const vm=require('vm');
const assert=require('assert');

const read=p=>fs.readFileSync(p,'utf8');
const data=read('starship/v11/data.js');
const rewards=read('starship/v11/rewards.js');
const modules=read('starship/v11/modules.js');
const targeting=read('starship/v11/targeting.js');
const ui=read('starship/v11/ui.js');
const css=read('starship/v11/style.css');
const loader=read('starship/loader-v9.js');
const index=read('starship/index.html');

assert(data.includes("X.VERSION='1.3.0'"),'v1.3 data version exists');
assert(data.includes("V.RANK_COLORS[7]='#f4f7ff'"),'MAX no longer uses purple');
assert(data.includes("X.UNIQUE_COLOR='#b987ff'"),'purple is reserved for Unique cards');
assert(data.includes('locked:false'),'color grammar remains centrally editable');
assert(rewards.includes('X.rollRank'),'rank-jump generator exists');
assert(rewards.includes('X.draftWidth'),'Luck-driven draft width exists');
assert(rewards.includes("kind:'unique'"),'Unique cards enter reward offers');
assert(rewards.includes('X.banishChoice'),'Banish removes run reward identities');
assert(rewards.includes('target>current+1?target-1:current'),'rank jumps apply their actual target rank');
assert(modules.includes('moduleSlots'),'run Modules respect a slot cap');
assert(modules.includes('bossModuleBase'),'boss/elite Module drops exist');
assert(modules.includes('v130EngineerModules'),'Engineer sells run Modules');
assert(targeting.includes('friendlyThreatScore'),'friendly fleet uses flagship-threat scoring');
assert(targeting.includes('enemySupportChance'),'enemy roles have companion-target chances');
assert(targeting.includes('this.en=sorted'),'offensive drones inherit flagship-threat ordering');
assert(targeting.includes('_v130Target'),'hostile projectiles remember companion targets');
assert(ui.includes('v130Banish'),'draft UI exposes Banish');
assert(ui.includes("prep?'AUTO PREP':'AUTO'"),'AUTO remains available in normal and prep drafts');
assert(ui.includes('v130Unique'),'Unique cards have a dedicated visual class');
assert(ui.includes('v130BuildExtras'),'Build screen shows Luck, Uniques and Modules');
assert(css.includes('.v130Unique'),'purple Unique styling exists');
assert(css.includes('.v130Wide'),'4/5-card drafts have compact overflow layout');
assert(/const V='13\.[0123]\.0'/.test(loader),'loader cache key remains in the v1.3 line');
assert(loader.includes("v11='./v11/'"),'loader declares removable v11 layer');
for(const f of ['data.js','rewards.js','modules.js','targeting.js','ui.js'])assert(loader.includes("v11+'"+f+"'"),`loader includes ${f}`);
assert(/window\.SR\.VERSION='1\.3\.[0123]'/.test(loader),'later v1.3 runtime retains the v1.3 systems');
assert(/version='1\.3\.[0123]'/.test(loader),'save display version remains in the v1.3 line without schema bump');
assert(/loader-v9\.js\?v=13\.[0123]\.0/.test(index),'HTML cache key remains in the v1.3 line');

// Execute the reward engine against a minimal canonical v10 runtime.
global.document={querySelector:()=>null};
global.window={SR:{
 WEAPONS:[
  {id:'weapon.autocannon',family:'autocannon',damage:10,rate:4,cost:240},
  {id:'weapon.railgun',family:'railgun',damage:90,rate:.7,cost:650},
  {id:'weapon.plasma',family:'plasma',damage:62,rate:.55,cost:1200},
  {id:'weapon.ion',family:'ion',damage:20,rate:1.8,cost:1400},
  {id:'weapon.missile',family:'missile',damage:50,rate:.8,cost:1800}
 ],DRONES:[],SUPPORTS:[],TACTICAL:[],
 Game:function(){},App:function(){},audio:{play:()=>{}},save:()=>{},migrate:s=>s,
 foundationWeaponCapacity:()=>1,foundationDroneCapacity:()=>0,foundationSupportCapacity:()=>0
}};
const R=window.SR;R.Game.prototype={build:()=>{}};R.App.prototype={};
vm.runInThisContext(read('starship/v10/data.js'),{filename:'v10-data.js'});
vm.runInThisContext(read('starship/v10/card-engine.js'),{filename:'v10-card-engine.js'});
vm.runInThisContext(read('starship/v10/capabilities.js'),{filename:'v10-capabilities.js'});
vm.runInThisContext(data,{filename:'v11-data.js'});
vm.runInThisContext(rewards,{filename:'v11-rewards.js'});
const V=R.V10,X=R.V130;
const game={
 s:{weaponMounts:['weapon.autocannon'],weapons:['weapon.autocannon'],equippedDrones:[],equippedSupports:[],tactical:[],crew:[],systems:{shield:1},banishCharges:2},
 h:{shield:100},maxShield:100,shield:100,maxHp:100,hp:100,mods:{damage:1,rate:1,crit:.05,aoe:1,salvage:1,xp:1},cards:[],level:1,rerolls:3,paused:false,wave:1
};
V.initState(game);V.snapshotCapabilities(game);X.ensure(game);
assert.strictEqual(V.SAVE_SCHEMA,8,'v1.3 does not bump the persistent save schema');
assert.strictEqual(V.RANK_COLORS[7],'#f4f7ff','MAX is white in runtime');
assert.strictEqual(X.UNIQUE_COLOR,'#b987ff','Unique runtime color is purple');
assert.strictEqual(X.banishAvailable(game),2,'future ship/crew banish hooks feed the run counter');

const oldRandom=Math.random;
Math.random=()=>.999999;
assert.strictEqual(X.rollRank(game,0),1,'ordinary roll advances one rank');
Math.random=()=>0;
assert.strictEqual(X.rollRank(game,0),7,'jackpot roll can leap directly to MAX');
Math.random=oldRandom;

assert(V.applyChoice(game,{kind:'path',id:'ricochet',rank:4}),'rank-jump Path selection applies');
assert.strictEqual(V.rawRank(game,'ricochet'),4,'taking a Rank IV offer bypasses II and III');
let cats=V.candidates(game).filter(q=>q.kind==='path'&&V.PATH_BY_ID[q.id].category==='autocannon');
assert.strictEqual(cats.length,1,'category commitment remains intact after a rank jump');
assert.strictEqual(cats[0].id,'ricochet','committed Path identity remains the only Autocannon Path');
assert(!X.canBanish(game,{kind:'path',id:'ricochet'}),'committed Path cannot be banished and brick the category');
assert(X.canBanish(game,{kind:'core',id:'damage'}),'Core can be banished');

assert(V.applyChoice(game,{kind:'unique',id:'fortuneCircuit'}),'Unique can be acquired');
assert(!V.applyChoice(game,{kind:'unique',id:'fortuneCircuit'}),'Unique cannot be acquired twice');
assert.strictEqual(X.luck(game),24,'Unique Luck contributes to run Luck');
X.ensure(game).modules.push('luckyCoil');
assert.strictEqual(X.luck(game),34,'Module and Unique Luck stack');
X.ensure(game).uniques.widebandOracle=true;
Math.random=()=>.999999;
assert.strictEqual(X.draftWidth(game),4,'Wideband Oracle guarantees at least four choices');
Math.random=oldRandom;

console.log('v1.3 run depth validated: rollback-safe state, rank jumps, Luck, Uniques, Banish, Modules, fleet targeting');

// Regression: the prep transition used to return undefined, rolling back only
// the rank while leaving history, category locks and the level counter advanced.
for(const file of ['data','checkpoints']){
 vm.runInThisContext(read('starship/v12/'+file+'.js'),{filename:'v12-'+file+'.js'});
}
const draft=R.game=Object.assign(new R.Game(),{
 s:game.s,h:game.h,mods:{damage:1},cards:[],level:1,rerolls:2,paused:true,count:999,
 _v110Prep:{remaining:4,total:4,targetLevel:5,v131:true}
});
const queue=[],originalTimer=global.setTimeout,roll=V.rollOffer;
const choices=[
 {kind:'path',id:'ricochet',rank:1},
 {kind:'core',id:'damage',rank:2},
 {kind:'unique',id:'fortuneCircuit'},
 {kind:'path',id:'ricochet',rank:7}
];
try{
 global.setTimeout=fn=>queue.push(fn);
 V.rollOffer=()=>[{...choices[draft.level-2]}];
 V.startPrep(draft);
 const stale=draft._v110Offer.picks[0];
 draft.v110Reroll();
 assert(!V.applyChoice(draft,stale,{prep:true}),'a replaced offer cannot be selected');
 for(const [i,expected] of choices.entries()){
   const {picks:[pick],opt}=draft._v110Offer;
   assert.deepStrictEqual(pick,expected);
   assert.strictEqual(draft.level,i+2);
   assert.strictEqual(V.applyChoice(draft,pick,opt),true);
   assert.strictEqual(V.applyChoice(draft,pick,opt),false,'rapid second click ignored');
   assert.strictEqual(draft.cardState.history.length,i+1);
   assert.strictEqual(draft._v110Prep.remaining,3-i);
   assert.strictEqual(draft.paused,true);
   assert.strictEqual(draft.cardState.categories.autocannon,'ricochet');
   assert.strictEqual(V.rawRank(draft,'ricochet'),i===3?7:1);
   if(i>=1){
     assert.strictEqual(V.coreRank(draft,'damage'),2);
     assert.strictEqual(draft.mods.damage,1+V.coreValue(draft,'damage'));
   }
   if(i>=2)assert(X.hasUnique(draft,'fortuneCircuit'));
   assert.strictEqual(queue.length,1);
   queue.shift()();
 }
 assert.strictEqual(draft.level,5);
 assert.strictEqual(draft.count,3);
 assert(!draft._v110Prep&&!draft.paused&&!draft._v110Offer);
 assert(V.applyChoice(draft,{kind:'core',id:'damage',rank:3}));
 assert.strictEqual(V.coreRank(draft,'damage'),3,'first live upgrade builds on prep');

 // A displayed Evolution owns completion. No second fallback timer or lost pick.
 draft._v110Prep={remaining:1,total:1,targetLevel:2,v131:true};
 draft.cardState.paths.hunter=7;
 V.checkReady(draft);
 let complete;
 V.renderEvolution=(g,e,fresh,done)=>{complete=done};
 V.startPrep(draft);
 assert.strictEqual(queue.length,0);
 assert(draft.cardState.evolutions.packfire);
 complete();
 assert.strictEqual(draft._v110Prep.remaining,1);
 assert(draft._v110Offer);
 V.rollOffer=()=>[];
 draft._v110Offer=null;
 V.startPrep(draft);
 queue.shift()();
 assert(!draft._v110Prep&&!draft.paused,'empty pool releases the launch');
}finally{
 global.setTimeout=originalTimer;V.rollOffer=roll;
}
console.log('Checkpoint rank retention, single selection, Evolution and countdown passed');
