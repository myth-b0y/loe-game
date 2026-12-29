// Automated Station and Engineer regression checks.
// Run from the repository root with Playwright and Chromium available.
// Only local game files are served. Each test owns a disposable browser context.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch();
 const errors=[];
 try{
 async function fixture(test){
   const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
   page.on('pageerror',error=>errors.push(error.message));
   page.setDefaultTimeout(6500);
   await page.route('**/*',route=>{
     const url=new URL(route.request().url()),name=url.pathname.slice(1)||'index.html';
     if(url.origin!=='http://127.0.0.1:8832'||!name.match(/^[\w.\/-]+$/)||name.includes('..')||!fs.existsSync('starship/'+name))return route.fulfill({status:404});
     return route.fulfill({path:'starship/'+name});
   });
   await page.goto('http://127.0.0.1:8832/');
   await page.waitForFunction(()=>window.SR?.app&&SR.VERSION==='1.3.3');
   const click=t=>page.getByText(t,{exact:true}).first().click(),ev=f=>page.evaluate(f);
   await click('NEW / LOAD');await click('＋ NEW FLAGSHIP');
   await page.locator('#v99Ready').waitFor();
   await test({page,click,ev});
   await page.close();
   assert.deepEqual(errors,[]);
 }
 await fixture(async({page,ev})=>{
   const ok=await ev(()=>{
     const s=SR.app.s,key='sr_mobile_v2';
     SR.newSave(2);SR.newSave(3);
     const data=JSON.parse(localStorage[key]);data.slots[2].crew=[null];data.last=2;
     localStorage[key]=JSON.stringify(data);s.salvage=321;
     const saved=SR.save(s);SR.app.slots();
     const after=JSON.parse(localStorage[key]);
     return saved&&after.slots[1].salvage===321&&[2,3].every(i=>JSON.stringify(after.slots[i])===JSON.stringify(data.slots[i]));
   });
   assert(ok);
   assert.equal(await page.locator('.protected').count(),1);
   await page.locator('[data-delete]').first().click();await page.locator('[data-confirm]').click();
   assert.deepEqual(await ev(()=>[Object.keys(SR.loadAll().slots),SR.loadAll().locked,SR.loadAll().last]),[['3'],['2'],3]);
   await page.locator('[data-overwrite]').click();await page.locator('[data-confirm]').click();
   await page.locator('#v99Ready').waitFor();
   assert.deepEqual(await ev(()=>[SR.app.s.slot,SR.loadAll().locked]),[3,['2']]);
   await ev(()=>{localStorage.sr_mobile_v2='{bad';SR.app.slots()});
   assert.equal(await page.locator('[data-new],[data-overwrite],[data-delete]').count(),0);
   assert.equal(await page.locator('.protected').count(),3);
   console.log('Damaged archive, deletion and confirmed overwrite passed');
 });
 await fixture(async({ev})=>{
   const results=await ev(()=>{
    const app=SR.app,s=app.s;s.salvage=1e7;s.cores=500;
    const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
    const out=[];
    // Start with the real archive, then simulate a full disk during research.
    app.station('rd');
    const setItem=Storage.prototype.setItem;
    try{
      Storage.prototype.setItem=()=>{throw Error('quota')};
      $('[data-track=fire] button').click();
      if(s.foundationRD.fire||s.salvage!==1e7||!$('#saveWarning'))throw Error('failed research charged the wallet');
    }finally{Storage.prototype.setItem=setItem}
    for(let h=0;h<7;h++){
      app.station('ship');if(h) $('.v99HullUpgrade button').click();
      if(app.s.hull!==h)throw Error('hull '+h);
      app.station('rd');
      for(let b,n=0;(b=$('.v99Research button'));n++){
        if(n>32)throw Error('research loop '+b.outerHTML);
        const key=b.closest('[data-track]').dataset.track,rank=app.s.foundationRD[key]+1;
        const before=app.s.salvage,cost=SR.FOUNDATION_RD[key].cost[rank];b.click();b.click();
        if(app.s.foundationRD[key]!==rank||app.s.salvage!==before-cost||app.tab!=='rd'||SR.getSlot(1).foundationRD[key]!==rank)throw Error('research '+key+' '+rank);
      }
      if(h>=3){
        app.fleetMode='s';app.station('fleet');
        const available=all('.panel.gear:not(.locked)').length;
        if(available!==[2,4,6,6][h-3])throw Error('support models on hull '+h+' = '+available);
      }
      app.station('systems');
      for(let b,n=0;(b=$('.v99System button'));n++){
        if(n>50)throw Error('system loop '+b.outerHTML);b.click();
      }
      app.station('crew');
      for(const who of ['GUNNER','GUNNER','ENGINEER']){
        if(!app.s.crew.some(c=>c.role===who.toLowerCase())||who==='GUNNER'&&app.s.crew.filter(c=>c.role==='gunner').length<3)
          all('.v99RecruitGrid button').find(b=>b.textContent.includes(who)).click();
      }
      $('.v99CrewTools button').click();
      if(h>0){
       if(h===1){const gunner=all('.v99Assign').find(s=>s.value==='fire');gunner.value='reserve';gunner.dispatchEvent(new Event('change'));}
       const op=all('.v99Assign').find(s=>[...s.options].some(o=>o.value==='drone'));op.value='drone';op.dispatchEvent(new Event('change'));
      }
      const cur=app.s;
      out.push([SR.foundationWeaponCapacity(cur),SR.foundationDroneCapacity(cur,true),SR.foundationSupportCapacity(cur),cur.systems.shield,cur.systems.armor,cur.systems.reactor,cur.systems.engines,cur.quarters]);
    }
    return [out,app.s.foundationRD]
  });
 assert.deepEqual(results[0],[
   [2,0,0,1,1,1,1,2],[2,1,0,2,2,2,2,3],[4,2,0,3,3,3,3,5],
   [6,3,1,4,4,4,4,7],[8,4,2,5,5,5,5,10],[10,5,3,6,6,6,6,14],[12,6,4,6,6,6,6,18]
 ]);
 assert.deepEqual(results[1],{fire:5,drones:6,flight:6,tactical:5,engineering:5,operations:0});
 console.log('Research, hardware, staffing and limits passed on seven hulls');
 });
 await fixture(async({page,click,ev})=>{
   const launch=()=>page.locator('.launch').click();
   await page.locator('.renameShip').click();
   assert(await page.locator('.launch').isHidden());
   await page.locator('.v7Sheet [data-a=cancel]').click();
   await click('CREW');
   const assign=(from,to)=>page.locator('.v99Assign').filter({has:page.locator('option:checked[value="'+from+'"]')}).first().selectOption(to);
   await assign('helm','reserve');await launch();
   assert.equal(await page.locator('dialog').count(),0);
   await assign('reserve','helm');
   await assign('fire','reserve');
   assert.match(await page.locator('#v99Ready').innerText(),/NO FIRE CONTROL GUNNER/);
   await launch();assert(await page.locator('.v131LaunchConfirm').isDisabled());await click('CANCEL');
   await assign('reserve','fire');await click('ARSENAL');await click('REMOVE');await click('REMOVE');
   assert.match(await page.locator('#v99Ready').innerText(),/NO WEAPONS MOUNTED/);
   await ev(()=>{SR.app.s.checkpoints=[1,...Array.from({length:50},(_,i)=>(i+1)*10)]});
   await launch();await page.locator('[data-wave="500"]').click();
   await ev(()=>SR.app.launch());
   assert.equal(await page.locator('.launchSheet').count(),1);
   assert(await page.locator('.launch').isHidden());
   assert(await page.locator('.v131LaunchConfirm').isDisabled());
   await page.locator('.launchOverride input').check();
   assert(await page.locator('.v131LaunchConfirm').isEnabled());
   assert.equal(await page.locator('.v131Selected').innerText(),'WAVE 500');
   await click('CANCEL');assert(await ev(()=>document.activeElement.matches('.launch')));
   await click('EQUIP');await launch();await page.locator('[data-wave="10"]').click();
   await page.locator('.v131LaunchConfirm').click();
   assert.deepEqual(await ev(()=>[SR.game.startCheckpoint,SR.game._v110Prep.remaining]),[10,4]);
   console.log('Pilot, gunner, empty mounts, override, wave 500, cancel and wave 10 prep passed');
 });
 await fixture(async({page,ev})=>{
   await page.locator('.launch').click();await page.locator('.v131LaunchConfirm').click();
   const offer=async(wave,decline=false)=>{
     await page.evaluate(w=>{
       const g=SR.game;g.wave=w;g.salvage=5000;g.cardState.core.damage=2;
       g._v8Encounter={type:'boss',wave:w,complete:true};g.showBossVictory();
     },wave);
     await page.locator('[data-a=continue]').click();
     await ev(()=>SR.game.v98EngineerStep(3.5));
     await page.locator(decline?'[data-leave]':'[data-trade]').click();
   };
   const finish=async cost=>{
     assert.deepEqual(await ev(()=>{
       const g=SR.game,stage=g._v98Engineer?.stage,paid=5000-g.salvage;
       g.v98EngineerStep(3);return [stage,paid,g._v8Encounter.traderResolved,g.paused];
     }),['depart',cost,true,false]);
   };
   await offer(19);
   const refit=page.locator('.v110RefitChoice').first();
   await ev(()=>{SR.game.salvage=0});await refit.click();
   assert.equal(await ev(()=>SR.game.cardState.core.damage),2);
   await ev(()=>{SR.game.salvage=5000;SR.game.cardState.core.damage=7});await refit.click();
   assert.equal(await ev(()=>SR.game.salvage),5000);
   await ev(()=>{SR.game.cardState.core.damage=2});
   await refit.evaluate(b=>{b.click();b.click()});
   assert.equal(await ev(()=>SR.game.cardState.core.damage),3);await finish(1405);
   await offer(39);
   const moduleButton=page.locator('.v130ModuleOffer').first();
   await ev(()=>{window.realAdd=SR.V130.addModule;SR.V130.addModule=()=>false});
   await moduleButton.click();assert.equal(await ev(()=>SR.game.salvage),5000);
   await ev(()=>{SR.V130.addModule=window.realAdd});
   await moduleButton.evaluate(b=>{b.click();b.click()});
   assert.equal(await ev(()=>SR.V130.ensure(SR.game).modules.length),1);await finish(2845);
   await offer(19,true);await finish(0);
   await offer(39);await page.locator('#engineerTrader [data-skip]').click();await finish(0);
   console.log('Wave 19 and 39 purchases, failed offers, duplicate taps, declines and departure passed');
 });
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
